import { MongoClient, ObjectId } from "mongodb";
import { config } from "./config.js";
import { buildDefaultTasks } from "./services/taskDefaults.js";
import { ensureCoopGames } from "./services/coopGameSeed.js";
import { ensureLearningGames } from "./services/learningGameSeed.js";
import { ensureCoreLessons } from "./services/lessonSeed.js";
import { ensureSeasonalEvents } from "./services/seasonalEventSeed.js";
import { ensureQuestionBankSeed } from "./services/questionBankSeed.js";
import { fixMismatchedGameTemplates } from "./services/gameTemplateFixSeed.js";

let client = null;
let db = null;
let ready = false;

export function isReady() {
  return ready;
}

/**
 * Che user + mật khẩu trong chuỗi kết nối trước khi ghi ra log.
 * Render/Heroku gom stdout vào log của nền tảng — để nguyên URI là phát tán
 * luôn credentials của Atlas (spec: không ghi mật khẩu vào log).
 */
export function redactUri(uri) {
  return String(uri || "").replace(/^(mongodb(?:\+srv)?:\/\/)[^@/]*@/i, "$1***@");
}

export async function connect() {
  if (db) return db;
  client = new MongoClient(config.mongoUri);
  await client.connect();
  db = client.db(config.dbName);
  console.log(`[db] Kết nối MongoDB: ${redactUri(config.mongoUri)} → ${config.dbName}`);
  return db;
}

export function getDb() {
  if (!db) throw new Error("Chưa kết nối database. Gọi connect() trước.");
  return db;
}

export function getCollection(name) {
  return getDb().collection(name);
}

export async function close() {
  if (client) await client.close();
  client = null;
  db = null;
}

export async function initDatabase() {
  await connect();
  const database = getDb();

  // Mark ready immediately so server can accept requests while heavy init runs in background
  ready = true;
  console.log("[db] Đã kết nối MongoDB — sẵn sàng nhận request.");

  // Run heavy initialization in background (non-blocking)
  _runHeavyInit(database).catch(e => console.error("[db] Heavy init error:", e.message));

  return { dbName: config.dbName, created: [], seeded: [], indexes: [] };
}

async function _runHeavyInit(database) {
  const created = [];
  const seeded = [];

  const collectionDefs = {
    templates: {
      $jsonSchema: {
        bsonType: "object",
        required: ["name", "description", "type", "category", "ring", "status"],
        properties: {
          name: { bsonType: "string" },
          description: { bsonType: "string" },
          type: { enum: ["play-to-learn", "play-to-win"] },
          category: { bsonType: "string" },
          ring: { bsonType: "string" },
          // htmlUrl/thumbnail: URL lưu trên Supabase Storage — Mongo không chứa HTML/ảnh thô.
          // "icon" không còn trong schema (đã thay bằng thumbnail).
          htmlUrl: { bsonType: "string" },
          thumbnail: { bsonType: "string" },
          fileName: { bsonType: "string" },
          status: { enum: ["published", "draft", "inactive"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    games: {
      $jsonSchema: {
        bsonType: "object",
        required: ["name", "description", "status", "questionsCount", "playersCount", "code"],
        properties: {
          name: { bsonType: "string" },
          description: { bsonType: "string" },
          subject: { bsonType: "string" },
          topic: { bsonType: "string" },
          language: { bsonType: "string" },
          templateId: { bsonType: "objectId" },
          type: { enum: ["play-to-learn", "play-to-win"] },
            // Field mới: quiz = dùng collection `questions`; custom = tự sinh từ `config`
            gameMode: { enum: ["quiz", "custom"] },
            // Chế độ chơi: solo = một mình, classroom = chơi với người (coop)
            playMode: { enum: ["solo", "classroom"] },
            status: { enum: ["published", "draft"] },
          code: { bsonType: "string" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    questions: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "content", "options", "correctAnswer"],
        properties: {
          id: { bsonType: "string" },
          gameId: { bsonType: "string" },
          bankId: { bsonType: "string" },
          content: { bsonType: "string" },
          options: { bsonType: "array" },
          correctAnswer: { bsonType: "string" },
        },
      }
    },
    question_banks: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "content", "options", "correctAnswer"],
        properties: {
          id: { bsonType: "string" },
          content: { bsonType: "string" },
          options: { bsonType: "array" },
          correctAnswer: { bsonType: "string" },
          subject: { bsonType: "string" },
          category: { bsonType: "string" },
          difficulty: { bsonType: "string" },
          // Lớp 1–5 (ma trận môn × lớp ở trang Ngân hàng câu hỏi), emoji hiển
          // thị, giải thích sau khi trả lời, giọng đọc TTS.
          grade: { bsonType: ["int", "double", "null"] },
          icon: { bsonType: "string" },
          explanation: { bsonType: "string" },
          lang: { bsonType: "string" },
        },
      }
    },
    // Bộ đề (combo) đóng gói từ question_banks: một bộ gồm nhiều câu của
    // bank, hiển thị cho học sinh như MỘT thẻ luyện tập. questionIds chỉ
    // tham chiếu id trong question_banks — câu bị xóa khỏi bank thì khi
    // đọc/đếm sẽ bị bỏ qua (xem questionSetService).
    question_sets: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "name", "questionIds", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          name: { bsonType: "string" },
          subject: { bsonType: "string" },
          grade: { bsonType: ["int", "double", "null"] },
          description: { bsonType: "string" },
          questionIds: { bsonType: "array", items: { bsonType: "string" } },
          ownerId: { bsonType: "string" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    players: {
      $jsonSchema: {
        bsonType: "object",
        required: ["name"],
        properties: { name: { bsonType: "string" } },
      }
    },
    results: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "gameId", "playerId", "playerName", "score", "correctAnswers", "totalQuestions", "accuracy"],
        properties: {
          id: { bsonType: "string" },
          gameId: { bsonType: "string" },
          playerId: { bsonType: "string" },
          playerName: { bsonType: "string" },
          // Field mới (ván chơi đã chốt ở server). Tất cả đều optional nên
          // document cũ ghi bằng POST /api/results vẫn hợp lệ.
          userId: { bsonType: "string" },
          playId: { bsonType: "string" },
          verified: { bsonType: "bool" },
          xpGained: { bsonType: ["int", "double", "long"] },
          coinGained: { bsonType: ["int", "double", "long"] },
          source: { bsonType: "string" },
        },
      }
    },
    // Snapshot dữ liệu game đã publish (GĐ1-2 refactor_game.md) — phục vụ
    // version check, cache offline và restore lịch sử phiên bản
    game_versions: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "gameId", "version", "data", "publishedAt"],
        properties: {
          id: { bsonType: "string" },
          gameId: { bsonType: "string" },
          version: { bsonType: ["int", "double", "long"] },
          questionsCount: { bsonType: ["int", "double", "long"] },
          data: { bsonType: "object" },
          publishedAt: { bsonType: "string" },
          publishedBy: { bsonType: "object" },
        },
      }
    },
    users: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "username", "name", "role", "passwordHash"],
        properties: {
          id: { bsonType: "string" },
          username: { bsonType: "string" },
          name: { bsonType: "string" },
          role: { enum: ["teacher", "student", "admin"] },
          passwordHash: { bsonType: "string" },
          classId: { bsonType: "string" },
          avatarLoadout: { bsonType: "object" },
          inventory: { bsonType: "array" },
          // Bộ đồ avatar / thú cưng do game tạo avatar lưu (chỉ id, không lưu SVG).
          avatar: { bsonType: "object" },
          pet: { bsonType: "object" },
          // Hồ sơ bé: MÃ tuổi opaque (kid-sprout … kid-summit) + giới tính.
          // Server không lưu tuổi thật — bảng giải mã ở client src/lib/ageCodes.js.
          ageCode: { enum: ["kid-sprout", "kid-blossom", "kid-breeze", "kid-river", "kid-summit", null] },
          gender: { enum: ["boy", "girl", null] },
          // Mã học sinh ổn định (vd "HS483920") — chỉ role student mới có.
          studentCode: { bsonType: ["string", "null"] },
          // Field mới — XP/Level tích luỹ (optional, user cũ không có vẫn OK)
          xp: { bsonType: ["int", "double", "long"] },
          // Hai loại tiền của ví (/api/auth/me/wallet): coin nhỏ, sao lớn.
          coins: { bsonType: ["int", "double", "long"] },
          stars: { bsonType: ["int", "double", "long"] },
          // Thành tựu đổi bằng sao ở trang Store: [{ id, at }]
          achievements: {
            bsonType: "array",
            items: {
              bsonType: "object",
              required: ["id"],
              properties: { id: { bsonType: "string" }, at: { bsonType: "string" } },
            },
          },
          // Vé thưởng (DailyGift + thắng game, /api/auth/me/tickets):
          // [{ id, source, createdAt, usedAt }] — usedAt null = chưa dùng.
          tickets: {
            bsonType: "array",
            items: {
              bsonType: "object",
              required: ["id"],
              properties: {
                id: { bsonType: "string" },
                source: { bsonType: "string" },
                createdAt: { bsonType: "string" },
                usedAt: { bsonType: ["string", "null"] },
              },
            },
          },
          coinsEarnedOn: { bsonType: "string" },
          coinsEarnedToday: { bsonType: ["int", "double", "long"] },
          // Ngày đã nhận quà sao hằng ngày (YYYY-MM-DD) — chặn nhận trùng.
          lastStarGiftOn: { bsonType: "string" },
          // Điểm danh mỗi ngày của học sinh (checkinService): chuỗi ngày
          // liên tiếp + tổng số lần điểm danh. lastDate theo giờ Việt Nam.
          dailyCheckin: {
            bsonType: "object",
            properties: {
              lastDate: { bsonType: "string" },
              streak: { bsonType: ["int", "double", "long"] },
              longestStreak: { bsonType: ["int", "double", "long"] },
              totalCheckins: { bsonType: ["int", "double", "long"] },
            },
          },
          createdAt: { bsonType: "string" },
        },
      }
    },
    categories: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "label"],
        properties: { id: { bsonType: "string" }, label: { bsonType: "string" } },
      }
    },
    subjects: {
      $jsonSchema: {
        bsonType: "object",
        required: ["list"],
        properties: { list: { bsonType: "array" } },
      }
    },
    notifications: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "toUserId", "type", "read", "createdAt"],
        properties: {
          id: { bsonType: "string" },
          fromUserId: { bsonType: "string" },
          fromUsername: { bsonType: "string" },
          fromName: { bsonType: "string" },
          toUserId: { bsonType: "string" },
          gameId: { bsonType: "string" },
          gameName: { bsonType: "string" },
          gameCode: { bsonType: "string" },
          type: { bsonType: "string" },
          title: { bsonType: "string" },
          message: { bsonType: "string" },
          data: { bsonType: "object" },
          read: { bsonType: "bool" },
          sentAt: { bsonType: "string" },
          createdAt: { bsonType: "string" },
        },
      }
    },
    user_devices: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "userId", "token", "deviceType", "isActive"],
        properties: {
          id: { bsonType: "string" },
          userId: { bsonType: "string" },
          token: { bsonType: "string" },
          deviceType: { bsonType: "string" },
          isActive: { bsonType: "bool" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    classes: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "name", "code", "status"],
        properties: {
          id: { bsonType: "string" },
          name: { bsonType: "string" },
          code: { bsonType: "string" },
          schoolYear: { bsonType: "string" },
          status: { enum: ["ACTIVE", "INACTIVE"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    teacher_classes: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "teacherId", "classId"],
        properties: {
          id: { bsonType: "string" },
          teacherId: { bsonType: "string" },
          classId: { bsonType: "string" },
          createdAt: { bsonType: "string" },
        },
      }
    },
    // Chia nhóm + chỗ ngồi theo lớp thật (Công cụ lớp học → học sinh xem).
    class_organizations: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "classId", "groups", "seating", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          classId: { bsonType: "string" },
          groups: { bsonType: "object" },
          seating: { bsonType: "object" },
          updatedBy: { bsonType: ["string", "null"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    assignments: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "teacherId", "title", "classId", "code", "status"],
        properties: {
          id: { bsonType: "string" },
          teacherId: { bsonType: "string" },
          templateId: { bsonType: "string" },
          questionIds: { bsonType: "array" },
          title: { bsonType: "string" },
          description: { bsonType: "string" },
          classId: { bsonType: "string" },
          code: { bsonType: "string" },
          isExam: { bsonType: "bool" },
          examDuration: { bsonType: "int" },
          deadline: { bsonType: "string" },
          maxAttempts: { bsonType: ["int", "null"] },
          // Bài đích danh của Gói can thiệp 1 chạm (Đợt 2) — tuỳ chọn, bài
          // thường không có: chỉ giao cho các học sinh trong danh sách.
          targetStudentIds: { bsonType: "array" },
          source: { bsonType: "string" },
          topicKey: { bsonType: "string" },
          status: { enum: ["ACTIVE", "CLOSED"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // Sự kiện & thử thách theo mùa (Đợt 3 capnhattinhnang.md) — admin tạo
    // chiến dịch giới hạn thời gian KHÔNG cần sửa code. `quests` là mảng cột
    // mốc tự chứa (loại nhiệm vụ đo được từ results thật + phần thưởng);
    // `finalLeaderboard` là snapshot bảng xếp hạng lúc tổng kết (rỗng/chưa
    // có cho tới khi finalizedAt được đặt).
    events: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "name", "startsAt", "endsAt", "scope", "quests", "enabled", "createdBy", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          name: { bsonType: "string" },
          description: { bsonType: "string" },
          startsAt: { bsonType: "string" },
          endsAt: { bsonType: "string" },
          scope: { bsonType: "object" },
          quests: { bsonType: "array" },
          enabled: { bsonType: "bool" },
          finalizedAt: { bsonType: ["string", "null"] },
          finalLeaderboard: { bsonType: "array" },
          createdBy: { bsonType: "string" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // Sổ đã trao thưởng sự kiện — một bản ghi cho mỗi (sự kiện, cột mốc,
    // học sinh); unique index ở indexDefs chống trao trùng kể cả khi hai
    // đường trao (đọc tiến độ / tổng kết) chạy gần như đồng thời.
    event_rewards: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "eventId", "questId", "userId", "kind", "grantedAt"],
        properties: {
          id: { bsonType: "string" },
          eventId: { bsonType: "string" },
          questId: { bsonType: "string" },
          userId: { bsonType: "string" },
          kind: { enum: ["badge", "seed"] },
          refId: { bsonType: "string" },
          grantedAt: { bsonType: "string" },
        },
      }
    },
    // Phân quyền (refactor Role & Permission): 3 thành phần tách riêng —
    // `roles` (vai trò), `permissions` (catalog phẳng, id số), và
    // `role_permissions` (bản ghi gán quyền cho từng vai trò; cặp
    // (role_id, permission_id) unique ở indexDefs). role_id ở đây là `id`
    // (chuỗi) của document vai trò; permission_id là id số của catalog.
    roles: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "key"],
        properties: {
          id: { bsonType: "string" },
          key: { bsonType: "string" },
          label: { bsonType: "string" },
          name_en: { bsonType: "string" },
          description: { bsonType: "string" },
          isBuiltIn: { bsonType: "bool" },
          dashboardAccess: { bsonType: "bool" },
          matrix: { bsonType: "object" },
          extraPermissions: { bsonType: "array" },
          seq: { bsonType: ["int", "double", "long"] },
          rpMigrated: { bsonType: "bool" },
          rpSeedVersion: { bsonType: ["int", "double", "long"] },
          seedVersion: { bsonType: ["int", "double", "long"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    permissions: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "slug"],
        properties: {
          id: { bsonType: ["int", "double", "long"] },
          slug: { bsonType: "string" },
          name_vi: { bsonType: "string" },
          name_en: { bsonType: "string" },
          module: { bsonType: "string" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    role_permissions: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "role_id", "permission_id"],
        properties: {
          id: { bsonType: "string" },
          role_id: { bsonType: "string" },
          permission_id: { bsonType: ["int", "double", "long"] },
          role_key: { bsonType: "string" },
          permission_slug: { bsonType: "string" },
          createdAt: { bsonType: "string" },
        },
      }
    },
    submissions: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "assignmentId", "studentId", "status"],
        properties: {
          id: { bsonType: "string" },
          assignmentId: { bsonType: "string" },
          studentId: { bsonType: "string" },
          startedAt: { bsonType: "string" },
          submittedAt: { bsonType: "string" },
          status: { enum: ["IN_PROGRESS", "SUBMITTED"] },
          score: { bsonType: "double" },
          correctCount: { bsonType: "int" },
          wrongCount: { bsonType: "int" },
          totalQuestions: { bsonType: "int" },
          answers: { bsonType: "array" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    gardens: {
      $jsonSchema: {
        bsonType: "object",
        required: ["userId", "slots"],
        properties: {
          userId: { bsonType: "string" },
          slots: { bsonType: "array" },
          inventory: { bsonType: "object" },
          // Kho hạt giống được TẶNG (thưởng sự kiện theo mùa, Đợt 3):
          // map plantTypeId -> số hạt. Trồng cây tiêu hạt ở đây trước khi
          // trừ xu (xem plantTree trong gardenService). Doc cũ không có
          // field này vẫn hợp lệ.
          seeds: { bsonType: "object" },
          createdAt: { bsonType: "string" },
        },
      }
    },
    plantTypes: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "name"],
        properties: {
          id: { bsonType: "string" },
          name: { bsonType: "string" },
          icon: { bsonType: "string" },
          stages: { bsonType: "int" },
          growthTime: { bsonType: "int" },
          harvestCoin: { bsonType: "int" },
          seedPrice: { bsonType: "int" },
          rarity: { bsonType: "string" },
          palette: { bsonType: "object" },
        },
      }
    },
    reminders: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "userId", "title", "remindAt", "triggered", "createdAt"],
        properties: {
          id: { bsonType: "string" },
          userId: { bsonType: "string" },
          title: { bsonType: "string" },
          message: { bsonType: "string" },
          remindAt: { bsonType: "string" },
          repeat: { bsonType: "string" },
          type: { bsonType: "string" },
          relatedId: { bsonType: "string" },
          vibrate: { bsonType: "bool" },
          sound: { bsonType: "bool" },
          isActive: { bsonType: "bool" },
          vibratePattern: { bsonType: "string" },
          triggered: { bsonType: "bool" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },

    /**
     * userPets — thú cưng của học sinh (1 doc / user).
     * Diện mạo (species/color/outfits) được petService kiểm tra theo petCatalog
     * trước khi ghi; validator ở đây chỉ chống trường sai kiểu.
     */
    userPets: {
      $jsonSchema: {
        bsonType: "object",
        required: ["userId", "species", "name", "color", "outfits", "level", "exp"],
        properties: {
          userId: { bsonType: "string" },
          species: { bsonType: "string" },
          name: { bsonType: "string" },
          color: { bsonType: "string" },
          outfits: { bsonType: "object" },
          level: { bsonType: "int", minimum: 1 },
          exp: { bsonType: "int", minimum: 0 },
          expNeeded: { bsonType: "int", minimum: 1 },
          mood: { bsonType: "string" },
          bonded: { bsonType: "int", minimum: 0, maximum: 100 },
          totalCorrect: { bsonType: "int" },
          totalWrong: { bsonType: "int" },
          updatedAt: { bsonType: "string" },
          createdAt: { bsonType: "string" },
        },
      }
    },

    /**
     * petCatalog — danh mục thú cưng (loài / màu / trang phục).
     * Admin sửa trực tiếp trên web; collection rỗng thì petCatalog.js tự seed
     * từ petCatalogSeed.js. KHÔNG lưu SVG ở đây — hình vẽ nằm ở frontend.
     */
    petCatalog: {
      $jsonSchema: {
        bsonType: "object",
        required: ["kind", "id", "name", "minLevel"],
        properties: {
          kind: { enum: ["species", "color", "outfit"] },
          id: { bsonType: "string" },
          name: { bsonType: "string" },
          minLevel: { bsonType: "int", minimum: 1 },
          order: { bsonType: "int" },
          // species
          emoji: { bsonType: "string" },
          shape: { bsonType: "string" },
          art: { bsonType: ["string", "null"] },
          desc: { bsonType: "string" },
          trait: { bsonType: "string" },
          likes: { bsonType: "array" },
          defaultColor: { bsonType: ["string", "null"] },
          // color
          body: { bsonType: "string" },
          accent: { bsonType: "string" },
          // outfit
          slot: { bsonType: "string" },
          colors: { bsonType: "array" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },

    /**
     * user_badges — lịch sử mở huy hiệu.
     */
    /**
     * refresh_tokens — bản HASH của refresh token (cookie HttpOnly ở client).
     * Một document = một phiên đăng nhập. `familyId` nhóm các token xoay vòng
     * từ cùng một lần đăng nhập; dùng lại token `rotated` ⇒ xoá cả family.
     * `expiresAt` là Date để TTL index của Mongo tự xoá bản ghi hết hạn.
     */
    refresh_tokens: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "userId", "familyId", "tokenHash", "status", "expiresAt"],
        properties: {
          id: { bsonType: "string" },
          userId: { bsonType: "string" },
          familyId: { bsonType: "string" },
          tokenHash: { bsonType: "string" },
          status: { enum: ["active", "rotated"] },
          rotatedToId: { bsonType: ["string", "null"] },
          createdAt: { bsonType: "date" },
          updatedAt: { bsonType: "date" },
          expiresAt: { bsonType: "date" },
        },
      }
    },

    user_badges: {
      $jsonSchema: {
        bsonType: "object",
        required: ["userId", "badgeId", "earnedAt"],
        properties: {
          userId: { bsonType: "string" },
          badgeId: { bsonType: "string" },
          earnedAt: { bsonType: "string" },
          sessionId: { bsonType: "string" },
        },
      }
    },
    // Cấu hình JSON của game offline (không có document trong `games` nên
    // không dùng được games.config). Một document cho mỗi key.
    game_configs: {
      $jsonSchema: {
        bsonType: "object",
        required: ["key"],
        properties: {
          key: { bsonType: "string" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
          updatedBy: { bsonType: ["string", "null"] },
        },
      }
    },
    // Trang HTML tĩnh (vd trang chúc mừng sinh nhật) — một document cho mỗi slug.
    // htmlUrl/fileName: link file HTML trên storage (cùng cơ chế templates) —
    // Mongo không chứa HTML thô.
    pages: {
      $jsonSchema: {
        bsonType: "object",
        required: ["slug", "title", "status"],
        properties: {
          slug: { bsonType: "string" },
          title: { bsonType: "string" },
          htmlUrl: { bsonType: "string" },
          fileName: { bsonType: "string" },
          status: { enum: ["published", "draft", "inactive"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // Bài học EduPlay AI Studio: model trang/phần tử JSON (pages[] →
    // elements[] trên canvas logic 1280×720). Validate cấu trúc sâu nằm ở
    // lessonService (validator ở đây chỉ chống sai kiểu cấp document).
    // correctAnswer của phần tử question chỉ ở phía server — DTO học sinh
    // được lessonService lọc sạch trước khi trả ra.
    lessons: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "ownerId", "title", "status", "pages", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          ownerId: { bsonType: "string" },
          title: { bsonType: "string" },
          subject: { bsonType: "string" },
          grade: { bsonType: ["int", "double", "null"] },
          description: { bsonType: "string" },
          objectives: { bsonType: ["array", "string"] },
          schemaVersion: { bsonType: ["int", "double"] },
          assets: { bsonType: "array" },
          subjectId: { bsonType: ["string", "null"] },
          coverImage: { bsonType: "string" },
          seedKey: { bsonType: "string" },
          status: { enum: ["draft", "published"] },
          pages: { bsonType: "array" },
          publishedAt: { bsonType: ["string", "null"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // Tiến độ học bài của học sinh (AI Studio đợt 3): mỗi học sinh × bài
    // học một document. correctElementIds = id các phần tử question đã
    // trả lời ĐÚNG ít nhất một lần (chấm phía server qua /lessons/:id —
    // xem lessonService); attempts = tổng lượt kiểm tra. completedAt đặt
    // khi MỌI câu hỏi đã đúng (hoặc bài không có câu hỏi và học sinh xác
    // nhận hoàn thành ở trang cuối). KHÔNG gắn ví xu/sao ở đây.
    lessonProgress: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "userId", "lessonId", "correctElementIds", "attempts", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          userId: { bsonType: "string" },
          lessonId: { bsonType: "string" },
          correctElementIds: { bsonType: "array" },
          attempts: { bsonType: ["int", "double"] },
          completedAt: { bsonType: ["string", "null"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // Tài liệu giáo viên (Teacher Document Studio): giáo án/phiếu bài tập
    // (Word) và slide bài giảng (PowerPoint) soạn bằng HTML/CSS hoặc JSON.
    // `source` giữ NGUYÊN mã nguồn hiện tại theo `mode`; validate giá trị
    // docType/mode và trần kích thước source nằm ở documentService
    // (validator ở đây chỉ chống sai kiểu cấp document).
    documents: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "ownerId", "name", "docType", "mode", "source", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          ownerId: { bsonType: "string" },
          name: { bsonType: "string" },
          docType: { enum: ["word", "powerpoint"] },
          mode: { enum: ["html", "json"] },
          source: { bsonType: "string" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // Lịch sử HỎI AI (trang quản trị "Lịch sử hỏi AI"): mỗi document là MỘT
    // lượt hỏi–đáp qua POST /api/ai/chat trên đường trực tiếp (Groq/Ollama
    // Cloud), ghi bởi aiChatLogService.recordChatLog SAU khi đã có câu trả
    // lời. Danh tính (userId/role/grade/classId) lấy từ hồ sơ DB phía
    // Backend (aiChatContext.identity) — KHÔNG tin client. Đây là dữ liệu
    // tra cứu của admin: khi admin xóa user, lịch sử của user đó KHÔNG bị
    // xóa theo ở cleanupUserRelatedData (authService) — admin chủ động dọn
    // bằng DELETE /api/ai/chat-logs khi cần.
    ai_chat_logs: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "userId", "question", "answer", "kind", "createdAt"],
        properties: {
          id: { bsonType: "string" },
          userId: { bsonType: "string" },
          username: { bsonType: ["string", "null"] },
          role: { bsonType: ["string", "null"] },
          grade: { bsonType: ["int", "double", "null"] },
          classId: { bsonType: ["string", "null"] },
          question: { bsonType: "string" },
          answer: { bsonType: "string" },
          sources: { bsonType: "array" },
          conversationId: { bsonType: ["string", "null"] },
          kind: { enum: ["chat", "admin_query", "playground"] },
          queryType: { bsonType: ["string", "null"] },
          createdAt: { bsonType: "string" },
        },
      }
    },
    // Đính chính kiến thức (AI Studio Tab 2 — Knowledge Override): mỗi
    // document là một bản vá kiến thức do giáo viên/admin soạn để Gia sư
    // AI dùng THAY cho nội dung sai trong giáo trình. Truy xuất bằng khớp
    // TỪ KHOÁ với ưu tiên cao nhất (aiChatContext.searchCorrections) —
    // hệ thống không có embedding/Vector DB. subject/level để "" nghĩa
    // là áp dụng cho mọi môn/mọi cấp; active=false = tạm tắt, không dùng
    // khi truy xuất nhưng vẫn giữ trong danh sách quản lý.
    ai_corrections: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "subject", "level", "topic", "content", "createdBy", "active", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          subject: { bsonType: "string" },
          level: { bsonType: "string" },
          topic: { bsonType: "string" },
          content: { bsonType: "string" },
          createdBy: { bsonType: ["string", "null"] },
          active: { bsonType: "bool" },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // ai_usage_daily — bộ đếm mức dùng AI theo TỪNG MODEL × NGÀY UTC của
    // đường Groq (aiUsageService): requests = số lượt gọi model thành
    // công, tokens = tổng usage.total_tokens các lượt đó,
    // callsMissingUsage = số lượt provider không trả usage (vẫn đếm
    // request, token cộng 0). provider* là ảnh chụp header x-ratelimit-*
    // của lượt gọi gần nhất trong ngày (số request còn lại cấp tổ chức
    // do Groq tự tính). Một document duy nhất cho mỗi (model, day) —
    // index unique ở indexDefs bên dưới; ghi bằng upsert $inc.
    ai_usage_daily: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "model", "day", "requests", "tokens", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          model: { bsonType: "string" },
          day: { bsonType: "string" },
          requests: { bsonType: ["int", "double", "long"] },
          tokens: { bsonType: ["int", "double", "long"] },
          callsMissingUsage: { bsonType: ["int", "double", "long", "null"] },
          providerLimitRequests: { bsonType: ["int", "double", "null"] },
          providerRemainingRequests: { bsonType: ["int", "double", "null"] },
          providerLimitTokensMinute: { bsonType: ["int", "double", "null"] },
          providerRemainingTokensMinute: { bsonType: ["int", "double", "null"] },
          providerSnapshotAt: { bsonType: ["string", "null"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
    // imageOwners — sổ ánh xạ CHỦ SỞ HỮU của ảnh trên Cloudinary
    // (imageOwnerService): file ảnh thật nằm trên Cloudinary, collection
    // này chỉ ghi publicId → user đã upload (hoặc đã nhận qua nút Đồng bộ).
    // Ảnh KHÔNG có bản ghi ở đây = "chưa có chủ" — toàn bộ dữ liệu cũ từ
    // trước khi có cơ chế này; theo quy tắc Nguyên chốt 2026-11-14, ảnh vô
    // chủ CHỈ admin được thấy và TUYỆT ĐỐI không xoá ảnh vì thiếu bản ghi.
    imageOwners: {
      $jsonSchema: {
        bsonType: "object",
        required: ["id", "publicId", "ownerId", "source", "createdAt", "updatedAt"],
        properties: {
          id: { bsonType: "string" },
          publicId: { bsonType: "string" },
          ownerId: { bsonType: "string" },
          ownerUsername: { bsonType: ["string", "null"] },
          source: { enum: ["upload", "sync"] },
          createdAt: { bsonType: "string" },
          updatedAt: { bsonType: "string" },
        },
      }
    },
  };

  for (const name of Object.keys(collectionDefs)) {
    try {
      await database.createCollection(name);
      created.push(name);
    } catch (e) {
      if (e.code !== 48) throw e;
    }
  }

  // Drop stale indexes from old schema that conflict with new schema.
  // Old code had unique indexes on string 'id' fields. After migration
  // $unset removes 'id', all docs have id: null → unique index violation.
  const staleIndexes = [
    ["games", "id_1"],
    ["templates", "id_1"],
    ["templates", "slug_1"],
    ["submissions", "assignmentId_1_studentId_1"],
  ];
  for (const [col, idxName] of staleIndexes) {
    try {
      await database.collection(col).dropIndex(idxName);
    } catch (e) {
      // Index may not exist, ignore
    }
  }

  const indexDefs = [
    ["games", { code: 1 }, { unique: true }],
    ["games", { templateId: 1 }],
    ["games", { status: 1 }],
    ["games", { updatedAt: -1 }],
    // Version snapshot: mới nhất theo gameId, version tăng dần không trùng
    ["game_versions", { gameId: 1, version: -1 }, { unique: true }],
    ["userPets", { userId: 1 }, { unique: true }],
    ["petCatalog", { kind: 1, id: 1 }, { unique: true }],
    ["petCatalog", { kind: 1, order: 1 }],
    ["templates", { name: 1 }],
    ["pages", { slug: 1 }, { unique: true }],
    ["questions", { id: 1 }, { unique: true }],
    ["questions", { gameId: 1 }],
    ["questions", { gameId: 1, id: 1 }, { unique: true }],
    ["questions", { bankId: 1 }],
    ["question_banks", { id: 1 }, { unique: true }],
    ["question_banks", { subject: 1 }],
    ["question_banks", { category: 1 }],
    ["question_sets", { id: 1 }, { unique: true }],
    ["question_sets", { subject: 1 }],
    ["question_sets", { grade: 1 }],
    ["question_sets", { ownerId: 1 }],
    ["players", { name: 1 }],
    ["results", { id: 1 }, { unique: true }],
    ["results", { gameId: 1 }],
    ["results", { gameId: 1, score: -1 }],
    // Ván chơi đã chốt (có userId) — dùng cho idempotency theo playId
    ["results", { userId: 1, playId: 1 }],
    // Dedupe sync kết quả offline theo playId (attemptId)
    ["results", { playId: 1 }, { sparse: true }],
    ["results", { userId: 1, gameId: 1, createdAt: -1 }],
    ["users", { id: 1 }, { unique: true }],
    ["users", { username: 1 }, { unique: true }],
    ["users", { studentCode: 1 }, { unique: true, partialFilterExpression: { studentCode: { $type: "string" } } }],
    ["users", { name: 1 }],
    ["users", { classId: 1, role: 1 }],
    // Tiến độ game: đọc ở /auth/me, /api/home, hồ sơ — thiếu index là quét toàn collection.
    ["userGameProgress", { userId: 1, gameId: 1 }],
    ["userGameProgress", { userId: 1, lastPlayedAt: -1 }],
    ["messages", { conversationId: 1, createdAt: -1, id: -1 }],
    ["messages", { clientMessageId: 1 }, { unique: true, sparse: true }],
    ["chatReadStates", { conversationId: 1, playerId: 1 }, { unique: true }],
    ["conversations", { id: 1 }, { unique: true }],
    ["conversations", { type: 1 }],
    ["conversations", { gameId: 1 }],
    ["conversationMembers", { conversationId: 1, userId: 1 }, { unique: true }],
    ["conversationMembers", { userId: 1 }],
    ["dailyTaskProgress", { userId: 1, date: 1 }, { unique: true }],
    // Task system v2 indexes
    ["tasks", { code: 1 }, { unique: true }],
    ["tasks", { type: 1 }],
    ["tasks", { isActive: 1 }],
    ["tasks", { scope: 1 }],
    ["tasks", { gameId: 1 }],
    ["user_task_progress", { userId: 1, taskId: 1, periodKey: 1 }, { unique: true }],
    ["user_task_progress", { userId: 1 }],
    ["user_task_progress", { periodKey: 1 }],
    ["task_events", { eventId: 1 }, { unique: true }],
    ["task_events", { userId: 1 }],
    // Notification system indexes
    ["notifications", { id: 1 }, { unique: true }],
    ["notifications", { toUserId: 1, read: 1 }],
    ["notifications", { toUserId: 1, createdAt: -1 }],
    // User device indexes
    ["user_devices", { id: 1 }, { unique: true }],
    ["user_devices", { userId: 1 }],
    ["user_devices", { token: 1 }, { unique: true }],
    ["user_devices", { userId: 1, isActive: 1 }],
    // Class system indexes
    ["classes", { id: 1 }, { unique: true }],
    ["classes", { code: 1 }, { unique: true }],
    ["classes", { status: 1 }],
    ["teacher_classes", { id: 1 }, { unique: true }],
    ["teacher_classes", { teacherId: 1 }],
    ["teacher_classes", { classId: 1 }],
    ["teacher_classes", { teacherId: 1, classId: 1 }, { unique: true }],
    ["class_organizations", { id: 1 }, { unique: true }],
    ["class_organizations", { classId: 1 }, { unique: true }],
    // Mục 9: mã QR có hạn — tra theo hash, liệt kê theo lớp/học sinh.
    ["class_access_codes", { id: 1 }, { unique: true }],
    ["class_access_codes", { codeHash: 1 }, { unique: true }],
    ["class_access_codes", { classId: 1, createdAt: -1 }],
    ["class_access_codes", { studentId: 1, createdAt: -1 }],
    ["portfolio_entries", { studentId: 1, createdAt: -1 }],
    ["portfolio_comments", { studentId: 1, createdAt: -1 }],
    ["portfolio_state", { studentId: 1 }, { unique: true }],
    ["learning_path_profiles", { studentId: 1 }, { unique: true }],
    ["learning_path_attempts", { studentId: 1, createdAt: -1 }],
    // Assignment system indexes
    ["assignments", { id: 1 }, { unique: true }],
    ["assignments", { code: 1 }, { unique: true }],
    ["assignments", { classId: 1 }],
    ["assignments", { teacherId: 1 }],
    ["assignments", { templateId: 1 }],
    ["assignments", { status: 1 }],
    ["assignments", { deadline: 1 }],
    // Submission system indexes
    ["submissions", { id: 1 }, { unique: true }],
    ["submissions", { assignmentId: 1, studentId: 1 }],
    ["submissions", { assignmentId: 1, studentId: 1, attemptNumber: -1 }],
    ["submissions", { studentId: 1 }],
    ["submissions", { assignmentId: 1 }],
    // Garden system indexes
    ["gardens", { userId: 1 }, { unique: true }],
    // Reminder system indexes
    ["reminders", { id: 1 }, { unique: true }],
    ["reminders", { userId: 1 }],
    ["reminders", { userId: 1, remindAt: 1 }],
    ["reminders", { remindAt: 1, triggered: 1 }],

    // refresh_tokens — tra theo hash đúng những gì server đã lưu, không cần解密 JWT
    ["refresh_tokens", { tokenHash: 1 }, { unique: true }],
    ["refresh_tokens", { userId: 1, status: 1 }],
    ["refresh_tokens", { familyId: 1 }],
    // TTL: Mongo tự xoá khi expiresAt tới hạn (cần field kiểu Date)
    ["refresh_tokens", { expiresAt: 1 }, { expireAfterSeconds: 0 }],

    // user_badges — unique per (userId, badgeId) để không trùng
    ["user_badges", { userId: 1, badgeId: 1 }, { unique: true }],
    ["user_badges", { userId: 1 }],
    ["user_badges", { badgeId: 1 }],
    ["user_badges", { earnedAt: -1 }],

    // game_configs — một document cho mỗi key cấu hình
    ["game_configs", { key: 1 }, { unique: true }],

    // attendance — một bản ghi chấm công cho mỗi (user, ngày); tra theo tháng
    ["attendance", { userId: 1, date: 1 }, { unique: true }],
    ["attendance", { date: -1 }],

    // admin_logs — nhật ký thao tác quản trị (trang Cài đặt). Đọc mới→cũ theo thời gian.
    // TTL 180 ngày: Mongo tự dọn bản ghi cũ, bảng không phình mãi mãi.
    ["admin_logs", { at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 }],
    ["admin_logs", { action: 1, at: -1 }],
    ["admin_logs", { actorName: 1, at: -1 }],
    ["admin_logs", { result: 1, at: -1 }],

    // system_config — kho cấu hình chung, đúng 1 document key="global"
    ["system_config", { key: 1 }, { unique: true }],

    // automation_deliveries — một bản ghi cho mỗi dedupeKey (kind+bài+em+
    // người nhận / tuần+người nhận): unique là chốt chống gửi trùng khi
    // scheduler quét lặp, restart, hoặc nhiều tiến trình cùng chạy;
    // lastSentAt là mốc tính cooldown. automation_runs — lịch sử lượt
    // chạy, admin đọc mới nhất trước, lọc theo kind.
    ["automation_deliveries", { dedupeKey: 1 }, { unique: true }],
    ["automation_deliveries", { recipientId: 1, lastSentAt: -1 }],
    ["automation_runs", { startedAt: -1 }],
    ["automation_runs", { kind: 1, startedAt: -1 }],

    // system_metrics — mẫu giám sát hệ thống (độ trễ API/DB, bộ nhớ, lỗi).
    // Đọc lịch sử mới→cũ; TTL 30 ngày dự phòng (tỉa chính theo
    // monitoring.retentionDays trong monitoringService).
    ["system_metrics", { at: -1 }],
    ["system_metrics", { at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }],

    // system_alerts — cảnh báo vượt ngưỡng. Unique partial index chốt mỗi
    // chỉ số chỉ có một cảnh báo đang mở (chống spam trùng); cảnh báo đã
    // đóng tự hết hạn sau 90 ngày, cảnh báo đang mở không bị TTL đụng.
    ["system_alerts", { state: 1, metric: 1 }],
    ["system_alerts", { startedAt: -1 }],
    ["system_alerts", { metric: 1 }, { unique: true, partialFilterExpression: { state: "open" } }],
    ["system_alerts", { resolvedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }],

    // userBlocks — chặn người dùng một chiều (an toàn cho bé): một bản ghi
    // cho mỗi cặp (người chặn, người bị chặn); tra cả hai chiều khi nhắn
    // tin/kết bạn nên index theo từng phía.
    ["userBlocks", { blockerId: 1, blockedId: 1 }, { unique: true }],
    ["userBlocks", { blockerId: 1 }],
    ["userBlocks", { blockedId: 1 }],

    // reports — báo cáo người dùng từ chat: admin lọc theo trạng thái, mới trước.
    ["reports", { id: 1 }, { unique: true }],
    ["reports", { status: 1, createdAt: -1 }],
    ["reports", { reportedId: 1 }],

    // lessons (AI Studio) — tra theo chủ sở hữu (danh sách của giáo viên)
    // và theo trạng thái xuất bản (danh sách phía học sinh).
    ["lessons", { id: 1 }, { unique: true }],
    ["lessons", { ownerId: 1, updatedAt: -1 }],
    ["lessons", { status: 1, publishedAt: -1 }],

    // documents (Teacher Document Studio) — tra theo chủ sở hữu, mới nhất trước.
    ["documents", { id: 1 }, { unique: true }],
    ["documents", { ownerId: 1, updatedAt: -1 }],

    // lessonProgress (AI Studio đợt 3) — một học sinh × một bài học chỉ
    // một bản ghi tiến độ; tra cứu theo học sinh để khôi phục trạng thái.
    ["lessonProgress", { userId: 1, lessonId: 1 }, { unique: true }],
    ["lessonProgress", { userId: 1, updatedAt: -1 }],

    // ai_chat_logs — trang "Lịch sử hỏi AI" đọc mới nhất trước, lọc theo
    // người hỏi; chỉ số tổng quan toàn cục theo thời gian.
    ["ai_chat_logs", { userId: 1, createdAt: -1 }],
    ["ai_chat_logs", { createdAt: -1 }],

    // ai_corrections — danh sách quản lý đọc mới nhất trước; truy xuất
    // khi chat lọc theo active.
    ["ai_corrections", { id: 1 }, { unique: true }],
    ["ai_corrections", { active: 1, createdAt: -1 }],

    // ai_usage_daily — một document cho mỗi (model, ngày UTC); upsert
    // $inc của aiUsageService dựa vào index unique này để không nhân đôi.
    ["ai_usage_daily", { model: 1, day: 1 }, { unique: true }],

    // imageOwners — một ảnh (publicId) chỉ có tối đa một chủ; tra cứu
    // danh sách ảnh lọc hàng loạt theo publicId và theo chủ.
    ["imageOwners", { publicId: 1 }, { unique: true }],
    ["imageOwners", { ownerId: 1 }],

    // events (Đợt 3) — danh sách admin đọc mới nhất trước; processor tổng
    // kết quét theo (enabled, endsAt).
    ["events", { id: 1 }, { unique: true }],
    ["events", { createdAt: -1 }],
    ["events", { enabled: 1, endsAt: 1 }],

    // Phân quyền — catalog tra theo slug/id số; role_permissions unique
    // theo cặp (role_id, permission_id) để gán trùng không nhân đôi.
    ["roles", { key: 1 }, { unique: true }],
    ["roles", { id: 1 }, { unique: true }],
    ["permissions", { slug: 1 }, { unique: true }],
    ["permissions", { id: 1 }, { unique: true }],
    ["role_permissions", { role_id: 1, permission_id: 1 }, { unique: true }],
    ["role_permissions", { role_id: 1 }],
    ["role_permissions", { permission_id: 1 }],

    // event_rewards — unique (eventId, questId, userId) là chốt chống trao
    // trùng; tra theo học sinh để dựng trạng thái "đã mở khoá".
    ["event_rewards", { eventId: 1, questId: 1, userId: 1 }, { unique: true }],
    ["event_rewards", { eventId: 1, userId: 1 }],
    ["event_rewards", { userId: 1 }],
  ];

  const createdIndexes = [];
  for (const [col, keys, opts = {}] of indexDefs) {
    try {
      await database.collection(col).createIndex(keys, opts);
      createdIndexes.push(`${col}:${JSON.stringify(keys)}`);
    } catch (e) {
      console.error(`[db] Lỗi tạo index ${col}:`, e.message);
    }
  }

  // Clear any existing validators from PREVIOUS deployments BEFORE migrations
  const allCollections = Object.keys(collectionDefs);
  for (const name of allCollections) {
    try {
      await database.command({ collMod: name, validator: {} });
    } catch (e) {
      // Collection may not exist yet, ignore
    }
  }

  // Không seed mock/sample data từ file JSON. Dữ liệu thật do người dùng/API tạo.

  // Seed nếu collection rỗng
  // (đã tắt seed mock data)

  // Games seed — resolve templateId from template slug
  // (đã tắt seed mock data)

  // Questions seed — resolve gameCode → gameId (ObjectId)
  // (đã tắt seed mock data)

  // Question banks seed
  // (đã tắt seed mock data)

  // ── Task system v2: seed default tasks if empty ──
  const tasksColl = database.collection("tasks");
  const tasksCount = await tasksColl.countDocuments();
  if (tasksCount === 0) {
    const now = new Date().toISOString();
    // Bộ mẫu dùng chung với endpoint admin nạp mẫu — xem services/taskDefaults.js.
    const defaultTasks = buildDefaultTasks(now);
    await tasksColl.insertMany(defaultTasks, { ordered: false });
    seeded.push(`tasks (${defaultTasks.length})`);
  }

  // 4 game coop học sinh + phụ huynh: upsert template + game nếu chưa có
  // (idempotent — xem services/coopGameSeed.js).
  const coopCreated = await ensureCoopGames(database).catch((e) => {
    console.error("[db] Seed game coop lỗi:", e.message);
    return 0;
  });
  if (coopCreated > 0) seeded.push(`coop games (${coopCreated})`);

  // 10 game học tập solo: upsert template + game nếu chưa có
  // (idempotent — xem services/learningGameSeed.js).
  const learningCreated = await ensureLearningGames(database).catch((e) => {
    console.error("[db] Seed game học tập lỗi:", e.message);
    return 0;
  });
  if (learningCreated > 0) seeded.push(`learning games (${learningCreated})`);

  // 27 bài học Toán/Tiếng Việt/Tiếng Anh lớp 1–3: tự seed ĐÚNG MỘT LẦN
  // theo cờ seed_flags (Nguyên chốt 16/12/2026); nạp lại bằng nút
  // "Seed bài học từ seed.js" ở trang Tạo bài học (services/lessonSeed.js).
  const lessonsCreated = await ensureCoreLessons(database).catch((e) => {
    console.error("[db] Seed bài học lớp 1–3 lỗi:", e.message);
    return 0;
  });
  if (lessonsCreated > 0) seeded.push(`core lessons (${lessonsCreated})`);

  // 3 mùa sự kiện mẫu (1 đang diễn ra + 2 sắp tới) seed đúng một lần
  // theo cờ seed_flags, có seedKey để admin xoá sau (29/12/2026).
  const seasonalCreated = await ensureSeasonalEvents(database).catch((e) => {
    console.error("[db] Seed sự kiện theo mùa lỗi:", e.message);
    return 0;
  });
  if (seasonalCreated > 0) seeded.push(`seasonal events (${seasonalCreated})`);

  // Ngân hàng câu hỏi lớp 1–5 (20 câu/môn/lớp) seed đúng một lần,
  // chống trùng seedKey/chữ ký (29/12/2026).
  const questionBankCreated = await ensureQuestionBankSeed(database).catch((e) => {
    console.error("[db] Seed ngân hàng câu hỏi lỗi:", e.message);
    return 0;
  });
  if (questionBankCreated > 0) seeded.push(`question bank (${questionBankCreated})`);

  // Migrate existing games: add templateId from slug, rename title→name
  await migrateGames(database);

  // Migrate existing templates: add new fields, remove old
  await migrateTemplates(database);

  // Sửa 2 game bị gắn nhầm template ("Khám Phá Vũ Trụ" mở TÌM SỐ,
  // "Rung Chuông Vàng" mở Bé Chọn Đúng) — chạy SAU migrateGames để
  // field `template` cũ không gắn lại template sai (idempotent, xem
  // services/gameTemplateFixSeed.js).
  const templateFixed = await fixMismatchedGameTemplates(database).catch((e) => {
    console.error("[db] Sửa game gắn nhầm template lỗi:", e.message);
    return 0;
  });
  if (templateFixed > 0) seeded.push(`game template fixes (${templateFixed})`);

  // (đã tắt seed mock data: categories/players/results/users/subjects)

  console.log(`[db] Heavy init hoàn tất: ${created.length} collections, ${seeded.length} seed groups.`);
}

async function migrateGames(database) {
  const gamesColl = database.collection("games");
  const templatesColl = database.collection("templates");

  // Build slug→_id map from templates
  const allTemplates = await templatesColl.find({}).toArray();
  const slugToId = {};
  for (const t of allTemplates) {
    if (t.slug) slugToId[t.slug] = t._id;
    if (t.id) slugToId[t.id] = t._id;
  }

  // Games with string 'template' field but no templateId → migrate
  const gamesToMigrate = await gamesColl.find({
    $or: [
      { templateId: { $exists: false } },
      { templateId: null },
      { template: { $exists: true } },
    ]
  }).toArray();

  for (const g of gamesToMigrate) {
    const update = {};
    if (!g.templateId && g.template && slugToId[g.template]) {
      update.templateId = slugToId[g.template];
    }
    if (g.title && !g.name) {
      update.name = g.title;
    }
    if (!g.name) update.name = "Game";
    if (!g.description) update.description = "";
    if (!g.type) update.type = "play-to-learn";
    if (Object.keys(update).length > 0) {
      await gamesColl.updateOne({ _id: g._id }, { $set: update });
    }
  }

  // Remove old fields from games
  await gamesColl.updateMany({}, {
    $unset: { id: "", slug: "", title: "", template: "", theme: "", htmlTemplate: "" }
  });
}

async function migrateTemplates(database) {
  const templatesColl = database.collection("templates");

  // Add new fields to templates that don't have them
  const now = new Date().toISOString();
  await templatesColl.updateMany(
    { type: { $exists: false } },
    { $set: { type: "play-to-learn", htmlUrl: "", thumbnail: "", version: 1, status: "draft", createdAt: now, updatedAt: now } }
  );

  // Remove old fields. thumbnail là field MỚI (ảnh trên Supabase) → KHÔNG xóa.
  // icon đã thay bằng thumbnail → gỡ khỏi mọi bản ghi.
  await templatesColl.updateMany({}, {
    $unset: { id: "", slug: "", categoryLabel: "", icon: "" }
  });

  // htmlTemplate → htmlUrl (đổi tên, không mất dữ liệu):
  //   - bản ghi chưa có htmlUrl: chuyển nguyên giá trị (kể cả HTML thô —
  //     migrateTemplatesToSupabase chạy sau sẽ upload và thay bằng URL).
  //   - bản ghi đã có htmlUrl: htmlTemplate chỉ còn liên kết cũ/HTML thừa → gỡ.
  await templatesColl.updateMany(
    { htmlTemplate: { $exists: true }, htmlUrl: { $exists: false } },
    [{ $set: { htmlUrl: "$htmlTemplate" } }, { $unset: "htmlTemplate" }]
  );
  await templatesColl.updateMany(
    { htmlTemplate: { $exists: true }, htmlUrl: { $exists: true } },
    { $unset: { htmlTemplate: "" } }
  );
}

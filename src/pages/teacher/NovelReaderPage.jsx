// pages/teacher/NovelReaderPage.jsx
//
// Module Đọc Truyện & Sách Nói AI (chỉ admin): nhập truyện từ web ngoài
// qua API server (chống SSRF), đọc ngay tại trang với cỡ chữ/nền tuỳ chỉnh,
// nghe bằng giọng máy trực tiếp hoặc file MP3 do AI tạo (Edge TTS / Google
// dự phòng), tự chuyển trang/chương, lưu tiến độ đọc, thư viện audio tải
// MP3/ZIP về nghe offline trên iPhone.

import { useCallback, useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { ConfirmModal, Loader } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { novelApi } from "../../services/novelApi.js";
import { speakVi, stopSpeak, speechSupported } from "../../lib/speech.js";
import { formatDateTimeVN } from "../../lib/formatVi.js";

const TABS = [
  { id: "library", label: "Thư viện truyện" },
  { id: "sources", label: "Nguồn truyện" },
  { id: "studio", label: "AI Audio Studio" },
  { id: "audio", label: "Thư viện audio" },
  { id: "history", label: "Lịch sử đọc" },
  { id: "settings", label: "Cài đặt" },
];

const READER_THEMES = {
  light: "bg-white text-slate-800",
  sepia: "bg-[#F7F0DC] text-[#433422]",
  dark: "bg-[#171A21] text-[#D7DCE5]",
};

function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function fmtSize(bytes) {
  const b = Number(bytes) || 0;
  if (b >= 1048576) return `${(b / 1048576).toFixed(1)} MB`;
  if (b >= 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${b} B`;
}
function fmtDate(d) {
  try { return formatDateTimeVN(d); } catch { return ""; }
}
function slug(s) {
  return String(s || "truyen").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "truyen";
}

const inputCls = "w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm outline-none focus:border-blue-400";
const btnCls = "rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";
const ghostCls = "rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50";

// ---------------------------------------------------------------- Reader
function ReaderView({ novel, startChapterId, startPage, settings, showToast, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fontSize, setFontSize] = useState(19);
  const [theme, setTheme] = useState("sepia");
  const [listen, setListen] = useState("idle"); // idle|live|mp3|paused-live|paused-mp3|moving
  const [chapterAudio, setChapterAudio] = useState(null);
  const [speed, setSpeed] = useState(1);
  const [sleepMin, setSleepMin] = useState(0);
  const audioRef = useRef(null);
  const sessionRef = useRef(0);
  const autoRef = useRef(false);
  const sleepTimerRef = useRef(null);
  const dataRef = useRef(null);
  dataRef.current = data;

  const saveProgress = useCallback((d, audioPos = 0) => {
    if (!d) return;
    novelApi.saveProgress({
      novelId: novel.id, chapterId: d.chapterId, page: d.page,
      paragraphIndex: 0, audioPositionSec: Math.round(audioPos),
    }).catch(() => {});
  }, [novel.id]);

  const load = useCallback(async (chapterId, page = 1) => {
    setLoading(true);
    try {
      const res = await novelApi.chapterContent(chapterId, page);
      setData(res);
      saveProgress(res);
      const audios = await novelApi.listAudio(novel.id).catch(() => []);
      const match = (audios || []).find((a) => a.chapterId === chapterId && a.scope === "chapter")
        || (audios || []).find((a) => a.chapterId === chapterId && a.scope === "page" && a.page === page);
      setChapterAudio(match || null);
      return res;
    } catch (e) {
      showToast(e.message || "Không tải được nội dung chương.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [novel.id, saveProgress, showToast]);

  useEffect(() => { load(startChapterId, startPage || 1); }, [load, startChapterId, startPage]);

  const stopAll = useCallback(() => {
    sessionRef.current += 1;
    autoRef.current = false;
    stopSpeak();
    if (audioRef.current) { audioRef.current.pause(); }
    setListen("idle");
  }, []);

  useEffect(() => () => {
    stopAll();
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (dataRef.current) saveProgress(dataRef.current, audioRef.current?.currentTime || 0);
  }, [stopAll, saveProgress]);

  // Hẹn giờ tắt (sleep timer)
  useEffect(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (sleepMin > 0 && (listen === "live" || listen === "mp3")) {
      sleepTimerRef.current = setTimeout(() => { stopAll(); showToast("Đã dừng theo hẹn giờ ngủ."); }, sleepMin * 60000);
    }
  }, [sleepMin, listen, stopAll, showToast]);

  // Media Session: điều khiển từ màn hình khoá / tai nghe khi nghe MP3.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !data) return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: data.chapterTitle, artist: data.novelTitle, album: "EduPlay Sách Nói AI",
      });
      navigator.mediaSession.setActionHandler("play", () => audioRef.current?.play());
      navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
      navigator.mediaSession.setActionHandler("seekbackward", () => { if (audioRef.current) audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 15); });
      navigator.mediaSession.setActionHandler("seekforward", () => { if (audioRef.current) audioRef.current.currentTime += 15; });
    } catch { /* trình duyệt không hỗ trợ đầy đủ */ }
  }, [data]);

  const speakFrom = useCallback((paragraphs, idx, session) => {
    if (session !== sessionRef.current) return;
    if (idx >= paragraphs.length) {
      // Hết trang → tự sang trang/chương nếu đang ở chế độ tự đọc tiếp.
      const d = dataRef.current;
      if (autoRef.current && d) {
        if (d.page < d.totalPages) {
          setListen("moving");
          load(d.chapterId, d.page + 1).then((res) => {
            if (res && session === sessionRef.current) speakFrom(res.paragraphs, 0, session);
            else setListen("idle");
          });
          return;
        }
        if (settings?.autoNextChapter !== false && d.nextChapterId) {
          setListen("moving");
          load(d.nextChapterId, 1).then((res) => {
            if (res && session === sessionRef.current) speakFrom(res.paragraphs, 0, session);
            else setListen("idle");
          });
          return;
        }
      }
      setListen("idle");
      return;
    }
    speakVi(paragraphs[idx], { onEnd: () => speakFrom(paragraphs, idx + 1, session) });
  }, [load, settings]);

  const startLive = () => {
    if (!speechSupported()) { showToast("Trình duyệt này không có giọng đọc trực tiếp — hãy tạo file MP3 trong AI Audio Studio."); return; }
    if (!data) return;
    stopSpeak();
    if (audioRef.current) audioRef.current.pause();
    const session = ++sessionRef.current;
    autoRef.current = true;
    setListen("live");
    speakFrom(data.paragraphs, 0, session);
  };

  const startMp3 = () => {
    stopSpeak();
    sessionRef.current += 1;
    autoRef.current = true;
    setListen("mp3");
    requestAnimationFrame(() => { if (audioRef.current) { audioRef.current.playbackRate = speed; audioRef.current.play().catch(() => {}); } });
  };

  const onMp3Ended = () => {
    const d = dataRef.current;
    if (autoRef.current && settings?.autoNextChapter !== false && d?.nextChapterId) {
      setListen("moving");
      load(d.nextChapterId, 1).then((res) => {
        if (!res) { setListen("idle"); return; }
        novelApi.listAudio(novel.id).then((audios) => {
          const next = (audios || []).find((a) => a.chapterId === res.chapterId && a.scope === "chapter");
          if (next) { setChapterAudio(next); setListen("mp3"); requestAnimationFrame(() => audioRef.current?.play().catch(() => {})); }
          else setListen("idle");
        }).catch(() => setListen("idle"));
      });
    } else setListen("idle");
  };

  const generateForChapter = async (scope) => {
    if (!data) return;
    try {
      showToast("Đang tạo file MP3 — có thể mất vài phút với chương dài...");
      const out = await novelApi.generateAudio({
        chapterId: data.chapterId, scope, page: data.page,
        voiceId: settings?.voiceId, rate: settings?.rate, pitch: settings?.pitch, force: true,
      });
      const doc = Array.isArray(out) ? out[0] : out;
      if (doc?.url) { setChapterAudio(doc); showToast("Đã tạo xong file MP3 cho chương này."); }
    } catch (e) { showToast(e.message || "Tạo audio thất bại."); }
  };

  if (loading && !data) return <div className="p-10 flex justify-center"><Loader label="Đang tải nội dung truyện..." /></div>;
  if (!data) return (
    <div className="p-8 text-center">
      <p className="text-sm text-slate-500 mb-4">Không tải được nội dung.</p>
      <button className={ghostCls} onClick={onClose}>← Quay lại thư viện</button>
    </div>
  );

  const stateLabel = { idle: "Sẵn sàng", live: "Đang đọc bằng giọng máy", "paused-live": "Tạm dừng", mp3: "Đang nghe MP3", "paused-mp3": "Tạm dừng MP3", moving: "Đang chuyển trang/chương..." }[listen] || listen;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className={ghostCls} onClick={() => { stopAll(); onClose(); }}>← Thư viện</button>
        <div className="min-w-0">
          <h3 className="font-bold text-slate-800 truncate">{data.novelTitle}</h3>
          <p className="text-xs text-slate-500 truncate">{data.chapterTitle} · Trang {data.page}/{data.totalPages} · Trạng thái nghe: {stateLabel}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="text-xs text-slate-500">Cỡ chữ</label>
          <input type="range" min={15} max={28} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
          <select className="rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-sm" value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="light">Nền trắng</option>
            <option value="sepia">Nền vàng giấy</option>
            <option value="dark">Nền tối</option>
          </select>
        </div>
      </div>

      <div className={`rounded-2xl border border-[#E8EDF3] px-5 py-6 sm:px-10 ${READER_THEMES[theme]}`}>
        <h4 className="text-center font-bold mb-6" style={{ fontSize: fontSize + 3 }}>{data.chapterTitle}</h4>
        <div className="mx-auto max-w-3xl space-y-4 leading-relaxed" style={{ fontSize }}>
          {data.paragraphs.map((p, i) => <p key={i} className="text-justify">{p}</p>)}
        </div>
        <div className="mt-8 flex items-center justify-between">
          <button className={ghostCls} disabled={data.page <= 1} onClick={() => { stopAll(); load(data.chapterId, data.page - 1); }}>← Trang trước</button>
          <span className="text-xs opacity-60">Trang {data.page}/{data.totalPages}</span>
          <button className={ghostCls} disabled={data.page >= data.totalPages} onClick={() => { stopAll(); load(data.chapterId, data.page + 1); }}>Trang sau →</button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8EDF3] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {listen === "live" ? (
            <button className={btnCls} onClick={() => { window.speechSynthesis?.pause(); setListen("paused-live"); }}>⏸ Tạm dừng</button>
          ) : listen === "paused-live" ? (
            <button className={btnCls} onClick={() => { window.speechSynthesis?.resume(); setListen("live"); }}>▶ Đọc tiếp</button>
          ) : (
            <button className={btnCls} onClick={startLive}>🔊 Nghe đọc ngay (giọng máy)</button>
          )}
          {chapterAudio ? (
            <button className={ghostCls} onClick={startMp3}>🎧 Nghe MP3 của chương</button>
          ) : (
            <>
              <button className={ghostCls} onClick={() => generateForChapter("page")}>Tạo MP3 trang này</button>
              <button className={ghostCls} onClick={() => generateForChapter("chapter")}>Tạo MP3 cả chương</button>
            </>
          )}
          {(listen !== "idle") && <button className={ghostCls} onClick={stopAll}>⏹ Dừng</button>}
          <label className="text-xs text-slate-500 ml-2">Tốc độ MP3</label>
          <select className="rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-sm" value={speed} onChange={(e) => { const v = Number(e.target.value); setSpeed(v); if (audioRef.current) audioRef.current.playbackRate = v; }}>
            {[0.75, 1, 1.25, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
          </select>
          <label className="text-xs text-slate-500">Hẹn giờ tắt</label>
          <select className="rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-sm" value={sleepMin} onChange={(e) => setSleepMin(Number(e.target.value))}>
            <option value={0}>Không hẹn</option>
            <option value={15}>15 phút</option>
            <option value={30}>30 phút</option>
            <option value={60}>60 phút</option>
          </select>
        </div>
        {chapterAudio && (
          <audio ref={audioRef} controls className="w-full" src={chapterAudio.url}
            onPlay={() => setListen("mp3")} onPause={() => { if (listen === "mp3") setListen("paused-mp3"); }}
            onEnded={onMp3Ended}
            onTimeUpdate={() => { if (audioRef.current && Math.floor(audioRef.current.currentTime) % 15 === 0) saveProgress(dataRef.current, audioRef.current.currentTime); }} />
        )}
        <div className="flex items-center justify-between">
          <button className={ghostCls} disabled={!data.prevChapterId} onClick={() => { stopAll(); load(data.prevChapterId, 1); }}>⏮ Chương trước</button>
          <button className={ghostCls} disabled={!data.nextChapterId} onClick={() => { stopAll(); load(data.nextChapterId, 1); }}>Chương sau ⏭</button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Trang chính
export default function NovelReaderPage({ showToast }) {
  const [tab, setTab] = useState("library");
  const [settings, setSettings] = useState(null);
  const [novels, setNovels] = useState([]);
  const [detail, setDetail] = useState(null);
  const [reading, setReading] = useState(null); // { novel, chapterId, page }
  const [sources, setSources] = useState([]);
  const [audios, setAudios] = useState([]);
  const [progress, setProgress] = useState([]);
  const [busy, setBusy] = useState("");
  const { askConfirm, confirmProps } = useConfirm();

  // Nguồn + nhập truyện
  const [srcForm, setSrcForm] = useState({ name: "", baseUrl: "", note: "" });
  const [testUrl, setTestUrl] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [importUrl, setImportUrl] = useState("");
  const [importSourceId, setImportSourceId] = useState("");
  const [rangeUrl, setRangeUrl] = useState("");
  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(100);
  const [rangeJob, setRangeJob] = useState(null);
  const [genNote, setGenNote] = useState("");
  const genStopRef = useRef(false);

  // Studio
  const [studioNovelId, setStudioNovelId] = useState("");
  const [studioChapters, setStudioChapters] = useState([]);
  const [picked, setPicked] = useState({});
  const [voiceForm, setVoiceForm] = useState({ voiceId: "edge-hoaimy", rate: 1, pitch: 0 });
  const [generating, setGenerating] = useState(false);

  const loadNovels = useCallback(async () => {
    try { setNovels(await novelApi.listNovels() || []); } catch (e) { showToast(e.message); }
  }, [showToast]);
  const loadSources = useCallback(async () => {
    try { setSources(await novelApi.listSources() || []); } catch { /* im lặng */ }
  }, []);
  const loadAudios = useCallback(async () => {
    try { setAudios(await novelApi.listAudio() || []); } catch { /* im lặng */ }
  }, []);
  const loadProgress = useCallback(async () => {
    try { setProgress(await novelApi.listProgress() || []); } catch { /* im lặng */ }
  }, []);

  useEffect(() => {
    novelApi.getSettings().then((s) => {
      setSettings(s);
      if (s) setVoiceForm({ voiceId: s.voiceId || "edge-hoaimy", rate: s.rate ?? 1, pitch: s.pitch ?? 0 });
    }).catch(() => setSettings({}));
    loadNovels(); loadSources(); loadAudios(); loadProgress();
  }, [loadNovels, loadSources, loadAudios, loadProgress]);

  // Tham do tien do vong lap chuyen chuong o nen.
  useEffect(() => {
    if (!rangeJob || rangeJob.status !== "running") return;
    const t = setInterval(async () => {
      try {
        const job = await novelApi.getJob(rangeJob.id);
        if (!job) return;
        setRangeJob(job);
        if (job.status !== "running") {
          loadNovels();
          if (job.done > 0 && job.novelId) {
            // Dung y Nguyen: chuyen xong la QUA TAB AI AUDIO STUDIO voi
            // toan bo chuong cua truyen san sang de tao giong doc.
            try {
              const d = await novelApi.getNovel(job.novelId);
              setStudioNovelId(job.novelId);
              setStudioChapters(d?.chapters || []);
              const next = {};
              (d?.chapters || []).filter((c) => !c.hasAudio).slice(0, 200).forEach((c) => { next[c.id] = true; });
              setPicked(next);
              setTab("studio");
              showToast(`Đã chuyển ${job.done}/${job.total} chương — đã mở sẵn ở tab AI Audio Studio và tick chọn ${Object.keys(next).length} chương chưa có MP3. Bấm "Tạo MP3 cả chương đã chọn" để tạo giọng đọc.`);
            } catch {
              showToast(`Đã chuyển ${job.done}/${job.total} chương. Mở tab AI Audio Studio để tạo giọng đọc.`);
            }
          } else {
            showToast(job.status === "done"
              ? `Đã chuyển xong ${job.done}/${job.total} chương.`
              : `Vòng lặp đã dừng: ${job.note || `mới chuyển ${job.done}/${job.total} chương`}.`);
          }
        }
      } catch { /* bo qua 1 nhip tham do */ }
    }, 2000);
    return () => clearInterval(t);
  }, [rangeJob?.id, rangeJob?.status, loadNovels, showToast]);

  const startRange = async () => {
    if (!rangeUrl.trim()) { showToast("Hãy dán URL chương (có số ở cuối, vd .../chuong/1)."); return; }
    const from = Number(rangeFrom);
    const to = Number(rangeTo);
    if (!from || !to || to < from) { showToast("Khoảng chương chưa đúng: số Đến phải >= số Từ."); return; }
    if (to - from + 1 > 200) { showToast("Mỗi lượt chuyển tối đa 200 chương."); return; }
    setBusy("range");
    try {
      const out = await novelApi.importRange({ startUrl: rangeUrl.trim(), fromNumber: from, toNumber: to, sourceId: importSourceId || undefined });
      setRangeJob({ id: out.jobId, novelId: out.novelId, total: out.total, done: 0, failed: 0, status: "running", currentTitle: "" });
      showToast(`Đang chuyển chương ${from} → ${to} của "${out.title}" ở nền. Xong sẽ tự mở tab AI Audio Studio.`);
    } catch (e) { showToast(e.message || "Không bắt đầu được vòng lặp."); } finally { setBusy(""); }
  };

  const openNovel = async (id) => {
    setBusy("detail");
    try { setDetail(await novelApi.getNovel(id)); } catch (e) { showToast(e.message); } finally { setBusy(""); }
  };

  const doImport = async (urlOverride) => {
    const url = String(urlOverride ?? importUrl).trim();
    if (!url) { showToast("Hãy dán URL truyện (trang mục lục hoặc trang chương)."); return; }
    setBusy("import");
    try {
      const out = await novelApi.importNovel({ url, sourceId: importSourceId || undefined });
      showToast(`Đã nhập "${out.title}" — ${out.chaptersImported} chương.`);
      setImportUrl("");
      loadNovels();
    } catch (e) { showToast(e.message || "Nhập truyện thất bại."); } finally { setBusy(""); }
  };

  const doTest = async () => {
    if (!testUrl.trim()) { showToast("Hãy dán URL cần kiểm tra."); return; }
    setBusy("test"); setTestResult(null);
    try { setTestResult(await novelApi.testSource(testUrl.trim())); }
    catch (e) { showToast(e.message || "Kiểm tra thất bại."); } finally { setBusy(""); }
  };

  const openStudioChapters = async (novelId) => {
    setStudioNovelId(novelId);
    setPicked({});
    if (!novelId) { setStudioChapters([]); return; }
    try {
      const d = await novelApi.getNovel(novelId);
      setStudioChapters(d?.chapters || []);
    } catch (e) { showToast(e.message); }
  };

  const doPreview = async () => {
    setBusy("preview");
    try {
      const out = await novelApi.previewVoice({ text: "Xin chào, đây là giọng đọc thử của EduPlay. Chúc bạn nghe truyện vui vẻ.", ...voiceForm });
      const a = new Audio(out.dataUrl);
      a.play().catch(() => {});
      if (out.providerUsed) showToast(`Đang phát giọng thử (provider: ${out.providerUsed}).`);
    } catch (e) { showToast(e.message || "Nghe thử thất bại."); } finally { setBusy(""); }
  };

  const doGenerate = async (scope) => {
    const ids = Object.keys(picked).filter((k) => picked[k]);
    if (!ids.length) { showToast("Hãy tick chọn ít nhất 1 chương."); return; }
    if (ids.length > 200) { showToast("Mỗi lượt tạo tối đa 200 chương — hãy bỏ chọn bớt."); return; }
    setGenerating(true);
    genStopRef.current = false;
    let made = 0;
    let errRounds = 0;
    try {
      // Tao theo dot 5 chuong de tranh 1 request qua dai + thay tien do.
      for (let i = 0; i < ids.length; i += 5) {
        if (genStopRef.current) { showToast(`Đã dừng theo yêu cầu — mới tạo ${made} file audio.`); break; }
        const chunk = ids.slice(i, i + 5);
        setGenNote(`Đang tạo đợt ${Math.floor(i / 5) + 1}/${Math.ceil(ids.length / 5)} (${chunk.length} chương)...`);
        try {
          const out = await novelApi.generateAudio({ chapterIds: chunk, scope, page: 1, ...voiceForm });
          made += Array.isArray(out) ? out.length : 1;
        } catch { errRounds += 1; }
      }
      if (!genStopRef.current) {
        showToast(`Đã tạo ${made} file audio${errRounds ? `, ${errRounds} đợt bị lỗi` : ""}. Xem ở tab Thư viện audio.`);
      }
      loadAudios();
    } finally { setGenerating(false); setGenNote(""); }
  };

  const downloadZip = async () => {
    if (!audios.length) return;
    setBusy("zip");
    try {
      const zip = new JSZip();
      const root = zip.folder("NovelVoice");
      for (const a of audios) {
        const res = await fetch(a.url);
        const blob = await res.blob();
        const folder = root.folder(slug(a.novelTitle));
        folder.file(`Chapter-${String((a.chapterIndex ?? 0) + 1).padStart(3, "0")}${a.scope === "page" ? `-p${a.page}` : ""}.mp3`, blob);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "NovelVoice.zip"; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { showToast("Tải ZIP thất bại: " + (e.message || e)); } finally { setBusy(""); }
  };

  const saveSettings = async () => {
    setBusy("settings");
    try {
      const out = await novelApi.saveSettings({ ...settings, ...voiceForm });
      setSettings(out);
      showToast("Đã lưu cài đặt giọng đọc.");
    } catch (e) { showToast(e.message); } finally { setBusy(""); }
  };

  if (reading) {
    return (
      <ReaderView novel={reading.novel} startChapterId={reading.chapterId} startPage={reading.page}
        settings={settings} showToast={showToast}
        onClose={() => { setReading(null); loadProgress(); if (detail) openNovel(detail.id); }} />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">📚 Đọc Truyện &amp; Sách Nói AI</h2>
        <a href="#/dashboard/novel-reader/branching" className="mt-2 inline-block rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">🌿 Tạo tiểu thuyết phân nhánh AI</a>
        <p className="text-sm text-slate-500 mt-1">Nhập truyện từ web ngoài, đọc tại trang hoặc tạo file MP3 nghe offline. Chỉ quản trị viên dùng; server tự chặn địa chỉ nội bộ và không vượt paywall/CAPTCHA.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t.id ? "bg-blue-600 text-white" : "bg-white border border-[#E2E8F0] text-slate-600"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "library" && (
        <div className="space-y-4">
          {!detail && (
            novels.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-sm text-slate-500">
                Thư viện chưa có truyện nào. Sang tab <b>Nguồn truyện</b> để kiểm tra &amp; nhập truyện đầu tiên.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {novels.map((n) => (
                  <div key={n.id} className="rounded-2xl border border-[#E8EDF3] bg-white p-4 flex gap-3">
                    {n.coverUrl ? <img src={n.coverUrl} alt="" className="h-24 w-[70px] rounded-lg object-cover" loading="lazy" /> :
                      <div className="h-24 w-[70px] rounded-lg bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-3xl">📖</div>}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-slate-800 leading-snug line-clamp-2">{n.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">{n.chapterCount} chương · Nhập {fmtDate(n.createdAt)}</p>
                      <div className="mt-3 flex gap-2">
                        <button className={btnCls} onClick={() => openNovel(n.id)}>Mở truyện</button>
                        <button className={ghostCls} onClick={() => askConfirm({ title: "Xoá truyện?", message: `Xoá truyện "${n.title}" khỏi thư viện?`, confirmLabel: "Xoá", onConfirm: async () => { await novelApi.deleteNovel(n.id); showToast("Đã xoá truyện."); loadNovels(); } })}>Xoá</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
          {detail && (
            <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-slate-800">{detail.title}</h3>
                  <p className="text-xs text-slate-500 break-all">Nguồn: {detail.sourceUrl}</p>
                </div>
                <button className={ghostCls} onClick={() => setDetail(null)}>← Tất cả truyện</button>
              </div>
              {busy === "detail" ? <div className="py-8 flex justify-center"><Loader label="Đang tải danh sách chương..." /></div> : (
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-[480px] overflow-auto pr-1">
                  {(detail.chapters || []).map((c) => (
                    <button key={c.id} onClick={() => setReading({ novel: detail, chapterId: c.id, page: 1 })}
                      className="text-left rounded-xl border border-[#E8EDF3] px-3 py-2.5 hover:border-blue-300 hover:bg-blue-50/50">
                      <span className="block text-sm font-medium text-slate-700 line-clamp-1">{c.title}</span>
                      <span className="text-[11px] text-slate-400">{c.hasAudio ? "🎧 Đã có MP3" : c.status === "fetched" ? "Đã tải nội dung" : "Chưa tải"}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "sources" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5 space-y-3">
            <h3 className="font-bold text-slate-800">Kiểm tra &amp; nhập truyện</h3>
            <input className={inputCls} placeholder="Dán URL trang mục lục hoặc trang chương..." value={testUrl} onChange={(e) => setTestUrl(e.target.value)} />
            <div className="flex gap-2">
              <button className={ghostCls} disabled={busy === "test"} onClick={doTest}>{busy === "test" ? "Đang kiểm tra..." : "Kiểm tra URL"}</button>
              <button className={btnCls} disabled={busy === "import"} onClick={() => doImport(testUrl)}>{busy === "import" ? "Đang nhập..." : "Nhập URL này"}</button>
            </div>
            {testResult && (
              <div className="rounded-xl bg-slate-50 border border-[#E8EDF3] p-3 text-sm space-y-1">
                {testResult.kind === "toc" ? (
                  <>
                    <p><b>Dạng mục lục:</b> {testResult.title} — {testResult.chapterCount} chương</p>
                    {(testResult.sampleChapters || []).map((c, i) => <p key={i} className="text-xs text-slate-500 truncate">· {c.title}</p>)}
                  </>
                ) : (
                  <>
                    <p><b>Dạng trang chương:</b> {testResult.chapterTitle}</p>
                    <p className="text-xs text-slate-500">{testResult.paragraphCount} đoạn · {testResult.contentChars} ký tự</p>
                    {(testResult.sample || []).map((p, i) => <p key={i} className="text-xs text-slate-500 line-clamp-2">{p}</p>)}
                  </>
                )}
              </div>
            )}
            <div className="border-t border-[#EEF2F7] pt-3 space-y-2">
              <label className="text-xs font-semibold text-slate-500">Nhập từ nguồn đã lưu (tuỳ chọn)</label>
              <select className={inputCls} value={importSourceId} onChange={(e) => setImportSourceId(e.target.value)}>
                <option value="">— Không gắn nguồn —</option>
                {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input className={inputCls} placeholder="Hoặc dán URL khác để nhập..." value={importUrl} onChange={(e) => setImportUrl(e.target.value)} />
              <button className={btnCls} disabled={busy === "import"} onClick={() => doImport()}>Nhập truyện vào thư viện</button>
              <p className="text-xs text-slate-400">Chỉ nhập nội dung được phép (phạm vi công cộng hoặc có quyền sử dụng). Hệ thống không vượt paywall, CAPTCHA hay cơ chế chống bot, và chỉ tải khi quản trị viên yêu cầu.</p>
            </div>
            <div className="border-t border-[#EEF2F7] pt-3 space-y-2">
              <h4 className="text-sm font-bold text-slate-700">🔁 Chuyển cả khoảng chương theo số — tự qua tab AI Audio Studio</h4>
              <p className="text-xs text-slate-400">Dán URL có số chương ở cuối (vd .../chuong/1), nhập <b>Từ chương</b> và <b>Đến chương</b>: hệ thống tự thay số cuối URL (1 → 2 → ... → 100) và chuyển hết các chương đó ở nền. Chuyển xong sẽ <b>tự mở tab AI Audio Studio</b> với toàn bộ chương đã tick sẵn để tạo giọng đọc.</p>
              <input className={inputCls} placeholder="URL chương (vd: https://.../chuong/1)" value={rangeUrl} onChange={(e) => setRangeUrl(e.target.value)} />
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500 whitespace-nowrap">Từ chương</label>
                <input type="number" min={1} max={9999} className={inputCls} value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} />
                <label className="text-xs text-slate-500 whitespace-nowrap">Đến chương</label>
                <input type="number" min={1} max={9999} className={inputCls} value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} />
                <button className={btnCls} disabled={busy === "range" || rangeJob?.status === "running"} onClick={startRange}>{busy === "range" ? "Đang bắt đầu..." : "Chuyển hết"}</button>
              </div>
              {rangeJob && (
                <div className="rounded-xl bg-slate-50 border border-[#E8EDF3] p-3 space-y-1.5">
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-blue-600 transition-all" style={{ width: `${rangeJob.total ? Math.round(((rangeJob.done || 0) / rangeJob.total) * 100) : 0}%` }} />
                  </div>
                  <p className="text-xs text-slate-600">
                    Đã chuyển <b>{rangeJob.done || 0}/{rangeJob.total}</b> chương
                    {rangeJob.status === "running" && rangeJob.currentTitle ? ` · Đang xử lý: ${rangeJob.currentTitle}` : ""}
                    {rangeJob.failed ? ` · Lỗi ${rangeJob.failed}` : ""}
                    {rangeJob.status !== "running" ? ` · Trạng thái: ${rangeJob.status}${rangeJob.note ? ` — ${rangeJob.note}` : ""}` : ""}
                  </p>
                  {(rangeJob.errors || []).slice(0, 3).map((er, i) => (
                    <p key={i} className="text-[11px] text-rose-500 break-all">{er.url}: {er.message}</p>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5 space-y-3">
            <h3 className="font-bold text-slate-800">Nguồn truyện đã lưu</h3>
            <div className="grid gap-2">
              <input className={inputCls} placeholder="Tên nguồn (vd: Wikisource)" value={srcForm.name} onChange={(e) => setSrcForm({ ...srcForm, name: e.target.value })} />
              <input className={inputCls} placeholder="URL gốc (vd: https://vi.wikisource.org)" value={srcForm.baseUrl} onChange={(e) => setSrcForm({ ...srcForm, baseUrl: e.target.value })} />
              <input className={inputCls} placeholder="Ghi chú (tuỳ chọn)" value={srcForm.note} onChange={(e) => setSrcForm({ ...srcForm, note: e.target.value })} />
              <button className={btnCls} onClick={async () => {
                if (!srcForm.name || !srcForm.baseUrl) { showToast("Nhập tên nguồn và URL gốc."); return; }
                await novelApi.addSource(srcForm); setSrcForm({ name: "", baseUrl: "", note: "" }); loadSources(); showToast("Đã thêm nguồn.");
              }}>Thêm nguồn</button>
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {sources.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{s.name}</p>
                    <p className="text-xs text-slate-400 truncate">{s.baseUrl}{s.note ? ` · ${s.note}` : ""}</p>
                  </div>
                  <button className={ghostCls} onClick={() => setTestUrl(s.baseUrl)}>Dùng</button>
                  <button className={ghostCls} onClick={async () => { await novelApi.deleteSource(s.id); loadSources(); }}>Xoá</button>
                </div>
              ))}
              {sources.length === 0 && <p className="text-sm text-slate-400 py-2">Chưa có nguồn nào.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "studio" && (
        <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5 space-y-4">
          <h3 className="font-bold text-slate-800">AI Audio Studio — tạo file MP3 từ chương truyện</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select className={inputCls} value={studioNovelId} onChange={(e) => openStudioChapters(e.target.value)}>
              <option value="">— Chọn truyện —</option>
              {novels.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
            </select>
            <select className={inputCls} value={voiceForm.voiceId} onChange={(e) => setVoiceForm({ ...voiceForm, voiceId: e.target.value })}>
              {(settings?.voices || []).map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
            <label className="text-xs text-slate-500">Tốc độ: {voiceForm.rate}×
              <input type="range" min={0.5} max={2} step={0.1} value={voiceForm.rate} onChange={(e) => setVoiceForm({ ...voiceForm, rate: Number(e.target.value) })} className="w-full" />
            </label>
            <label className="text-xs text-slate-500">Cao độ: {voiceForm.pitch}
              <input type="range" min={-50} max={50} step={5} value={voiceForm.pitch} onChange={(e) => setVoiceForm({ ...voiceForm, pitch: Number(e.target.value) })} className="w-full" />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={ghostCls} disabled={busy === "preview"} onClick={doPreview}>{busy === "preview" ? "Đang tạo giọng thử..." : "▶ Nghe thử giọng"}</button>
            <button className={btnCls} disabled={generating} onClick={() => doGenerate("chapter")}>{generating ? (genNote || "Đang tạo MP3...") : "Tạo MP3 cả chương đã chọn"}</button>
            <button className={ghostCls} disabled={generating} onClick={() => doGenerate("page")}>Tạo MP3 trang 1</button>
            {generating && <button className={ghostCls} onClick={() => { genStopRef.current = true; }}>⏹ Dừng tạo</button>}
          </div>
          {studioChapters.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button className={ghostCls} onClick={() => {
                const next = {};
                studioChapters.filter((c) => !c.hasAudio).slice(0, 200).forEach((c) => { next[c.id] = true; });
                setPicked(next);
              }}>Chọn tất cả chương chưa có MP3 (tối đa 200)</button>
              <button className={ghostCls} onClick={() => setPicked({})}>Bỏ chọn hết</button>
              <span className="text-xs text-slate-400 self-center">Đã chọn {Object.keys(picked).filter((k) => picked[k]).length} chương</span>
            </div>
          )}
          {studioChapters.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-[380px] overflow-auto pr-1">
              {studioChapters.map((c) => (
                <label key={c.id} className="flex items-center gap-2 rounded-xl border border-[#E8EDF3] px-3 py-2.5 cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" checked={Boolean(picked[c.id])} onChange={(e) => setPicked({ ...picked, [c.id]: e.target.checked })} />
                  <span className="text-sm text-slate-700 line-clamp-1 flex-1">{c.title}</span>
                  {c.hasAudio && <span className="text-[11px] text-emerald-600">đã có MP3</span>}
                </label>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-400">Giọng chính: Microsoft Edge TTS (neural tiếng Việt, miễn phí, không cần key). Nếu Edge lỗi, server tự lùi sang Google Dịch TTS và ghi rõ provider trong thư viện audio. Tối đa 10 chương/lượt, ~24.000 ký tự/chương.</p>
        </div>
      )}

      {tab === "audio" && (
        <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-800 flex-1">Thư viện audio ({audios.length} file)</h3>
            <button className={ghostCls} disabled={busy === "zip" || !audios.length} onClick={downloadZip}>{busy === "zip" ? "Đang nén ZIP..." : "⬇ Tải tất cả (ZIP)"}</button>
          </div>
          {audios.map((a) => (
            <div key={a.id} className="rounded-xl border border-[#E8EDF3] p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-700 truncate">{a.novelTitle} — {a.chapterTitle}</p>
                  <p className="text-xs text-slate-400">{fmtDuration(a.durationSec)} (ước lượng) · {fmtSize(a.sizeBytes)} · Giọng {a.voiceId} · {a.provider} · {fmtDate(a.createdAt)}</p>
                </div>
                <a className={ghostCls} href={a.url} download target="_blank" rel="noreferrer">⬇ MP3</a>
                <button className={ghostCls} onClick={async () => {
                  try { await novelApi.generateAudio({ chapterId: a.chapterId, scope: a.scope, page: a.page || 1, voiceId: a.voiceId, force: true }); showToast("Đã tạo lại file audio."); loadAudios(); }
                  catch (e) { showToast(e.message); }
                }}>Tạo lại</button>
                <button className={ghostCls} onClick={() => askConfirm({ title: "Xoá file audio?", message: "Xoá file audio này?", confirmLabel: "Xoá", onConfirm: async () => { await novelApi.deleteAudio(a.id); loadAudios(); } })}>Xoá</button>
              </div>
              <audio controls className="w-full" src={a.url} preload="none" />
            </div>
          ))}
          {audios.length === 0 && <p className="text-sm text-slate-400">Chưa có file audio nào. Tạo ở tab AI Audio Studio.</p>}
          <p className="text-xs text-slate-400">Nghe offline trên iPhone: tải MP3 → mở app Tệp (Files) → nghe trực tiếp, hoặc tải ZIP rồi giải nén vào thư mục NovelVoice. EduPlay không khẳng định nghe nền trên iOS khi khoá máy — hãy thử trên máy thật của bạn.</p>
        </div>
      )}

      {tab === "history" && (
        <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5 space-y-2">
          <h3 className="font-bold text-slate-800">Lịch sử đọc</h3>
          {progress.map((p) => (
            <div key={p.novelId} className="flex items-center gap-3 py-2 border-b border-[#F1F5F9] last:border-0">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-700 truncate">{p.novelTitle}</p>
                <p className="text-xs text-slate-400 truncate">{p.chapterTitle} · Trang {p.page} · Cập nhật {fmtDate(p.updatedAt)}</p>
              </div>
              <button className={btnCls} onClick={async () => {
                const novel = novels.find((n) => n.id === p.novelId);
                if (novel) setReading({ novel, chapterId: p.chapterId, page: p.page });
                else { const d = await novelApi.getNovel(p.novelId).catch(() => null); if (d) setReading({ novel: d, chapterId: p.chapterId, page: p.page }); }
              }}>Đọc tiếp</button>
            </div>
          ))}
          {progress.length === 0 && <p className="text-sm text-slate-400">Chưa có lịch sử đọc.</p>}
        </div>
      )}

      {tab === "settings" && (
        <div className="rounded-2xl border border-[#E8EDF3] bg-white p-5 space-y-4 max-w-2xl">
          <h3 className="font-bold text-slate-800">Cài đặt giọng đọc mặc định</h3>
          <label className="block text-xs font-semibold text-slate-500">Giọng mặc định</label>
          <select className={inputCls} value={voiceForm.voiceId} onChange={(e) => setVoiceForm({ ...voiceForm, voiceId: e.target.value })}>
            {(settings?.voices || []).map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
          <label className="block text-xs font-semibold text-slate-500">Tốc độ mặc định: {voiceForm.rate}×</label>
          <input type="range" min={0.5} max={2} step={0.1} value={voiceForm.rate} onChange={(e) => setVoiceForm({ ...voiceForm, rate: Number(e.target.value) })} className="w-full" />
          <label className="block text-xs font-semibold text-slate-500">Cao độ mặc định: {voiceForm.pitch}</label>
          <input type="range" min={-50} max={50} step={5} value={voiceForm.pitch} onChange={(e) => setVoiceForm({ ...voiceForm, pitch: Number(e.target.value) })} className="w-full" />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={settings?.autoNextChapter !== false} onChange={(e) => setSettings({ ...settings, autoNextChapter: e.target.checked })} />
            Tự chuyển chương khi nghe hết chương (AI Auto Reader)
          </label>
          <button className={btnCls} disabled={busy === "settings"} onClick={saveSettings}>Lưu cài đặt</button>
          <div className="rounded-xl bg-slate-50 border border-[#E8EDF3] p-3 text-xs text-slate-500 space-y-1.5">
            <p><b>Provider TTS:</b> Microsoft Edge TTS (chính, không cần key) → Google Dịch TTS (dự phòng). Key của mọi provider (nếu thêm sau này) chỉ đặt ở biến môi trường phía server, không nhập trong trang này.</p>
            <p><b>Lưu trữ MP3:</b> Supabase Storage, thư mục <code>audiobooks/</code> — trạng thái cấu hình: {settings?.supabaseConfigured ? "đã sẵn sàng" : "CHƯA cấu hình (kiểm tra SUPABASE_URL / SUPABASE_SECRET_KEY trên Render)"}.</p>
            <p><b>iPhone:</b> tải MP3 ở tab Thư viện audio → app Tệp → nghe offline. Không lưu MP3 thành ảnh (định dạng không cho phép); muốn nghe như podcast, dùng app Tệp hoặc Apple Books.</p>
          </div>
        </div>
      )}
      <ConfirmModal {...confirmProps} />
    </div>
  );
}

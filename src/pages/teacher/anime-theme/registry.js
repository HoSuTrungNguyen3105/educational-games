// Nguon du lieu duy nhat cho gallery: moi component kem nhan, nhom va ma nguon
// duoc trich truc tiep tu file goc (import.meta.glob ?raw) de khong bi lech.
import * as power from './components/effects-power.jsx';
import * as cards from './components/cards.jsx';
import * as typography from './components/typography.jsx';
import * as controls from './components/controls.jsx';

const RAW = import.meta.glob('./components/*.jsx', { query: '?raw', import: 'default', eager: true });

function dedent(text) {
  const lines = text.split('\n');
  const widths = lines
    .filter((line) => line.trim())
    .map((line) => line.match(/^ */)[0].length);
  const cut = widths.length ? Math.min(...widths) : 0;
  return lines.map((line) => line.slice(cut)).join('\n').trimEnd();
}

function extractSource(name) {
  for (const text of Object.values(RAW)) {
    const marker = `export const ${name}`;
    const start = text.indexOf(marker);
    if (start === -1) continue;
    const after = text.slice(start + marker.length);
    const next = after.search(/\nexport (const|default)/);
    const body = next === -1 ? text.slice(start) : after.slice(0, next);
    return dedent(body.startsWith('export') ? body : `${marker}${next === -1 ? text.slice(start + marker.length) : after.slice(0, next)}`);
  }
  return '';
}

const GROUPS = [
  { id: 'power', label: 'Hiệu ứng năng lượng', note: 'Ánh chém, hào quang, sấm sét, không gian' },
  { id: 'cards', label: 'Thẻ & bảng', note: 'Thẻ nhân vật, nhiệm vụ, đội hình, chỉ số' },
  { id: 'type', label: 'Chữ & lớp phủ', note: 'Tiêu đề tập, phụ đề, thoại, khung tranh' },
  { id: 'controls', label: 'Điều khiển', note: 'Nút, toggle, thanh máu, loader, thông báo' },
];

export const groups = GROUPS;

const entries = [
  // --- Hieu ung nang luong ---
  ['power', power.SlashCascade, 'SlashCascade', 'Ánh chém dồn dập', ['ánh chém', 'kiếm', 'shonen']],
  ['power', power.ImpactPower, 'ImpactPower', 'Va chạm năng lượng', ['nổ', 'sóng xung kích', 'năng lượng']],
  ['power', power.ChargingAura, 'ChargingAura', 'Hào quang tích tụ', ['hào quang', 'sạc', 'tím']],
  ['power', power.EnergyBeam, 'EnergyBeam', 'Tia năng lượng', ['beam', 'sáng', 'laser']],
  ['power', power.SpeedLines, 'SpeedLines', 'Đường tốc độ', ['tốc độ', 'hội tụ', 'manga']],
  ['power', power.WormholeSpiral, 'WormholeSpiral', 'Xoáy không gian', ['xoáy', 'dịch chuyển', 'vũ trụ']],
  ['power', power.StormBackdrop, 'StormBackdrop', 'Bão tố nền trời', ['bão', 'mưa', 'sấm']],
  ['power', power.CrimsonMoon, 'CrimsonMoon', 'Trăng máu', ['trăng', 'đỏ', 'đêm']],
  ['power', power.NeonHexGrid, 'NeonHexGrid', 'Lưới neon', ['neon', 'lưới', 'cyber']],
  ['power', power.MirrorFragment, 'MirrorFragment', 'Mảnh gương vỡ', ['gương', 'thủy tinh', 'phản chiếu']],

  // --- The va bang ---
  ['cards', cards.DuelCard, 'DuelCard', 'Thẻ đối đầu', ['đối kháng', 'pvp', 'máu']],
  ['cards', cards.SkillCard, 'SkillCard', 'Thẻ kỹ năng', ['kỹ năng', 'hồi chiêu', 'cooldown']],
  ['cards', cards.CharacterProfileCard, 'CharacterProfileCard', 'Hồ sơ nhân vật', ['nhân vật', 'chỉ số', 'sao']],
  ['cards', cards.QuestCard, 'QuestCard', 'Thẻ nhiệm vụ', ['nhiệm vụ', 'checklist', 'RPG']],
  ['cards', cards.GachaPullCard, 'GachaPullCard', 'Thẻ triệu hồi', ['gacha', 'SSR', 'vàng']],
  ['cards', cards.EpisodeCard, 'EpisodeCard', 'Thẻ tập phim', ['tập phim', 'streaming', 'thumbnail']],
  ['cards', cards.StatPanel, 'StatPanel', 'Bảng chỉ số', ['chỉ số', 'thanh đo', 'trận đấu']],
  ['cards', cards.RosterCard, 'RosterCard', 'Bảng đội hình', ['đội hình', 'avatar', 'synergy']],
  ['cards', cards.RarityChipCard, 'RarityChipCard', 'Danh sách phẩm cấp', ['độ hiếm', 'phẩm cấp', 'chip']],

  // --- Chu va lop phu ---
  ['type', typography.MangaSfx, 'MangaSfx', 'Chữ tượng thanh manga', ['manga', 'SFX', 'nổ chữ']],
  ['type', typography.TitleCard, 'TitleCard', 'Thẻ tiêu đề tập', ['tiêu đề', 'tập phim', 'opening']],
  ['type', typography.SubtitleOverlay, 'SubtitleOverlay', 'Phụ đề hai lớp', ['phụ đề', 'fansub', 'dịch']],
  ['type', typography.VerticalText, 'VerticalText', 'Chữ dọc', ['chữ dọc', 'nhật', 'tiêu đề']],
  ['type', typography.SpeechBubble, 'SpeechBubble', 'Bong bóng thoại', ['thoại', 'truyện tranh', 'bubble']],
  ['type', typography.ImpactFrame, 'ImpactFrame', 'Khung chớp đảo màu', ['nhấp nháy', 'impact', 'đảo màu']],
  ['type', typography.GlitchNameplate, 'GlitchNameplate', 'Tên bị nhiễu tín hiệu', ['glitch', 'nhiễu', 'tên']],
  ['type', typography.CreditRoll, 'CreditRoll', 'Danh đề cuộn', ['credit', 'kết phim', 'cuộn']],
  ['type', typography.Eyecatch, 'Eyecatch', 'Chuyển cảnh giữa tập', ['eyecatch', 'chuyển cảnh', 'màu']],
  ['type', typography.ChapterHeading, 'ChapterHeading', 'Tiêu đề chương', ['chương', 'furigana', 'heading']],
  ['type', typography.TypewriterDialogue, 'TypewriterDialogue', 'Hộp thoại đánh máy', ['thoại', 'đánh máy', 'visual novel']],
  ['type', typography.MarqueeTape, 'MarqueeTape', 'Băng chữ chạy', ['marquee', 'băng dính', 'chạy chữ']],

  // --- Dieu khien ---
  ['controls', controls.MangaButton, 'MangaButton', 'Nút phong cách manga', ['nút', 'manga', 'bấm']],
  ['controls', controls.HologramToggle, 'HologramToggle', 'Công tắc ba chiều', ['toggle', 'bật tắt', 'hologram']],
  ['controls', controls.SkewNavBar, 'SkewNavBar', 'Thanh điều hướng vát góc', ['menu', 'tab', 'điều hướng']],
  ['controls', controls.HeartHealthBar, 'HeartHealthBar', 'Thanh máu trái tim', ['máu', 'HP', 'game']],
  ['controls', controls.SummonLoader, 'SummonLoader', 'Vòng triệu hồi', ['loader', 'chờ', 'triệu hồi']],
  ['controls', controls.ComboCounter, 'ComboCounter', 'Bộ đếm combo', ['combo', 'điểm', 'xếp hạng']],
  ['controls', controls.SystemToast, 'SystemToast', 'Thông báo hệ thống', ['toast', 'thông báo', 'XP']],
  ['controls', controls.ScanInput, 'ScanInput', 'Ô tìm kiếm quét', ['tìm kiếm', 'input', 'quét']],
  ['controls', controls.RankBadge, 'RankBadge', 'Huy hiệu xếp hạng', ['hạng', 'badge', 'khiên']],
  ['controls', controls.ChakraMeter, 'ChakraMeter', 'Thanh năng lượng chia ô', ['năng lượng', 'mana', 'chia ô']],
  ['controls', controls.PetalField, 'PetalField', 'Cánh hoa rơi', ['hoa', 'cánh', 'lãng mạn']],
  ['controls', controls.ComicPanelGrid, 'ComicPanelGrid', 'Lưới khung truyện', ['khung', 'truyện tranh', 'panel']],
  ['controls', controls.PanelWipe, 'PanelWipe', 'Chuyển cảnh khung', ['chuyển cảnh', 'wipe', 'panel']],
  ['controls', controls.CountdownChip, 'CountdownChip', 'Đếm ngược tập mới', ['đếm ngược', 'schedule', 'tập mới']],
  ['controls', controls.ElementalOrb, 'ElementalOrb', 'Ngọc nguyên tố', ['nguyên tố', 'orb', 'icon']],
];

export const components = entries.map(([group, Component, slug, title, tags]) => ({
  id: slug.toLowerCase(),
  slug,
  title,
  group,
  tags,
  Component,
  code: extractSource(slug),
}));

export const countsByGroup = GROUPS.reduce((acc, group) => {
  acc[group.id] = components.filter((item) => item.group === group.id).length;
  return acc;
}, {});

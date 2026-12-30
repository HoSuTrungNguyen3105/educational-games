/**
 * PlantIcon — icon SVG cho từng loại cây trong Khu vườn, vẽ theo `icon`
 * key của plant type (sunflower, rose, cactus…) và bảng màu `palette`
 * đi kèm. Trước đây giao diện in thẳng chữ key ("sunflower") vì icon
 * không phải emoji. Key lạ → mầm cây mặc định; icon là emoji thật
 * (admin tự nhập) thì hiện emoji đó.
 */

const PALETTES = {
  sunflower: { stem: "#5B8C3A", leaf: "#7CB342", accent: "#F4B93E", accentLight: "#FFE08A", accentDark: "#C97F17" },
  rose: { stem: "#4E7D3B", leaf: "#6FA84D", accent: "#E0486B", accentLight: "#F4A0B4", accentDark: "#A8254A" },
  cactus: { stem: "#3E8E5B", leaf: "#57A873", accent: "#E792B5", accentLight: "#FBD3E4", accentDark: "#B85685" },
  apple: { stem: "#7A5230", leaf: "#4E8B3C", accent: "#D6483C", accentLight: "#F0847A", accentDark: "#A32A20" },
  bamboo: { stem: "#6FAE4A", leaf: "#8FCB5C", accent: "#8FCB5C", accentLight: "#C6E8A0", accentDark: "#3F6B2A" },
  cherry: { stem: "#6B4A34", leaf: "#7CB342", accent: "#F3A6C6", accentLight: "#FFE1EE", accentDark: "#D4679A" },
  watermelon: { stem: "#4C8A3C", leaf: "#5FA347", accent: "#3E9B4F", accentLight: "#DDF3D8", accentDark: "#1F5C2A", flesh: "#E9556B" },
  coconut: { stem: "#8A6B3F", leaf: "#4E9B4C", accent: "#8B6A46", accentLight: "#C7A876", accentDark: "#5C4326" },
  oak: { stem: "#6E4E30", leaf: "#3E6B32", accent: "#3E6B32", accentLight: "#5C8B4C", accentDark: "#20381C" },
  magic: { stem: "#8A5CC4", leaf: "#B27FE0", accent: "#7FD8E8", accentLight: "#F4A6E0", accentDark: "#5C3FA0" },
  golden: { stem: "#B8862F", leaf: "#E0B24A", accent: "#FFD866", accentLight: "#FFF1C2", accentDark: "#A8760F" },
  "rare-flower": { stem: "#2E6B34", leaf: "#57A84B", accent: "#A855F7", accentLight: "#F0ABFC", accentDark: "#6D28D9" },
  rare: { stem: "#4E7D3B", leaf: "#6FA84D", accent: "#8B5CF6", accentLight: "#DDD6FE", accentDark: "#6D28D9" },
};

function petals(cx, cy, r, n, fill) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return (
      <ellipse key={i} cx={cx + Math.cos(a) * r} cy={cy + Math.sin(a) * r}
        rx={r * 0.72} ry={r * 0.45} fill={fill}
        transform={`rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r})`} />
    );
  });
}

function artwork(key, p) {
  const stem = <path d="M32 62 V34" stroke={p.stem} strokeWidth="4" strokeLinecap="round" />;
  const leaves = (
    <>
      <path d="M32 50 Q20 48 17 38 Q28 38 32 46Z" fill={p.leaf} />
      <path d="M32 54 Q44 52 47 42 Q36 42 32 50Z" fill={p.leaf} opacity=".8" />
    </>
  );
  switch (key) {
    case "sunflower":
      return <>{stem}{leaves}{petals(32, 22, 11, 12, p.accent)}<circle cx="32" cy="22" r="8" fill={p.accentDark} /><circle cx="29" cy="20" r="1.6" fill={p.accentLight} /><circle cx="35" cy="24" r="1.6" fill={p.accentLight} /></>;
    case "rose":
      return <>{stem}{leaves}<circle cx="32" cy="22" r="12" fill={p.accent} /><path d="M25 20 a7 7 0 1 1 12 4 a4.5 4.5 0 1 0 -7 -3" fill="none" stroke={p.accentDark} strokeWidth="2.4" strokeLinecap="round" /><circle cx="32" cy="22" r="3" fill={p.accentLight} /></>;
    case "cactus":
      return <><rect x="26" y="14" width="12" height="42" rx="6" fill={p.stem} /><path d="M26 34 h-6 a5 5 0 0 1 -5 -5 v-6" fill="none" stroke={p.stem} strokeWidth="7" strokeLinecap="round" /><path d="M38 40 h6 a5 5 0 0 0 5 -5 v-8" fill="none" stroke={p.stem} strokeWidth="7" strokeLinecap="round" /><path d="M32 18 v34" stroke={p.leaf} strokeWidth="2" strokeDasharray="3 4" />{petals(32, 12, 5, 6, p.accent)}<circle cx="32" cy="12" r="3" fill={p.accentDark} /></>;
    case "apple":
    case "cherry":
    case "oak":
    case "golden":
    case "magic": {
      const fruit = key === "apple" ? [[24, 30], [40, 26], [33, 38]]
        : key === "cherry" ? [[23, 28], [32, 22], [41, 29], [28, 37], [38, 38]]
        : key === "oak" ? [[26, 34], [39, 30]]
        : [[24, 27], [41, 25], [33, 37]];
      return <>
        <path d="M32 62 V40 M32 46 L24 36 M32 44 L41 35" stroke={p.stem} strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="32" cy="27" r="17" fill={p.leaf} />
        <circle cx="20" cy="34" r="10" fill={p.leaf} opacity=".85" />
        <circle cx="44" cy="34" r="10" fill={p.leaf} opacity=".85" />
        {fruit.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={key === "oak" ? 3.4 : 4.4} fill={p.accent} />)}
        {key === "magic" && <path d="M50 10 l1.8 4.2 L56 16 l-4.2 1.8 L50 22 l-1.8 -4.2 L14 16 l4.2 -1.8Z" fill={p.accent} transform="translate(0 0)" />}
        {key === "golden" && <circle cx="32" cy="14" r="4" fill={p.accentLight} />}
      </>;
    }
    case "bamboo":
      return <>
        {[22, 32, 42].map((x, i) => (
          <g key={x}>
            <rect x={x - 3.4} y={12 + i * 5} width="6.8" height={50 - i * 5} rx="3" fill={i === 1 ? p.stem : p.leaf} />
            {[26, 38, 50].map((y) => <path key={y} d={`M${x - 3.4} ${y + i * 3} h6.8`} stroke={p.accentDark} strokeWidth="1.8" />)}
          </g>
        ))}
        <path d="M32 16 Q22 8 14 12 Q22 18 30 19Z" fill={p.leaf} />
        <path d="M34 20 Q44 12 51 16 Q43 22 36 23Z" fill={p.leaf} opacity=".85" />
      </>;
    case "watermelon":
      return <>
        <path d="M14 52 Q32 40 50 52" fill="none" stroke={p.stem} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M20 46 Q12 38 8 40 Q14 48 20 49Z" fill={p.leaf} />
        <ellipse cx="32" cy="40" rx="19" ry="15" fill={p.accent} />
        <path d="M22 27 q3 13 0 26 M32 25 v30 M42 27 q-3 13 0 26" fill="none" stroke={p.accentDark} strokeWidth="3" />
        <path d="M18 34 a19 15 0 0 1 28 0 l-4 3 a15 11 0 0 0 -20 0Z" fill={p.flesh || "#E9556B"} opacity=".9" />
      </>;
    case "coconut":
      return <>
        <path d="M30 62 Q31 42 36 26" fill="none" stroke={p.stem} strokeWidth="6" strokeLinecap="round" />
        {[-52, -26, 0, 26, 52].map((deg) => (
          <path key={deg} d="M36 26 Q48 12 58 18" fill="none" stroke={p.leaf} strokeWidth="4.4" strokeLinecap="round"
            transform={`rotate(${deg} 36 26)`} />
        ))}
        <circle cx="31" cy="30" r="5.4" fill={p.accent} />
        <circle cx="41" cy="31" r="5" fill={p.accentDark} />
      </>;
    case "rare":
    case "rare-flower": {
      // Hoa hiếm: SVG vector vẽ path như mọi icon cây khác (không bọc ảnh).
      // Bản file public/plants/rare-flower.svg dùng cùng hình này.
      const outer = [0, 45, 90, 135, 180, 225, 270, 315];
      const inner = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
      return <>
        <defs>
          <radialGradient id="rareGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5D0FE" stopOpacity=".85" />
            <stop offset="55%" stopColor="#DDD6FE" stopOpacity=".38" />
            <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rarePetalOuter" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#6D28D9" /><stop offset="58%" stopColor="#A855F7" /><stop offset="100%" stopColor="#F0ABFC" />
          </linearGradient>
          <linearGradient id="rarePetalInner" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#DB2777" /><stop offset="62%" stopColor="#F472B6" /><stop offset="100%" stopColor="#FBCFE8" />
          </linearGradient>
          <radialGradient id="rareCenter" cx="38%" cy="34%" r="75%">
            <stop offset="0%" stopColor="#FFF7CC" /><stop offset="55%" stopColor="#FFD866" /><stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
          <linearGradient id="rareLeaf" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#2F7D32" /><stop offset="100%" stopColor="#8BC34A" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="21" r="21" fill="url(#rareGlow)" />
        <path d="M32 61 C31.2 50 31.4 40 32 29" fill="none" stroke="#3E8E41" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M32 50 C24 51 17.5 46.5 15 38.5 C23 38.2 29.5 42 32 47Z" fill="url(#rareLeaf)" />
        <path d="M32 54 C40 55 46.5 50.5 49 42.5 C41 42.2 34.5 46 32 51Z" fill="url(#rareLeaf)" opacity=".92" />
        <ellipse cx="32" cy="61.4" rx="10" ry="1.9" fill="#7CB342" opacity=".35" />
        <path d="M32 44 C26 42 22.5 38 21.5 33" fill="none" stroke="#3E8E41" strokeWidth="2" strokeLinecap="round" />
        <path d="M21.5 33 C18.8 30.5 18.6 26.8 21.5 24.2 C24.4 26.8 24.2 30.5 21.5 33Z" fill="url(#rarePetalInner)" />
        <path d="M32 47 C38 45 41.5 41 42.5 36" fill="none" stroke="#3E8E41" strokeWidth="2" strokeLinecap="round" />
        <path d="M42.5 36 C39.8 33.5 39.6 29.8 42.5 27.2 C45.4 29.8 45.2 33.5 42.5 36Z" fill="url(#rarePetalOuter)" />
        <g fill="url(#rarePetalOuter)" stroke="#5B21B6" strokeWidth=".55" strokeLinejoin="round">
          {outer.map((deg) => <path key={deg} d="M32 22 C26.8 16.5 26.4 7.5 32 1.8 C37.6 7.5 37.2 16.5 32 22Z" transform={`rotate(${deg} 32 22)`} />)}
        </g>
        <g fill="url(#rarePetalInner)" stroke="#BE185D" strokeWidth=".5" strokeLinejoin="round">
          {inner.map((deg) => <path key={deg} d="M32 22 C28.4 18.2 28.2 11.8 32 7.6 C35.8 11.8 35.6 18.2 32 22Z" transform={`rotate(${deg} 32 22)`} />)}
        </g>
        <circle cx="32" cy="22" r="6.4" fill="url(#rareCenter)" stroke="#D97706" strokeWidth=".8" />
        <g fill="#B45309"><circle cx="29.4" cy="20" r=".95" /><circle cx="34.6" cy="20" r=".95" /><circle cx="32" cy="24.8" r=".95" /></g>
        <circle cx="30" cy="19.4" r="1.7" fill="#FFFDE7" opacity=".85" />
        <g fill="#FFD866">
          <path d="M9 8 L10 11 L13 12 L10 13 L9 16 L8 13 L5 12 L8 11Z" />
          <path d="M55 5.5 L56.2 8.8 L59.5 10 L56.2 11.2 L55 14.5 L53.8 11.2 L50.5 10 L53.8 8.8Z" />
          <path d="M52 27.5 L52.7 29.3 L54.5 30 L52.7 30.7 L52 32.5 L51.3 30.7 L49.5 30 L51.3 29.3Z" />
        </g>
      </>;
    }
    default:
      return <>
        <path d="M32 62 V40" stroke="#4E8B3C" strokeWidth="4" strokeLinecap="round" />
        <path d="M32 44 Q18 44 14 30 Q28 30 32 40Z" fill="#57A873" />
        <path d="M32 40 Q46 40 50 26 Q36 26 32 36Z" fill="#7CB342" />
      </>;
  }
}

// Dữ liệu cũ: Hoa hiếm từng có id "oke", icon chữ "Hiếm" (in thô ra giao diện).
const LEGACY_ICON_ALIASES = { oke: "rare-flower", "hiếm": "rare-flower", hiem: "rare-flower" };

export default function PlantIcon({ icon, palette, size = 40, className = "" }) {
  const rawKey = String(icon || "").trim().toLowerCase();
  const key = LEGACY_ICON_ALIASES[rawKey] || rawKey;
  // Chữ có dấu/chữ cái không phải emoji — không in thô, rơi về mầm mặc định.
  const isEmoji = key && !/^[a-z0-9_-]+$/.test(key) && !/\p{L}/u.test(key);
  if (isEmoji) {
    return <span className={className} style={{ fontSize: size * 0.82, lineHeight: 1 }} aria-hidden="true">{icon}</span>;
  }
  const p = { ...(PALETTES[key] || {}), ...(palette || {}) };
  const merged = {
    stem: p.stem || "#4E8B3C", leaf: p.leaf || "#57A873",
    accent: p.accent || "#F4B93E", accentLight: p.accentLight || "#FFE08A",
    accentDark: p.accentDark || "#A8760F", flesh: p.flesh,
  };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true" role="img">
      {artwork(key, merged)}
    </svg>
  );
}

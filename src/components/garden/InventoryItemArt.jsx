export default function InventoryItemArt({ item }) {
  const c = item.tone || "#0f766e";
  const common = { fill:"none", stroke:c, strokeWidth:5, strokeLinecap:"round", strokeLinejoin:"round" };
  const shapes = {
    sprout:<><path d="M50 84V52" {...common}/><path d="M50 54C34 54 24 42 24 26c18 0 28 10 28 28Z" fill={c}/><path d="M52 48c0-16 10-26 26-26 0 16-10 26-26 26Z" fill="#84cc16"/></>,
    "sparkle-leaf":<><path d="M28 78C28 44 48 24 80 20c-2 34-20 54-52 58Z" fill={c}/><path d="M30 78C44 58 58 44 76 30" stroke="#fff" strokeWidth="5" fill="none"/><path d="M22 22l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#facc15"/></>,
    miracle:<><path d="M50 12l8 24 25 1-20 16 7 25-20-15-20 15 7-25-20-16 25-1Z" fill={c}/><circle cx="50" cy="50" r="10" fill="#fff"/></>,
    can:<><path d="M30 42h42l-6 42H36Z" fill={c}/><path d="M30 50L14 36M72 50l14-16M40 42c2-14 20-14 22 0" {...common}/><path d="M88 42c6 8 6 14 0 18-6-4-6-10 0-18Z" fill="#38bdf8"/></>,
    lens:<><circle cx="44" cy="44" r="27" fill="#bae6fd" stroke={c} strokeWidth="7"/><path d="M64 64l24 24" {...common}/><path d="M34 36c4-7 12-10 19-7" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round"/></>,
    droplet:<path d="M50 10c18 24 30 40 30 57a30 30 0 1 1-60 0c0-17 12-33 30-57Z" fill={c}/>,
    cloud:<><path d="M30 74a20 20 0 0 1-3-39 28 28 0 0 1 52-8 18 18 0 0 1-2 47Z" fill={c}/><path d="M34 84l-4 8M52 84l-4 8M70 84l-4 8" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round"/></>,
    soil:<><path d="M22 44h56l-7 42H29Z" fill={c}/><path d="M22 44c10-12 46-12 56 0" fill="#65a30d"/><circle cx="42" cy="64" r="5" fill="#fde68a"/><circle cx="60" cy="74" r="5" fill="#fde68a"/></>,
    sun:<><circle cx="50" cy="50" r="24" fill="#facc15" stroke={c} strokeWidth="5"/><path d="M50 8v12M50 80v12M8 50h12M80 50h12M20 20l9 9M71 71l9 9M80 20l-9 9M29 71l-9 9" {...common}/></>,
    bee:<><ellipse cx="50" cy="58" rx="27" ry="24" fill="#facc15"/><path d="M40 36v44M58 34v48" stroke="#713f12" strokeWidth="8"/><ellipse cx="34" cy="30" rx="20" ry="12" fill="#bae6fd" transform="rotate(-25 34 30)"/><ellipse cx="68" cy="30" rx="20" ry="12" fill="#bae6fd" transform="rotate(25 68 30)"/></>,
    basket:<><path d="M18 48h64l-9 38H27Z" fill={c}/><path d="M30 48c4-24 36-24 40 0M28 62h44M34 48l6 38M66 48l-6 38" stroke="#fff" strokeWidth="5" fill="none"/><circle cx="38" cy="36" r="10" fill="#ef4444"/><circle cx="60" cy="34" r="11" fill="#f97316"/></>,
    "rainbow-seed":<><path d="M18 72a32 32 0 0 1 64 0" stroke="#ef4444" strokeWidth="8" fill="none"/><path d="M28 72a22 22 0 0 1 44 0" stroke="#f59e0b" strokeWidth="8" fill="none"/><path d="M38 72a12 12 0 0 1 24 0" stroke="#22c55e" strokeWidth="8" fill="none"/><ellipse cx="50" cy="82" rx="13" ry="9" fill={c}/></>,
    flask:<><path d="M42 12h16M46 12v28L26 76a10 10 0 0 0 9 15h30a10 10 0 0 0 9-15L54 40V12" {...common}/><path d="M34 66h32l8 12H26Z" fill={c}/><circle cx="46" cy="76" r="4" fill="#fff"/><circle cx="58" cy="70" r="3" fill="#fff"/></>,
    star:<path d="M50 8l13 28 30 4-22 21 6 30-27-15-27 15 6-30-22-21 30-4Z" fill={c}/>,
    shield:<><path d="M50 10l34 12v28c0 24-15 38-34 48C31 88 16 74 16 50V22Z" fill={c}/><path d="M34 50l11 11 22-24" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round"/></>,
    ticket:<><path d="M14 30h72v18a12 12 0 0 0 0 24v18H14V72a12 12 0 0 0 0-24Z" fill={c}/><path d="M62 32v56" stroke="#fff" strokeWidth="5" strokeDasharray="7 7"/><circle cx="38" cy="60" r="13" fill="#fff"/></>,
    snack:<><rect x="24" y="34" width="52" height="52" rx="10" fill={c}/><path d="M24 50h52M38 34c0-14 24-14 24 0" {...common}/><circle cx="42" cy="68" r="6" fill="#fff"/><circle cx="60" cy="68" r="6" fill="#fff"/></>,
    toy:<><circle cx="50" cy="54" r="34" fill={c}/><path d="M24 38c18 14 34 14 52 0M24 72c18-14 34-14 52 0" stroke="#fff" strokeWidth="6" fill="none"/><path d="M72 24l14-12M86 12l2 14-14-2" {...common}/></>,
  };
  return <svg viewBox="0 0 100 100" className="h-20 w-20" role="img" aria-label={item.name}>{shapes[item.icon] || shapes.star}</svg>;
}

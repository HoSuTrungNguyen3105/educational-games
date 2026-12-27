// Lesson V2 — mô hình dùng chung frontend/backend. Flow là mặc định;
// layout {x,y,w,h} chỉ còn ý nghĩa khi page.layoutMode === "free".
export const LESSON_SCHEMA_VERSION = 2;
export const LESSON_TEMPLATES = ["hero_card", "split_visual", "step_lab", "quiz_focus"];
export const LESSON_LAYOUT_MODES = ["flow", "free"];
export const LESSON_ELEMENT_TYPES = ["title","text","media","icon","note","simulation","question","rich_html","game"];
export const LESSON_BACKGROUNDS = ["cream","white","chalkboard","paper","grid","sky","night"];
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const text = (v, max=5000) => String(v ?? "").slice(0,max);
const slug = (v) => text(v,80).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "asset";

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img">${body}</svg>`;
export const CUSTOM_LESSON_ICONS = [
  { id:"icon-star", kind:"svg_icon", alt:"Ngôi sao EduPlay", svgMarkup:svg('<path d="M48 8l11 25 27 3-20 18 6 27-24-14-24 14 6-27L10 36l27-3z" fill="#F2B33D" stroke="#B45309" stroke-width="4" stroke-linejoin="round"/><circle cx="39" cy="45" r="4" fill="#1D2E4A"/><circle cx="57" cy="45" r="4" fill="#1D2E4A"/><path d="M38 58q10 9 20 0" fill="none" stroke="#1D2E4A" stroke-width="4" stroke-linecap="round"/>') },
  { id:"icon-book", kind:"svg_icon", alt:"Sách học", svgMarkup:svg('<path d="M18 18c12-5 24-3 30 4v56c-7-7-18-9-30-5zM78 18c-12-5-24-3-30 4v56c7-7 18-9 30-5z" fill="#FFF7E0" stroke="#2563EB" stroke-width="5" stroke-linejoin="round"/><path d="M48 22v56" stroke="#2563EB" stroke-width="4"/><path d="M27 34h12M27 46h12M57 34h12M57 46h12" stroke="#F08A24" stroke-width="4" stroke-linecap="round"/>') },
  { id:"icon-pencil", kind:"svg_icon", alt:"Bút chì", svgMarkup:svg('<path d="M62 10l24 24-48 48H14V58z" fill="#FFD84D" stroke="#92400E" stroke-width="4" stroke-linejoin="round"/><path d="M52 20l24 24M14 82l10-18 14 14z" fill="#FDE68A" stroke="#92400E" stroke-width="4" stroke-linejoin="round"/><path d="M14 82l5-5" stroke="#1D2E4A" stroke-width="5" stroke-linecap="round"/>') },
  { id:"icon-rocket", kind:"svg_icon", alt:"Tên lửa khám phá", svgMarkup:svg('<path d="M48 6c18 14 24 34 18 58H30C24 40 30 20 48 6z" fill="#E0F2FE" stroke="#0369A1" stroke-width="4"/><circle cx="48" cy="38" r="11" fill="#BAE6FD" stroke="#0369A1" stroke-width="4"/><path d="M30 58L14 78l18-4M66 58l16 20-18-4" fill="#F97316" stroke="#9A3412" stroke-width="4" stroke-linejoin="round"/><path d="M40 70h16l-8 20z" fill="#F2B33D"/>') },
  { id:"icon-heart", kind:"svg_icon", alt:"Trái tim", svgMarkup:svg('<path d="M48 84S12 58 12 32c0-13 9-22 21-22 7 0 13 4 15 9 2-5 8-9 15-9 12 0 21 9 21 22 0 26-36 52-36 52z" fill="#FB7185" stroke="#BE123C" stroke-width="4" stroke-linejoin="round"/><path d="M28 28q-7 5-5 14" fill="none" stroke="#FFF1F2" stroke-width="5" stroke-linecap="round"/>') },
  { id:"icon-bus", kind:"svg_icon", alt:"Xe buýt trường học", svgMarkup:svg('<rect x="12" y="18" width="72" height="48" rx="10" fill="#FFD84D" stroke="#92400E" stroke-width="4"/><rect x="20" y="27" width="56" height="18" rx="4" fill="#BAE6FD"/><path d="M34 27v18M62 27v18M12 52h72" stroke="#92400E" stroke-width="4"/><circle cx="28" cy="72" r="9" fill="#1D2E4A"/><circle cx="68" cy="72" r="9" fill="#1D2E4A"/>') },
  { id:"icon-plant", kind:"svg_icon", alt:"Cây non", svgMarkup:svg('<path d="M48 88V48" stroke="#15803D" stroke-width="6" stroke-linecap="round"/><path d="M48 52C30 52 18 40 16 20c20 0 32 10 32 32zM48 44c0-20 12-32 32-34-2 20-14 32-32 34z" fill="#4ADE80" stroke="#15803D" stroke-width="4" stroke-linejoin="round"/><path d="M28 88h40" stroke="#92400E" stroke-width="6" stroke-linecap="round"/>') },
  { id:"icon-trophy", kind:"svg_icon", alt:"Cúp thành tích", svgMarkup:svg('<path d="M28 14h40v24c0 14-8 24-20 24S28 52 28 38z" fill="#FFD84D" stroke="#B45309" stroke-width="4"/><path d="M28 22H12c0 18 8 26 20 27M68 22h16c0 18-8 26-20 27" fill="none" stroke="#B45309" stroke-width="5"/><path d="M48 62v14M32 84h32M40 76h16v8H40z" stroke="#B45309" stroke-width="5" fill="#F59E0B"/>') },
  { id:"icon-target", kind:"svg_icon", alt:"Mục tiêu", svgMarkup:svg('<circle cx="44" cy="52" r="36" fill="#FFF7E0" stroke="#DC2626" stroke-width="5"/><circle cx="44" cy="52" r="24" fill="#FECACA"/><circle cx="44" cy="52" r="12" fill="#DC2626"/><path d="M52 44L84 12M70 10h16v16" fill="none" stroke="#0369A1" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>') },
  { id:"icon-bulb", kind:"svg_icon", alt:"Ý tưởng", svgMarkup:svg('<path d="M48 8a30 30 0 0 1 17 54c-4 3-6 6-6 11H37c0-5-2-8-6-11A30 30 0 0 1 48 8z" fill="#FEF3C7" stroke="#D97706" stroke-width="4"/><path d="M38 82h20M42 90h12" stroke="#92400E" stroke-width="5" stroke-linecap="round"/><path d="M38 42q10-14 20 0M48 28v28" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>') },
];
const EMOJI_ICON = {"⭐":"icon-star","🌟":"icon-star","📚":"icon-book","📖":"icon-book","✏️":"icon-pencil","🖍️":"icon-pencil","🚀":"icon-rocket","✈️":"icon-rocket","❤️":"icon-heart","🚌":"icon-bus","🌱":"icon-plant","🏆":"icon-trophy","🎯":"icon-target","🧠":"icon-bulb","💡":"icon-bulb"};

export function sanitizeSvgMarkup(raw) {
  let s = text(raw, 30000).trim();
  if (!/^<svg[\s>]/i.test(s)) return "";
  s = s.replace(/<\/?(?:script|foreignObject|iframe|object|embed|link|meta|style|animate|set)[^>]*>/gi, "");
  s = s.replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  s = s.replace(/\s(?:href|xlink:href|src)\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*'|[^\s>]+)/gi, "");
  s = s.replace(/url\(\s*(?!#)[^)]*\)/gi, "none");
  return s;
}
export function sanitizeRichHtml(raw) {
  let s = text(raw, 12000);
  s = s.replace(/<(script|style|iframe|object|embed|form|input|button|link|meta|svg|math)[\s\S]*?(?:<\/\1\s*>|\/>)/gi, "");
  s = s.replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  s = s.replace(/\s(?:href|src|xlink:href)\s*=\s*(?:"(?:javascript:|data:text\/html)[^"]*"|'(?:javascript:|data:text\/html)[^']*')/gi, "");
  const allowed = new Set(["p","br","strong","b","em","i","u","ul","ol","li","span","div","h3","h4","blockquote","code"]);
  return s.replace(/<\/?([a-z0-9-]+)([^>]*)>/gi, (m, tag, attrs) => {
    const t = tag.toLowerCase();
    if (!allowed.has(t)) return "";
    if (m.startsWith("</")) return `</${t}>`;
    const cls = /class\s*=\s*"([a-z0-9 _-]+)"/i.exec(attrs)?.[1];
    return `<${t}${cls ? ` class="${cls}"` : ""}>`;
  }).trim();
}
export function normalizeObjectives(v) {
  const arr = Array.isArray(v) ? v : text(v,4000).split(/\r?\n|;/);
  return [...new Set(arr.map((s)=>text(s,240).trim()).filter(Boolean))].slice(0,12);
}
export function normalizeLessonBackground(raw) {
  if (typeof raw === "string" && LESSON_BACKGROUNDS.includes(raw)) return raw;
  if (raw && typeof raw === "object") {
    if (LESSON_BACKGROUNDS.includes(raw.preset)) return raw.preset;
    if (raw.type === "color" && /^#[0-9a-f]{6}$/i.test(raw.value || "")) return { type:"color", value:raw.value };
    if (raw.type === "image" && raw.value) return { type:"image", value:text(raw.value,2048) };
  }
  return "cream";
}
export function normalizeLessonAssets(raw) {
  const out=[]; const seen=new Set();
  for (const a of Array.isArray(raw)?raw:[]) {
    if (!a || typeof a!=="object") continue;
    const id=slug(a.id || a.alt || `asset-${out.length+1}`); if(seen.has(id)) continue;
    const kind=a.kind==="svg_icon"?"svg_icon":"image";
    const svgMarkup=kind==="svg_icon"?sanitizeSvgMarkup(a.svgMarkup):"";
    const url=text(a.url||a.imageUrl,300000).trim();
    if(kind==="svg_icon"?!svgMarkup:!url) continue;
    seen.add(id); out.push({id,kind,alt:text(a.alt,300),...(kind==="svg_icon"?{svgMarkup}:{url})});
    if(out.length>=100) break;
  }
  return out;
}
function layoutOf(el) {
  const l=el?.layout&&typeof el.layout==="object"?el.layout:el||{};
  const n=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
  const zRaw=l.z??el?.z;
  const layout={x:Math.max(0,n(l.x,80)),y:Math.max(0,n(l.y,80)),w:Math.max(20,n(l.w,600)),h:Math.max(20,n(l.h,180))};
  if(Number.isInteger(Number(zRaw))&&Number(zRaw)>=0) layout.z=Number(zRaw);
  return layout;
}
const stripHtmlText=(html)=>text(html,12000).replace(/<[^>]*>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/\s+/g," ").trim();
export function normalizeLessonNarration(rawNarration, elements=[]) {
  const raw=text(rawNarration,4000).trim();
  if(raw&&!/^ghi chú\s*(?:…|\.\.\.)?$/i.test(raw)) return raw;
  return (elements||[]).flatMap((e)=>{
    if(["title","text","note"].includes(e.type)) return [text(e.props?.text,1000).trim()];
    if(e.type==="rich_html") return [stripHtmlText(e.props?.html||"")];
    return [];
  }).filter((s)=>s&&!/^ghi chú\s*(?:…|\.\.\.)?$/i.test(s)).join(". ").slice(0,4000);
}
export function dedupeAdjacentRichHtml(elements=[]) {
  const out=[];
  for(const el of elements||[]){
    if(el?.type==="rich_html"){
      const html=sanitizeRichHtml(el.props?.html||el.props?.text||"");
      if(!html) continue;
      const prev=out[out.length-1];
      if(prev?.type==="rich_html"&&sanitizeRichHtml(prev.props?.html||prev.props?.text||"")===html) continue;
      out.push({...el,props:{...(el.props||{}),html}});
    } else out.push(el);
  }
  return out.map((el,i)=>({...el,order:i}));
}
function inferTemplate(page,index) {
  if(LESSON_TEMPLATES.includes(page.template)) return page.template;
  const types=(page.elements||[]).map(e=>e.type);
  if(types.includes("question")) return "quiz_focus";
  if(types.includes("simulation")) return "step_lab";
  if(types.some(t=>["image","media","icon","decor"].includes(t))) return "split_visual";
  return index===0?"hero_card":"split_visual";
}
export function reindexLessonPages(pages) {
  return (pages||[]).map((p,pi)=>({...p,order:pi,elements:[...(p.elements||[])].sort((a,b)=>(a.order??0)-(b.order??0)).map((e,ei)=>({...e,order:ei}))}));
}
export function moveElementBetweenPages(pages, params={}) {
  const {elementId,fromPageId,toPageId,toIndex=Number.MAX_SAFE_INTEGER}=params;
  const next=clone(pages||[]); let moved=null;
  for(const p of next){ if(fromPageId&&p.id!==fromPageId) continue; const i=(p.elements||[]).findIndex(e=>e.id===elementId); if(i>=0){[moved]=p.elements.splice(i,1);break;} }
  if(!moved) return reindexLessonPages(next);
  const target=next.find(p=>p.id===toPageId)||next[0]; if(!target) return next;
  target.elements.splice(Math.max(0,Math.min(toIndex,target.elements.length)),0,moved);
  return reindexLessonPages(next);
}
export function migrateFreeToFlow(lessonData={}) {
  const src=clone(lessonData)||{}; const assets=normalizeLessonAssets(src.assets); const assetIds=new Set(assets.map(a=>a.id));
  const ensureAsset=(a)=>{if(a&&!assetIds.has(a.id)){assets.push(a);assetIds.add(a.id);} return a?.id;};
  const pages=(Array.isArray(src.pages)?src.pages:[]).map((page,pi)=>{
    const rawEls=[...(page.elements||[])].sort((a,b)=>{
      if(Number.isFinite(a.order)&&Number.isFinite(b.order)&&a.order!==b.order)return a.order-b.order;
      return (Number(a.y??a.layout?.y)||0)-(Number(b.y??b.layout?.y)||0)||(Number(a.x??a.layout?.x)||0)-(Number(b.x??b.layout?.x)||0);
    });
    const mappedElements=rawEls.map((raw,ei)=>{
      let type=raw.type==="image"?"media":raw.type==="decor"?"icon":raw.type;
      if(!LESSON_ELEMENT_TYPES.includes(type)) type="text";
      const layout=layoutOf(raw); const props={...(raw.props||{})};
      props.variant=text(props.variant||"default",40);
      if(type==="media"){
        const url=text(props.imageUrl||props.url,300000);
        if(url&&!props.assetId) props.assetId=ensureAsset({id:`asset-${slug(raw.id||ei)}`,kind:"image",url,alt:text(props.alt,300)});
        props.imageUrl=url;
      }
      if(type==="icon"){
        const iconName=props.iconName||EMOJI_ICON[props.emoji]||"icon-star"; props.iconName=iconName;
        const custom=CUSTOM_LESSON_ICONS.find(a=>a.id===iconName); if(custom) props.assetId=ensureAsset(clone(custom));
        delete props.emoji;
      }
      if(type==="rich_html") props.html=sanitizeRichHtml(props.html||props.text||"");
      const {x:_x,y:_y,w:_w,h:_h,z:_z,...cleanRaw}=raw;
      return {...cleanRaw,id:text(raw.id,100)||`el-${pi}-${ei}`,type,order:ei,span:raw.span==="half"||(!raw.span&&layout.w<560&&!["title","question"].includes(type))?"half":"full",layout,props};
    });
    const elements=dedupeAdjacentRichHtml(mappedElements);
    const narration=normalizeLessonNarration(page.narration,elements);
    return {...page,id:text(page.id,100)||`page-${pi}`,order:Number.isFinite(page.order)?page.order:pi,title:text(page.title,200),template:inferTemplate({...page,elements},pi),layoutMode:LESSON_LAYOUT_MODES.includes(page.layoutMode)?page.layoutMode:"flow",background:normalizeLessonBackground(page.background),narration,elements};
  }).sort((a,b)=>a.order-b.order);
  return {...src,schemaVersion:2,objectives:normalizeObjectives(src.objectives),assets,pages:reindexLessonPages(pages)};
}
export const normalizeLessonV2 = migrateFreeToFlow;

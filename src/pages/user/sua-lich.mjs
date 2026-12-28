// Cách dùng: node sua-lich.mjs đường/dẫn/SchedulePage.jsx
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";

const file = process.argv[2];
if (!file) throw new Error("Thiếu đường dẫn tới SchedulePage.jsx");
let code = readFileSync(file, "utf8");

// Tìm đoạn cũ (bỏ qua khác biệt khoảng trắng/xuống dòng) rồi thay.
function swap(old, next) {
  const pattern = old.trim().split(/\s+/)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
  const re = new RegExp(pattern);
  if (!re.test(code)) throw new Error("Không tìm thấy đoạn:\n" + old);
  code = code.replace(re, () => next);
}

swap(`function WeekView(`, `// Chiều cao còn lại từ đỉnh phần tử tới đáy màn hình.
function useFitHeight() {
  const [node, setNode] = useState(null);
  const [height, setHeight] = useState(520);
  useEffect(() => {
    if (!node) return undefined;
    const fit = () => setHeight(window.innerHeight - node.getBoundingClientRect().top - window.scrollY - 16);
    const observer = new ResizeObserver(fit);
    observer.observe(document.body);
    observer.observe(node.parentElement);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [node]);
  return [setNode, height];
}

function WeekView(`);

// ----- Chế độ tuần: giờ tự co theo màn hình -----
swap(`const height = hours.length * HOUR_HEIGHT;`, `const [fitRef, fitHeight] = useFitHeight();
  const HOUR_HEIGHT = Math.max(32, (fitHeight - 88) / hours.length);
  const height = hours.length * HOUR_HEIGHT;`);
swap(`<div className="max-h-[76vh] overflow-y-auto`, `<div ref={fitRef} style={{ maxHeight: Math.max(360, fitHeight) }} className="overflow-y-auto`);
swap(`px-1 py-2.5 text-center \${isWeekend`, `px-1 py-1 text-center \${isWeekend`);
swap(`mx-auto mt-1 grid h-8 w-8`, `mx-auto mt-0.5 grid h-7 w-7`);
swap(`px-2 py-1.5 text-left shadow-sm`, `px-2 py-0.5 text-left shadow-sm`);
swap(`{duration >= 45 && (`, `{(duration / 60) * HOUR_HEIGHT >= 34 && (`);
swap(`{duration >= 75 && meta && (`, `{(duration / 60) * HOUR_HEIGHT >= 50 && meta && (`);

// ----- Chế độ tháng: lịch bên trái, buổi trong ngày bên phải -----
swap(`const selectedEntries = byDay.get(isoDay(selected));`, `const selectedEntries = byDay.get(isoDay(selected));
  const [fitRef, fitHeight] = useFitHeight();
  const wide = window.innerWidth >= 1024;
  const cellHeight = Math.max(52, (fitHeight * (wide ? 1 : 0.65) - 40) / (cells.length / 7));
  const maxShow = Math.max(0, Math.min(3, Math.floor((cellHeight - 60) / 21)));`);
swap(`<> <div className="overflow-hidden rounded-3xl`, `<div ref={fitRef} className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="overflow-hidden rounded-3xl`);
swap(`</section> </>`, `</section>
    </div>`);
swap(`<section className="mt-4">`, `<section className="min-w-0 overflow-y-auto" style={{ maxHeight: wide ? fitHeight : undefined }}>`);
swap(`sm:grid-cols-2 lg:grid-cols-3`, `sm:grid-cols-2 lg:grid-cols-1`);
swap(`key={date.toISOString()}`, `key={date.toISOString()}
                style={{ minHeight: cellHeight }}`);
swap(`flex min-h-[72px] min-w-0`, `flex min-w-0`);
swap(`transition-colors md:min-h-[118px]`, `transition-colors`);
swap(`list.slice(0, 3)`, `list.slice(0, maxShow)`);
swap(`{list.length > 3 && <span className="hidden text-[11px] font-bold text-[#8A7C63] md:block">+{list.length - 3} buổi</span>}`,
  `{list.length > maxShow && <span className="hidden text-[11px] font-bold text-[#8A7C63] md:block">+{list.length - maxShow} buổi</span>}`);

// ----- Gộp tiêu đề trang vào thanh công cụ -----
const header = /<StudentPageHeader\s[\s\S]*?\n\s*\/>/;
if (!header.test(code)) throw new Error("Không tìm thấy <StudentPageHeader />");
code = code.replace(header, "");
swap(`import StudentPageHeader, { StudentPageLayout }`, `import { StudentPageLayout }`);
swap(`mb-4 rounded-2xl border border-[#E7D9BE] bg-white/85 p-2.5`, `mb-2 rounded-2xl border border-[#E7D9BE] bg-white/85 p-2`);
swap(`<div className="flex items-center gap-1.5"> <button type="button" onClick={() => move(-1)}`, `<button type="button" onClick={() => navigate("/")} aria-label="Về trang chủ" className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#FAF3E3]">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="mr-2 font-display text-xl font-bold text-ink">Lịch học</h1>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => move(-1)}`);
swap(`{v.label} </button> ))} </div>`, `{v.label}
              </button>
            ))}
          </div>
          {isStaff && (
            <PrimaryButton onClick={() => openCreate()}>
              <span className="flex items-center gap-1.5"><Plus className="h-4 w-4" /> Thêm buổi học</span>
            </PrimaryButton>
          )}`);
swap(`mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#EFE6D2] pt-2.5`, `mt-2 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap border-t border-[#EFE6D2] pt-2`);

copyFileSync(file, file + ".bak");
writeFileSync(file, code);
console.log("Đã cập nhật " + file + " (bản cũ: " + file + ".bak)");

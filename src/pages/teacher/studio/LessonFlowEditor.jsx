import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import LessonElementView from "../../../components/studio/LessonElementView.jsx";
import { Button } from "../../../components/ui";
import { pageBackgroundStyle } from "../../../components/studio/pageBackgrounds.jsx";
import "../../../styles/components/studio/lessonFlow.css";

function SortableSection({ el, ed, gameById }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: `element:${el.id}` });
  return (
    <article ref={setNodeRef} data-element-id={el.id}
      className={`lesson-flow__card lesson-flow__card--${el.type} ${el.span==="half"?"is-half":"is-full"} ${ed.selectedId===el.id?"is-highlight":""}`}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity:isDragging?0.55:1 }}
      onClick={()=>ed.selectElement(el.id)}>
      <div className="lesson-flow-editor__bar">
        <Button type="button" className="lesson-flow-editor__handle" title="Kéo để đổi thứ tự hoặc sang trang khác" {...attributes} {...listeners} onClick={(e)=>e.stopPropagation()}>
          <GripVertical /> <span>{el.type}</span>
        </Button>
        <span>#{el.order+1} · {el.span==="half"?"Nửa hàng":"Toàn hàng"}</span>
      </div>
      <LessonElementView el={el} game={gameById[el.props?.gameId]||null} showAnswer assets={ed.doc.assets||[]} />
    </article>
  );
}
export default function LessonFlowEditor({ ed, gameById }) {
  const page=ed.currentPage; const elements=[...(page?.elements||[])].sort((a,b)=>a.order-b.order);
  return (
    <section className={`lesson-flow lesson-flow--${page?.template||"split_visual"}`} style={pageBackgroundStyle(page?.background||"cream")}>
      <h2 className="lesson-flow__page-title">{page?.title || "Trang học"}</h2>
      <SortableContext items={elements.map(e=>`element:${e.id}`)} strategy={verticalListSortingStrategy}>
        <div className="lesson-flow__grid">
          {elements.map(el=><SortableSection key={el.id} el={el} ed={ed} gameById={gameById} />)}
          {!elements.length && <p className="lesson-flow__empty">Trang trống — thêm nội dung từ cột trái.</p>}
        </div>
      </SortableContext>
    </section>
  );
}

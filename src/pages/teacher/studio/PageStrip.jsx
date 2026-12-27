import { useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import LessonCanvas from "../../../components/studio/LessonCanvas.jsx";
import { SortableContext, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

import { Button, Input } from "../../../components/ui";
// PageStrip — dải trang phía dưới editor (§5.6 đặc tả): thumbnail render
// bằng CHÍNH LessonCanvas ở chế độ tĩnh nên hình thu nhỏ không bao giờ
// lệch với trang thật. Thao tác: chọn, thêm, nhân bản, xoá, đổi tên
// (gõ vào ô tên, chốt khi Enter/blur), sắp xếp bằng nút trái/phải.

function PageTitleInput({ value, onCommit }) {
  const [text, setText] = useState(value || "");
  const [focused, setFocused] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (!focused) setText(value || "");
  }
  const commit = () => {
    setFocused(false);
    if (text.trim() !== (value || "").trim()) onCommit(text);
  };
  return (
    <Input variant="plain" eventChange
      value={text}
      onFocus={() => setFocused(true)}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      onClick={(e) => e.stopPropagation()}
      className="studio-page-strip__field admin-flex-grow admin-min-width-zero admin-bg-surface"
      title="Tên trang — Enter để lưu"
    />
  );
}

function MiniBtn({ title, onClick, disabled, danger, children }) {
  return (
    <Button type="button" title={title} disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="studio-page-strip__button admin-bg-surface"
      style={{ color: danger ? "#D64545" : "#1D2E4A" }}>
      {children}
    </Button>
  );
}

function SortablePage({p,i,ed,gameById}) {
  const sort=useSortable({id:`page:${p.id}`});
  const drop=useDroppable({id:`page-drop:${p.id}`});
  return <div ref={(n)=>{sort.setNodeRef(n);drop.setNodeRef(n);}} className="studio-page-strip__block" style={{transform:CSS.Transform.toString(sort.transform),transition:sort.transition,opacity:sort.isDragging?0.55:1,outline:drop.isOver?"3px solid #1B998B":"none",borderRadius:12}}>
    <Button type="button" className="studio-page-strip__drag" title="Kéo để đổi thứ tự trang" {...sort.attributes} {...sort.listeners}><GripVertical /> Trang {i+1}</Button>
    <div className={`studio-strip-thumb ${ed.currentPage?.id===p.id?"is-active":""}`} onClick={()=>ed.selectPage(p.id)} title={p.title||`Trang ${i+1}`}>
      {p.layoutMode==="free" ? <LessonCanvas page={p} gameById={gameById} mode="static" /> : <div className="studio-page-strip__flow-thumb"><strong>{p.title||`Trang ${i+1}`}</strong><span>{p.elements.length} phần tử · Flow</span></div>}
    </div>
    <div className="studio-page-strip__layout admin-flex-row"><span className="studio-page-strip__text admin-muted-text">{i+1}</span><PageTitleInput value={p.title} onCommit={(t)=>ed.renamePage(p.id,t)} /></div>
    <div className="studio-page-strip__layout--2 admin-flex-row">
      <MiniBtn title="Chuyển sang trái" disabled={i===0} onClick={()=>ed.movePage(p.id,-1)}><ChevronLeft className="studio-page-strip__chevron-left" /></MiniBtn>
      <MiniBtn title="Chuyển sang phải" disabled={i===ed.pages.length-1} onClick={()=>ed.movePage(p.id,1)}><ChevronRight className="studio-page-strip__chevron-right" /></MiniBtn>
      <MiniBtn title="Nhân bản trang" onClick={()=>ed.duplicatePage(p.id)}><Copy className="studio-page-strip__copy" /></MiniBtn>
      <MiniBtn title="Xoá trang" danger disabled={ed.pages.length<=1} onClick={()=>ed.removePage(p.id)}><Trash2 className="studio-page-strip__trash2" /></MiniBtn>
    </div>
  </div>;
}
export default function PageStrip({ ed, gameById }) {
  return (
    <div className="studio-page-strip__panel admin-bg-surface studio-pagestrip">
      <div className="studio-strip">
        <SortableContext items={ed.pages.map(p=>`page:${p.id}`)} strategy={horizontalListSortingStrategy}>
          {ed.pages.map((p,i)=><SortablePage key={p.id} p={p} i={i} ed={ed} gameById={gameById} />)}
        </SortableContext>
        <Button type="button" onClick={ed.addPage}
          className="studio-page-strip__button--2 admin-outline-button admin-muted-text admin-flex-row"
          style={{ height: 94 }}>
          <Plus className="studio-page-strip__plus" />
          <span className="studio-page-strip__text--2">Thêm trang</span>
        </Button>
      </div>
    </div>
  );
}

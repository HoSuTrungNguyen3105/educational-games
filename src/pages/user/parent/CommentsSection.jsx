import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import { formatDateTimeVN } from "../../../lib/formatVi.js";

export default function CommentsSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childComments(id));
  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-xl font-bold text-[#1E293B]">Nhận xét của giáo viên</h1>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có nhận xét nào" subtitle="Nhận xét định kỳ của giáo viên về con sẽ hiện ở đây." />
          ) : (
            <div className="space-y-3">
              {data.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm text-[#1E293B] whitespace-pre-wrap">{c.content}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {c.teacherName || "Giáo viên"} · {formatDateTimeVN(c.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

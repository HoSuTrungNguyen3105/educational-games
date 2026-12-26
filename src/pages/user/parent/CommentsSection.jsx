import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import { formatDateTimeVN } from "../../../lib/formatVi.js";

export default function CommentsSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childComments(id));
  return (
    <div className="edu-space-y-4 edu-max-w-3xl">
      <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Nhận xét của giáo viên</h1>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} edu-p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có nhận xét nào" subtitle="Nhận xét định kỳ của giáo viên về con sẽ hiện ở đây." />
          ) : (
            <div className="edu-space-y-3">
              {data.map((c) => (
                <div key={c.id} className="edu-rounded-2xl edu-border edu-border-slate-100 edu-bg-slate-50 edu-p-4">
                  <p className="edu-text-sm edu-text-1e293b edu-whitespace-pre-wrap">{c.content}</p>
                  <p className="edu-text-xs edu-text-slate-400 edu-mt-2-2c9310">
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

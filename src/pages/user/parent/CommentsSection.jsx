import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import { formatDateTimeVN } from "../../../lib/formatVi.js";

export default function CommentsSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childComments(id));
  return (
    <div className="comments-section__block">
      <h1 className="comments-section__title">Nhận xét của giáo viên</h1>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} comments-section__block--2`}>
          {!data?.length ? (
            <EmptyState title="Chưa có nhận xét nào" subtitle="Nhận xét định kỳ của giáo viên về con sẽ hiện ở đây." />
          ) : (
            <div className="comments-section__block--3">
              {data.map((c) => (
                <div key={c.id} className="comments-section__panel admin-bg-surface">
                  <p className="comments-section__text">{c.content}</p>
                  <p className="comments-section__text--2">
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

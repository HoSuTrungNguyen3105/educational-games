import { parentApi } from "../../../services/parentApi.js";
import { ChildReport } from "../ParentPage.jsx";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Tổng quan của con: báo cáo học tập (dùng lại ChildReport) ─────────────
export default function OverviewSection({ child, showToast, go }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.report);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && <ChildReport report={data} onBack={() => go("children")} showToast={showToast} />}
    </SectionState>
  );
}

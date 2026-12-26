import { useCallback, useEffect, useState } from 'react'
import { gameService, resultService } from '../../services/api.js'
import { StampToken, StatusBadge, Loader, ErrorState, EmptyState, ViewToggle, useViewMode, cardGridClass, tableWrapClass } from '../../components/ui'
import { BarChart3, Download } from 'lucide-react'
import { rankMedal } from '../../lib/utils.js'
import { exportCsv } from '../../lib/exportCsv.js'
import { rangeAll } from '../../lib/rangePagination.js'

export default function TeacherResults({ gameId, onBack }) {
  const [game, setGame] = useState(null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setResults(null); setError(null);
    // Bảng xếp hạng + xuất CSV cần toàn bộ kết quả của game → from/to "lấy tất cả".
    Promise.all([gameService.get(gameId), resultService.listByGame(gameId, rangeAll())]).then(([g, r]) => { setGame(g); setResults(r.items); }).catch(e => setError(e.message || "Lỗi tải kết quả"));
  }, [gameId]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="edu-space-y-6">
      <button onClick={onBack} className="edu-text-sm edu-text-8a7c63 edu-hover-text-ink">← Thư viện trò chơi</button>
      {error && <ErrorState onRetry={load} subtitle="Không thể tải kết quả trò chơi." />}
      {!error && !results && <Loader label="Đang tải kết quả..." />}
      {!error && results && (
        <>
          <div className="edu-flex edu-items-center edu-justify-between edu-flex-wrap edu-gap-3">
            <h1 className="edu-font-display edu-text-3xl edu-text-ink">{game ? game.name : "Kết quả"}</h1>
            <div className="edu-flex edu-items-center edu-gap-2">
              <StatusBadge status={game ? game.status : "draft"} />
              <button
                type="button"
                onClick={() => exportCsv(
                  "results.csv",
                  ["Hạng", "Học sinh", "Game", "Điểm", "Đúng/Tổng", "Độ chính xác", "Thời gian (giây)"],
                  results.map((r, i) => [
                    i + 1,
                    r.playerName,
                    game ? game.name : "",
                    r.score,
                    r.totalQuestions > 0 ? `${r.correctAnswers}/${r.totalQuestions}` : "",
                    r.totalQuestions > 0 ? `${r.accuracy}%` : "",
                    r.completionTime,
                  ]),
                )}
                disabled={!results.length}
                title="Xuất CSV"
                className="edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-inline-flex edu-items-center edu-justify-center edu-text-ink-60 edu-hover-text-teal edu-disabled-opacity-40 edu-transition"
              >
                <Download className="edu-w-4 edu-h-4" />
              </button>
            </div>
          </div>
          {results.length === 0 ? (
            <EmptyState icon={<BarChart3 />} title="Chưa có lượt chơi nào" subtitle="Chia sẻ mã vé trò chơi để học sinh tham gia và bạn sẽ thấy kết quả tại đây." />
          ) : (
            <LeaderboardTable results={results} />
          )}
        </>
      )}
    </div>
  );
}

export function LeaderboardTable({ results }) {
  const hasAccuracy = results.some(r => r.totalQuestions > 0);
  const [mode, setMode] = useViewMode("results");
  return (
    <div className="edu-space-y-3">
      <div className="edu-flex edu-items-center edu-justify-between">
        <p className="edu-text-xs edu-font-mono edu-uppercase edu-tracking-wide edu-text-a79a80">{results.length} lượt chơi</p>
        <ViewToggle mode={mode} onChange={setMode} />
      </div>
      {/* Mobile + desktop mode lưới: mỗi học sinh một card ngang */}
      <div className={cardGridClass(mode)}>
        {results.map((r, i) => {
          const medal = rankMedal(i + 1);
          return (
            <div key={r.id} className="note-card edu-p-3 edu-flex edu-items-center edu-gap-3 anim-pop">
              <StampToken icon={medal.icon} ring={medal.ring} size={36} fontSize={i < 3 ? 16 : 13} />
              <div className="edu-flex-1 edu-min-w-0-179d12">
                <p className="edu-font-body edu-text-sm edu-text-ink edu-truncate">{r.playerName}</p>
                <p className="edu-text-11px edu-font-mono edu-text-8a7c63 edu-truncate">
                  {hasAccuracy && r.totalQuestions > 0 ? `${r.correctAnswers}/${r.totalQuestions} (${r.accuracy}%)` : "—"}
                  {" · "}{r.completionTime}s
                </p>
              </div>
              <span className="edu-font-display edu-text-lg edu-text-ink edu-shrink-0">{r.score}</span>
            </div>
          );
        })}
      </div>

      {/* Desktop mode bảng */}
      <div className={`note-card ${tableWrapClass(mode)}`}>
        <table className="edu-w-full edu-text-sm">
          <thead>
            <tr className="edu-text-left edu-text-8a7c63 edu-font-mono edu-text-xs edu-uppercase edu-border-b edu-border-ink-10">
              <th className="edu-px-5 edu-py-3">Hạng</th><th className="edu-px-5 edu-py-3">Học sinh</th><th className="edu-px-5 edu-py-3">Điểm</th>
              {hasAccuracy && <th className="edu-px-5 edu-py-3">Độ chính xác</th>}
              <th className="edu-px-5 edu-py-3">Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => {
              const medal = rankMedal(i + 1);
              return (
                <tr key={r.id} className="edu-border-b edu-border-ink-5 edu-last-border-0">
                  <td className="edu-px-5 edu-py-3"><StampToken icon={medal.icon} ring={medal.ring} size={34} fontSize={i < 3 ? 16 : 13} /></td>
                  <td className="edu-px-5 edu-py-3 edu-font-body edu-text-ink">{r.playerName}</td>
                  <td className="edu-px-5 edu-py-3 edu-font-display edu-text-ink">{r.score}</td>
                  {hasAccuracy && (
                    <td className="edu-px-5 edu-py-3 edu-text-8a7c63">
                      {r.totalQuestions > 0 ? `${r.correctAnswers}/${r.totalQuestions} (${r.accuracy}%)` : "—"}
                    </td>
                  )}
                  <td className="edu-px-5 edu-py-3 edu-text-8a7c63 edu-font-mono">{r.completionTime}s</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
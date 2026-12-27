import { useCallback, useEffect, useState } from 'react'
import { Button, StampToken, StatusBadge, Loader, ErrorState, EmptyState, ViewToggle, useViewMode, cardGridClass, tableWrapClass } from "../../components/ui";
import { gameService, resultService } from '../../services/api.js'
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
    <div className="teacher-results__block">
      <Button onClick={onBack} className="teacher-results__button admin-muted-text">← Thư viện trò chơi</Button>
      {error && <ErrorState onRetry={load} subtitle="Không thể tải kết quả trò chơi." />}
      {!error && !results && <Loader label="Đang tải kết quả..." />}
      {!error && results && (
        <>
          <div className="teacher-results__layout admin-flex-row">
            <h1 className="teacher-results__title">{game ? game.name : "Kết quả"}</h1>
            <div className="teacher-results__layout--2 admin-flex-row">
              <StatusBadge status={game ? game.status : "draft"} />
              <Button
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
                className="teacher-results__button--2 admin-muted-text admin-paper-surface admin-bg-surface"
              >
                <Download className="teacher-results__download" />
              </Button>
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
    <div className="teacher-results__block--2">
      <div className="teacher-results__layout--3 admin-flex-row">
        <p className="teacher-results__text admin-muted-text">{results.length} lượt chơi</p>
        <ViewToggle mode={mode} onChange={setMode} />
      </div>
      {/* Mobile + desktop mode lưới: mỗi học sinh một card ngang */}
      <div className={cardGridClass(mode)}>
        {results.map((r, i) => {
          const medal = rankMedal(i + 1);
          return (
            <div key={r.id} className="teacher-results__layout--4 admin-flex-row note-card anim-pop">
              <StampToken icon={medal.icon} ring={medal.ring} size={36} fontSize={i < 3 ? 16 : 13} />
              <div className="teacher-results__block--3 admin-flex-grow admin-min-width-zero">
                <p className="teacher-results__text--2">{r.playerName}</p>
                <p className="teacher-results__text--3 admin-muted-text">
                  {hasAccuracy && r.totalQuestions > 0 ? `${r.correctAnswers}/${r.totalQuestions} (${r.accuracy}%)` : "—"}
                  {" · "}{r.completionTime}s
                </p>
              </div>
              <span className="teacher-results__text--4">{r.score}</span>
            </div>
          );
        })}
      </div>

      {/* Desktop mode bảng */}
      <div className={`note-card ${tableWrapClass(mode)}`}>
        <table className="teacher-results__table">
          <thead>
            <tr className="teacher-results__table-row admin-muted-text">
              <th className="teacher-results__header-cell">Hạng</th><th className="teacher-results__header-cell">Học sinh</th><th className="teacher-results__header-cell">Điểm</th>
              {hasAccuracy && <th className="teacher-results__header-cell">Độ chính xác</th>}
              <th className="teacher-results__header-cell">Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => {
              const medal = rankMedal(i + 1);
              return (
                <tr key={r.id} className="teacher-results__table-row--2">
                  <td className="teacher-results__cell"><StampToken icon={medal.icon} ring={medal.ring} size={34} fontSize={i < 3 ? 16 : 13} /></td>
                  <td className="teacher-results__cell--2">{r.playerName}</td>
                  <td className="teacher-results__cell--3">{r.score}</td>
                  {hasAccuracy && (
                    <td className="teacher-results__cell--4 admin-muted-text">
                      {r.totalQuestions > 0 ? `${r.correctAnswers}/${r.totalQuestions} (${r.accuracy}%)` : "—"}
                    </td>
                  )}
                  <td className="teacher-results__cell--5 admin-muted-text">{r.completionTime}s</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
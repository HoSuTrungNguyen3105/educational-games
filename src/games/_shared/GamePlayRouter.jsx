import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { gameService, templateService } from '../../services/api.js'
import { Loader } from '../../components/ui'
import { resolveGameKey } from './gameConfigSchema.js'
import { useTemplateHtml } from '../../lib/hooks.js'
import { coopHtmlForTemplate } from '../coop/index.js'
import { learningHtmlForTemplate } from '../learning/index.js'

const PlayGameScreen = lazy(() => import('./PlayGameScreen.jsx'));
const HtmlGameLoader = lazy(() => import('./HtmlGameLoader.jsx'));

const EMPTY_CONFIG = { key: null, schemaVersion: 0, values: {} };

export function GamePlayRouter({ game, questions, players, playerName, onFinish, onQuit, onStateUpdate, template: initialTemplate, userAuth, coopSession }) {
  const [tpl, setTpl] = useState(initialTemplate || null);
  const tid = game?.templateId
    ? (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid || String(game.templateId))
    : null;
  const [loading, setLoading] = useState(!!tid);

  useEffect(() => {
    if (!tid) { setTpl(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    templateService.get(tid)
      .then((t) => { if (active) setTpl(t || null); })
      .catch(() => { if (active) setTpl(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tid]);

  // /api/games chỉ trả config.key — gọi tiếp API cấu hình để lấy values.
  const gameKey = useMemo(() => resolveGameKey({ game, template: tpl }), [game, tpl]);
  const [gameConfig, setGameConfig] = useState(EMPTY_CONFIG);
  const [loadedFor, setLoadedFor] = useState(null);
  const gameId = game?._id?.toString() || game?.id || null;
  const requestKey = gameKey && gameId ? `${gameId}:${gameKey}` : null;
  const configLoading = !!requestKey && loadedFor !== requestKey;

  useEffect(() => {
    if (!requestKey) return;
    let active = true;
    gameService.getConfig(gameId)
      .then((res) => {
        if (!active) return;
        const cfg = res?.config;
        setGameConfig(cfg && cfg.key === gameKey ? cfg : { ...EMPTY_CONFIG, key: gameKey });
        setLoadedFor(requestKey);
      })
      .catch(() => {
        if (!active) return;
        setGameConfig({ ...EMPTY_CONFIG, key: gameKey });
        setLoadedFor(requestKey);
      });
    return () => { active = false; };
  }, [requestKey, gameId, gameKey]);

  // htmlUrl là link file HTML trên Supabase (hoặc HTML thô nếu chưa migration).
  // Riêng 4 game coop: HTML đóng gói cùng frontend (src/games/coop) nên lấy
  // từ registry theo fileName của template, không tải qua mạng.
  const { html: fetchedHtml, loading: fetchedLoading } = useTemplateHtml(tpl);
  const coopHtml = coopHtmlForTemplate(tpl);
  const learningHtml = learningHtmlForTemplate(tpl);
  const htmlContent = coopHtml || learningHtml || fetchedHtml;
  const htmlLoading = (coopHtml || learningHtml) ? false : fetchedLoading;

  if (loading || configLoading || htmlLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-paper py-16">
        <Loader label="Đang tải trò chơi..." />
      </div>
    );
  }

  if (htmlContent && htmlContent.trim() !== "") {
    return (
      <div className="relative flex-1 flex flex-col min-h-0">
      <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-paper py-16"><Loader label="Đang tải trò chơi..." /></div>}>
        <HtmlGameLoader htmlContent={htmlContent} game={game} questions={questions} players={players} playerName={playerName} playMode={coopSession ? "multiplayer" : (tpl?.playMode || "solo")} onFinish={onFinish} onQuit={onQuit} onStateUpdate={onStateUpdate} userAuth={userAuth} coopSessionId={coopSession?.sessionId} coopOpponent={coopSession ? { acceptedBy: coopSession.fromUserId, acceptedByName: coopSession.fromName } : null} gameKey={gameKey} gameConfig={gameConfig} />
      </Suspense>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-paper py-16"><Loader label="Đang tải câu hỏi..." /></div>}>
      <PlayGameScreen game={game} questions={questions} onFinish={onFinish} />
    </Suspense>
  );
}

export default GamePlayRouter;
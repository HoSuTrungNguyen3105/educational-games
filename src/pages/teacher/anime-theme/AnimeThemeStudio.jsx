// AnimeThemeStudio.jsx — chuyển nguyên trang Anime UI Lab · Theme Studio
// từ repo HoSuTrungNguyen3105/anime-theme-studio (App.jsx) vào khu quản trị
// EduPlay. Chỉ đổi: tên component, id neo (tránh hash router), nút cuộn tới
// gallery thay cho href="#gallery", phím T bỏ qua khi đang gõ trong select.
// CSS scope dưới .anime-theme-studio (styles.css); wrapper kiểm quyền ở
// ../AnimeThemePage.jsx (admin + anime_theme.view, backend chốt lại).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Input } from "../../../components/ui";
import { components, countsByGroup, groups } from './registry.js';
import {
  DEFAULT_THEME,
  PRESETS,
  TOKENS,
  loadTheme,
  saveTheme,
  themeToStyle,
} from './theme/theme.js';
import ThemePanel from './theme/ThemePanel.jsx';
import { systemService } from '../../../services/api.js';
import { cacheAnimeTheme, loadSiteConfig } from '../../../lib/siteConfig.js';
import { animeThemeFromTokens, animeThemeToTokens } from '../../../lib/animeTheme.js';
import useInView from './lib/useInView.js';
import highlight from './lib/highlight.js';
import '../../../styles/pages/teacher/anime-theme/styles.css';

export const MangaSfx = () => (
  <div className="vfx-stage sfx-stage">
    <style>{`
      .sfx-stage { background: hsl(calc(47deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(93% * var(--tk-light, 1)), 97%)); overflow: hidden; }
      .sfx-burst {
        position: absolute;
        inset: -30%;
        background: repeating-conic-gradient(from 0deg, #17171a 0deg 1.4deg, transparent 1.4deg 6deg);
        mask-image: radial-gradient(circle, transparent 22%, #000 40%, #000 62%, transparent 80%);
        animation: sfx-spin calc(var(--tk-speed, 1) * 9s) linear infinite;
      }
      .sfx-word {
        position: relative;
        font: 900 46px/0.9 'Zen Kaku Gothic New', 'Be Vietnam Pro', sans-serif;
        letter-spacing: -2px;
        color: #17171a;
        text-shadow: 4px 4px 0 hsl(calc(47deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(93% * var(--tk-light, 1)), 97%)), 8px 8px 0 #17171a;
        rotate: -9deg;
        animation: sfx-pop calc(var(--tk-speed, 1) * 2.4s) cubic-bezier(.2, 1.2, .3, 1) infinite;
      }
      .sfx-word--small {
        position: absolute;
        font: 900 15px/1 'Zen Kaku Gothic New', sans-serif;
        color: #17171a;
        rotate: 8deg;
        translate: 78px -46px;
        animation: sfx-wobble calc(var(--tk-speed, 1) * 1.8s) ease-in-out infinite;
      }
      .sfx-dot { position: absolute; width: 5px; height: 5px; border-radius: 50%; background: #17171a; animation: sfx-dot calc(var(--tk-speed, 1) * 1.6s) ease-out infinite; animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s)); }
      @keyframes sfx-pop { 0%, 100% { scale: .94; } 45% { scale: 1.06; } }
      @keyframes sfx-spin { to { rotate: 360deg; } }
      @keyframes sfx-wobble { 0%, 100% { rotate: 8deg; translate: 78px -46px; } 50% { rotate: 13deg; translate: 84px -52px; } }
      @keyframes sfx-dot { 0% { opacity: 0; scale: .3; translate: 0 0; } 25% { opacity: 1; } 100% { opacity: 0; scale: 1; translate: var(--dx) var(--dy); } }
    `}</style>
    <div className="sfx-burst" aria-hidden="true" />
    <span className="sfx-word">ドン！</span>
    <span className="sfx-word--small">DON!</span>
    {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
      <span
        key={index}
        className="sfx-dot"
        aria-hidden="true"
        style={{
          '--delay': `${index * 0.14}s`,
          '--dx': `${Math.cos((index / 8) * Math.PI * 2) * 96}px`,
          '--dy': `${Math.sin((index / 8) * Math.PI * 2) * 96}px`,
        }}
      />
    ))}
  </div>
);

// Mot the trong luoi: chi mount preview khi gan viewport.
function PreviewCard({ item, index, onOpen, zoom }) {
  const [ref, inView] = useInView();
  const { Component } = item;

  return (
    <article className="component-card" ref={ref}>
      <div
        className="component-frame"
        role="button"
        tabIndex={0}
        onClick={() => onOpen(item)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpen(item);
          }
        }}
        aria-label={'Xem chi tiết ' + item.title}
      >
        <div className="component-slot" style={{ '--tk-zoom': zoom }}>
          {inView ? <Component /> : <div className="component-ghost" aria-hidden="true" />}
        </div>
        <span className="component-open">Xem chi tiết ↗</span>
      </div>
      <div className="component-meta">
        <div>
          <h3>{item.title}</h3>
          <p>
            <code>{item.slug}</code>
            <span className="dot" aria-hidden="true">·</span>
            <span>{item.tags.slice(0, 2).join(', ')}</span>
          </p>
        </div>
        <span className="component-index">{String(index + 1).padStart(2, '0')}</span>
      </div>
    </article>
  );
}

function DetailModal({ item, onClose, zoom, themeStyle }) {
  const [tab, setTab] = useState('preview');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const { Component } = item;
  const group = groups.find((entry) => entry.id === item.group);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <div className="modal-panel" onClick={(event) => event.stopPropagation()}>
        <header className="modal-head">
          <div>
            <span className="modal-group">{group ? group.label : ''}</span>
            <h2>{item.title}</h2>
            <p><code>{item.slug}</code> · {item.tags.join(' · ')}</p>
          </div>
          <Button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">✕</Button>
        </header>

        <div className="modal-tabs">
          <Button type="button" className={tab === 'preview' ? 'is-active' : ''} onClick={() => setTab('preview')}>Xem trước</Button>
          <Button type="button" className={tab === 'code' ? 'is-active' : ''} onClick={() => setTab('code')}>Mã nguồn</Button>
          <Button type="button" className="modal-copy" onClick={copy}>{copied ? 'Đã chép ✓' : 'Chép mã'}</Button>
        </div>

        {tab === 'preview' ? (
          <div className="modal-stage">
            <div className="component-slot" style={{ '--tk-zoom': zoom, ...themeStyle }}>
              <Component />
            </div>
          </div>
        ) : (
          <pre className="modal-code"><code dangerouslySetInnerHTML={{ __html: highlight(item.code) }} /></pre>
        )}
      </div>
    </div>
  );
}

export default function AnimeThemeStudio() {
  const [theme, setTheme] = useState(() => (typeof window === 'undefined' ? DEFAULT_THEME : loadTheme()));
  const [scope, setScope] = useState('preview');
  const [panelOpen, setPanelOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [active, setActive] = useState(null);
  const [applyWeb, setApplyWeb] = useState({ enabled: false, applyHome: true, applyToast: true, loadingStyle: 'current' });
  const [applyStatus, setApplyStatus] = useState('');

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Nạp theme đang áp dụng trên web (nếu admin đã lưu) để studio mở đúng
  // trạng thái hiện hành thay vì bản nháp localStorage của máy này.
  useEffect(() => {
    let alive = true;
    systemService.getConfig()
      .then((cfg) => {
        if (!alive || !cfg?.animeTheme) return;
        const saved = cacheAnimeTheme(cfg.animeTheme);
        setApplyWeb({ enabled: saved.enabled, applyHome: saved.applyHome, applyToast: saved.applyToast, loadingStyle: saved.loadingStyle });
        if (saved.enabled) setTheme(animeThemeToTokens(saved));
      })
      .catch(() => { /* chưa đọc được cấu hình thì giữ bản nháp local */ });
    return () => { alive = false };
  }, []);

  const applyToWeb = useCallback(async () => {
    setApplyStatus('saving');
    try {
      const preset = PRESETS.find((item) => Object.keys(item.theme).every(
        (key) => Math.abs(item.theme[key] - theme[key]) < 0.001,
      ));
      const nextTheme = animeThemeFromTokens(theme, { ...applyWeb, preset: preset?.id || 'tuỳ chỉnh' });
      await systemService.saveConfig({ animeTheme: nextTheme });
      cacheAnimeTheme(nextTheme);
      await loadSiteConfig({ force: true });
      setApplyStatus('saved');
    } catch (e) {
      setApplyStatus(e?.message || 'Không lưu được Anime Theme vào web');
    }
  }, [theme, applyWeb]);

  // Phim tat: T mo bang theme, Esc dong.
  useEffect(() => {
    const onKey = (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement || event.target?.isContentEditable) return;
      if (event.key === 't' || event.key === 'T') setPanelOpen((value) => !value);
      if (event.key === 'Escape') setPanelOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const setToken = useCallback((key, value) => {
    setTheme((current) => ({ ...current, [key]: value }));
  }, []);

  const applyPreset = useCallback((preset) => {
    setTheme((current) => ({ ...current, ...preset.theme }));
  }, []);

  const reset = useCallback(() => setTheme({ ...DEFAULT_THEME }), []);

  const filtered = useMemo(() => {
    const key = query.trim().toLowerCase();
    return components.filter((item) => {
      if (group !== 'all' && item.group !== group) return false;
      if (!key) return true;
      return [item.title, item.slug, item.group, ...item.tags].join(' ').toLowerCase().includes(key);
    });
  }, [query, group]);

  const themeStyle = themeToStyle(theme);
  const customised = TOKENS.some((token) => Math.abs(theme[token.key] - token.neutral) > 0.001);
  const activePreset = PRESETS.find((preset) => preset.id !== 'goc' && Object.keys(preset.theme).every(
    (key) => Math.abs(preset.theme[key] - theme[key]) < 0.001,
  ));
  

  return (
    <div className="app">
      <div className="app-glow" aria-hidden="true" />
      <div className="page-wrap" data-themed={scope === 'all'} style={scope === 'all' ? themeStyle : undefined}>

      <header className="site-head">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">彩</span>
          <div>
            <strong>Anime UI Lab <em>Theme Studio</em></strong>
            <span>{components.length} component · điều chỉnh bằng token</span>
          </div>
        </div>
        <div className="head-actions">
          <span className={'theme-state' + (customised ? ' is-custom' : '')}>
            {customised ? (activePreset ? activePreset.name : 'Theme tuỳ chỉnh') : 'Bản gốc'}
          </span>
          <Button type="button" className="head-btn" onClick={() => setPanelOpen((value) => !value)}>
            Bảng theme <kbd>T</kbd>
          </Button>
        </div>
      </header>

      <section className="hero">
        <p className="hero-eyebrow"><span className="pulse-dot" /> {components.length} component · {TOKENS.length} token</p>
        <h1>Đổi token,<br />cả thư viện đổi theo.</h1>
        {/* <MangaSfx/> */}
        <p className="hero-copy">
          Mỗi component đọc màu và thời lượng animation qua biến CSS. Chỉnh ở bảng bên phải
          và xem toàn bộ {components.length} component cập nhật ngay — không cần tải lại trang.
          Khi vừa ý, xuất CSS hoặc JSON để dán vào dự án của bạn.
        </p>
        <div className="hero-actions">
          <Button type="button" className="cta" onClick={() => setPanelOpen(true)}>Mở bảng theme <span aria-hidden="true">→</span></Button>
          <Button type="button" className="cta cta-ghost" onClick={() => document.getElementById('ats-gallery')?.scrollIntoView({ behavior: 'smooth' })}>Xem component</Button>
        </div>
      </section>

      <section className="toolbar" id="ats-gallery">
        <label className="search">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <Input variant="plain" eventChange
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo tên, mã component hoặc thẻ..."
            aria-label="Tìm component"
          />
          {query && <Button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Xóa tìm kiếm">✕</Button>}
        </label>

        <div className="filters" role="tablist" aria-label="Lọc theo nhóm">
          <Button
            type="button"
            role="tab"
            aria-selected={group === 'all'}
            className={group === 'all' ? 'is-active' : ''}
            onClick={() => setGroup('all')}
          >
            Tất cả <b>{components.length}</b>
          </Button>
          {groups.map((entry) => (
            <Button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={group === entry.id}
              className={group === entry.id ? 'is-active' : ''}
              onClick={() => setGroup(entry.id)}
              title={entry.note}
            >
              {entry.label} <b>{countsByGroup[entry.id]}</b>
            </Button>
          ))}
        </div>

        <label className="zoom">
          <span>Phóng</span>
          <Input variant="plain" eventChange
            type="range"
            min="0.6"
            max="1.6"
            step="0.05"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            aria-label="Phóng khung xem trước"
          />
          <b>{Math.round(zoom * 100)}%</b>
        </label>
      </section>

      <div className={'stage' + (scope === 'preview' ? ' is-themed' : '')} style={scope === 'preview' ? themeStyle : undefined}>
        {filtered.length ? (
          <div className="component-grid">
            {filtered.map((item, index) => (
              <PreviewCard key={item.id} item={item} index={index} onOpen={setActive} zoom={zoom} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <span aria-hidden="true">空</span>
            <p>Không có component nào khớp “{query}”.</p>
            <Button type="button" onClick={() => { setQuery(''); setGroup('all'); }}>Xóa bộ lọc</Button>
          </div>
        )}
      </div>

      <section className="about" id="ats-about">
        <h2>Cách theme hoạt động</h2>
        <p>
          Không có runtime nào chen giữa: component chỉ đọc biến CSS. Token được gắn lên một phần tử bọc,
          mọi thứ bên trong tự kế thừa, nên cùng một component có thể mang hai theme khác nhau trên cùng trang.
        </p>
        <div className="about-grid">
          <div><h3>1 · Chỉnh</h3><p>Năm token: sắc màu, bão hoà, độ sáng, tương phản và tốc độ animation.</p></div>
          <div><h3>2 · So sánh</h3><p>Đổi phạm vi để áp theme lên khung xem trước hoặc lên toàn trang.</p></div>
          <div><h3>3 · Xuất</h3><p>Tải CSS hoặc JSON, dán vào dự án và mọi component nhận cùng bộ token.</p></div>
        </div>
      </section>

      <footer className="site-foot">
        <span>Anime UI Lab · Theme Studio · không liên kết với bất kỳ studio hay tựa anime nào.</span>
        <span>React + Vite · không thư viện ngoài</span>
      </footer>

      </div>

      <ThemePanel
        theme={theme}
        setToken={setToken}
        applyPreset={applyPreset}
        reset={reset}
        scope={scope}
        setScope={setScope}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        applyWeb={applyWeb}
        setApplyWeb={setApplyWeb}
        onApplyWeb={applyToWeb}
        applyStatus={applyStatus}
      />

      {active && (
        <DetailModal
          item={active}
          onClose={() => setActive(null)}
          zoom={zoom}
          themeStyle={themeStyle}
        />
      )}
    </div>
  );
}

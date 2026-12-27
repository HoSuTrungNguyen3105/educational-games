import { useState } from 'react';
import { Button, Input } from "../../../../components/ui";
import {
  PRESETS,
  TOKENS,
  presetMatches,
  serializeCss,
  serializeJson,
  swatches,
  tokenLabel,
} from './theme.js';
import download from '../lib/download.js';

function Slider({ token, value, onChange }) {
  const id = 'token-' + token.key.slice(2);
  return (
    <div className="token">
      <div className="token-head">
        <label htmlFor={id}>{token.label}</label>
        <Button
          type="button"
          className="token-value"
          title="Bấm để trả về giá trị gốc"
          onClick={() => onChange(token.neutral)}
        >
          {tokenLabel(token, { [token.key]: value })}
        </Button>
      </div>
      <Input variant="plain" eventChange
        id={id}
        type="range"
        min={token.min}
        max={token.max}
        step={token.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--fill': ((value - token.min) / (token.max - token.min)) * 100 + '%' }}
      />
      <p className="token-hint">{token.hint}</p>
    </div>
  );
}

export default function ThemePanel({ theme, setToken, applyPreset, reset, scope, setScope, open, onClose, applyWeb, setApplyWeb, onApplyWeb, applyStatus }) {
  const [copied, setCopied] = useState('');

  const copy = async (kind) => {
    const text = kind === 'json' ? serializeJson(theme) : serializeCss(theme);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };

  const tone = swatches(theme);

  return (
    <aside className={'panel' + (open ? ' is-open' : '')} aria-label="Bảng điều khiển theme">
      <div className="panel-head">
        <div>
          <h2>Theme Studio</h2>
          <p>Chỉnh token, xem 46 component đổi theo thời gian thực.</p>
        </div>
        <Button type="button" className="panel-close" onClick={onClose} aria-label="Đóng bảng theme">✕</Button>
      </div>

      <section className="panel-block">
        <h3>Bảng màu</h3>
        <div className="swatch-row" aria-hidden="true">
          {tone.map((color, index) => (
            <span key={index} className="swatch" style={{ background: color }} />
          ))}
        </div>
      </section>

      <section className="panel-block">
        <h3>Gói sẵn</h3>
        <div className="preset-grid">
          {PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              className={'preset' + (presetMatches(theme, preset) ? ' is-active' : '')}
              onClick={() => applyPreset(preset)}
              title={preset.note}
            >
              <span className="preset-dots" aria-hidden="true">
                {swatches(preset.theme, 4).map((color, index) => (
                  <i key={index} style={{ background: color }} />
                ))}
              </span>
              <span className="preset-name">{preset.name}</span>
            </Button>
          ))}
        </div>
      </section>

      <section className="panel-block">
        <h3>Token</h3>
        {TOKENS.map((token) => (
          <Slider
            key={token.key}
            token={token}
            value={theme[token.key]}
            onChange={(value) => setToken(token.key, value)}
          />
        ))}
      </section>

      <section className="panel-block">
        <h3>Phạm vi áp dụng</h3>
        <div className="segmented" role="group" aria-label="Phạm vi áp dụng theme">
          <Button
            type="button"
            className={scope === 'preview' ? 'is-active' : ''}
            onClick={() => setScope('preview')}
          >
            Chỉ khung xem trước
          </Button>
          <Button
            type="button"
            className={scope === 'all' ? 'is-active' : ''}
            onClick={() => setScope('all')}
          >
            Toàn trang
          </Button>
        </div>
        <p className="token-hint">
          Đặt vào khung xem trước để so sánh trực tiếp với giao diện gốc của gallery.
        </p>
      </section>

      <section className="panel-block">
        <h3>Áp dụng vào web</h3>
        <div className="apply-web">
          <label>
            <Input variant="plain" eventChange type="checkbox" checked={Boolean(applyWeb?.enabled)}
              onChange={(e) => setApplyWeb?.({ ...applyWeb, enabled: e.target.checked })} />
            Bật Anime Theme trên web
          </label>
          <label>
            <Input variant="plain" eventChange type="checkbox" checked={applyWeb?.applyHome !== false}
              onChange={(e) => setApplyWeb?.({ ...applyWeb, applyHome: e.target.checked })} />
            Áp dụng cho trang chủ
          </label>
          <label>
            <Input variant="plain" eventChange type="checkbox" checked={applyWeb?.applyToast !== false}
              onChange={(e) => setApplyWeb?.({ ...applyWeb, applyToast: e.target.checked })} />
            Áp dụng cho thông báo hệ thống
          </label>
          <Button type="button" onClick={onApplyWeb} disabled={applyStatus === 'saving'}>
            {applyStatus === 'saving' ? 'Đang lưu…' : 'Lưu & áp dụng vào web'}
          </Button>
          <p>{applyStatus === 'saved'
            ? 'Đã lưu API — trang chủ và thông báo hệ thống nhận theme ngay.'
            : applyStatus && applyStatus !== 'saving'
              ? applyStatus
              : 'Lưu token hiện tại vào cấu hình hệ thống; mọi thiết bị cùng nhận qua public-config.'}</p>
        </div>
      </section>

      <section className="panel-block">
        <h3>Xuất</h3>
        <div className="export-grid">
          <Button type="button" className="export-btn" onClick={() => copy('css')}>
            {copied === 'css' ? 'Đã chép ✓' : 'Chép CSS'}
          </Button>
          <Button type="button" className="export-btn" onClick={() => copy('json')}>
            {copied === 'json' ? 'Đã chép ✓' : 'Chép JSON'}
          </Button>
          <Button
            type="button"
            className="export-btn"
            onClick={() => download('anime-ui-theme.css', serializeCss(theme), 'text/css;charset=utf-8')}
          >
            Tải .css
          </Button>
          <Button
            type="button"
            className="export-btn"
            onClick={() => download('anime-ui-theme.json', serializeJson(theme), 'application/json')}
          >
            Tải .json
          </Button>
        </div>
        <Button type="button" className="reset-btn" onClick={reset}>Trả về bản gốc</Button>
      </section>
    </aside>
  );
}

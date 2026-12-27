// Nhom dieu khien (controls): nut, toggle, thanh chi so, loader, thong bao
// mang ngon ngu thi giac cua game anime va giao dien he thong.
import { useEffect, useState } from 'react';
import { Button, Input } from "../../../../components/ui";

export const MangaButton = () => (
  <div className="vfx-stage manga-btn-stage">
    <style>{`
      .manga-btn-stage { background: hsl(calc(44deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(91% * var(--tk-light, 1)), 97%)); }
      .manga-btn-stage::before {
        content: '';
        position: absolute;
        inset: 0;
        background-image: radial-gradient(#17171a22 1.4px, transparent 1.4px);
        background-size: 9px 9px;
      }
      .manga-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 13px 22px;
        border: 2.5px solid #17171a;
        border-radius: 4px;
        background: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%));
        color: #17171a;
        font: 700 13px/1 'Be Vietnam Pro', sans-serif;
        letter-spacing: 1.4px;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 5px 5px 0 #17171a;
        transition: translate .12s ease, box-shadow .12s ease;
        overflow: hidden;
        animation: manga-btn-nudge calc(var(--tk-speed, 1) * 3.4s) ease-in-out infinite;
      }
      .manga-btn:hover { translate: 3px 3px; box-shadow: 2px 2px 0 #17171a; }
      .manga-btn:active { translate: 5px 5px; box-shadow: 0 0 0 #17171a; }
      .manga-btn::after {
        content: '';
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(-32deg, #17171a12 0 5px, transparent 5px 12px);
        pointer-events: none;
      }
      .manga-btn-arrow { font-size: 15px; line-height: 0; animation: manga-btn-arrow calc(var(--tk-speed, 1) * 1.6s) ease-in-out infinite; }
      .manga-btn-tag {
        position: absolute;
        top: -13px;
        right: -12px;
        padding: 3px 7px;
        background: hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%));
        color: #fff;
        font: 700 8px/1 'Be Vietnam Pro', sans-serif;
        letter-spacing: 1.4px;
        rotate: 8deg;
        border: 2px solid #17171a;
        z-index: 2;
      }
      @keyframes manga-btn-nudge { 0%, 100% { rotate: 0deg; } 50% { rotate: -1.2deg; } }
      @keyframes manga-btn-arrow { 0%, 100% { translate: 0 0; } 50% { translate: 4px 0; } }
    `}</style>
    <Button className="manga-btn">
      <span className="manga-btn-tag">MỚI</span>
      Bắt đầu hành trình
      <span className="manga-btn-arrow" aria-hidden="true">➜</span>
    </Button>
  </div>
);

export const HologramToggle = () => {
  const [on, setOn] = useState(true);
  return (
    <div className="vfx-stage holo-stage">
      <style>{`
        .holo-stage { background: hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(47% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)); }
        .holo-toggle {
          display: flex;
          align-items: center;
          gap: 14px;
          cursor: pointer;
          background: none;
          border: 0;
          color: hsl(calc(201deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(87% * var(--tk-light, 1)), 97%));
          font: 500 11px/1 'Be Vietnam Pro', sans-serif;
          letter-spacing: 2px;
        }
        .holo-track {
          position: relative;
          width: 62px;
          height: 30px;
          border-radius: 4px;
          background: linear-gradient(hsl(calc(207deg + (var(--tk-hue, 0) * 1deg)) calc(56% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%)), hsl(calc(210deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)));
          border: 1px solid hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.239);
          box-shadow: inset 0 0 14px #000, 0 0 18px hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.102);
          transition: border-color .3s, box-shadow .3s;
          overflow: hidden;
        }
        .holo-track::before {
          content: '';
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(90deg, hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.149) 0 1px, transparent 1px 6px);
          opacity: .7;
        }
        .holo-track--on { border-color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.667); box-shadow: inset 0 0 14px #000, 0 0 24px hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.333); }
        .holo-knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 24px;
          height: 22px;
          border-radius: 2px;
          background: linear-gradient(hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%)), hsl(calc(195deg + (var(--tk-hue, 0) * 1deg)) calc(85% * var(--tk-sat, 1)) min(calc(29% * var(--tk-light, 1)), 97%)));
          box-shadow: 0 0 14px hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.6);
          transition: translate .32s cubic-bezier(.4, 1.3, .5, 1), background .3s;
          clip-path: polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px);
        }
        .holo-track--on .holo-knob { translate: 30px 0; }
        .holo-state { font-size: 10px; letter-spacing: 2.4px; color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%)); min-width: 34px; }
        .holo-label { display: grid; gap: 3px; text-align: left; }
        .holo-label small { font-size: 8px; letter-spacing: 2px; color: hsl(calc(197deg + (var(--tk-hue, 0) * 1deg)) calc(42% * var(--tk-sat, 1)) min(calc(42% * var(--tk-light, 1)), 97%)); }
      `}</style>
      <Button className="holo-toggle" onClick={() => setOn((value) => !value)} aria-pressed={on}>
        <span className={`holo-track${on ? ' holo-track--on' : ''}`}><span className="holo-knob" /></span>
        <span className="holo-label">
          <small>NGUỒN NĂNG LƯỢNG</small>
          <span>Lõi phản ứng</span>
        </span>
        <span className="holo-state">{on ? 'BẬT' : 'TẮT'}</span>
      </Button>
    </div>
  );
};

export const SkewNavBar = () => {
  const items = ['Trang chủ', 'Nhân vật', 'Tập phim', 'Bảng xếp hạng'];
  const [active, setActive] = useState(0);
  return (
    <div className="vfx-stage skewnav-stage">
      <style>{`
        .skewnav-stage { background: linear-gradient(150deg, hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(20% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%)), hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(22% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%))); }
        .skewnav {
          display: flex;
          gap: 5px;
          padding: 6px;
          background: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(21% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%));
          border: 1px solid #ffffff17;
          border-radius: 8px;
          box-shadow: 0 16px 34px -20px #000;
        }
        .skewnav-item {
          position: relative;
          padding: 9px 13px;
          border: 0;
          background: none;
          color: #8b8fa3;
          font: 600 10.5px/1 'Be Vietnam Pro', sans-serif;
          letter-spacing: .6px;
          cursor: pointer;
          transition: color .25s;
          clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
        }
        .skewnav-item:hover { color: hsl(calc(230deg + (var(--tk-hue, 0) * 1deg)) calc(32% * var(--tk-sat, 1)) min(calc(93% * var(--tk-light, 1)), 97%)); }
        .skewnav-item--active { color: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(23% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)); }
        .skewnav-bg {
          position: absolute;
          inset: 0;
          background: linear-gradient(100deg, hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)), hsl(calc(17deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%)));
          clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
          z-index: -1;
          opacity: 0;
          transition: opacity .2s;
        }
        .skewnav-item--active .skewnav-bg { opacity: 1; }
        .skewnav-item span { position: relative; }
        .skewnav-item span::before {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: -4px;
          height: 1px;
          background: currentColor;
          scale: 0 1;
          transition: scale .25s;
        }
        .skewnav-item:hover span::before { scale: 1 1; }
      `}</style>
      <nav className="skewnav" aria-label="Điều hướng mẫu">
        {items.map((item, index) => (
          <Button
            key={item}
            className={`skewnav-item${index === active ? ' skewnav-item--active' : ''}`}
            onClick={() => setActive(index)}
          >
            <span className="skewnav-bg" aria-hidden="true" />
            <span>{item}</span>
          </Button>
        ))}
      </nav>
    </div>
  );
};

export const HeartHealthBar = () => (
  <div className="vfx-stage heart-stage">
    <style>{`
      .heart-stage { background: radial-gradient(circle at 50% 40%, hsl(calc(341deg + (var(--tk-hue, 0) * 1deg)) calc(71% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)), hsl(calc(330deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 72%); }
      .heart-wrap { width: 250px; font-family: 'Be Vietnam Pro', sans-serif; }
      .heart-top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 7px; }
      .heart-name { font-size: 11px; font-weight: 700; letter-spacing: 1.6px; color: hsl(calc(348deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(94% * var(--tk-light, 1)), 97%)); }
      .heart-value { font-size: 10px; color: hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%)); font-variant-numeric: tabular-nums; }
      .heart-track {
        position: relative;
        height: 15px;
        border-radius: 3px;
        background: hsl(calc(343deg + (var(--tk-hue, 0) * 1deg)) calc(64% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%));
        border: 1px solid hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.239);
        overflow: hidden;
        box-shadow: inset 0 2px 6px #000;
      }
      .heart-fill {
        position: absolute;
        inset: 0 auto 0 0;
        width: var(--w);
        background: linear-gradient(90deg, hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)), hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(75% * var(--tk-light, 1)), 97%)) 70%, hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(91% * var(--tk-light, 1)), 97%)));
        box-shadow: 0 0 16px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.6);
        animation: heart-pulse calc(var(--tk-speed, 1) * 2.2s) ease-in-out infinite;
      }
      .heart-fill::after {
        content: '';
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(90deg, #00000038 0 2px, transparent 2px 9px);
      }
      .heart-ghost { position: absolute; inset: 0 auto 0 0; width: var(--ghost); background: #ffffff26; }
      .heart-segs { position: absolute; inset: 0; background-image: repeating-linear-gradient(90deg, transparent 0 24px, hsl(calc(330deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 24px 25px); }
      .heart-hearts { display: flex; gap: 3px; margin-top: 8px; }
      .heart-hearts i { width: 9px; height: 9px; background: hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)); rotate: 45deg; clip-path: polygon(50% 100%, 0 30%, 25% 0, 50% 22%, 75% 0, 100% 30%); box-shadow: 0 0 8px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.6); animation: heart-beat calc(var(--tk-speed, 1) * 1.8s) ease-in-out infinite; animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s)); }
      @keyframes heart-pulse { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.35); } }
      @keyframes heart-beat { 0%, 100% { scale: 1; } 40% { scale: 1.28; } }
    `}</style>
    <div className="heart-wrap">
      <div className="heart-top"><span className="heart-name">KAZE · CẤP 42</span><span className="heart-value">1.180 / 1.500</span></div>
      <div className="heart-track">
        <span className="heart-ghost" style={{ '--ghost': '86%' }} />
        <span className="heart-fill" style={{ '--w': '78%' }} />
        <span className="heart-segs" />
      </div>
      <div className="heart-hearts">
        {Array.from({ length: 8 }, (_, index) => (
          <i key={index} style={{ '--delay': `${index * 0.12}s`, opacity: index > 5 ? 0.18 : 1 }} />
        ))}
      </div>
    </div>
  </div>
);

export const SummonLoader = () => (
  <div className="vfx-stage loader-stage">
    <style>{`
      .loader-stage { background: radial-gradient(circle at 50% 50%, hsl(calc(257deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(250deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 70%); }
      .loader-runes { position: absolute; width: 150px; height: 150px; animation: loader-spin calc(var(--tk-speed, 1) * 9s) linear infinite; }
      .loader-runes circle { fill: none; stroke: hsl(calc(256deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(77% * var(--tk-light, 1)), 97%)); stroke-opacity: .35; stroke-width: 1; stroke-dasharray: 2 7; }
      .loader-arc { position: absolute; width: 108px; height: 108px; border-radius: 50%; border: 2px solid transparent; border-top-color: hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(95% * var(--tk-sat, 1)) min(calc(85% * var(--tk-light, 1)), 97%)); border-right-color: hsl(calc(262deg + (var(--tk-hue, 0) * 1deg)) calc(83% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.6); animation: loader-spin calc(var(--tk-speed, 1) * 1.5s) cubic-bezier(.5, .1, .3, .9) infinite; filter: drop-shadow(0 0 8px hsl(calc(262deg + (var(--tk-hue, 0) * 1deg)) calc(83% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%))); }
      .loader-arc--rev { width: 78px; height: 78px; border-top-color: hsl(calc(187deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%)); border-right-color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(91% * var(--tk-sat, 1)) min(calc(36% * var(--tk-light, 1)), 97%) / 0.533); animation-duration: calc(var(--tk-speed, 1) * 2.1s); animation-direction: reverse; }
      .loader-core { position: absolute; width: 34px; height: 34px; border-radius: 50%; background: radial-gradient(circle, #fff, hsl(calc(255deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(76% * var(--tk-light, 1)), 97%)) 55%, hsl(calc(264deg + (var(--tk-hue, 0) * 1deg)) calc(67% * var(--tk-sat, 1)) min(calc(35% * var(--tk-light, 1)), 97%))); box-shadow: 0 0 26px hsl(calc(255deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(76% * var(--tk-light, 1)), 97%) / 0.667); animation: loader-core calc(var(--tk-speed, 1) * 1.9s) ease-in-out infinite; }
      .loader-label { position: absolute; bottom: 18px; font: 600 9.5px/1 'Be Vietnam Pro', sans-serif; letter-spacing: 3px; color: hsl(calc(250deg + (var(--tk-hue, 0) * 1deg)) calc(37% * var(--tk-sat, 1)) min(calc(63% * var(--tk-light, 1)), 97%)); animation: loader-blink calc(var(--tk-speed, 1) * 1.8s) steps(2, end) infinite; }
      .loader-star { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: hsl(calc(254deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(94% * var(--tk-light, 1)), 97%)); box-shadow: 0 0 8px hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(95% * var(--tk-sat, 1)) min(calc(85% * var(--tk-light, 1)), 97%)); animation: loader-star calc(var(--tk-speed, 1) * 2.6s) ease-in-out infinite; animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s)); left: var(--left); top: var(--top); }
      @keyframes loader-spin { to { rotate: 360deg; } }
      @keyframes loader-core { 0%, 100% { scale: .85; } 50% { scale: 1.16; } }
      @keyframes loader-blink { 0%, 60% { opacity: .35; } 61%, 100% { opacity: 1; } }
      @keyframes loader-star { 0%, 100% { opacity: .1; scale: .6; } 50% { opacity: 1; scale: 1.4; } }
    `}</style>
    <svg className="loader-runes" viewBox="0 0 150 150"><circle cx="75" cy="75" r="70" /><circle cx="75" cy="75" r="52" /></svg>
    <div className="loader-arc" aria-hidden="true" />
    <div className="loader-arc loader-arc--rev" aria-hidden="true" />
    <div className="loader-core" aria-hidden="true" />
    {Array.from({ length: 14 }, (_, index) => (
      <span key={index} className="loader-star" aria-hidden="true" style={{ '--left': `${22 + ((index * 53) % 56)}%`, '--top': `${22 + ((index * 71) % 56)}%`, '--delay': `${(index % 7) * 0.35}s` }} />
    ))}
    <span className="loader-label">ĐANG TRIỆU HỒI</span>
  </div>
);

export const ComboCounter = () => (
  <div className="vfx-stage combo-stage">
    <style>{`
      .combo-stage { background: radial-gradient(circle at 50% 60%, hsl(calc(12deg + (var(--tk-hue, 0) * 1deg)) calc(84% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(15deg + (var(--tk-hue, 0) * 1deg)) calc(67% * var(--tk-sat, 1)) min(calc(2% * var(--tk-light, 1)), 97%)) 72%); }
      .combo { position: relative; text-align: center; font-family: 'Be Vietnam Pro', sans-serif; }
      .combo-num {
        display: block;
        font: 900 60px/.85 'Be Vietnam Pro', sans-serif;
        letter-spacing: -3px;
        background: linear-gradient(hsl(calc(50deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%)), hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)) 45%, hsl(calc(25deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(55% * var(--tk-light, 1)), 97%)));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 22px hsl(calc(31deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(61% * var(--tk-light, 1)), 97%) / 0.4));
        animation: combo-pop calc(var(--tk-speed, 1) * 2s) cubic-bezier(.2, 1.4, .3, 1) infinite;
      }
      .combo-word { display: block; margin-top: 3px; font: 800 14px/1 'Be Vietnam Pro', sans-serif; letter-spacing: 7px; color: hsl(calc(48deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(88% * var(--tk-light, 1)), 97%)); text-shadow: 0 0 18px hsl(calc(31deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(61% * var(--tk-light, 1)), 97%)); }
      .combo-rank { margin-top: 9px; display: inline-block; padding: 4px 10px; border: 1px solid hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%) / 0.4); border-radius: 3px; font-size: 9.5px; letter-spacing: 2.4px; color: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)); background: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%) / 0.071); }
      .combo-ring { position: absolute; left: 50%; top: 46%; width: 120px; height: 120px; translate: -50% -50%; border-radius: 50%; border: 2px solid hsl(calc(31deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(61% * var(--tk-light, 1)), 97%)); opacity: 0; animation: combo-ring calc(var(--tk-speed, 1) * 2s) ease-out infinite; }
      .combo-streak { position: absolute; width: 2px; height: 60px; background: linear-gradient(transparent, hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)), transparent); left: 50%; top: 50%; transform-origin: 50% 0; rotate: var(--r); animation: combo-streak calc(var(--tk-speed, 1) * 1.4s) ease-out infinite; animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s)); }
      @keyframes combo-pop { 0% { scale: .82; rotate: -3deg; } 22% { scale: 1.08; rotate: 1.5deg; } 45%, 100% { scale: 1; rotate: 0deg; } }
      @keyframes combo-ring { 0% { scale: .4; opacity: .9; } 100% { scale: 1.9; opacity: 0; } }
      @keyframes combo-streak { 0% { opacity: 0; scale: 1 .2; } 40% { opacity: .9; } 100% { opacity: 0; scale: 1 1.6; } }
    `}</style>
    <div className="combo">
      <span className="combo-ring" aria-hidden="true" />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <span key={index} className="combo-streak" aria-hidden="true" style={{ '--r': `${index * 60}deg`, '--delay': `${index * 0.12}s` }} />
      ))}
      <span className="combo-num">128</span>
      <span className="combo-word">COMBO</span>
      <span className="combo-rank">XẾP HẠNG S · HOÀN HẢO</span>
    </div>
  </div>
);

export const SystemToast = () => (
  <div className="vfx-stage toast-stage">
    <style>{`
      .toast-stage { background: linear-gradient(160deg, hsl(calc(214deg + (var(--tk-hue, 0) * 1deg)) calc(58% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%)), hsl(calc(217deg + (var(--tk-hue, 0) * 1deg)) calc(57% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%))); align-items: flex-start; padding-top: 30px; }
      .system-toast {
        width: 268px;
        display: grid;
        grid-template-columns: 34px 1fr auto;
        gap: 10px;
        align-items: center;
        padding: 11px 12px;
        border-radius: 6px;
        background: linear-gradient(100deg, hsl(calc(208deg + (var(--tk-hue, 0) * 1deg)) calc(66% * var(--tk-sat, 1)) min(calc(16% * var(--tk-light, 1)), 97%) / 0.949), hsl(calc(209deg + (var(--tk-hue, 0) * 1deg)) calc(64% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%) / 0.949));
        border: 1px solid hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.333);
        box-shadow: 0 0 28px hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.18), inset 0 0 18px hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.078);
        font-family: 'Be Vietnam Pro', sans-serif;
        animation: toast-slide calc(var(--tk-speed, 1) * 4s) cubic-bezier(.2, 1, .3, 1) infinite;
        position: relative;
        overflow: hidden;
      }
      .system-toast::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        height: 2px;
        width: 100%;
        background: linear-gradient(90deg, hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%)), transparent);
        animation: toast-timer calc(var(--tk-speed, 1) * 4s) linear infinite;
      }
      .system-toast-icon {
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border-radius: 5px;
        background: hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.122);
        border: 1px solid hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.333);
        color: hsl(calc(196deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(86% * var(--tk-light, 1)), 97%));
        font: 700 14px/1 'Zen Kaku Gothic New', sans-serif;
      }
      .system-toast-title { display: block; font-size: 10.5px; font-weight: 700; letter-spacing: 1.2px; color: hsl(calc(199deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(90% * var(--tk-light, 1)), 97%)); }
      .system-toast-text { display: block; margin-top: 2px; font-size: 9.5px; color: hsl(calc(201deg + (var(--tk-hue, 0) * 1deg)) calc(32% * var(--tk-sat, 1)) min(calc(57% * var(--tk-light, 1)), 97%)); }
      .system-toast-xp { font-size: 10px; font-weight: 700; color: hsl(calc(146deg + (var(--tk-hue, 0) * 1deg)) calc(79% * var(--tk-sat, 1)) min(calc(72% * var(--tk-light, 1)), 97%)); }
      @keyframes toast-slide {
        0% { translate: 120% 0; opacity: 0; }
        12%, 82% { translate: 0 0; opacity: 1; }
        100% { translate: 120% 0; opacity: 0; }
      }
      @keyframes toast-timer { 0% { scale: 1 1; } 82%, 100% { scale: 0 1; transform-origin: left; } }
    `}</style>
    <div className="system-toast">
      <span className="system-toast-icon">任</span>
      <span>
        <span className="system-toast-title">NHIỆM VỤ HOÀN THÀNH</span>
        <span className="system-toast-text">Ngọn lửa trên đèo Kagerou</span>
      </span>
      <span className="system-toast-xp">+240 XP</span>
    </div>
  </div>
);

export const ScanInput = () => (
  <div className="vfx-stage scaninput-stage">
    <style>{`
      .scaninput-stage { background: hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(44% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)); }
      .scan-field {
        position: relative;
        display: flex;
        align-items: center;
        gap: 9px;
        width: 262px;
        padding: 10px 12px;
        border-radius: 4px;
        background: hsl(calc(210deg + (var(--tk-hue, 0) * 1deg)) calc(56% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%));
        border: 1px solid hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.239);
        font-family: 'Be Vietnam Pro', sans-serif;
        overflow: hidden;
        transition: border-color .25s, box-shadow .25s;
      }
      .scan-field:focus-within { border-color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.667); box-shadow: 0 0 24px hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.267), inset 0 0 16px hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.078); }
      .scan-field::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 42%;
        background: linear-gradient(90deg, transparent, hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.122), transparent);
        animation: scan-sweep calc(var(--tk-speed, 1) * 2.8s) linear infinite;
      }
      .scan-field input {
        flex: 1;
        min-width: 0;
        border: 0;
        background: none;
        outline: none;
        color: hsl(calc(196deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%));
        font: 500 11.5px/1 'Be Vietnam Pro', sans-serif;
        letter-spacing: .3px;
      }
      .scan-field input::placeholder { color: hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(35% * var(--tk-sat, 1)) min(calc(38% * var(--tk-light, 1)), 97%)); }
      .scan-icon { color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%)); display: grid; place-items: center; }
      .scan-key { font: 600 8.5px/1 'Be Vietnam Pro', sans-serif; letter-spacing: 1px; color: hsl(calc(198deg + (var(--tk-hue, 0) * 1deg)) calc(35% * var(--tk-sat, 1)) min(calc(47% * var(--tk-light, 1)), 97%)); border: 1px solid hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.239); border-radius: 3px; padding: 3px 5px; }
      .scan-corners { position: absolute; inset: 0; pointer-events: none; }
      .scan-corners i { position: absolute; width: 8px; height: 8px; border: 1.5px solid hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.8); }
      .scan-corners i:nth-child(1) { top: -1px; left: -1px; border-right: 0; border-bottom: 0; }
      .scan-corners i:nth-child(2) { top: -1px; right: -1px; border-left: 0; border-bottom: 0; }
      .scan-corners i:nth-child(3) { bottom: -1px; left: -1px; border-right: 0; border-top: 0; }
      .scan-corners i:nth-child(4) { bottom: -1px; right: -1px; border-left: 0; border-top: 0; }
      @keyframes scan-sweep { from { translate: -60% 0; } to { translate: 280% 0; } }
    `}</style>
    <label className="scan-field">
      <span className="scan-icon" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </span>
      <Input variant="plain" eventChange placeholder="Tra cứu nhân vật, kỹ năng..." aria-label="Ô tìm kiếm mẫu" />
      <span className="scan-key">⌘K</span>
      <span className="scan-corners" aria-hidden="true"><i /><i /><i /><i /></span>
    </label>
  </div>
);

export const RankBadge = () => (
  <div className="vfx-stage rank-stage">
    <style>{`
      .rank-stage { background: radial-gradient(circle at 50% 45%, hsl(calc(40deg + (var(--tk-hue, 0) * 1deg)) calc(71% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%)), hsl(calc(270deg + (var(--tk-hue, 0) * 1deg)) calc(25% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 70%); }
      .rank-badge { position: relative; display: grid; place-items: center; }
      .rank-shield {
        width: 108px;
        height: 122px;
        background: linear-gradient(160deg, hsl(calc(41deg + (var(--tk-hue, 0) * 1deg)) calc(76% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(39deg + (var(--tk-hue, 0) * 1deg)) calc(64% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)));
        clip-path: polygon(50% 0%, 100% 18%, 100% 62%, 50% 100%, 0 62%, 0 18%);
        display: grid;
        place-items: center;
        border: 1px solid hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.333);
        box-shadow: 0 0 34px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.2);
        animation: rank-glow calc(var(--tk-speed, 1) * 3.2s) ease-in-out infinite;
      }
      .rank-letter {
        font: 900 42px/1 'Be Vietnam Pro', sans-serif;
        background: linear-gradient(hsl(calc(50deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(95% * var(--tk-light, 1)), 97%)), hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)) 48%, hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(89% * var(--tk-sat, 1)) min(calc(36% * var(--tk-light, 1)), 97%)));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 2px 8px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.4));
      }
      .rank-sub { margin-top: 10px; font: 700 9px/1 'Be Vietnam Pro', sans-serif; letter-spacing: 3.4px; color: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)); }
      .rank-stars { display: flex; gap: 4px; margin-top: 6px; }
      .rank-stars i { font-style: normal; font-size: 10px; color: hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); text-shadow: 0 0 10px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.533); }
      .rank-rays { position: absolute; width: 220px; height: 220px; background: repeating-conic-gradient(from 0deg, hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.133) 0deg 3deg, transparent 3deg 14deg); mask-image: radial-gradient(circle, #000 20%, transparent 68%); animation: rank-rays calc(var(--tk-speed, 1) * 20s) linear infinite; }
      @keyframes rank-glow { 0%, 100% { box-shadow: 0 0 28px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.149); } 50% { box-shadow: 0 0 52px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.4); } }
      @keyframes rank-rays { to { rotate: 360deg; } }
    `}</style>
    <div className="rank-rays" aria-hidden="true" />
    <div className="rank-badge">
      <div className="rank-shield"><span className="rank-letter">S</span></div>
      <span className="rank-sub">THƯỢNG ĐẲNG</span>
      <div className="rank-stars">{Array.from({ length: 4 }, (_, index) => <i key={index}>★</i>)}</div>
    </div>
  </div>
);

export const ChakraMeter = () => (
  <div className="vfx-stage chakra-stage">
    <style>{`
      .chakra-stage { background: linear-gradient(hsl(calc(256deg + (var(--tk-hue, 0) * 1deg)) calc(44% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)), hsl(calc(267deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%))); }
      .chakra { width: 250px; font-family: 'Be Vietnam Pro', sans-serif; }
      .chakra-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 9px; }
      .chakra-head strong { font-size: 10px; letter-spacing: 2px; color: hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(95% * var(--tk-sat, 1)) min(calc(85% * var(--tk-light, 1)), 97%)); }
      .chakra-head em { font-style: normal; font-size: 10px; color: hsl(calc(254deg + (var(--tk-hue, 0) * 1deg)) calc(25% * var(--tk-sat, 1)) min(calc(55% * var(--tk-light, 1)), 97%)); font-variant-numeric: tabular-nums; }
      .chakra-segs { display: flex; gap: 3px; }
      .chakra-segs i {
        flex: 1;
        height: 16px;
        border-radius: 1px;
        background: #ffffff0f;
        position: relative;
        overflow: hidden;
        clip-path: polygon(22% 0, 100% 0, 78% 100%, 0 100%);
      }
      .chakra-segs i::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(95% * var(--tk-sat, 1)) min(calc(85% * var(--tk-light, 1)), 97%)), hsl(calc(262deg + (var(--tk-hue, 0) * 1deg)) calc(83% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%)));
        box-shadow: 0 0 12px hsl(calc(255deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(76% * var(--tk-light, 1)), 97%) / 0.6);
        animation: chakra-fill calc(var(--tk-speed, 1) * 3.6s) ease-in-out infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        transform-origin: bottom;
      }
      .chakra-segs i.is-spent::after { animation-name: chakra-drain; }
      .chakra-segs i.is-spent { opacity: .35; }
      @keyframes chakra-fill { 0%, 100% { scale: 1 1; } 50% { scale: 1 .55; } }
      @keyframes chakra-drain { 0%, 100% { scale: 1 .12; } 50% { scale: 1 .45; } }
    `}</style>
    <div className="chakra">
      <div className="chakra-head"><strong>NĂNG LƯỢNG</strong><em>7 / 10</em></div>
      <div className="chakra-segs">
        {Array.from({ length: 14 }, (_, index) => (
          <i key={index} className={index > 9 ? 'is-spent' : ''} style={{ '--delay': `${index * 0.07}s` }} />
        ))}
      </div>
    </div>
  </div>
);

export const PetalField = () => (
  <div className="vfx-stage petal-stage">
    <style>{`
      .petal-stage { background: radial-gradient(circle at 70% 20%, hsl(calc(333deg + (var(--tk-hue, 0) * 1deg)) calc(53% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%)), hsl(calc(267deg + (var(--tk-hue, 0) * 1deg)) calc(52% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 70%); }
      .petal {
        position: absolute;
        width: 11px;
        height: 9px;
        background: linear-gradient(140deg, hsl(calc(338deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(88% * var(--tk-light, 1)), 97%)), hsl(calc(340deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(342deg + (var(--tk-hue, 0) * 1deg)) calc(58% * var(--tk-sat, 1)) min(calc(48% * var(--tk-light, 1)), 97%)));
        border-radius: 100% 0 100% 0;
        opacity: .9;
        animation: petal-fall var(--dur) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        left: var(--left);
        filter: drop-shadow(0 0 6px hsl(calc(340deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%) / 0.333));
      }
      .petal-trunk {
        position: absolute;
        right: -6%;
        bottom: -10%;
        width: 60%;
        height: 90%;
        background: linear-gradient(200deg, hsl(calc(333deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)), hsl(calc(330deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)));
        clip-path: polygon(100% 0, 100% 100%, 42% 100%, 58% 74%, 72% 52%, 84% 24%);
        opacity: .9;
      }
      .petal-glow { position: absolute; right: 6%; top: 12%; width: 130px; height: 130px; border-radius: 50%; background: radial-gradient(circle, hsl(calc(338deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%) / 0.333), transparent 68%); filter: blur(6px); }
      @keyframes petal-fall {
        0% { translate: 0 -20px; rotate: 0deg; opacity: 0; }
        10% { opacity: .95; }
        100% { translate: var(--drift) 320px; rotate: 420deg; opacity: 0; }
      }
    `}</style>
    <div className="petal-glow" aria-hidden="true" />
    <div className="petal-trunk" aria-hidden="true" />
    {Array.from({ length: 22 }, (_, index) => (
      <span
        key={index}
        className="petal"
        aria-hidden="true"
        style={{
          '--left': `${((index * 37) % 96)}%`,
          '--drift': `${((index % 7) - 3) * 22}px`,
          '--dur': `${5 + (index % 6) * 1.2}s`,
          '--delay': `${(index % 11) * 0.7}s`,
        }}
      />
    ))}
  </div>
);

export const ComicPanelGrid = () => (
  <div className="vfx-stage comic-stage">
    <style>{`
      .comic-stage { background: hsl(calc(44deg + (var(--tk-hue, 0) * 1deg)) calc(37% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%)); padding: 12px; }
      .comic-grid { display: grid; grid-template-columns: 1.35fr 1fr; grid-template-rows: 1fr 1fr; gap: 7px; width: 100%; height: 100%; }
      .comic-panel {
        position: relative;
        overflow: hidden;
        border: 2px solid #17171a;
        background: #fff;
      }
      .comic-panel--a { grid-row: span 2; background: radial-gradient(circle at 50% 30%, hsl(calc(23deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(88% * var(--tk-light, 1)), 97%)), hsl(calc(19deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(77% * var(--tk-light, 1)), 97%)) 55%, hsl(calc(11deg + (var(--tk-hue, 0) * 1deg)) calc(59% * var(--tk-sat, 1)) min(calc(26% * var(--tk-light, 1)), 97%)) 100%); }
      .comic-panel--b { background: radial-gradient(circle at 30% 80%, hsl(calc(209deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(91% * var(--tk-light, 1)), 97%)), hsl(calc(206deg + (var(--tk-hue, 0) * 1deg)) calc(59% * var(--tk-sat, 1)) min(calc(63% * var(--tk-light, 1)), 97%)) 70%, hsl(calc(206deg + (var(--tk-hue, 0) * 1deg)) calc(51% * var(--tk-sat, 1)) min(calc(18% * var(--tk-light, 1)), 97%)) 100%); }
      .comic-panel--c { background: radial-gradient(circle at 70% 40%, hsl(calc(265deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%)), hsl(calc(256deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(76% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(259deg + (var(--tk-hue, 0) * 1deg)) calc(52% * var(--tk-sat, 1)) min(calc(21% * var(--tk-light, 1)), 97%)) 100%); display: grid; place-items: center; }
      .comic-burst { position: absolute; inset: -30%; background: repeating-conic-gradient(from 0deg, #0000002e 0deg 1.2deg, transparent 1.2deg 7deg); animation: comic-burst calc(var(--tk-speed, 1) * 24s) linear infinite; }
      .comic-figure { position: absolute; left: 50%; bottom: -2%; width: 58%; height: 76%; translate: -50% 0; background: linear-gradient(hsl(calc(315deg + (var(--tk-hue, 0) * 1deg)) calc(18% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%)), hsl(calc(324deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%))); border-radius: 48% 48% 8% 8% / 40% 40% 4% 4%; box-shadow: 0 0 0 2px #17171a; }
      .comic-figure::after { content: ''; position: absolute; left: 50%; top: 4%; width: 42%; height: 30%; translate: -50% 0; border-radius: 50%; background: #241a22; }
      .comic-sfx { font: 900 20px/1 'Zen Kaku Gothic New', sans-serif; color: #17171a; rotate: -8deg; text-shadow: 2px 2px 0 #fff; }
      .comic-caption { position: absolute; top: 5px; left: 5px; background: #fff; border: 1.5px solid #17171a; padding: 3px 5px; font: 700 7.5px/1.2 'Be Vietnam Pro', sans-serif; color: #17171a; letter-spacing: .4px; max-width: 76%; }
      .comic-panel::after { content: ''; position: absolute; inset: 0; background-image: radial-gradient(#00000026 1px, transparent 1px); background-size: 4px 4px; opacity: .5; }
      @keyframes comic-burst { to { rotate: 360deg; } }
    `}</style>
    <div className="comic-grid">
      <div className="comic-panel comic-panel--a">
        <div className="comic-burst" aria-hidden="true" />
        <div className="comic-figure" aria-hidden="true" />
        <span className="comic-caption">Đêm ấy, bầu trời rực đỏ.</span>
      </div>
      <div className="comic-panel comic-panel--b">
        <span className="comic-caption">Cô ấy không quay đầu lại.</span>
      </div>
      <div className="comic-panel comic-panel--c">
        <span className="comic-sfx">ドン</span>
      </div>
    </div>
  </div>
);

export const PanelWipe = () => (
  <div className="vfx-stage wipe-stage">
    <style>{`
      .wipe-stage { background: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(25% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)); }
      .wipe-backdrop {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 30% 30%, hsl(calc(17deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.2), transparent 55%),
          radial-gradient(circle at 70% 70%, hsl(calc(223deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.2), transparent 55%);
      }
      .wipe-panel {
        position: absolute;
        top: -10%;
        height: 120%;
        width: 34%;
        background: linear-gradient(180deg, hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(18% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%)), hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(27% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)));
        border-left: 2px solid #ffffff2e;
        border-right: 2px solid #ffffff2e;
        animation: wipe-slide calc(var(--tk-speed, 1) * 4.2s) cubic-bezier(.7, 0, .3, 1) infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        display: grid;
        place-items: center;
      }
      .wipe-panel span { font: 700 9px/1 'Be Vietnam Pro', sans-serif; letter-spacing: 2px; color: #ffffff3d; rotate: 90deg; white-space: nowrap; }
      .wipe-line { position: absolute; top: 0; bottom: 0; width: 1px; background: linear-gradient(transparent, #ffffff8c, transparent); animation: wipe-line calc(var(--tk-speed, 1) * 4.2s) cubic-bezier(.7, 0, .3, 1) infinite; }
      @keyframes wipe-slide {
        0% { translate: -40% 0; }
        42%, 58% { translate: 0 0; }
        100% { translate: 120% 0; }
      }
      @keyframes wipe-line { 0% { left: 0; opacity: 0; } 20% { opacity: 1; } 42% { left: 78%; opacity: 1; } 60%, 100% { opacity: 0; } }
    `}</style>
    <div className="wipe-backdrop" aria-hidden="true" />
    {[0, 1, 2].map((index) => (
      <div className="wipe-panel" key={index} style={{ '--delay': `${index * 0.16}s`, left: `${index * 26}%` }}>
        <span>{['CHƯƠNG 01', 'CHƯƠNG 02', 'CHƯƠNG 03'][index]}</span>
      </div>
    ))}
    <span className="wipe-line" aria-hidden="true" />
  </div>
);

export const CountdownChip = () => {
  const [seconds, setSeconds] = useState(3725);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => (value <= 1 ? 3725 : value - 1)), 1000);
    return () => clearInterval(timer);
  }, []);
  const hours = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="vfx-stage countdown-stage">
      <style>{`
        .countdown-stage { background: radial-gradient(circle at 50% 30%, hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(47% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%)), hsl(calc(264deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 70%); }
        .countdown {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 15px;
          border-radius: 8px;
          background: linear-gradient(100deg, hsl(calc(340deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%)), hsl(calc(334deg + (var(--tk-hue, 0) * 1deg)) calc(37% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)));
          border: 1px solid hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.239);
          font-family: 'Be Vietnam Pro', sans-serif;
          box-shadow: 0 0 30px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.133);
        }
        .countdown-label { font-size: 8.5px; letter-spacing: 2px; color: hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%)); display: block; margin-bottom: 3px; }
        .countdown-title { font-size: 11.5px; color: hsl(calc(347deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(95% * var(--tk-light, 1)), 97%)); font-weight: 600; }
        .countdown-digits { display: flex; gap: 4px; align-items: baseline; font-variant-numeric: tabular-nums; }
        .countdown-digits b { font: 700 17px/1 'Be Vietnam Pro', sans-serif; color: #fff; background: #ffffff10; border-radius: 3px; padding: 4px 5px; min-width: 26px; text-align: center; }
        .countdown-digits i { font-style: normal; color: hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%)); font-size: 12px; animation: countdown-blink calc(var(--tk-speed, 1) * 1s) steps(1, end) infinite; }
        @keyframes countdown-blink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: .25; } }
      `}</style>
      <div className="countdown">
        <span>
          <span className="countdown-label">TẬP TIẾP THEO</span>
          <span className="countdown-title">Lưỡi kiếm dưới trăng</span>
        </span>
        <span className="countdown-digits">
          <b>{hours}</b><i>:</i><b>{minutes}</b><i>:</i><b>{secs}</b>
        </span>
      </div>
    </div>
  );
};

export const ElementalOrb = () => (
  <div className="vfx-stage orb-stage">
    <style>{`
      .orb-stage { background: hsl(calc(223deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)); gap: 16px; }
      .orb-row { display: flex; gap: 14px; }
      .orb {
        position: relative;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: radial-gradient(circle at 34% 30%, #fff8, var(--c1) 34%, var(--c2) 72%, #000 100%);
        box-shadow: 0 0 22px var(--glow), inset 0 0 12px #fff3;
        animation: orb-float calc(var(--tk-speed, 1) * 3s) ease-in-out infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        transition: scale .25s;
      }
      .orb:hover { scale: 1.14; }
      .orb::after {
        content: '';
        position: absolute;
        inset: -5px;
        border-radius: 50%;
        border: 1px dashed var(--glow);
        opacity: .5;
        animation: orb-spin calc(var(--tk-speed, 1) * 6s) linear infinite;
      }
      @keyframes orb-float { 0%, 100% { translate: 0 0; } 50% { translate: 0 -7px; } }
      @keyframes orb-spin { to { rotate: 360deg; } }
    `}</style>
    <div className="orb-row">
      {[
        ['#ff8a5c', '#b3200a', '#ff5c3d99'],
        ['#8fd8ff', '#0b5d8a', '#2fa8ff99'],
        ['#d0b6ff', '#5b21b6', '#a78bfa99'],
        ['#ffe58a', '#a87c07', '#ffd16699'],
        ['#a7f3d0', '#047857', '#34d39999'],
      ].map(([c1, c2, glow], index) => (
        <span key={c1} className="orb" style={{ '--c1': c1, '--c2': c2, '--glow': glow, '--delay': `${index * 0.2}s` }} />
      ))}
    </div>
  </div>
);

export default {
  MangaButton,
  HologramToggle,
  SkewNavBar,
  HeartHealthBar,
  SummonLoader,
  ComboCounter,
  SystemToast,
  ScanInput,
  RankBadge,
  ChakraMeter,
  PetalField,
  ComicPanelGrid,
  PanelWipe,
  CountdownChip,
  ElementalOrb,
};

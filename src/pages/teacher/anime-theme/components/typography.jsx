// Nhom chu va lop phu (overlay): cam hung tu chu ong tuong thanh (manga SFX), the tieu de
// tap phim, phu de fansub va cac khung hinh dong cua anime.
import { useEffect, useState } from 'react';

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

export const TitleCard = () => (
  <div className="vfx-stage title-stage">
    <style>{`
      .title-stage { background: linear-gradient(200deg, hsl(calc(251deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(14% * var(--tk-light, 1)), 97%)), hsl(calc(246deg + (var(--tk-hue, 0) * 1deg)) calc(45% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(288deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%))); }
      .title-band {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 128px;
        translate: 0 -50%;
        background: linear-gradient(90deg, transparent, #ffffff0d 20%, #ffffff14 50%, #ffffff0d 80%, transparent);
        border-top: 1px solid hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.333);
        border-bottom: 1px solid hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.333);
        overflow: hidden;
      }
      .title-band::before {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 20%, #ffffff26 48%, transparent 72%);
        translate: -100% 0;
        animation: title-sweep calc(var(--tk-speed, 1) * 4.6s) ease-in-out infinite;
      }
      .title-content { position: relative; text-align: center; font-family: 'Be Vietnam Pro', sans-serif; }
      .title-ko { font-size: 9px; letter-spacing: 6px; color: hsl(calc(230deg + (var(--tk-hue, 0) * 1deg)) calc(21% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%)); margin-bottom: 6px; }
      .title-main {
        margin: 0;
        font-family: 'Zen Kaku Gothic New', 'Be Vietnam Pro', sans-serif;
        font-size: 34px;
        font-weight: 900;
        letter-spacing: 1px;
        background: linear-gradient(180deg, #ffffff, hsl(calc(232deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(86% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(234deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%)));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 22px hsl(calc(234deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.4));
      }
      .title-romaji { margin: 6px 0 0; font-size: 10.5px; letter-spacing: 4px; color: hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%)); text-transform: uppercase; }
      .title-ep { position: absolute; bottom: -46px; left: 50%; translate: -50% 0; font-size: 9.5px; letter-spacing: 3px; color: #6e7590; }
      @keyframes title-sweep { 0%, 30% { translate: -100% 0; } 75%, 100% { translate: 100% 0; } }
    `}</style>
    <div className="title-band" />
    <div className="title-content">
      <div className="title-ko">GEKIJOUBAN</div>
      <h2 className="title-main">月影の剣</h2>
      <p className="title-romaji">Tsukikage no Ken</p>
      <span className="title-ep">TẬP 12 · LƯỠI KIẾM DƯỚI TRĂNG</span>
    </div>
  </div>
);

export const SubtitleOverlay = () => (
  <div className="vfx-stage sub-stage">
    <style>{`
      .sub-stage { background: linear-gradient(160deg, hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(42% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%)), hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(44% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%))); align-items: flex-end; padding-bottom: 34px; }
      .sub-scene {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 30% 30%, hsl(calc(216deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(47% * var(--tk-light, 1)), 97%) / 0.2), transparent 55%),
          radial-gradient(circle at 72% 62%, hsl(calc(326deg + (var(--tk-hue, 0) * 1deg)) calc(34% * var(--tk-sat, 1)) min(calc(48% * var(--tk-light, 1)), 97%) / 0.18), transparent 50%);
      }
      .sub-box {
        position: relative;
        max-width: 88%;
        text-align: center;
        font-family: 'Be Vietnam Pro', sans-serif;
      }
      .sub-jp {
        display: block;
        font-family: 'Zen Kaku Gothic New', sans-serif;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: .5px;
        color: #fff;
        padding: 3px 8px;
        background: #000000b3;
        border-radius: 3px;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
        margin-bottom: 6px;
      }
      .sub-jp em { font-style: normal; color: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)); font-size: .8em; letter-spacing: 0; vertical-align: super; }
      .sub-vi {
        display: block;
        font-size: 12px;
        color: hsl(calc(45deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(83% * var(--tk-light, 1)), 97%));
        padding: 3px 8px;
        background: #000000b3;
        border-radius: 3px;
      }
      .sub-sign {
        position: absolute;
        left: 0;
        bottom: 0;
        font-size: 9.5px;
        color: #ffffff8c;
        letter-spacing: 1px;
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .sub-sign i { width: 16px; height: 1px; background: #ffffff5c; display: block; }
    `}</style>
    <div className="sub-scene" aria-hidden="true" />
    <div className="sub-box">
      <span className="sub-jp">「ここで終わるわけには<em>いかない</em>。」</span>
      <span className="sub-vi">“Mình không thể dừng lại ở đây được.”</span>
      <span className="sub-sign"><i /> Fansub · khoi-dau</span>
    </div>
  </div>
);

export const VerticalText = () => (
  <div className="vfx-stage vertical-stage">
    <style>{`
      .vertical-stage { background: linear-gradient(hsl(calc(255deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)), hsl(calc(257deg + (var(--tk-hue, 0) * 1deg)) calc(30% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%))); gap: 22px; }
      .vertical-col {
        writing-mode: vertical-rl;
        font-family: 'Zen Kaku Gothic New', sans-serif;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 8px;
        color: #ffffff;
        max-height: 200px;
        padding: 12px 9px;
        border-left: 1px solid #ffffff2e;
        border-right: 1px solid #ffffff2e;
        background: linear-gradient(#00000000, #ffffff0a 40%, #00000000);
      }
      .vertical-col--accent { color: hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%)); text-shadow: 0 0 18px hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.333); border-color: hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.267); font-size: 15px; letter-spacing: 6px; }
      .vertical-rule { width: 1px; height: 120px; background: linear-gradient(transparent, hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%)), transparent); }
      .vertical-seal {
        width: 30px;
        height: 30px;
        border: 2px solid hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%));
        border-radius: 3px;
        display: grid;
        place-items: center;
        font: 700 14px/1 'Zen Kaku Gothic New', sans-serif;
        color: hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%));
        rotate: 4deg;
        box-shadow: 0 0 16px hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.267);
      }
    `}</style>
    <span className="vertical-rule" aria-hidden="true" />
    <div className="vertical-col">月影の剣士</div>
    <div className="vertical-col vertical-col--accent">第一章</div>
    <span className="vertical-seal">序</span>
  </div>
);

export const SpeechBubble = () => (
  <div className="vfx-stage bubble-stage">
    <style>{`
      .bubble-stage { background: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(28% * var(--tk-sat, 1)) min(calc(88% * var(--tk-light, 1)), 97%)); }
      .bubble-dots {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(#0000001f 1.4px, transparent 1.4px);
        background-size: 8px 8px;
      }
      .bubble {
        position: relative;
        max-width: 230px;
        padding: 14px 17px;
        border-radius: 18px 18px 18px 4px;
        background: #fff;
        border: 2px solid #17171a;
        color: #17171a;
        font: 600 12.5px/1.5 'Be Vietnam Pro', sans-serif;
        box-shadow: 5px 5px 0 #17171a;
        animation: bubble-in calc(var(--tk-speed, 1) * .5s) cubic-bezier(.2, 1.3, .4, 1) both;
      }
      .bubble::after {
        content: '';
        position: absolute;
        left: 0;
        bottom: -16px;
        width: 0;
        height: 0;
        border: 8px solid transparent;
        border-top-color: #17171a;
        border-left-color: #17171a;
        border-right: 0;
        border-bottom: 0;
      }
      .bubble-who {
        position: absolute;
        bottom: -34px;
        left: 22px;
        font: 700 9.5px/1 'Be Vietnam Pro', sans-serif;
        letter-spacing: 1.4px;
        color: #17171a;
        background: hsl(calc(42deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%));
        padding: 4px 7px;
        border: 1.5px solid #17171a;
        rotate: -3deg;
      }
      .bubble-thinking { position: absolute; width: 8px; height: 8px; border-radius: 50%; background: #17171a; opacity: .5; animation: bubble-think calc(var(--tk-speed, 1) * 2.2s) ease-in-out infinite; animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s)); }
      @keyframes bubble-in { from { scale: .7; opacity: 0; rotate: -3deg; } to { scale: 1; opacity: 1; rotate: 0deg; } }
      @keyframes bubble-think { 0%, 100% { scale: .7; } 50% { scale: 1.25; } }
    `}</style>
    <div className="bubble-dots" aria-hidden="true" />
    <div className="bubble">
      Cậu vẫn chưa hiểu à?<br />Thanh kiếm đó đang gọi tớ.
      <span className="bubble-who">Kaze</span>
    </div>
    {[0, 1, 2].map((index) => (
      <span key={index} className="bubble-thinking" aria-hidden="true" style={{ '--delay': `${index * 0.3}s`, position: 'absolute', left: `${128 + index * 13}px`, top: `${150 - index * 14}px` }} />
    ))}
  </div>
);

export const ImpactFrame = () => (
  <div className="vfx-stage impact-frame-stage">
    <style>{`
      .impact-frame-stage { background: #000; }
      .impact-frame-a, .impact-frame-b {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        mix-blend-mode: difference;
        font: 900 40px/1 'Zen Kaku Gothic New', sans-serif;
        letter-spacing: -1px;
      }
      .impact-frame-a { color: #fff; background: #000; animation: impact-a calc(var(--tk-speed, 1) * 3.2s) steps(1, end) infinite; }
      .impact-frame-b { color: #000; background: #fff; animation: impact-b calc(var(--tk-speed, 1) * 3.2s) steps(1, end) infinite; }
      .impact-frame-rays {
        position: absolute;
        inset: -20%;
        background: repeating-conic-gradient(from 0deg, #000 0deg 2deg, transparent 2deg 8deg);
        animation: impact-spin calc(var(--tk-speed, 1) * 6s) linear infinite;
      }
      .impact-frame-shard {
        position: absolute;
        background: #000;
        clip-path: polygon(0 0, 100% 12%, 88% 100%, 6% 84%);
      }
      @keyframes impact-a { 0%, 14% { opacity: 1; } 15%, 24% { opacity: 0; } 25%, 39% { opacity: 1; } 40%, 100% { opacity: 0; } }
      @keyframes impact-b { 0%, 14% { opacity: 0; } 15%, 24% { opacity: 1; } 25%, 39% { opacity: 0; } 40%, 100% { opacity: 1; } }
      @keyframes impact-spin { to { rotate: 360deg; } }
    `}</style>
    <div className="impact-frame-rays" aria-hidden="true" />
    <div className="impact-frame-a">斬</div>
    <div className="impact-frame-b">斬</div>
    {[
      { w: 46, h: 90, l: '4%', t: '6%' },
      { w: 34, h: 62, l: '78%', t: '14%' },
      { w: 58, h: 44, l: '14%', t: '74%' },
      { w: 26, h: 70, l: '86%', t: '58%' },
    ].map((shard, index) => (
      <span key={index} className="impact-frame-shard" aria-hidden="true" style={{ width: shard.w, height: shard.h, left: shard.l, top: shard.t }} />
    ))}
  </div>
);

export const GlitchNameplate = () => (
  <div className="vfx-stage glitch-stage">
    <style>{`
      .glitch-stage { background: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(25% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)); }
      .glitch-plate { position: relative; font: 700 26px/1 'Be Vietnam Pro', sans-serif; letter-spacing: 3px; color: hsl(calc(231deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(97% * var(--tk-light, 1)), 97%)); }
      .glitch-plate span { position: absolute; inset: 0; }
      .glitch-plate span:nth-child(1) { color: hsl(calc(342deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)); animation: glitch-a calc(var(--tk-speed, 1) * 2.8s) steps(2, end) infinite; }
      .glitch-plate span:nth-child(2) { color: hsl(calc(191deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)); animation: glitch-b calc(var(--tk-speed, 1) * 2.8s) steps(2, end) infinite; }
      .glitch-plate span:nth-child(3) { position: relative; color: hsl(calc(231deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(97% * var(--tk-light, 1)), 97%)); }
      .glitch-bar {
        position: absolute;
        left: -6%;
        width: 112%;
        height: 2px;
        background: #ffffff2e;
        animation: glitch-bar calc(var(--tk-speed, 1) * 4.4s) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        top: var(--top);
      }
      .glitch-noise {
        position: absolute;
        inset: 0;
        background-image: repeating-linear-gradient(0deg, #ffffff0a 0 1px, transparent 1px 3px);
        pointer-events: none;
      }
      .glitch-tag {
        position: absolute;
        bottom: 22px;
        font: 600 9.5px/1 'Be Vietnam Pro', sans-serif;
        letter-spacing: 3px;
        color: #6b7280;
      }
      @keyframes glitch-a { 0%, 92%, 100% { translate: 0 0; opacity: 0; } 93% { translate: -4px 2px; opacity: .9; } 96% { translate: 3px -1px; opacity: .7; } }
      @keyframes glitch-b { 0%, 90%, 100% { translate: 0 0; opacity: 0; } 91% { translate: 4px -2px; opacity: .9; } 95% { translate: -3px 1px; opacity: .6; } }
      @keyframes glitch-bar { 0% { top: -2%; opacity: 0; } 8% { opacity: .8; } 100% { top: 102%; opacity: 0; } }
    `}</style>
    <div className="glitch-plate">
      <span aria-hidden="true">KAGE // 影</span>
      <span aria-hidden="true">KAGE // 影</span>
      <span>KAGE // 影</span>
    </div>
    <div className="glitch-noise" aria-hidden="true" />
    {[0, 1, 2, 3].map((index) => (
      <span key={index} className="glitch-bar" aria-hidden="true" style={{ '--delay': `${index * 1.1}s`, '--top': `${index * 26}%` }} />
    ))}
    <span className="glitch-tag">SIGNAL LOST · 00:03</span>
  </div>
);

export const CreditRoll = () => (
  <div className="vfx-stage credit-stage">
    <style>{`
      .credit-stage { background: radial-gradient(circle at 50% 100%, hsl(calc(254deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 70%); align-items: flex-end; }
      .credit-mask { position: absolute; inset: 0; overflow: hidden; display: flex; justify-content: center; }
      .credit-roll {
        width: 76%;
        padding-top: 100%;
        animation: credit-roll calc(var(--tk-speed, 1) * 11s) linear infinite;
        font-family: 'Be Vietnam Pro', sans-serif;
        text-align: center;
      }
      .credit-roll h4 { margin: 0 0 34px; font-family: 'Zen Kaku Gothic New', sans-serif; font-size: 17px; letter-spacing: 4px; color: #fff; }
      .credit-item { margin-bottom: 17px; }
      .credit-role { display: block; font-size: 8.5px; letter-spacing: 2.4px; color: #7e849e; text-transform: uppercase; margin-bottom: 3px; }
      .credit-name { display: block; font-size: 12.5px; color: hsl(calc(229deg + (var(--tk-hue, 0) * 1deg)) calc(49% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%)); letter-spacing: .4px; }
      .credit-end { margin-top: 30px; font-size: 10px; letter-spacing: 5px; color: hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%)); }
      @keyframes credit-roll { from { translate: 0 0; } to { translate: 0 -150%; } }
    `}</style>
    <div className="credit-mask">
      <div className="credit-roll">
        <h4>月影の剣</h4>
        {[
          ['Đạo diễn', 'Kuroda Hina'],
          ['Kịch bản', 'Mori Atsushi'],
          ['Hoạt ảnh chính', 'Studio Kagami'],
          ['Âm nhạc', 'Sato Rin'],
          ['Thiết kế nhân vật', 'Nakamura Yuu'],
        ].map(([role, name]) => (
          <div className="credit-item" key={role}>
            <span className="credit-role">{role}</span>
            <span className="credit-name">{name}</span>
          </div>
        ))}
        <div className="credit-end">HẾT</div>
      </div>
    </div>
  </div>
);

export const Eyecatch = () => (
  <div className="vfx-stage eyecatch-stage">
    <style>{`
      .eyecatch-stage { background: linear-gradient(120deg, hsl(calc(355deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%)), hsl(calc(35deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(72% * var(--tk-light, 1)), 97%)) 55%, hsl(calc(355deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%))); }
      .eyecatch-grid {
        position: absolute;
        inset: 0;
        background-image: linear-gradient(#ffffff26 1px, transparent 1px), linear-gradient(90deg, #ffffff26 1px, transparent 1px);
        background-size: 26px 26px;
        animation: eyecatch-shift calc(var(--tk-speed, 1) * 4s) linear infinite;
      }
      .eyecatch-label {
        position: relative;
        text-align: center;
        font-family: 'Be Vietnam Pro', sans-serif;
        color: hsl(calc(20deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%));
      }
      .eyecatch-label small { display: block; font-size: 9px; letter-spacing: 5px; margin-bottom: 8px; opacity: .75; }
      .eyecatch-label strong {
        display: block;
        font: 900 30px/1 'Zen Kaku Gothic New', sans-serif;
        letter-spacing: 2px;
        color: hsl(calc(20deg + (var(--tk-hue, 0) * 1deg)) calc(64% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%));
        text-shadow: 2px 2px 0 #ffffffb3;
      }
      .eyecatch-arrow { display: flex; gap: 6px; justify-content: center; margin-top: 12px; }
      .eyecatch-arrow i { width: 18px; height: 2px; background: hsl(calc(20deg + (var(--tk-hue, 0) * 1deg)) calc(64% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%)); display: block; animation: eyecatch-arrow calc(var(--tk-speed, 1) * 1.4s) ease-in-out infinite; animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s)); }
      @keyframes eyecatch-shift { to { background-position: 26px 26px; } }
      @keyframes eyecatch-arrow { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
    `}</style>
    <div className="eyecatch-grid" aria-hidden="true" />
    <div className="eyecatch-label">
      <small>EYECATCH</small>
      <strong>後半戦</strong>
      <div className="eyecatch-arrow">{[0, 1, 2].map((index) => <i key={index} style={{ '--delay': `${index * 0.18}s` }} />)}</div>
    </div>
  </div>
);

export const ChapterHeading = ({ children = 'Chương 3 · Đêm không trăng', romaji = 'THIRD CHAPTER' }) => (
  <div className="vfx-stage chapter-stage">
    <style>{`
      .chapter-stage { background: hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(20% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)); align-items: flex-start; padding-top: 42px; }
      .chapter-wrap { width: 82%; font-family: 'Be Vietnam Pro', sans-serif; }
      .chapter-furigana { display: flex; gap: 3px; margin-bottom: 8px; }
      .chapter-furigana span { font: 500 10px/1 'Zen Kaku Gothic New', sans-serif; color: hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%)); letter-spacing: 1px; }
      .chapter-title { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -.6px; color: hsl(calc(252deg + (var(--tk-hue, 0) * 1deg)) calc(42% * var(--tk-sat, 1)) min(calc(95% * var(--tk-light, 1)), 97%)); }
      .chapter-rule { height: 1px; margin: 12px 0 10px; background: linear-gradient(90deg, hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%)), hsl(calc(352deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.0)); }
      .chapter-meta { display: flex; justify-content: space-between; font-size: 9.5px; letter-spacing: 2px; color: #6f768e; text-transform: uppercase; }
      .chapter-ink {
        position: absolute;
        right: -10px;
        bottom: -14px;
        font: 900 110px/1 'Zen Kaku Gothic New', sans-serif;
        color: #ffffff08;
        letter-spacing: -6px;
        user-select: none;
      }
    `}</style>
    <div className="chapter-wrap">
      <div className="chapter-furigana">{'だいさんしょう'.split('').map((char, index) => <span key={index}>{char}</span>)}</div>
      <h2 className="chapter-title">{children}</h2>
      <div className="chapter-rule" />
      <div className="chapter-meta"><span>{romaji}</span><span>12 / 40</span></div>
    </div>
    <span className="chapter-ink" aria-hidden="true">第三章</span>
  </div>
);

// Ba cau thoai mau; dat ngoai component de effect khong chay lai moi render.
const DIALOGUE_LINES = [
  'Cậu có nghe thấy tiếng kiếm không?',
  'Nó đang gọi tên tớ đấy.',
  'Đừng bước qua cánh cổng đó.',
];

export const TypewriterDialogue = () => {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(true);

  useEffect(() => {
    const full = DIALOGUE_LINES[index];
    if (typing) {
      if (text.length < full.length) {
        const timer = setTimeout(() => setText(full.slice(0, text.length + 1)), 55);
        return () => clearTimeout(timer);
      }
      const pause = setTimeout(() => setTyping(false), 1500);
      return () => clearTimeout(pause);
    }
    const next = setTimeout(() => {
      setText('');
      setIndex((value) => (value + 1) % DIALOGUE_LINES.length);
      setTyping(true);
    }, 380);
    return () => clearTimeout(next);
  }, [text, typing, index]);

  return (
    <div className="vfx-stage dialogue-stage">
      <style>{`
        .dialogue-stage { background: linear-gradient(180deg, hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)), hsl(calc(219deg + (var(--tk-hue, 0) * 1deg)) calc(63% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%))); align-items: flex-end; padding: 0 12px 14px; }
        .dialogue-box {
          position: relative;
          width: 100%;
          min-height: 96px;
          padding: 14px 15px;
          border: 1px solid hsl(calc(219deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(93% * var(--tk-light, 1)), 97%));
          border-radius: 6px;
          background: linear-gradient(hsl(calc(217deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(12% * var(--tk-light, 1)), 97%) / 0.949), hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(66% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%) / 0.949));
          box-shadow: 0 0 0 3px hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(55% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)), 0 0 0 4px #ffffff26, inset 0 0 30px hsl(calc(219deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.122);
          font-family: 'Be Vietnam Pro', sans-serif;
        }
        .dialogue-name {
          position: absolute;
          top: -12px;
          left: 12px;
          padding: 4px 10px;
          border-radius: 4px;
          background: linear-gradient(hsl(calc(227deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)), hsl(calc(227deg + (var(--tk-hue, 0) * 1deg)) calc(73% * var(--tk-sat, 1)) min(calc(32% * var(--tk-light, 1)), 97%)));
          border: 1px solid hsl(calc(219deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(81% * var(--tk-light, 1)), 97%));
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.4px;
          color: hsl(calc(217deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(97% * var(--tk-light, 1)), 97%));
          box-shadow: 0 0 14px hsl(calc(227deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.533);
        }
        .dialogue-text { margin: 6px 0 0; min-height: 44px; font-size: 12.5px; line-height: 1.65; color: hsl(calc(219deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(95% * var(--tk-light, 1)), 97%)); }
        .dialogue-caret { display: inline-block; width: 7px; height: 13px; margin-left: 2px; background: hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%)); vertical-align: -2px; animation: dialogue-caret calc(var(--tk-speed, 1) * 1s) steps(1, end) infinite; }
        .dialogue-next { position: absolute; right: 12px; bottom: 8px; font-size: 10px; color: hsl(calc(218deg + (var(--tk-hue, 0) * 1deg)) calc(44% * var(--tk-sat, 1)) min(calc(61% * var(--tk-light, 1)), 97%)); animation: dialogue-caret calc(var(--tk-speed, 1) * 1.4s) steps(1, end) infinite; }
        @keyframes dialogue-caret { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }
      `}</style>
      <div className="dialogue-box">
        <span className="dialogue-name">KAZE</span>
        <p className="dialogue-text">
          {text}
          <span className="dialogue-caret" />
        </p>
        <span className="dialogue-next">▼ Bấm để tiếp tục</span>
      </div>
    </div>
  );
};

export const MarqueeTape = () => (
  <div className="vfx-stage tape-stage">
    <style>{`
      .tape-stage { background: #0d0d12; overflow: hidden; }
      .tape-row {
        position: absolute;
        left: -10%;
        width: 120%;
        padding: 9px 0;
        display: flex;
        gap: 22px;
        white-space: nowrap;
        font: 700 13px/1 'Be Vietnam Pro', sans-serif;
        letter-spacing: 2px;
        text-transform: uppercase;
        rotate: var(--rotate);
        top: var(--top);
      }
      .tape-row--a { background: hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); color: hsl(calc(340deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)); animation: tape-left calc(var(--tk-speed, 1) * 14s) linear infinite; }
      .tape-row--b { background: hsl(calc(54deg + (var(--tk-hue, 0) * 1deg)) calc(88% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%)); color: hsl(calc(48deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%)); animation: tape-right calc(var(--tk-speed, 1) * 17s) linear infinite; }
      .tape-row--c { background: #0d0d12; color: #ffffff; border-top: 1px solid #ffffff2e; border-bottom: 1px solid #ffffff2e; animation: tape-left calc(var(--tk-speed, 1) * 20s) linear infinite; }
      .tape-row span { display: inline-flex; gap: 22px; }
      .tape-row b { opacity: .5; }
      @keyframes tape-left { from { translate: 0 0; } to { translate: -50% 0; } }
      @keyframes tape-right { from { translate: -50% 0; } to { translate: 0 0; } }
    `}</style>
    {[
      ['tape-row--a', '-7deg', '26%'],
      ['tape-row--b', '5deg', '44%'],
      ['tape-row--c', '-3deg', '64%'],
    ].map(([cls, rotate, top]) => (
      <div className={`tape-row ${cls}`} key={cls} style={{ '--rotate': rotate, '--top': top }}>
        <span>
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index}>TẬP MỚI <b>✦</b> 24.12 <b>✦</b></span>
          ))}
        </span>
        <span aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index}>TẬP MỚI <b>✦</b> 24.12 <b>✦</b></span>
          ))}
        </span>
      </div>
    ))}
  </div>
);

export default {
  MangaSfx,
  TitleCard,
  SubtitleOverlay,
  VerticalText,
  SpeechBubble,
  ImpactFrame,
  GlitchNameplate,
  CreditRoll,
  Eyecatch,
  ChapterHeading,
  TypewriterDialogue,
  MarqueeTape,
};

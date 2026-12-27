import { Button } from "../../../../components/ui";
// Nhom the (card): cam hung tu man hinh chon nhan vat, bang ky nang va the bai trong game/anime.

export const DuelCard = () => (
  <div className="vfx-stage duel-stage">
    <style>{`
      .duel-stage { background: radial-gradient(circle at 50% 40%, hsl(calc(261deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(253deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 72%); }
      .duel-card {
        position: relative;
        width: 300px;
        padding: 18px 18px 15px;
        border-radius: 16px;
        background: linear-gradient(160deg, hsl(calc(250deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%)), hsl(calc(249deg + (var(--tk-hue, 0) * 1deg)) calc(42% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%)) 62%);
        border: 1px solid #ffffff1f;
        box-shadow: 0 22px 50px -18px #000, inset 0 1px 0 #ffffff1a;
        font-family: 'Be Vietnam Pro', sans-serif;
        color: hsl(calc(228deg + (var(--tk-hue, 0) * 1deg)) calc(52% * var(--tk-sat, 1)) min(calc(94% * var(--tk-light, 1)), 97%));
      }
      .duel-card::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1px;
        background: linear-gradient(120deg, hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.533), transparent 40%, hsl(calc(212deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%) / 0.533));
        mask: linear-gradient(#000, #000) content-box, linear-gradient(#000, #000);
        mask-composite: exclude;
        pointer-events: none;
      }
      .duel-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
      .duel-name { font-size: 12px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; }
      .duel-name--blue { color: hsl(calc(215deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(75% * var(--tk-light, 1)), 97%)); }
      .duel-name--red { color: hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(75% * var(--tk-light, 1)), 97%)); }
      .duel-vs {
        font: 900 11px/1 'Zen Kaku Gothic New', sans-serif;
        color: hsl(calc(249deg + (var(--tk-hue, 0) * 1deg)) calc(42% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%));
        background: linear-gradient(#fff, hsl(calc(227deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(87% * var(--tk-light, 1)), 97%)));
        padding: 6px 8px;
        border-radius: 6px;
        rotate: -6deg;
        box-shadow: 0 0 18px #ffffff44;
      }
      .duel-hp { height: 7px; border-radius: 99px; background: #ffffff14; overflow: hidden; }
      .duel-hp i { display: block; height: 100%; border-radius: inherit; animation: duel-hp calc(var(--tk-speed, 1) * 3.4s) ease-in-out infinite; }
      .duel-hp--blue i { background: linear-gradient(90deg, hsl(calc(222deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)), hsl(calc(216deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(81% * var(--tk-light, 1)), 97%))); box-shadow: 0 0 12px hsl(calc(217deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%) / 0.667); }
      .duel-hp--red i { background: linear-gradient(90deg, hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)), hsl(calc(351deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(85% * var(--tk-light, 1)), 97%))); box-shadow: 0 0 12px hsl(calc(348deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%) / 0.667); }
      .duel-row { display: grid; grid-template-columns: 1fr 74px 1fr; align-items: center; gap: 10px; margin-bottom: 9px; }
      .duel-row--red { direction: rtl; }
      .duel-row--red .duel-hp { transform: scaleX(-1); }
      .duel-bar-label { font-size: 9px; letter-spacing: 1.4px; color: #8b93ad; margin-bottom: 5px; }
      .duel-row--red .duel-bar-label { text-align: right; }
      .duel-figures { display: flex; align-items: flex-end; justify-content: center; gap: 10px; margin-top: 18px; }
      .duel-figure {
        width: 46px;
        height: 66px;
        border-radius: 50% 50% 12px 12px;
        position: relative;
        animation: duel-idle calc(var(--tk-speed, 1) * 2.6s) ease-in-out infinite;
      }
      .duel-figure--blue { background: linear-gradient(hsl(calc(222deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)), hsl(calc(223deg + (var(--tk-hue, 0) * 1deg)) calc(70% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%))); box-shadow: 0 0 22px hsl(calc(222deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.533); }
      .duel-figure--red { background: linear-gradient(hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)), hsl(calc(345deg + (var(--tk-hue, 0) * 1deg)) calc(71% * var(--tk-sat, 1)) min(calc(14% * var(--tk-light, 1)), 97%))); box-shadow: 0 0 22px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.533); animation-delay: calc(var(--tk-speed, 1) * .4s); }
      .duel-figure::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: -8px;
        width: 60px;
        height: 10px;
        translate: -50% 0;
        border-radius: 50%;
        background: radial-gradient(ellipse, #ffffff26, transparent 70%);
      }
      .duel-spark {
        position: absolute;
        left: 50%;
        top: 52%;
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 0 10px #fff;
        animation: duel-spark calc(var(--tk-speed, 1) * 1.6s) ease-out infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
      }
      @keyframes duel-hp {
        0%, 100% { width: var(--w); }
        45% { width: calc(var(--w) - 26%); }
        70% { width: var(--w); }
      }
      @keyframes duel-idle { 0%, 100% { translate: 0 0; } 50% { translate: 0 -5px; } }
      @keyframes duel-spark {
        0% { opacity: 0; translate: 0 0; scale: .4; }
        30% { opacity: 1; }
        100% { opacity: 0; translate: var(--dx) var(--dy); scale: 1.6; }
      }
    `}</style>
    <div className="duel-card">
      <div className="duel-row">
        <div>
          <div className="duel-bar-label">HỎA · KAZE</div>
          <div className="duel-hp duel-hp--blue"><i style={{ '--w': '86%' }} /></div>
        </div>
        <div className="duel-vs">VS</div>
        <div>
          <div className="duel-bar-label">BĂNG · REI</div>
          <div className="duel-hp duel-hp--red"><i style={{ '--w': '72%' }} /></div>
        </div>
      </div>
      <div className="duel-figures">
        <div className="duel-figure duel-figure--blue" />
        <div className="duel-figure duel-figure--red" />
      </div>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <span
          key={index}
          className="duel-spark"
          aria-hidden="true"
          style={{
            '--delay': `${index * 0.24}s`,
            '--dx': `${(index % 3 - 1) * 46}px`,
            '--dy': `${-22 - (index % 4) * 14}px`,
          }}
        />
      ))}
    </div>
  </div>
);

export const SkillCard = () => (
  <div className="vfx-stage skill-stage">
    <style>{`
      .skill-stage { background: radial-gradient(circle at 30% 20%, hsl(calc(213deg + (var(--tk-hue, 0) * 1deg)) calc(53% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%)), hsl(calc(212deg + (var(--tk-hue, 0) * 1deg)) calc(48% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)) 70%); }
      .skill-card {
        width: 268px;
        padding: 16px;
        border-radius: 14px;
        background: linear-gradient(155deg, hsl(calc(213deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%)), hsl(calc(215deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)));
        border: 1px solid hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%) / 0.18);
        color: hsl(calc(201deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(94% * var(--tk-light, 1)), 97%));
        font-family: 'Be Vietnam Pro', sans-serif;
        display: grid;
        grid-template-columns: 54px 1fr;
        gap: 12px;
        box-shadow: 0 18px 40px -20px #000;
      }
      .skill-icon {
        position: relative;
        display: grid;
        place-items: center;
        width: 54px;
        height: 54px;
        border-radius: 12px;
        background: radial-gradient(circle at 50% 40%, hsl(calc(199deg + (var(--tk-hue, 0) * 1deg)) calc(78% * var(--tk-sat, 1)) min(calc(18% * var(--tk-light, 1)), 97%)), hsl(calc(207deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%)));
        border: 1px solid hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%) / 0.333);
      }
      .skill-icon svg { width: 30px; height: 30px; filter: drop-shadow(0 0 6px hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%))); }
      .skill-ring { position: absolute; inset: -4px; rotate: -90deg; }
      .skill-ring circle { fill: none; stroke-width: 2.5; stroke-linecap: round; }
      .skill-ring .track { stroke: #ffffff1a; }
      .skill-ring .value {
        stroke: hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%));
        stroke-dasharray: 150;
        stroke-dashoffset: 150;
        animation: skill-ring calc(var(--tk-speed, 1) * 4.6s) ease-in-out infinite;
        filter: drop-shadow(0 0 5px hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%)));
      }
      .skill-name { margin: 0 0 3px; font-size: 15px; font-weight: 700; letter-spacing: -.2px; }
      .skill-type { margin: 0; font-size: 10px; letter-spacing: 1.6px; color: hsl(calc(203deg + (var(--tk-hue, 0) * 1deg)) calc(27% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%)); text-transform: uppercase; }
      .skill-meta { display: flex; gap: 6px; margin-top: 10px; }
      .skill-chip {
        font-size: 10px;
        padding: 3px 7px;
        border-radius: 5px;
        background: hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%) / 0.102);
        border: 1px solid hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%) / 0.2);
        color: hsl(calc(194deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%));
        letter-spacing: .4px;
      }
      .skill-chip--cost { background: hsl(calc(37deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.102); border-color: hsl(calc(37deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.333); color: hsl(calc(39deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(74% * var(--tk-light, 1)), 97%)); }
      .skill-desc { margin: 10px 0 0; font-size: 11px; line-height: 1.55; color: hsl(calc(205deg + (var(--tk-hue, 0) * 1deg)) calc(26% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); grid-column: 1 / -1; }
      @keyframes skill-ring {
        0% { stroke-dashoffset: 150; }
        45% { stroke-dashoffset: 42; }
        80%, 100% { stroke-dashoffset: 150; }
      }
    `}</style>
    <div className="skill-card">
      <div className="skill-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="#8fe4ff" strokeWidth="1.7" strokeLinecap="round">
          <path d="M12 2v6M12 16v6M2 12h6M16 12h6" />
          <circle cx="12" cy="12" r="3.4" />
        </svg>
        <svg className="skill-ring" viewBox="0 0 60 60"><circle className="track" cx="30" cy="30" r="24" /><circle className="value" cx="30" cy="30" r="24" /></svg>
      </div>
      <div>
        <h3 className="skill-name">Lôi Vũ Phân Thân</h3>
        <p className="skill-type">Nhẫn thuật · Hệ Lôi</p>
        <div className="skill-meta">
          <span className="skill-chip">CẤP 7</span>
          <span className="skill-chip skill-chip--cost">40 NL</span>
        </div>
      </div>
      <p className="skill-desc">Triệu hồi hai phân thân bằng sét, mỗi phân thân gây 25% sát thương nguyên tố trong 3 giây.</p>
    </div>
  </div>
);

export const CharacterProfileCard = () => (
  <div className="vfx-stage profile-stage">
    <style>{`
      .profile-stage { background: radial-gradient(circle at 70% 15%, hsl(calc(289deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(260deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 68%); }
      .profile-card {
        position: relative;
        width: 250px;
        padding: 20px 18px 16px;
        border-radius: 18px;
        background: linear-gradient(170deg, hsl(calc(263deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)), hsl(calc(260deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)));
        border: 1px solid #ffffff17;
        color: hsl(calc(266deg + (var(--tk-hue, 0) * 1deg)) calc(47% * var(--tk-sat, 1)) min(calc(94% * var(--tk-light, 1)), 97%));
        font-family: 'Be Vietnam Pro', sans-serif;
        overflow: hidden;
      }
      .profile-card::before {
        content: '';
        position: absolute;
        inset: -40% -10% auto -10%;
        height: 200px;
        background: radial-gradient(circle, hsl(calc(271deg + (var(--tk-hue, 0) * 1deg)) calc(91% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.2), transparent 65%);
        animation: profile-aura calc(var(--tk-speed, 1) * 5s) ease-in-out infinite;
      }
      .profile-avatar {
        position: relative;
        width: 74px;
        height: 74px;
        margin: 0 auto 12px;
        border-radius: 50%;
        background: conic-gradient(from 210deg, hsl(calc(271deg + (var(--tk-hue, 0) * 1deg)) calc(91% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%)), hsl(calc(329deg + (var(--tk-hue, 0) * 1deg)) calc(86% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)), hsl(calc(271deg + (var(--tk-hue, 0) * 1deg)) calc(91% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%)));
        padding: 2px;
      }
      .profile-avatar i {
        display: grid;
        place-items: center;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: radial-gradient(circle at 40% 30%, hsl(calc(271deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(23% * var(--tk-light, 1)), 97%)), hsl(calc(265deg + (var(--tk-hue, 0) * 1deg)) calc(44% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%)));
        font: 700 20px/1 'Zen Kaku Gothic New', sans-serif;
        color: hsl(calc(265deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%));
        font-style: normal;
      }
      .profile-name { margin: 0; text-align: center; font-size: 16px; letter-spacing: -.2px; }
      .profile-role { margin: 3px 0 12px; text-align: center; font-size: 10px; letter-spacing: 2px; color: hsl(calc(266deg + (var(--tk-hue, 0) * 1deg)) calc(26% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%)); text-transform: uppercase; }
      .profile-stars { display: flex; justify-content: center; gap: 3px; margin-bottom: 14px; }
      .profile-star { font-size: 12px; color: hsl(calc(262deg + (var(--tk-hue, 0) * 1deg)) calc(27% * var(--tk-sat, 1)) min(calc(25% * var(--tk-light, 1)), 97%)); }
      .profile-star--on { color: hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); text-shadow: 0 0 10px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.533); }
      .profile-stat { margin-bottom: 9px; }
      .profile-stat-head { display: flex; justify-content: space-between; font-size: 10px; color: hsl(calc(265deg + (var(--tk-hue, 0) * 1deg)) calc(22% * var(--tk-sat, 1)) min(calc(63% * var(--tk-light, 1)), 97%)); margin-bottom: 4px; letter-spacing: .5px; }
      .profile-stat-bar { height: 5px; border-radius: 99px; background: #ffffff12; overflow: hidden; }
      .profile-stat-bar i {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, hsl(calc(262deg + (var(--tk-hue, 0) * 1deg)) calc(83% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%)), hsl(calc(329deg + (var(--tk-hue, 0) * 1deg)) calc(86% * var(--tk-sat, 1)) min(calc(70% * var(--tk-light, 1)), 97%)));
        box-shadow: 0 0 10px hsl(calc(271deg + (var(--tk-hue, 0) * 1deg)) calc(91% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.533);
        animation: profile-fill calc(var(--tk-speed, 1) * 4s) ease-in-out infinite;
      }
      @keyframes profile-aura { 0%, 100% { opacity: .5; } 50% { opacity: 1; } }
      @keyframes profile-fill { 0%, 100% { width: var(--w); } 50% { width: calc(var(--w) + 8%); } }
    `}</style>
    <div className="profile-card">
      <div className="profile-avatar"><i>月</i></div>
      <h3 className="profile-name">Tsukiyo Amane</h3>
      <p className="profile-role">Kiếm sĩ bóng đêm</p>
      <div className="profile-stars">
        {Array.from({ length: 5 }, (_, index) => (
          <span key={index} className={`profile-star${index < 4 ? ' profile-star--on' : ''}`}>★</span>
        ))}
      </div>
      {[
        ['Tấn công', '82%'],
        ['Tốc độ', '68%'],
        ['Phòng thủ', '54%'],
      ].map(([label, width]) => (
        <div className="profile-stat" key={label}>
          <div className="profile-stat-head"><span>{label}</span><span>{width}</span></div>
          <div className="profile-stat-bar"><i style={{ '--w': width }} /></div>
        </div>
      ))}
    </div>
  </div>
);

export const QuestCard = () => (
  <div className="vfx-stage quest-stage">
    <style>{`
      .quest-stage { background: linear-gradient(160deg, #101010, hsl(calc(27deg + (var(--tk-hue, 0) * 1deg)) calc(22% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%)) 60%, #0b0908); }
      .quest-card {
        width: 286px;
        border-radius: 10px;
        background: hsl(calc(30deg + (var(--tk-hue, 0) * 1deg)) calc(25% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%));
        border: 1px solid hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.2);
        color: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(52% * var(--tk-sat, 1)) min(calc(88% * var(--tk-light, 1)), 97%));
        font-family: 'Be Vietnam Pro', sans-serif;
        overflow: hidden;
        box-shadow: 0 20px 44px -22px #000;
      }
      .quest-head {
        padding: 11px 14px;
        background: linear-gradient(90deg, hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.133), transparent);
        border-bottom: 1px solid hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.18);
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .quest-head span { font-size: 9px; letter-spacing: 2px; color: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%)); text-transform: uppercase; }
      .quest-pips { display: flex; gap: 4px; }
      .quest-pips i { width: 14px; height: 3px; border-radius: 2px; background: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%)); display: block; }
      .quest-pips i:nth-child(4), .quest-pips i:nth-child(5) { background: #ffffff1f; }
      .quest-body { padding: 13px 14px 15px; }
      .quest-title { margin: 0 0 4px; font-size: 14px; letter-spacing: -.2px; }
      .quest-sub { margin: 0 0 12px; font-size: 10.5px; color: hsl(calc(34deg + (var(--tk-hue, 0) * 1deg)) calc(18% * var(--tk-sat, 1)) min(calc(55% * var(--tk-light, 1)), 97%)); }
      .quest-item { display: flex; gap: 9px; align-items: flex-start; font-size: 11.5px; margin-bottom: 7px; color: hsl(calc(36deg + (var(--tk-hue, 0) * 1deg)) calc(26% * var(--tk-sat, 1)) min(calc(72% * var(--tk-light, 1)), 97%)); line-height: 1.4; }
      .quest-box {
        flex: none;
        width: 14px;
        height: 14px;
        margin-top: 1px;
        border: 1px solid hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.4);
        border-radius: 3px;
        display: grid;
        place-items: center;
      }
      .quest-box--done { background: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%)); border-color: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%)); }
      .quest-box--done::after { content: ''; width: 4px; height: 7px; border: solid hsl(calc(30deg + (var(--tk-hue, 0) * 1deg)) calc(25% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%)); border-width: 0 1.5px 1.5px 0; rotate: 45deg; margin-bottom: 1px; }
      .quest-done-text { text-decoration: line-through; color: #7d7264; }
      .quest-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; padding-top: 10px; border-top: 1px dashed hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.18); }
      .quest-reward { font-size: 11px; color: hsl(calc(41deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(77% * var(--tk-light, 1)), 97%)); }
      .quest-btn {
        border: 1px solid hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.4);
        background: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.078);
        color: hsl(calc(39deg + (var(--tk-hue, 0) * 1deg)) calc(76% * var(--tk-sat, 1)) min(calc(81% * var(--tk-light, 1)), 97%));
        font: 600 10.5px/1 'Be Vietnam Pro', sans-serif;
        padding: 7px 11px;
        border-radius: 6px;
        cursor: pointer;
        letter-spacing: .4px;
        transition: background .2s, box-shadow .2s;
      }
      .quest-btn:hover { background: hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.18); box-shadow: 0 0 16px hsl(calc(38deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(60% * var(--tk-light, 1)), 97%) / 0.267); }
    `}</style>
    <div className="quest-card">
      <div className="quest-head">
        <span>Nhiệm vụ cấp A</span>
        <div className="quest-pips">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
      </div>
      <div className="quest-body">
        <h3 className="quest-title">Ngọn lửa trên đèo Kagerou</h3>
        <p className="quest-sub">Địa điểm: Đèo Kagerou · Hạn 3 ngày</p>
        {[
          ['Điều tra tàn tích ở chân đèo', true],
          ['Đánh bại yêu thú canh cổng', true],
          ['Thu thập 3 mảnh ngọc hồn', false],
        ].map(([text, done]) => (
          <div className="quest-item" key={text}>
            <span className={`quest-box${done ? ' quest-box--done' : ''}`} />
            <span className={done ? 'quest-done-text' : ''}>{text}</span>
          </div>
        ))}
        <div className="quest-foot">
          <span className="quest-reward">◈ 1.200 vàng · 2 kỹ năng</span>
          <Button className="quest-btn">Nhận nhiệm vụ</Button>
        </div>
      </div>
    </div>
  </div>
);

export const GachaPullCard = () => (
  <div className="vfx-stage gacha-stage">
    <style>{`
      .gacha-stage { background: radial-gradient(circle at 50% 55%, hsl(calc(35deg + (var(--tk-hue, 0) * 1deg)) calc(68% * var(--tk-sat, 1)) min(calc(12% * var(--tk-light, 1)), 97%)), hsl(calc(30deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 70%); }
      .gacha-rays {
        position: absolute;
        width: 460px;
        height: 460px;
        background: repeating-conic-gradient(from 0deg, hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.239) 0deg 5deg, transparent 5deg 15deg);
        mask-image: radial-gradient(circle, transparent 16%, #000 34%, #000 52%, transparent 70%);
        animation: gacha-rays calc(var(--tk-speed, 1) * 12s) linear infinite;
      }
      .gacha-card {
        position: relative;
        width: 180px;
        height: 250px;
        border-radius: 12px;
        background: linear-gradient(170deg, hsl(calc(36deg + (var(--tk-hue, 0) * 1deg)) calc(71% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)), hsl(calc(36deg + (var(--tk-hue, 0) * 1deg)) calc(56% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 72%);
        border: 1px solid hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.467);
        box-shadow: 0 0 42px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.267), inset 0 0 26px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.122);
        display: grid;
        place-items: center;
        overflow: hidden;
        font-family: 'Be Vietnam Pro', sans-serif;
      }
      .gacha-card::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(115deg, transparent 35%, #ffffff55 48%, transparent 60%);
        translate: -120% 0;
        animation: gacha-shine calc(var(--tk-speed, 1) * 3.2s) ease-in-out infinite;
      }
      .gacha-sigil {
        width: 96px;
        height: 96px;
        rotate: 45deg;
        border: 1.5px solid hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.533);
        display: grid;
        place-items: center;
        animation: gacha-sigil calc(var(--tk-speed, 1) * 8s) linear infinite;
        box-shadow: 0 0 24px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.333), inset 0 0 18px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.2);
      }
      .gacha-sigil i { font: 700 30px/1 'Zen Kaku Gothic New', sans-serif; color: hsl(calc(44deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(82% * var(--tk-light, 1)), 97%)); rotate: -45deg; font-style: normal; text-shadow: 0 0 14px hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); }
      .gacha-label {
        position: absolute;
        bottom: 12px;
        left: 0;
        right: 0;
        text-align: center;
        font-size: 9px;
        letter-spacing: 3px;
        color: hsl(calc(43deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(74% * var(--tk-light, 1)), 97%));
      }
      .gacha-title {
        position: absolute;
        top: 12px;
        left: 0;
        right: 0;
        text-align: center;
        font-size: 10px;
        letter-spacing: 1.6px;
        color: hsl(calc(44deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(89% * var(--tk-light, 1)), 97%));
      }
      @keyframes gacha-rays { to { rotate: 360deg; } }
      @keyframes gacha-shine { 0%, 55% { translate: -120% 0; } 85%, 100% { translate: 120% 0; } }
      @keyframes gacha-sigil { to { rotate: 405deg; } }
    `}</style>
    <div className="gacha-rays" aria-hidden="true" />
    <div className="gacha-card">
      <span className="gacha-title">✦ TRIỆU HỒI ✦</span>
      <div className="gacha-sigil"><i>極</i></div>
      <span className="gacha-label">SSR · 0.6%</span>
    </div>
  </div>
);

export const EpisodeCard = () => (
  <div className="vfx-stage episode-stage">
    <style>{`
      .episode-stage { background: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(23% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)); }
      .episode-card {
        width: 282px;
        border-radius: 12px;
        overflow: hidden;
        background: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(20% * var(--tk-sat, 1)) min(calc(8% * var(--tk-light, 1)), 97%));
        border: 1px solid #ffffff14;
        font-family: 'Be Vietnam Pro', sans-serif;
        color: hsl(calc(230deg + (var(--tk-hue, 0) * 1deg)) calc(32% * var(--tk-sat, 1)) min(calc(93% * var(--tk-light, 1)), 97%));
        transition: translate .3s ease, box-shadow .3s ease;
      }
      .episode-card:hover { translate: 0 -4px; box-shadow: 0 22px 40px -20px #000; }
      .episode-thumb {
        position: relative;
        height: 158px;
        background:
          radial-gradient(circle at 68% 34%, hsl(calc(17deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%)) 0 12%, transparent 13%),
          radial-gradient(circle at 68% 34%, hsl(calc(10deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)), hsl(calc(10deg + (var(--tk-hue, 0) * 1deg)) calc(85% * var(--tk-sat, 1)) min(calc(26% * var(--tk-light, 1)), 97%)) 55%, hsl(calc(8deg + (var(--tk-hue, 0) * 1deg)) calc(75% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%)) 100%);
        overflow: hidden;
      }
      .episode-hill {
        position: absolute;
        bottom: -26%;
        width: 130%;
        height: 78%;
        border-radius: 50% 50% 0 0;
        background: #14100f;
      }
      .episode-hill--back { background: hsl(calc(20deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%)); bottom: -18%; left: 10%; opacity: .9; }
      .episode-thumb::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, transparent 40%, hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 100%);
      }
      .episode-play {
        position: absolute;
        z-index: 2;
        inset: 0;
        margin: auto;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        border: 1px solid #ffffff66;
        background: #00000066;
        backdrop-filter: blur(6px);
        display: grid;
        place-items: center;
        cursor: pointer;
        transition: scale .25s ease, background .25s;
      }
      .episode-play:hover { scale: 1.1; background: #ffffff1f; }
      .episode-play::after {
        content: '';
        border-left: 11px solid #fff;
        border-top: 7px solid transparent;
        border-bottom: 7px solid transparent;
        margin-left: 3px;
      }
      .episode-ep { position: absolute; z-index: 2; top: 10px; left: 10px; font-size: 10px; letter-spacing: 1.4px; padding: 4px 7px; border-radius: 5px; background: #00000088; border: 1px solid #ffffff2e; }
      .episode-dur { position: absolute; z-index: 2; bottom: 10px; right: 10px; font-size: 10px; padding: 3px 6px; border-radius: 4px; background: #000000aa; }
      .episode-progress { position: absolute; z-index: 2; bottom: 0; left: 0; right: 0; height: 3px; background: #ffffff24; }
      .episode-progress i { display: block; height: 100%; width: 38%; background: hsl(calc(14deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); box-shadow: 0 0 10px hsl(calc(14deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%)); }
      .episode-info { padding: 12px 13px 14px; }
      .episode-info h3 { margin: 0 0 4px; font-size: 13.5px; letter-spacing: -.2px; }
      .episode-info p { margin: 0; font-size: 11px; color: #8b8fa3; }
      .episode-tags { display: flex; gap: 5px; margin-top: 10px; }
      .episode-tags span { font-size: 9.5px; padding: 3px 7px; border-radius: 4px; background: #ffffff0f; color: #a6aabb; }
    `}</style>
    <div className="episode-card">
      <div className="episode-thumb">
        <span className="episode-hill episode-hill--back" />
        <span className="episode-hill" />
        <span className="episode-ep">TẬP 08</span>
        <Button className="episode-play" aria-label="Phát tập 8" />
        <span className="episode-dur">24:10</span>
        <span className="episode-progress"><i /></span>
      </div>
      <div className="episode-info">
        <h3>Hoàng hôn trên đồi tro</h3>
        <p>Mùa 2 · Đang xem 09:12</p>
        <div className="episode-tags"><span>Hành động</span><span>Kỳ ảo</span><span>Phụ đề Việt</span></div>
      </div>
    </div>
  </div>
);

export const StatPanel = () => (
  <div className="vfx-stage stat-stage">
    <style>{`
      .stat-stage { background: linear-gradient(hsl(calc(222deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)), hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%))); }
      .stat-panel {
        width: 288px;
        padding: 16px;
        border-radius: 12px;
        background: hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%));
        border: 1px solid hsl(calc(188deg + (var(--tk-hue, 0) * 1deg)) calc(86% * var(--tk-sat, 1)) min(calc(53% * var(--tk-light, 1)), 97%) / 0.18);
        color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(82% * var(--tk-sat, 1)) min(calc(91% * var(--tk-light, 1)), 97%));
        font-family: 'Be Vietnam Pro', sans-serif;
        box-shadow: inset 0 0 40px hsl(calc(188deg + (var(--tk-hue, 0) * 1deg)) calc(86% * var(--tk-sat, 1)) min(calc(53% * var(--tk-light, 1)), 97%) / 0.059);
      }
      .stat-title { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 13px; }
      .stat-title h3 { margin: 0; font-size: 12px; letter-spacing: 2px; color: hsl(calc(190deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(74% * var(--tk-light, 1)), 97%)); text-transform: uppercase; }
      .stat-title span { font-size: 10px; color: hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(23% * var(--tk-sat, 1)) min(calc(38% * var(--tk-light, 1)), 97%)); }
      .stat-row { display: grid; grid-template-columns: 58px 1fr 34px; gap: 9px; align-items: center; margin-bottom: 9px; }
      .stat-row span { font-size: 10.5px; color: hsl(calc(199deg + (var(--tk-hue, 0) * 1deg)) calc(21% * var(--tk-sat, 1)) min(calc(64% * var(--tk-light, 1)), 97%)); }
      .stat-row b { font-size: 10.5px; font-weight: 600; color: hsl(calc(192deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(86% * var(--tk-light, 1)), 97%)); text-align: right; font-variant-numeric: tabular-nums; }
      .stat-track { height: 6px; border-radius: 2px; background: hsl(calc(188deg + (var(--tk-hue, 0) * 1deg)) calc(86% * var(--tk-sat, 1)) min(calc(53% * var(--tk-light, 1)), 97%) / 0.078); position: relative; overflow: hidden; }
      .stat-track i {
        position: absolute;
        inset: 0 auto 0 0;
        width: var(--w);
        background: linear-gradient(90deg, hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(86% * var(--tk-sat, 1)) min(calc(39% * var(--tk-light, 1)), 97%)), hsl(calc(187deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%)));
        box-shadow: 0 0 10px hsl(calc(187deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%) / 0.533);
        animation: stat-grow calc(var(--tk-speed, 1) * 3.6s) cubic-bezier(.4, 0, .2, 1) infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
      }
      .stat-track::after {
        content: '';
        position: absolute;
        inset: 0;
        background-image: repeating-linear-gradient(90deg, hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%)) 0 2px, transparent 2px 7px);
        z-index: 2;
      }
      @keyframes stat-grow { 0% { width: 0; } 55%, 100% { width: var(--w); } }
    `}</style>
    <div className="stat-panel">
      <div className="stat-title"><h3>Chỉ số trận đấu</h3><span>LIVE</span></div>
      {[
        ['Sát thương', '94%', '.0s'],
        ['Chính xác', '78%', '.15s'],
        ['Tốc độ', '66%', '.3s'],
        ['Phòng ngự', '41%', '.45s'],
        ['Năng lượng', '88%', '.6s'],
      ].map(([label, width, delay]) => (
        <div className="stat-row" key={label}>
          <span>{label}</span>
          <div className="stat-track"><i style={{ '--w': width, '--delay': delay }} /></div>
          <b>{width}</b>
        </div>
      ))}
    </div>
  </div>
);

export const RosterCard = () => (
  <div className="vfx-stage roster-stage">
    <style>{`
      .roster-stage { background: radial-gradient(circle at 20% 80%, hsl(calc(213deg + (var(--tk-hue, 0) * 1deg)) calc(57% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%)), hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)) 70%); }
      .roster-card {
        width: 270px;
        padding: 15px 16px;
        border-radius: 14px;
        background: linear-gradient(150deg, hsl(calc(212deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%)), hsl(calc(216deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)));
        border: 1px solid #ffffff17;
        color: hsl(calc(208deg + (var(--tk-hue, 0) * 1deg)) calc(49% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%));
        font-family: 'Be Vietnam Pro', sans-serif;
      }
      .roster-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
      .roster-head h3 { margin: 0; font-size: 13px; letter-spacing: -.2px; }
      .roster-syn { font-size: 9px; letter-spacing: 1.2px; color: hsl(calc(156deg + (var(--tk-hue, 0) * 1deg)) calc(72% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%)); padding: 3px 7px; border-radius: 4px; background: hsl(calc(156deg + (var(--tk-hue, 0) * 1deg)) calc(72% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%) / 0.078); border: 1px solid hsl(calc(156deg + (var(--tk-hue, 0) * 1deg)) calc(72% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%) / 0.2); }
      .roster-members { display: flex; margin-bottom: 12px; }
      .roster-avatar {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        margin-left: -9px;
        border: 2px solid hsl(calc(214deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%));
        display: grid;
        place-items: center;
        font: 700 13px/1 'Zen Kaku Gothic New', sans-serif;
        color: hsl(calc(204deg + (var(--tk-hue, 0) * 1deg)) calc(62% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%));
        transition: translate .2s ease;
      }
      .roster-avatar:first-child { margin-left: 0; }
      .roster-members:hover .roster-avatar { translate: 0 -3px; }
      .roster-bars { display: flex; gap: 3px; height: 26px; align-items: flex-end; margin-bottom: 10px; }
      .roster-bars i {
        flex: 1;
        height: var(--h);
        border-radius: 2px;
        background: linear-gradient(hsl(calc(187deg + (var(--tk-hue, 0) * 1deg)) calc(92% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%)), hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(82% * var(--tk-sat, 1)) min(calc(31% * var(--tk-light, 1)), 97%)));
        opacity: .85;
        animation: roster-bar calc(var(--tk-speed, 1) * 2.4s) ease-in-out infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
      }
      .roster-foot { display: flex; justify-content: space-between; font-size: 10px; color: hsl(calc(209deg + (var(--tk-hue, 0) * 1deg)) calc(18% * var(--tk-sat, 1)) min(calc(57% * var(--tk-light, 1)), 97%)); }
      .roster-foot b { color: hsl(calc(195deg + (var(--tk-hue, 0) * 1deg)) calc(79% * var(--tk-sat, 1)) min(calc(85% * var(--tk-light, 1)), 97%)); font-weight: 600; }
      @keyframes roster-bar { 0%, 100% { scale: 1 1; } 50% { scale: 1 .72; } }
    `}</style>
    <div className="roster-card">
      <div className="roster-head">
        <h3>Đội hình · Kaze</h3>
        <span className="roster-syn">SYNERGY 92%</span>
      </div>
      <div className="roster-members">
        {[
          ['風', '#67e8f9'],
          ['炎', '#ffab6b'],
          ['月', '#c4b5fd'],
          ['雷', '#fde047'],
        ].map(([glyph, color]) => (
          <span className="roster-avatar" key={glyph} style={{ background: `linear-gradient(150deg, ${color}, #0b1119 140%)` }}>{glyph}</span>
        ))}
      </div>
      <div className="roster-bars">
        {['38%', '62%', '48%', '74%', '52%', '86%', '44%', '68%', '56%', '78%', '41%', '64%'].map((height, index) => (
          <i key={index} style={{ '--h': height, '--delay': `${index * 0.09}s` }} />
        ))}
      </div>
      <div className="roster-foot"><span>Sức mạnh tổng <b>12.480</b></span><span>Hạng <b>#3</b></span></div>
    </div>
  </div>
);

export const RarityChipCard = () => {
  // Bon bac pham cap; mau duoc truyen vao CSS qua bien --rarity.
  const rarity = {
    common: { label: 'COMMON', color: '#9aa6c4' },
    rare: { label: 'RARE', color: '#5ec8ff' },
    epic: { label: 'EPIC', color: '#b07bff' },
    legend: { label: 'LEGEND', color: '#ffc93c' },
  };
  const order = Object.keys(rarity);
  const names = ['Hạ phẩm', 'Thượng phẩm', 'Tuyệt phẩm', 'Huyền thoại'];
  const glyphs = ['◇', '◇', '◆', '★'];
  const owned = [24, 12, 5, 1];

  return (
    <div className="vfx-stage chip-stage">
      <style>{`
        .chip-stage { background: hsl(calc(230deg + (var(--tk-hue, 0) * 1deg)) calc(30% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)); }
        .chip-stage-wrap { display: grid; gap: 9px; }
        .rarity-chip {
          --rarity: hsl(calc(223deg + (var(--tk-hue, 0) * 1deg)) calc(26% * var(--tk-sat, 1)) min(calc(69% * var(--tk-light, 1)), 97%));
          display: flex;
          align-items: center;
          gap: 10px;
          width: 226px;
          padding: 9px 12px 9px 9px;
          border-radius: 9px;
          background: linear-gradient(100deg, color-mix(in srgb, var(--rarity) 16%, hsl(calc(227deg + (var(--tk-hue, 0) * 1deg)) calc(27% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%))), hsl(calc(225deg + (var(--tk-hue, 0) * 1deg)) calc(29% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)));
          border: 1px solid color-mix(in srgb, var(--rarity) 38%, transparent);
          color: hsl(calc(224deg + (var(--tk-hue, 0) * 1deg)) calc(48% * var(--tk-sat, 1)) min(calc(95% * var(--tk-light, 1)), 97%));
          font-family: 'Be Vietnam Pro', sans-serif;
          transition: translate .22s ease, box-shadow .22s ease;
        }
        .rarity-chip:hover { translate: 4px 0; box-shadow: -6px 0 22px color-mix(in srgb, var(--rarity) 34%, transparent); }
        .rarity-glyph {
          display: grid;
          place-items: center;
          flex: none;
          width: 28px;
          height: 28px;
          border-radius: 7px;
          background: var(--rarity);
          color: hsl(calc(230deg + (var(--tk-hue, 0) * 1deg)) calc(30% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%));
          font: 700 13px/1 'Zen Kaku Gothic New', sans-serif;
          box-shadow: 0 0 14px color-mix(in srgb, var(--rarity) 60%, transparent);
        }
        .rarity-text { flex: 1; min-width: 0; }
        .rarity-text strong { display: block; font-size: 11.5px; font-weight: 600; letter-spacing: -.1px; }
        .rarity-text small { font-size: 9px; letter-spacing: 1.5px; color: color-mix(in srgb, var(--rarity) 75%, #8b93ad); }
        .rarity-count { font-size: 10px; color: #8b93ad; font-variant-numeric: tabular-nums; }
      `}</style>
      <div className="chip-stage-wrap">
        {order.map((key, index) => (
          <div className="rarity-chip" key={key} style={{ '--rarity': rarity[key].color }}>
            <span className="rarity-glyph">{glyphs[index]}</span>
            <span className="rarity-text">
              <strong>{names[index]}</strong>
              <small>{rarity[key].label}</small>
            </span>
            <span className="rarity-count">×{owned[index]}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default {
  DuelCard,
  SkillCard,
  CharacterProfileCard,
  QuestCard,
  GachaPullCard,
  EpisodeCard,
  StatPanel,
  RosterCard,
  RarityChipCard,
};

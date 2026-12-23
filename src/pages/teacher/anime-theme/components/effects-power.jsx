// Nhom component nang luong: cam hung tu canh "skill" trong shonen anime.
// Moi component tu chua CSS rieng trong mot the <style> de copy ra ngoai duoc ngay.

export const SlashCascade = () => {
  // Du lieu cua tung vet chem: goc xoay, vi tri, do day va mau.
  const slashes = [
    { rotate: -24, top: '6%', width: '128%', delay: '0s', duration: '1.9s', hue: 354, thick: 3 },
    { rotate: 16, top: '42%', width: '116%', delay: '.28s', duration: '2.2s', hue: 12, thick: 4 },
    { rotate: -63, top: '18%', width: '92%', delay: '.62s', duration: '2s', hue: 342, thick: 2 },
    { rotate: 38, top: '66%', width: '104%', delay: '.9s', duration: '2.4s', hue: 0, thick: 3 },
    { rotate: -8, top: '82%', width: '132%', delay: '1.25s', duration: '2.1s', hue: 306, thick: 2 },
    { rotate: 74, top: '30%', width: '88%', delay: '1.5s', duration: '2.6s', hue: 350, thick: 2 },
  ];

  return (
    <div className="vfx-stage vfx-slash-stage">
      <style>{`
        .vfx-slash-stage {
          background:
            radial-gradient(circle at 50% 55%, hsl(calc(339deg + (var(--tk-hue, 0) * 1deg)) calc(58% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)) 0%, hsl(calc(280deg + (var(--tk-hue, 0) * 1deg)) calc(30% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(23% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 100%);
        }
        .vfx-slash-stage::after {
          content: '';
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            -18deg,
            rgba(255, 255, 255, 0.05) 0 1px,
            transparent 1px 7px
          );
          opacity: .5;
          pointer-events: none;
        }
        .vfx-slash {
          position: absolute;
          left: -14%;
          height: 0;
          border-radius: 999px;
          background: linear-gradient(90deg, transparent, hsl(var(--hue) 100% 92%), #fff, hsl(var(--hue) 100% 60%), transparent);
          box-shadow: 0 0 calc(var(--thick) * 7px) hsl(var(--hue) 100% 62% / .95);
          transform-origin: 0 50%;
          animation: vfx-slash-sweep var(--duration) cubic-bezier(.16, .7, .3, 1) infinite;
          animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
          clip-path: polygon(0 50%, 6% 0, 100% 44%, 100% 56%, 6% 100%);
        }
        .vfx-slash-core {
          position: absolute;
          left: 33%;
          top: 50%;
          width: 34%;
          height: 130px;
          translate: 0 -50%;
          border-radius: 50%;
          background: radial-gradient(circle, hsl(calc(347deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(98% * var(--tk-light, 1)), 97%)) 0%, hsl(calc(346deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.333) 42%, transparent 70%);
          filter: blur(2px);
        }
        @keyframes vfx-slash-sweep {
          0% { opacity: 0; scale: .02 1; filter: blur(1px); }
          12% { opacity: 1; scale: .7 1.35; filter: blur(0); }
          45% { opacity: .85; scale: 1 1; }
          80%, 100% { opacity: 0; scale: 1.15 .4; filter: blur(3px); }
        }
      `}</style>
      <div className="vfx-slash-core" aria-hidden="true" />
      {slashes.map((line, index) => (
        <span
          key={index}
          className="vfx-slash"
          aria-hidden="true"
          style={{
            top: line.top,
            width: line.width,
            rotate: `${line.rotate}deg`,
            '--delay': line.delay,
            '--duration': line.duration,
            '--hue': line.hue,
            '--thick': line.thick,
          }}
        />
      ))}
    </div>
  );
};
export const ImpactPower = () => (
  <div className="vfx-stage vfx-impact">
    <style>{`
      .vfx-impact { background: radial-gradient(circle at 50% 60%, hsl(calc(212deg + (var(--tk-hue, 0) * 1deg)) calc(45% * var(--tk-sat, 1)) min(calc(17% * var(--tk-light, 1)), 97%)), hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(39% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)) 65%, hsl(calc(231deg + (var(--tk-hue, 0) * 1deg)) calc(54% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%))); }
      .vfx-impact-ring {
        position: absolute;
        width: 90px;
        height: 90px;
        border-radius: 50%;
        border: 2px solid hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%));
        animation: vfx-impact-bloom calc(var(--tk-speed, 1) * 2.6s) cubic-bezier(.2, .8, .3, 1) infinite;
      }
      .vfx-impact-ring:nth-of-type(2) { animation-delay: calc(var(--tk-speed, 1) * .5s); border-color: hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%)); }
      .vfx-impact-ring:nth-of-type(3) { animation-delay: calc(var(--tk-speed, 1) * 1s); border-color: hsl(calc(198deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%)); }
      .vfx-impact-flash {
        position: absolute;
        width: 240px;
        height: 240px;
        border-radius: 50%;
        background: radial-gradient(circle, #ffffff, hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%) / 0.533) 45%, transparent 70%);
        animation: vfx-impact-flash calc(var(--tk-speed, 1) * 2.6s) ease-out infinite;
      }
      .vfx-impact-spark {
        position: absolute;
        width: 3px;
        height: 46px;
        border-radius: 3px;
        background: linear-gradient(hsl(calc(189deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(96% * var(--tk-light, 1)), 97%)), transparent);
        transform-origin: 50% 0;
        animation: vfx-impact-spark calc(var(--tk-speed, 1) * 1.5s) ease-out infinite;
      }
      .vfx-impact-grid {
        position: absolute;
        inset: 55% -20% -10% -20%;
        background-image: linear-gradient(hsl(calc(196deg + (var(--tk-hue, 0) * 1deg)) calc(76% * var(--tk-sat, 1)) min(calc(61% * var(--tk-light, 1)), 97%) / 0.2) 1px, transparent 1px), linear-gradient(90deg, hsl(calc(196deg + (var(--tk-hue, 0) * 1deg)) calc(76% * var(--tk-sat, 1)) min(calc(61% * var(--tk-light, 1)), 97%) / 0.2) 1px, transparent 1px);
        background-size: 32px 32px;
        rotate: x 62deg;
        mask-image: linear-gradient(#000, transparent 88%);
      }
      @keyframes vfx-impact-bloom {
        0% { scale: .2; opacity: 0; }
        18% { opacity: 1; }
        100% { scale: 3.4; opacity: 0; }
      }
      @keyframes vfx-impact-flash {
        0%, 12% { scale: .1; opacity: 0; }
        16% { opacity: .95; scale: 1.05; }
        40%, 100% { opacity: 0; scale: 1.5; }
      }
      @keyframes vfx-impact-spark {
        0% { opacity: 0; translate: 0 0; scale: 1 0; }
        10% { opacity: 1; scale: 1 1; }
        100% { opacity: 0; translate: calc(var(--x) * 1px) calc(var(--y) * 1px); scale: 1 .2; }
      }
    `}</style>
    <div className="vfx-impact-grid" aria-hidden="true" />
    <div className="vfx-impact-flash" aria-hidden="true" />
    {[0, 1, 2].map((index) => (
      <span key={index} className="vfx-impact-ring" aria-hidden="true" />
    ))}
    {Array.from({ length: 18 }, (_, index) => {
      const angle = (index / 18) * 360;
      return (
        <span
          key={`spark-${index}`}
          className="vfx-impact-spark"
          aria-hidden="true"
          style={{
            rotate: `${angle}deg`,
            '--x': Math.cos((angle * Math.PI) / 180) * 130,
            '--y': Math.sin((angle * Math.PI) / 180) * 130,
            animationDelay: `${(index % 6) * 0.17}s`,
          }}
        />
      );
    })}
  </div>
);

export const ChargingAura = () => (
  <div className="vfx-stage vfx-aura">
    <style>{`
      .vfx-aura { background: radial-gradient(circle at 50% 62%, hsl(calc(261deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(253deg + (var(--tk-hue, 0) * 1deg)) calc(47% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)) 70%, hsl(calc(255deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(2% * var(--tk-light, 1)), 97%))); }
      .vfx-aura-body {
        position: absolute;
        bottom: 8%;
        width: 150px;
        height: 210px;
        border-radius: 50% 50% 42% 42% / 62% 62% 38% 38%;
        background: linear-gradient(hsl(calc(258deg + (var(--tk-hue, 0) * 1deg)) calc(55% * var(--tk-sat, 1)) min(calc(6% * var(--tk-light, 1)), 97%)), hsl(calc(260deg + (var(--tk-hue, 0) * 1deg)) calc(55% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)));
        box-shadow: inset 0 0 40px hsl(calc(259deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.333);
      }
      .vfx-aura-body::before {
        content: '';
        position: absolute;
        inset: 4px;
        border-radius: inherit;
        border: 1.5px solid hsl(calc(262deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(77% * var(--tk-light, 1)), 97%));
        opacity: .75;
        filter: blur(.4px);
        animation: vfx-aura-rim calc(var(--tk-speed, 1) * 3.4s) ease-in-out infinite;
      }
      .vfx-aura-halo {
        position: absolute;
        bottom: -6%;
        width: 300px;
        height: 300px;
        border-radius: 50%;
        background: radial-gradient(circle, hsl(calc(259deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.4) 0%, transparent 62%);
        filter: blur(6px);
        animation: vfx-aura-breathe calc(var(--tk-speed, 1) * 3.4s) ease-in-out infinite;
      }
      .vfx-aura-orb {
        position: absolute;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: hsl(calc(263deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(88% * var(--tk-light, 1)), 97%));
        box-shadow: 0 0 10px 2px hsl(calc(259deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%));
        animation: vfx-aura-rise var(--dur) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        left: var(--left);
        bottom: -10px;
      }
      .vfx-aura-pillar {
        position: absolute;
        bottom: 0;
        width: 2px;
        height: 100%;
        background: linear-gradient(transparent, hsl(calc(261deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(74% * var(--tk-light, 1)), 97%) / 0.467) 45%, transparent);
        filter: blur(1px);
        animation: vfx-aura-pillar calc(var(--tk-speed, 1) * 4s) ease-in-out infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        left: var(--left);
      }
      @keyframes vfx-aura-rim {
        0%, 100% { opacity: .4; box-shadow: 0 0 12px hsl(calc(261deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(74% * var(--tk-light, 1)), 97%) / 0.533); }
        50% { opacity: 1; box-shadow: 0 0 26px hsl(calc(264deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(82% * var(--tk-light, 1)), 97%)); }
      }
      @keyframes vfx-aura-breathe { 0%, 100% { scale: .9; opacity: .55; } 50% { scale: 1.08; opacity: .95; } }
      @keyframes vfx-aura-rise {
        0% { translate: 0 0; opacity: 0; scale: .6; }
        12% { opacity: 1; }
        100% { translate: var(--drift) -320px; opacity: 0; scale: 1.25; }
      }
      @keyframes vfx-aura-pillar { 0%, 100% { opacity: .15; } 50% { opacity: .8; } }
    `}</style>
    <div className="vfx-aura-halo" aria-hidden="true" />
    {Array.from({ length: 5 }, (_, index) => (
      <span key={`pillar-${index}`} className="vfx-aura-pillar" aria-hidden="true" style={{ '--left': `${18 + index * 16}%`, '--delay': `${index * 0.4}s` }} />
    ))}
    <div className="vfx-aura-body" aria-hidden="true" />
    {Array.from({ length: 22 }, (_, index) => (
      <span
        key={`orb-${index}`}
        className="vfx-aura-orb"
        aria-hidden="true"
        style={{
          '--left': `${25 + ((index * 37) % 50)}%`,
          '--drift': `${((index % 7) - 3) * 12}px`,
          '--dur': `${2.4 + (index % 5) * 0.45}s`,
          '--delay': `${(index % 9) * 0.32}s`,
        }}
      />
    ))}
  </div>
);

export const EnergyBeam = () => (
  <div className="vfx-stage vfx-beam">
    <style>{`
      .vfx-beam { background: linear-gradient(hsl(calc(228deg + (var(--tk-hue, 0) * 1deg)) calc(56% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)), hsl(calc(216deg + (var(--tk-hue, 0) * 1deg)) calc(58% * var(--tk-sat, 1)) min(calc(9% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(228deg + (var(--tk-hue, 0) * 1deg)) calc(56% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%))); }
      .vfx-beam-core {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 26px;
        translate: 0 -50%;
        background: linear-gradient(90deg, transparent, hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(75% * var(--tk-light, 1)), 97%)), #ffffff 48%, hsl(calc(200deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(67% * var(--tk-light, 1)), 97%)), transparent);
        filter: blur(1px) drop-shadow(0 0 18px hsl(calc(197deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(63% * var(--tk-light, 1)), 97%)));
        animation: vfx-beam-pulse calc(var(--tk-speed, 1) * 1.6s) ease-in-out infinite;
      }
      .vfx-beam-glow {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 120px;
        translate: 0 -50%;
        background: radial-gradient(ellipse at 50% 50%, hsl(calc(206deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.4), transparent 70%);
        filter: blur(10px);
      }
      .vfx-beam-motes {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(92% * var(--tk-light, 1)), 97%)) 1px, transparent 1px);
        background-size: 90px 62px;
        opacity: .5;
        animation: vfx-beam-drift calc(var(--tk-speed, 1) * 3.2s) linear infinite;
      }
      .vfx-beam-charge {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 78px;
        height: 78px;
        translate: -50% -50%;
        border-radius: 50%;
        border: 2px solid hsl(calc(193deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%));
        box-shadow: 0 0 24px hsl(calc(198deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.533), inset 0 0 18px hsl(calc(198deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%) / 0.533);
        animation: vfx-beam-charge calc(var(--tk-speed, 1) * 1.6s) ease-in-out infinite;
      }
      @keyframes vfx-beam-pulse {
        0%, 100% { scale: 1 1; opacity: .9; }
        50% { scale: 1 2.1; opacity: 1; }
      }
      @keyframes vfx-beam-drift { to { background-position: 90px 62px; } }
      @keyframes vfx-beam-charge {
        0%, 100% { scale: .85; opacity: .5; }
        50% { scale: 1.15; opacity: 1; border-color: #fff; }
      }
    `}</style>
    <div className="vfx-beam-glow" aria-hidden="true" />
    <div className="vfx-beam-motes" aria-hidden="true" />
    <div className="vfx-beam-core" aria-hidden="true" />
    <div className="vfx-beam-charge" aria-hidden="true" />
  </div>
);

export const SpeedLines = () => (
  <div className="vfx-stage vfx-speed">
    <style>{`
      .vfx-speed { background: hsl(calc(249deg + (var(--tk-hue, 0) * 1deg)) calc(28% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)); }
      .vfx-speed-lines {
        position: absolute;
        inset: -30%;
        background: repeating-conic-gradient(
          from 0deg,
          #ffffff 0deg 0.6deg,
          transparent 0.6deg 2.6deg
        );
        mask-image: radial-gradient(circle at 50% 50%, transparent 8%, #000 42%, #000 62%, transparent 78%);
        animation: vfx-speed-spin calc(var(--tk-speed, 1) * 5s) linear infinite;
        opacity: .55;
      }
      .vfx-speed-core {
        position: absolute;
        width: var(--size);
        height: var(--size);
        border-radius: 50%;
        background: radial-gradient(circle, #fff 0%, hsl(calc(342deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(66% * var(--tk-light, 1)), 97%)) 22%, hsl(calc(338deg + (var(--tk-hue, 0) * 1deg)) calc(73% * var(--tk-sat, 1)) min(calc(28% * var(--tk-light, 1)), 97%)) 60%, transparent 72%);
        filter: blur(.5px);
        box-shadow: 0 0 40px hsl(calc(342deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(66% * var(--tk-light, 1)), 97%) / 0.4);
        animation: vfx-speed-focus calc(var(--tk-speed, 1) * 3s) ease-in-out infinite;
      }
      .vfx-speed-silhouette {
        position: absolute;
        width: 26px;
        height: 150px;
        border-radius: 40% 40% 20% 20%;
        background: linear-gradient(hsl(calc(250deg + (var(--tk-hue, 0) * 1deg)) calc(43% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)), hsl(calc(308deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%)));
        border: 1px solid hsl(calc(342deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(66% * var(--tk-light, 1)), 97%) / 0.4);
        filter: drop-shadow(0 0 10px hsl(calc(342deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(66% * var(--tk-light, 1)), 97%) / 0.667));
      }
      @keyframes vfx-speed-spin { to { rotate: 360deg; } }
      @keyframes vfx-speed-focus { 0%, 100% { scale: .92; opacity: .9; } 50% { scale: 1.06; opacity: 1; } }
    `}</style>
    <div className="vfx-speed-lines" aria-hidden="true" />
    <div className="vfx-speed-core" style={{ '--size': '150px' }} aria-hidden="true" />
    <div className="vfx-speed-silhouette" aria-hidden="true" />
  </div>
);

export const WormholeSpiral = () => (
  <div className="vfx-stage vfx-wormhole">
    <style>{`
      .vfx-wormhole { background: hsl(calc(253deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)); perspective: 480px; }
      .vfx-wormhole-arm {
        position: absolute;
        width: 300px;
        height: 300px;
        border-radius: 50%;
        border: 2px solid transparent;
        border-top-color: hsl(calc(268deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%));
        border-right-color: hsl(calc(197deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%) / 0.533);
        box-shadow: 0 0 22px hsl(calc(257deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(68% * var(--tk-light, 1)), 97%) / 0.2);
        animation: vfx-wormhole-spin calc(var(--tk-speed, 1) * 6s) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        scale: var(--scale);
        opacity: var(--opacity);
        filter: blur(var(--blur));
      }
      .vfx-wormhole-core {
        position: absolute;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: radial-gradient(circle, #fff, hsl(calc(268deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%)) 45%, transparent 72%);
        box-shadow: 0 0 26px hsl(calc(268deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%));
        animation: vfx-wormhole-pull calc(var(--tk-speed, 1) * 3s) ease-in-out infinite;
      }
      @keyframes vfx-wormhole-spin { to { rotate: -360deg; } }
      @keyframes vfx-wormhole-pull { 0%, 100% { scale: .8; } 50% { scale: 1.35; } }
    `}</style>
    {Array.from({ length: 9 }, (_, index) => (
      <span
        key={index}
        className="vfx-wormhole-arm"
        aria-hidden="true"
        style={{
          '--delay': `${index * 0.22}s`,
          '--scale': 0.32 + index * 0.16,
          '--opacity': 1 - index * 0.09,
          '--blur': `${index * 0.4}px`,
        }}
      />
    ))}
    <span className="vfx-wormhole-core" aria-hidden="true" />
  </div>
);

export const StormBackdrop = () => (
  <div className="vfx-stage vfx-storm">
    <style>{`
      .vfx-storm { background: linear-gradient(hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)), hsl(calc(214deg + (var(--tk-hue, 0) * 1deg)) calc(59% * var(--tk-sat, 1)) min(calc(11% * var(--tk-light, 1)), 97%)) 60%, hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(60% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%))); }
      .vfx-storm-rain {
        position: absolute;
        inset: -40% -10%;
        background-image: repeating-linear-gradient(102deg, hsl(calc(205deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(87% * var(--tk-light, 1)), 97%) / 0.2) 0 1px, transparent 1px 12px);
        animation: vfx-storm-fall calc(var(--tk-speed, 1) * .55s) linear infinite;
      }
      .vfx-storm-rain--far {
        background-image: repeating-linear-gradient(102deg, hsl(calc(213deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(78% * var(--tk-light, 1)), 97%) / 0.133) 0 1px, transparent 1px 26px);
        animation-duration: calc(var(--tk-speed, 1) * .9s);
        opacity: .7;
      }
      .vfx-storm-flash {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, hsl(calc(206deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(96% * var(--tk-light, 1)), 97%)) 0%, hsl(calc(215deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(81% * var(--tk-light, 1)), 97%) / 0.6) 35%, transparent 70%);
        opacity: 0;
        animation: vfx-storm-flash calc(var(--tk-speed, 1) * 7s) steps(1, end) infinite;
      }
      .vfx-storm-cloud {
        position: absolute;
        width: 220px;
        height: 90px;
        border-radius: 50%;
        background: hsl(calc(213deg + (var(--tk-hue, 0) * 1deg)) calc(57% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%));
        filter: blur(18px);
        opacity: .85;
        animation: vfx-storm-drift calc(var(--tk-speed, 1) * 18s) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        top: var(--top);
      }
      @keyframes vfx-storm-fall { to { background-position: -38px 220px; } }
      @keyframes vfx-storm-flash {
        0%, 62% { opacity: 0; }
        63% { opacity: .55; }
        64% { opacity: .05; }
        65% { opacity: .7; }
        68%, 100% { opacity: 0; }
      }
      @keyframes vfx-storm-drift { from { translate: -240px 0; } to { translate: 340px 0; } }
    `}</style>
    {[0, 1, 2, 3].map((index) => (
      <span
        key={index}
        className="vfx-storm-cloud"
        aria-hidden="true"
        style={{ '--top': `${6 + index * 14}%`, '--delay': `${index * 4}s` }}
      />
    ))}
    <div className="vfx-storm-rain vfx-storm-rain--far" aria-hidden="true" />
    <div className="vfx-storm-rain" aria-hidden="true" />
    <div className="vfx-storm-flash" aria-hidden="true" />
  </div>
);

export const CrimsonMoon = () => (
  <div className="vfx-stage vfx-moon">
    <style>{`
      .vfx-moon { background: radial-gradient(circle at 62% 30%, hsl(calc(327deg + (var(--tk-hue, 0) * 1deg)) calc(52% * var(--tk-sat, 1)) min(calc(13% * var(--tk-light, 1)), 97%)), hsl(calc(283deg + (var(--tk-hue, 0) * 1deg)) calc(41% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)) 58%, hsl(calc(270deg + (var(--tk-hue, 0) * 1deg)) calc(33% * var(--tk-sat, 1)) min(calc(1% * var(--tk-light, 1)), 97%))); }
      .vfx-moon-disc {
        position: absolute;
        top: 16%;
        left: 56%;
        width: 132px;
        height: 132px;
        border-radius: 50%;
        background:
          radial-gradient(circle at 36% 32%, hsl(calc(20deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(86% * var(--tk-light, 1)), 97%)), hsl(calc(0deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(65% * var(--tk-light, 1)), 97%)) 38%, hsl(calc(349deg + (var(--tk-hue, 0) * 1deg)) calc(82% * var(--tk-sat, 1)) min(calc(39% * var(--tk-light, 1)), 97%)) 72%, hsl(calc(346deg + (var(--tk-hue, 0) * 1deg)) calc(94% * var(--tk-sat, 1)) min(calc(19% * var(--tk-light, 1)), 97%)));
        box-shadow: 0 0 60px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.4), inset -14px -10px 34px hsl(calc(347deg + (var(--tk-hue, 0) * 1deg)) calc(90% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%));
        animation: vfx-moon-glow calc(var(--tk-speed, 1) * 6s) ease-in-out infinite;
      }
      .vfx-moon-crater {
        position: absolute;
        border-radius: 50%;
        background: hsl(calc(348deg + (var(--tk-hue, 0) * 1deg)) calc(84% * var(--tk-sat, 1)) min(calc(27% * var(--tk-light, 1)), 97%) / 0.667);
        filter: blur(1px);
      }
      .vfx-moon-cloud {
        position: absolute;
        height: 46px;
        width: 130%;
        left: -15%;
        background: linear-gradient(90deg, transparent, hsl(calc(322deg + (var(--tk-hue, 0) * 1deg)) calc(44% * var(--tk-sat, 1)) min(calc(7% * var(--tk-light, 1)), 97%)) 30%, hsl(calc(333deg + (var(--tk-hue, 0) * 1deg)) calc(38% * var(--tk-sat, 1)) min(calc(10% * var(--tk-light, 1)), 97%)) 60%, transparent);
        filter: blur(9px);
        animation: vfx-moon-cloud calc(var(--tk-speed, 1) * 16s) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        top: var(--top);
        opacity: .9;
      }
      .vfx-moon-crow {
        position: absolute;
        width: 12px;
        height: 12px;
        border: 2px solid hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(20% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%));
        border-color: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(20% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)) transparent transparent transparent;
        border-radius: 50% 50% 0 0;
        rotate: 45deg;
        animation: vfx-moon-crow calc(var(--tk-speed, 1) * 14s) linear infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        top: var(--top);
        left: -6%;
      }
      @keyframes vfx-moon-glow { 0%, 100% { box-shadow: 0 0 45px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.333), inset -14px -10px 34px hsl(calc(347deg + (var(--tk-hue, 0) * 1deg)) calc(90% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%)); } 50% { box-shadow: 0 0 85px hsl(calc(350deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.6), inset -14px -10px 34px hsl(calc(347deg + (var(--tk-hue, 0) * 1deg)) calc(90% * var(--tk-sat, 1)) min(calc(15% * var(--tk-light, 1)), 97%)); } }
      @keyframes vfx-moon-cloud { from { translate: -60px 0; } to { translate: 120px 0; } }
      @keyframes vfx-moon-crow { from { translate: 0 0; opacity: 0; } 10% { opacity: .9; } 90% { opacity: .9; } to { translate: 640px -60px; opacity: 0; } }
    `}</style>
    <div className="vfx-moon-disc" aria-hidden="true">
      <span className="vfx-moon-crater" style={{ width: 26, height: 22, top: '26%', left: '28%' }} />
      <span className="vfx-moon-crater" style={{ width: 16, height: 14, top: '58%', left: '46%' }} />
      <span className="vfx-moon-crater" style={{ width: 30, height: 20, top: '40%', left: '62%' }} />
    </div>
    {[0, 1, 2].map((index) => (
      <span key={`cloud-${index}`} className="vfx-moon-cloud" aria-hidden="true" style={{ '--top': `${18 + index * 22}%`, '--delay': `${index * 3}s` }} />
    ))}
    {[0, 1, 2, 3].map((index) => (
      <span key={`crow-${index}`} className="vfx-moon-crow" aria-hidden="true" style={{ '--top': `${16 + index * 9}%`, '--delay': `${index * 2.6}s` }} />
    ))}
  </div>
);

export const NeonHexGrid = () => (
  <div className="vfx-stage vfx-hex">
    <style>{`
      .vfx-hex { background: hsl(calc(220deg + (var(--tk-hue, 0) * 1deg)) calc(53% * var(--tk-sat, 1)) min(calc(3% * var(--tk-light, 1)), 97%)); }
      .vfx-hex-grid {
        position: absolute;
        inset: -10%;
        background-image:
          linear-gradient(30deg, hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%) / 0.133) 1px, transparent 1px),
          linear-gradient(-30deg, hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%) / 0.133) 1px, transparent 1px),
          linear-gradient(90deg, hsl(calc(312deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(58% * var(--tk-light, 1)), 97%) / 0.133) 1px, transparent 1px);
        background-size: 40px 70px, 40px 70px, 70px 70px;
        mask-image: radial-gradient(circle at 50% 50%, #000 10%, transparent 72%);
        animation: vfx-hex-drift calc(var(--tk-speed, 1) * 8s) linear infinite;
      }
      .vfx-hex-scan {
        position: absolute;
        left: 0;
        right: 0;
        height: 90px;
        background: linear-gradient(180deg, transparent, hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%) / 0.18) 45%, hsl(calc(185deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(86% * var(--tk-light, 1)), 97%) / 0.533) 50%, hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%) / 0.18) 55%, transparent);
        animation: vfx-hex-scan calc(var(--tk-speed, 1) * 3.6s) cubic-bezier(.5, 0, .5, 1) infinite;
      }
      .vfx-hex-badge {
        position: relative;
        padding: 10px 18px;
        border: 1px solid hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%) / 0.533);
        color: hsl(calc(184deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(89% * var(--tk-light, 1)), 97%));
        font: 700 12px/1 'Zen Kaku Gothic New', sans-serif;
        letter-spacing: 3px;
        background: hsl(calc(204deg + (var(--tk-hue, 0) * 1deg)) calc(71% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%) / 0.8);
        clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
        box-shadow: 0 0 22px hsl(calc(186deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(50% * var(--tk-light, 1)), 97%) / 0.267);
      }
      @keyframes vfx-hex-drift { to { background-position: 40px 70px, -40px 70px, 70px 0; } }
      @keyframes vfx-hex-scan { 0% { top: -20%; opacity: 0; } 12% { opacity: 1; } 88% { opacity: 1; } 100% { top: 105%; opacity: 0; } }
    `}</style>
    <div className="vfx-hex-grid" aria-hidden="true" />
    <div className="vfx-hex-scan" aria-hidden="true" />
    <div className="vfx-hex-badge">SYSTEM · ONLINE</div>
  </div>
);

export const MirrorFragment = () => (
  <div className="vfx-stage vfx-mirror">
    <style>{`
      .vfx-mirror { background: hsl(calc(240deg + (var(--tk-hue, 0) * 1deg)) calc(26% * var(--tk-sat, 1)) min(calc(4% * var(--tk-light, 1)), 97%)); }
      .vfx-mirror-shard {
        position: absolute;
        background: linear-gradient(135deg, hsl(calc(251deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(83% * var(--tk-light, 1)), 97%) / 0.333), hsl(calc(197deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(71% * var(--tk-light, 1)), 97%) / 0.2) 45%, #ffffff22);
        border: 1px solid #ffffff44;
        box-shadow: 0 0 14px hsl(calc(249deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(74% * var(--tk-light, 1)), 97%) / 0.267), inset 0 0 18px #ffffff22;
        clip-path: polygon(50% 0%, 100% 38%, 72% 100%, 22% 88%, 0% 34%);
        backdrop-filter: blur(2px);
        animation: vfx-mirror-float var(--dur) ease-in-out infinite;
        animation-delay: calc(var(--tk-speed, 1) * var(--delay, 0s));
        rotate: var(--rotate);
        left: var(--left);
        top: var(--top);
        width: var(--size);
        height: var(--size);
        opacity: var(--opacity);
      }
      .vfx-mirror-eye {
        position: absolute;
        width: 140px;
        height: 62px;
        border-radius: 50%;
        background: radial-gradient(circle at 50% 50%, hsl(calc(315deg + (var(--tk-hue, 0) * 1deg)) calc(50% * var(--tk-sat, 1)) min(calc(5% * var(--tk-light, 1)), 97%)) 30%, hsl(calc(345deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(62% * var(--tk-light, 1)), 97%) / 0.2) 70%, transparent 74%);
        filter: blur(.4px);
      }
      .vfx-mirror-eye::before {
        content: '';
        position: absolute;
        inset: 12px 32px;
        border-radius: 50%;
        background: radial-gradient(circle, hsl(calc(341deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(96% * var(--tk-light, 1)), 97%)), hsl(calc(346deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%)) 55%, hsl(calc(344deg + (var(--tk-hue, 0) * 1deg)) calc(81% * var(--tk-sat, 1)) min(calc(20% * var(--tk-light, 1)), 97%)));
        box-shadow: 0 0 24px hsl(calc(346deg + (var(--tk-hue, 0) * 1deg)) calc(100% * var(--tk-sat, 1)) min(calc(59% * var(--tk-light, 1)), 97%) / 0.6);
        animation: vfx-mirror-blink calc(var(--tk-speed, 1) * 4.2s) ease-in-out infinite;
      }
      @keyframes vfx-mirror-float {
        0%, 100% { translate: 0 0; }
        50% { translate: 0 -9px; }
      }
      @keyframes vfx-mirror-blink { 0%, 92%, 100% { scale: 1 1; } 95% { scale: 1 .12; } }
    `}</style>
    <div className="vfx-mirror-eye" aria-hidden="true" />
    {Array.from({ length: 13 }, (_, index) => (
      <span
        key={index}
        className="vfx-mirror-shard"
        aria-hidden="true"
        style={{
          '--left': `${6 + ((index * 29) % 82)}%`,
          '--top': `${8 + ((index * 41) % 74)}%`,
          '--size': `${26 + (index % 4) * 18}px`,
          '--rotate': `${(index * 47) % 360}deg`,
          '--opacity': 0.55 + (index % 4) * 0.12,
          '--dur': `${4 + (index % 5) * 0.8}s`,
          '--delay': `${(index % 7) * 0.4}s`,
        }}
      />
    ))}
  </div>
);

export default {
  SlashCascade,
  ImpactPower,
  ChargingAura,
  EnergyBeam,
  SpeedLines,
  WormholeSpiral,
  StormBackdrop,
  CrimsonMoon,
  NeonHexGrid,
  MirrorFragment,
};

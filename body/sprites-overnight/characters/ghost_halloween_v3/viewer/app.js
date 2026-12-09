// Verified metadata fallback (matches ../metadata.json) for file:// compatibility
const EMBEDDED_METADATA = {
  "schema": "ghost_halloween_v3.character_bundle.v1",
  "name": "ghost_halloween_v3",
  "art_source": "host_image",
  "disclosure": "AI image model frames, packaged procedurally (no video route)",
  "canvas": [
    900,
    900
  ],
  "anchor_px": [
    450,
    836
  ],
  "clips": {
    "idle": {
      "sheet": "sheets/idle_sheet.png",
      "sheet_size": [
        3600,
        900
      ],
      "frame_size": [
        900,
        900
      ],
      "frame_count": 4,
      "loop": true,
      "frames": [
        {
          "name": "idle_0",
          "file": "frames/idle/idle_0.png",
          "x": 0,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 200
        },
        {
          "name": "idle_1",
          "file": "frames/idle/idle_1.png",
          "x": 900,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 180
        },
        {
          "name": "idle_2",
          "file": "frames/idle/idle_2.png",
          "x": 1800,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 150
        },
        {
          "name": "idle_3",
          "file": "frames/idle/idle_3.png",
          "x": 2700,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 180
        }
      ]
    },
    "walk": {
      "sheet": "sheets/walk_sheet.png",
      "sheet_size": [
        3600,
        900
      ],
      "frame_size": [
        900,
        900
      ],
      "frame_count": 4,
      "loop": true,
      "frames": [
        {
          "name": "walk_0",
          "file": "frames/walk/walk_0.png",
          "x": 0,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 150
        },
        {
          "name": "walk_1",
          "file": "frames/walk/walk_1.png",
          "x": 900,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 140
        },
        {
          "name": "walk_2",
          "file": "frames/walk/walk_2.png",
          "x": 1800,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 150
        },
        {
          "name": "walk_3",
          "file": "frames/walk/walk_3.png",
          "x": 2700,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 140
        }
      ]
    },
    "jump": {
      "sheet": "sheets/jump_sheet.png",
      "sheet_size": [
        4500,
        900
      ],
      "frame_size": [
        900,
        900
      ],
      "frame_count": 5,
      "loop": false,
      "frames": [
        {
          "name": "jump_0",
          "file": "frames/jump/jump_0.png",
          "x": 0,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 120
        },
        {
          "name": "jump_1",
          "file": "frames/jump/jump_1.png",
          "x": 900,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 150
        },
        {
          "name": "jump_2",
          "file": "frames/jump/jump_2.png",
          "x": 1800,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 190
        },
        {
          "name": "jump_3",
          "file": "frames/jump/jump_3.png",
          "x": 2700,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 140
        },
        {
          "name": "jump_4",
          "file": "frames/jump/jump_4.png",
          "x": 3600,
          "y": 0,
          "w": 900,
          "h": 900,
          "duration_ms": 120
        }
      ]
    }
  }
};

const ZOOM_LEVELS = [0.5, 0.75, 1, 1.5, 2, 3];
const BASE_H = 340; // display height (px) of one frame at 1x

const state = {
  meta: EMBEDDED_METADATA,
  anim: "idle",
  frameIndex: 0,
  playing: true,
  speed: 1,
  zoomIdx: 2, // 1x default
  bg: "checker",
  showAnchor: false,
  timerId: null,
};

const el = {
  metaCanvas: document.getElementById("meta-canvas"),
  metaAnchor: document.getElementById("meta-anchor"),
  stage: document.getElementById("stage"),
  previewImg: document.getElementById("preview-img"),
  anchorMarker: document.getElementById("anchor-marker"),
  emptyNotice: document.getElementById("empty-notice"),
  hudAnim: document.getElementById("hud-anim"),
  hudFrame: document.getElementById("hud-frame"),
  hudDuration: document.getElementById("hud-duration"),
  hudState: document.getElementById("hud-state"),
  btnPlayPause: document.getElementById("btn-play-pause"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  btnZoomOut: document.getElementById("btn-zoom-out"),
  btnZoomIn: document.getElementById("btn-zoom-in"),
  zoomReadout: document.getElementById("zoom-readout"),
  toggleAnchor: document.getElementById("toggle-anchor"),
  framesGrid: document.getElementById("frames-grid"),
  inspectorMeta: document.getElementById("inspector-meta"),
  panelFrames: document.getElementById("panel-frames"),
  panelSheet: document.getElementById("panel-sheet"),
  sheetWrap: document.getElementById("sheet-wrap"),
  sheetImg: document.getElementById("sheet-img"),
  sheetHighlight: document.getElementById("sheet-highlight"),
  sheetCaption: document.getElementById("sheet-caption"),
};

function currentClip() {
  return state.meta.clips[state.anim] || null;
}

function zoomScale() {
  return ZOOM_LEVELS[state.zoomIdx];
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function renderInspector() {
  const clip = currentClip();
  el.framesGrid.innerHTML = "";

  if (!clip || !clip.frames || clip.frames.length === 0) {
    el.inspectorMeta.textContent = "Chưa có dữ liệu frame";
    el.sheetImg.removeAttribute("src");
    el.sheetCaption.textContent = `Animation "${state.anim}" chưa có dữ liệu.`;
    return;
  }

  el.inspectorMeta.textContent = `${clip.frame_count} frames · ${clip.frame_size[0]}×${clip.frame_size[1]} px · Sheet: ${clip.sheet}`;

  clip.frames.forEach((f, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "frame-card" + (idx === state.frameIndex ? " active" : "");

    const thumbBox = document.createElement("div");
    thumbBox.className = `frame-thumb-box bg-${state.bg}`;

    const img = document.createElement("img");
    img.src = `../${f.file}`;
    img.alt = f.name;
    img.className = "smooth";
    img.style.width = "112px";
    img.style.height = `${Math.round((112 * f.h) / f.w)}px`;

    const label = document.createElement("div");
    label.className = "frame-label";
    label.textContent = `#${idx + 1} · ${f.name}`;

    const sub = document.createElement("div");
    sub.className = "frame-sub";
    sub.textContent = `${f.duration_ms} ms (${f.w}×${f.h})`;

    thumbBox.appendChild(img);
    card.appendChild(thumbBox);
    card.appendChild(label);
    card.appendChild(sub);

    card.addEventListener("click", () => {
      state.frameIndex = idx;
      renderFrame();
      if (state.playing) scheduleNext();
    });

    el.framesGrid.appendChild(card);
  });

  // Update sprite sheet view (2x crisp scale)
  const sheetScale = 180 / clip.sheet_size[1];
  el.sheetImg.src = `../${clip.sheet}`;
  el.sheetImg.style.width = `${clip.sheet_size[0] * sheetScale}px`;
  el.sheetImg.style.height = `${clip.sheet_size[1] * sheetScale}px`;
  el.sheetCaption.textContent = `${clip.sheet} (${clip.sheet_size[0]}×${clip.sheet_size[1]} px, thu nhỏ vừa khung xem, nét mượt HD)`;
}

function renderFrame() {
  const clip = currentClip();
  const zoom = zoomScale();
  el.zoomReadout.textContent = `${zoom}x`;
  el.hudAnim.textContent = capitalize(state.anim);
  el.hudState.textContent = state.playing ? "Playing" : "Paused";
  el.btnPlayPause.textContent = state.playing ? "Pause" : "Play";

  if (!clip || !clip.frames || clip.frames.length === 0) {
    el.previewImg.hidden = true;
    el.emptyNotice.hidden = false;
    el.emptyNotice.textContent = `Animation "${state.anim}" chưa có dữ liệu frame.`;
    el.hudFrame.textContent = "Frame 0 / 0";
    el.hudDuration.textContent = "—";
    return;
  }

  el.previewImg.hidden = false;
  el.emptyNotice.hidden = true;

  const frame = clip.frames[state.frameIndex % clip.frames.length];
  el.previewImg.src = `../${frame.file}`;
  const scale = (BASE_H / frame.h) * zoom;
  el.previewImg.style.width = `${Math.round(frame.w * scale)}px`;
  el.previewImg.style.height = `${Math.round(frame.h * scale)}px`;

  // Anchor marker
  const [ax, ay] = state.meta.anchor_px;
  el.anchorMarker.hidden = !state.showAnchor;
  el.anchorMarker.style.left = `${ax * scale}px`;
  el.anchorMarker.style.top = `${ay * scale}px`;

  el.hudFrame.textContent = `Frame ${state.frameIndex + 1} / ${clip.frame_count} (${frame.name})`;
  el.hudDuration.textContent = `${frame.duration_ms} ms`;

  // Highlight active frame in grid
  const cards = el.framesGrid.querySelectorAll(".frame-card");
  cards.forEach((c, i) => c.classList.toggle("active", i === state.frameIndex));

  // Highlight active frame rect on sprite sheet
  const sheetScale = 180 / clip.sheet_size[1];
  el.sheetHighlight.style.left = `${frame.x * sheetScale}px`;
  el.sheetHighlight.style.top = `${frame.y * sheetScale}px`;
  el.sheetHighlight.style.width = `${frame.w * sheetScale}px`;
  el.sheetHighlight.style.height = `${frame.h * sheetScale}px`;
}

function scheduleNext() {
  clearTimeout(state.timerId);
  if (!state.playing) return;
  const clip = currentClip();
  if (!clip || !clip.frames || clip.frames.length === 0) return;

  const frame = clip.frames[state.frameIndex % clip.frames.length];
  const delay = Math.max(16, Math.round(frame.duration_ms / state.speed));
  state.timerId = setTimeout(() => {
    state.frameIndex = (state.frameIndex + 1) % clip.frames.length;
    renderFrame();
    scheduleNext();
  }, delay);
}

function setAnimation(animName) {
  state.anim = animName;
  state.frameIndex = 0;
  document.querySelectorAll(".anim-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.anim === animName);
  });
  renderInspector();
  renderFrame();
  if (state.playing) scheduleNext();
}

function setBackground(bg) {
  state.bg = bg;
  el.stage.className = `stage bg-${bg}`;
  el.sheetWrap.className = `sheet-wrap bg-${bg}`;
  document.querySelectorAll(".bg-switcher .chip[data-bg]").forEach((b) => {
    b.classList.toggle("active", b.dataset.bg === bg);
  });
  el.framesGrid.querySelectorAll(".frame-thumb-box").forEach((box) => {
    box.className = `frame-thumb-box bg-${bg}`;
  });
}

function bindEvents() {
  document.querySelectorAll(".anim-btn").forEach((btn) => {
    btn.addEventListener("click", () => setAnimation(btn.dataset.anim));
  });

  el.btnPlayPause.addEventListener("click", () => {
    state.playing = !state.playing;
    renderFrame();
    if (state.playing) scheduleNext();
    else clearTimeout(state.timerId);
  });

  el.btnPrev.addEventListener("click", () => {
    const clip = currentClip();
    if (!clip || !clip.frames.length) return;
    state.frameIndex = (state.frameIndex - 1 + clip.frames.length) % clip.frames.length;
    renderFrame();
    if (state.playing) scheduleNext();
  });

  el.btnNext.addEventListener("click", () => {
    const clip = currentClip();
    if (!clip || !clip.frames.length) return;
    state.frameIndex = (state.frameIndex + 1) % clip.frames.length;
    renderFrame();
    if (state.playing) scheduleNext();
  });

  document.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.speed = parseFloat(btn.dataset.speed);
      document.querySelectorAll(".speed-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      if (state.playing) scheduleNext();
    });
  });

  el.btnZoomOut.addEventListener("click", () => {
    if (state.zoomIdx > 0) {
      state.zoomIdx -= 1;
      renderFrame();
    }
  });

  el.btnZoomIn.addEventListener("click", () => {
    if (state.zoomIdx < ZOOM_LEVELS.length - 1) {
      state.zoomIdx += 1;
      renderFrame();
    }
  });

  document.querySelectorAll(".bg-switcher .chip[data-bg]").forEach((btn) => {
    btn.addEventListener("click", () => setBackground(btn.dataset.bg));
  });

  el.toggleAnchor.addEventListener("click", () => {
    state.showAnchor = !state.showAnchor;
    el.toggleAnchor.classList.toggle("active", state.showAnchor);
    renderFrame();
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
      const mode = tab.dataset.tab;
      el.panelFrames.hidden = mode !== "frames";
      el.panelSheet.hidden = mode !== "sheet";
    });
  });
}

async function init() {
  if (window.location.protocol.startsWith("http")) {
    try {
      const res = await fetch("../metadata.json");
      if (res.ok) {
        state.meta = await res.json();
      }
    } catch (_) {
      // Fall back to EMBEDDED_METADATA
    }
  }

  el.metaCanvas.textContent = `${state.meta.canvas[0]}×${state.meta.canvas[1]}`;
  el.metaAnchor.textContent = `${state.meta.anchor_px[0]}, ${state.meta.anchor_px[1]}`;

  bindEvents();
  setAnimation("idle");
}

init();

import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE } from '../../services/api.js';
import { FULL_LIST_TO } from '../../lib/rangePagination.js';
import { IconDownload, IconPlay, IconUpload, ManagementHeader } from '../../components/ui';
import { Save, Plus, LoaderCircle, X, Coins } from 'lucide-react';

function getAuthToken() {
  try { return JSON.parse(localStorage.getItem('edu_games_auth') || '{}')?.token || ''; } catch { return ''; }
}

async function uploadImage(blob, filename) {
  const token = getAuthToken();
  const fd = new FormData();
  fd.append('file', blob, filename);
  const res = await fetch(`${API_BASE}/api/avatar/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  const json = await res.json();
  if (json.status && json.data?.url) return json.data.url;
  throw new Error(json.msg || 'Upload failed');
}

function mergeBoxes(boxes, dist) {
  const n = boxes.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
  const overlaps = (a, b) => !(a.maxX + dist < b.minX || b.maxX + dist < a.minX || a.maxY + dist < b.minY || b.maxY + dist < a.minY);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (overlaps(boxes[i], boxes[j])) union(i, j);
  const groups = {};
  for (let i = 0; i < n; i++) {
    const r = find(i);
    if (!groups[r]) groups[r] = { minX: boxes[i].minX, minY: boxes[i].minY, maxX: boxes[i].maxX, maxY: boxes[i].maxY, area: 0 };
    const g = groups[r];
    g.minX = Math.min(g.minX, boxes[i].minX); g.minY = Math.min(g.minY, boxes[i].minY);
    g.maxX = Math.max(g.maxX, boxes[i].maxX); g.maxY = Math.max(g.maxY, boxes[i].maxY);
    g.area += boxes[i].area;
  }
  return Object.values(groups);
}

function detectItems(canvas, settings) {
  const { threshold, mergeDist, minArea } = settings;
  const w = canvas.width, h = canvas.height;
  const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const fg = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 10) { fg[p] = 0; continue; }
    fg[p] = ((255 - r) + (255 - g) + (255 - b)) > threshold ? 1 : 0;
  }
  const labels = new Int32Array(w * h).fill(-1);
  let boxes = [];
  const stack = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (fg[start] !== 1 || labels[start] !== -1) continue;
    let sp = 0; stack[sp++] = start; labels[start] = boxes.length;
    let minX = start % w, maxX = minX, minY = (start / w) | 0, maxY = minY, area = 0;
    while (sp > 0) {
      const idx = stack[--sp]; area++;
      const x = idx % w, y = (idx / w) | 0;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nidx = ny * w + nx;
        if (fg[nidx] === 1 && labels[nidx] === -1) { labels[nidx] = boxes.length; stack[sp++] = nidx; }
      }
    }
    boxes.push({ minX, minY, maxX, maxY, area });
  }
  boxes = boxes.filter(b => b.area >= minArea);
  if (mergeDist > 0) boxes = mergeBoxes(boxes, mergeDist);
  boxes.sort((a, b) => { const rA = Math.round(a.minY / 40), rB = Math.round(b.minY / 40); return rA !== rB ? a.minY - b.minY : a.minX - b.minX; });
  return boxes;
}

function CropPreview({ srcCanvas, box, pad }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !srcCanvas) return;
    const w = srcCanvas.width, h = srcCanvas.height;
    const x0 = Math.max(0, box.minX - pad), y0 = Math.max(0, box.minY - pad);
    const x1 = Math.min(w - 1, box.maxX + pad), y1 = Math.min(h - 1, box.maxY + pad);
    c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
    c.getContext('2d').drawImage(srcCanvas, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  }, [srcCanvas, box, pad]);
  return <canvas ref={canvasRef} className="edu-w-20 edu-h-20 edu-rounded-lg edu-border edu-border-ink-10" style={{ imageRendering: 'pixelated' }} />;
}

export default function UploadItems({ showToast }) {
  const [existingItems, setExistingItems] = useState([]);
  const [existingInfo, setExistingInfo] = useState('');
  const [detectedItems, setDetectedItems] = useState([]);
  const [status, setStatus] = useState('Chưa có ảnh');
  const [showPreview, setShowPreview] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [threshold, setThreshold] = useState(18);
  const [mergeDist, setMergeDist] = useState(10);
  const [minArea, setMinArea] = useState(60);
  const [pad, setPad] = useState(3);

  const srcCanvasRef = useRef(null);
  const boxLayerRef = useRef(null);
  const imgRef = useRef(null);
  const fileRef = useRef(null);

  const loadExisting = useCallback(async () => {
    setExistingInfo('Đang tải...');
    try {
      const res = await fetch(`${API_BASE}/api/avatar/items?from=1&to=${FULL_LIST_TO}`);
      const json = await res.json();
      if (json.status) {
        // Có from/to → data là MẢNG items đã cắt (không còn bọc { items, ... }).
        const items = Array.isArray(json.data) ? json.data : (json.data.items || []);
        setExistingItems(items);
        setExistingInfo(`Đã tải ${items.length} items`);
      } else setExistingInfo('Lỗi: ' + (json.msg || ''));
    } catch (e) { setExistingInfo('Lỗi: ' + e.message); }
  }, []);

  useEffect(() => { loadExisting(); }, [loadExisting]);

  const loadFile = useCallback((file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const image = new Image();
      image.onload = () => {
        imgRef.current = image;
        const canvas = srcCanvasRef.current;
        canvas.width = image.width; canvas.height = image.height;
        canvas.getContext('2d').drawImage(image, 0, 0);
        const svg = boxLayerRef.current;
        svg.setAttribute('width', image.width); svg.setAttribute('height', image.height);
        svg.setAttribute('viewBox', `0 0 ${image.width} ${image.height}`);
        svg.innerHTML = '';
        setShowPreview(true); setShowResults(false); setDetectedItems([]);
        setStatus(`Ảnh ${image.width}×${image.height}px — sẵn sàng`);
      };
      image.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }, []);

  const runDetection = useCallback(() => {
    const canvas = srcCanvasRef.current;
    if (!canvas) return;
    setStatus('Đang phân tích...');
    setTimeout(() => {
      const boxes = detectItems(canvas, { threshold, mergeDist, minArea });
      const svg = boxLayerRef.current;
      svg.innerHTML = '';
      boxes.forEach(b => {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', b.minX); rect.setAttribute('y', b.minY);
        rect.setAttribute('width', b.maxX - b.minX + 1); rect.setAttribute('height', b.maxY - b.minY + 1);
        rect.setAttribute('fill', 'none'); rect.setAttribute('stroke', '#7fd67a');
        rect.setAttribute('stroke-width', Math.max(1, canvas.width / 900));
        svg.appendChild(rect);
      });
      const items = boxes.map((b, i) => ({
        canvas, box: b, name: `Item ${String(i + 1).padStart(2, '0')}`,
        price: 0, isDefault: false, assignTo: '', mode: 'create',
      }));
      setDetectedItems(items);
      setShowResults(true);
      setStatus(`Tìm thấy ${boxes.length} phần tử`);
    }, 30);
  }, [threshold, mergeDist, minArea]);

  const updateItem = (idx, field, value) => {
    setDetectedItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const removeItem = (idx) => setDetectedItems(prev => prev.filter((_, i) => i !== idx));

  const addItem = () => {
    setDetectedItems(prev => [...prev, {
      canvas: null, box: null, name: `Item ${String(prev.length + 1).padStart(2, '0')}`,
      price: 0, isDefault: false, assignTo: '', mode: 'create',
    }]);
    setShowResults(true);
  };

  // === DOWNLOAD ALL ===
  const downloadAll = async () => {
    const itemsWithCrop = detectedItems.filter(it => it.canvas && it.box);
    if (!itemsWithCrop.length) { showToast('Không có ảnh để tải', 'error'); return; }

    setStatus('Đang tạo ảnh để tải...');
    for (let i = 0; i < itemsWithCrop.length; i++) {
      const item = itemsWithCrop[i];
      const b = item.box, p = pad;
      const w = item.canvas.width, h = item.canvas.height;
      const x0 = Math.max(0, b.minX - p), y0 = Math.max(0, b.minY - p);
      const x1 = Math.min(w - 1, b.maxX + p), y1 = Math.min(h - 1, b.maxY + p);

      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = x1 - x0 + 1;
      cropCanvas.height = y1 - y0 + 1;
      cropCanvas.getContext('2d').drawImage(
        item.canvas, x0, y0, cropCanvas.width, cropCanvas.height,
        0, 0, cropCanvas.width, cropCanvas.height
      );

      const blob = await new Promise(r => cropCanvas.toBlob(r, 'image/png'));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(item.name || `item_${i + 1}`).replace(/\s+/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      // nghỉ 1 nhịp để browser kịp xử lý nhiều download
      await new Promise(r => setTimeout(r, 120));
    }
    setStatus(`Đã tải ${itemsWithCrop.length} ảnh`);
  };

  const saveAll = async () => {
    if (!detectedItems.length) return;
    const token = getAuthToken();
    if (!token) { showToast('Chưa đăng nhập', 'error'); return; }

    setSaving(true);
    let created = 0, updated = 0, errors = 0;

    for (let i = 0; i < detectedItems.length; i++) {
      const item = detectedItems[i];
      setStatus(`${i + 1}/${detectedItems.length} — ${item.name}...`);
      try {
        let imageUrl = '';
        if (item.canvas && item.box) {
          const b = item.box, p = pad;
          const w = item.canvas.width, h = item.canvas.height;
          const x0 = Math.max(0, b.minX - p), y0 = Math.max(0, b.minY - p);
          const x1 = Math.min(w - 1, b.maxX + p), y1 = Math.min(h - 1, b.maxY + p);
          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = x1 - x0 + 1; cropCanvas.height = y1 - y0 + 1;
          cropCanvas.getContext('2d').drawImage(item.canvas, x0, y0, cropCanvas.width, cropCanvas.height, 0, 0, cropCanvas.width, cropCanvas.height);
          const blob = await new Promise(r => cropCanvas.toBlob(r, 'image/png'));
          imageUrl = await uploadImage(blob, `${item.name.replace(/\s+/g, '_')}.png`);
        }

        if (item.mode === 'update' && item.assignTo) {
          const res = await fetch(`${API_BASE}/api/avatar/admin/items/${item.assignTo}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ name: item.name, price: item.price, default: item.isDefault, ...(imageUrl ? { image: imageUrl } : {}) }),
          });
          const json = await res.json();
          if (!json.status) throw new Error(json.msg || 'Update failed');
          updated++;
        } else {
          const res = await fetch(`${API_BASE}/api/avatar/admin/items`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ name: item.name, price: item.price, default: item.isDefault, image: imageUrl }),
          });
          const json = await res.json();
          if (!json.status) throw new Error(json.msg || 'Create failed');
          created++;
        }
      } catch (e) { errors++; }
    }

    setStatus(`Xong! Tạo: ${created}, Cập nhật: ${updated}, Lỗi: ${errors}`);
    setSaving(false);
    loadExisting();
  };

  return (
    <div>
      <ManagementHeader title="Trích xuất Avatar Items" subtitle="Tải sprite sheet — nhận diện — tạo/cập nhật items" />

      {/* API config */}
      <div className="edu-bg-white edu-rounded-xl edu-border edu-border-ink-8 edu-p-4 edu-mb-4">
        <div className="edu-flex edu-items-center edu-gap-2 edu-mb-3">
          <span className="edu-text-xs edu-font-mono edu-text-ink-40">Đã tải: {existingInfo}</span>
          <button onClick={loadExisting} className="edu-px-2 edu-py-1 edu-rounded edu-bg-ink-5 edu-text-11px edu-font-semibold edu-text-ink-50 edu-hover-bg-ink-10">Reload</button>
        </div>

        {/* Drop zone */}
        <div
          className={`edu-border-2 edu-border-dashed edu-rounded-xl edu-p-6 edu-text-center edu-cursor-pointer edu-transition ${dragOver ? "edu-border-gold edu-bg-gold-5" : "edu-border-ink-20 edu-hover-border-gold-30"}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); loadFile(e.dataTransfer.files[0]); }}
        >
          <input ref={fileRef} type="file" accept="image/*" className="edu-hidden" onChange={e => loadFile(e.target.files[0])} />
          <IconUpload className="edu-w-8 edu-h-8 edu-mx-auto edu-text-ink-30 edu-mb-2" />
          <p className="edu-text-sm edu-text-ink-50">Kéo thả sprite sheet vào đây hoặc bấm để chọn</p>
        </div>

        {/* Settings */}
        <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-3 edu-mt-4 edu-text-xs">
          {[
            { label: 'Ngưỡng nền', value: threshold, set: setThreshold, min: 2, max: 60 },
            { label: 'Gộp mảnh', value: mergeDist, set: setMergeDist, min: 0, max: 40 },
            { label: 'Diện tích tối thiểu', value: minArea, set: setMinArea, min: 4, max: 800 },
            { label: 'Đệm', value: pad, set: setPad, min: 0, max: 20 },
          ].map(s => (
            <div key={s.label} className="edu-flex edu-flex-col edu-gap-1">
              <label className="edu-text-ink-40 edu-flex edu-justify-between"><span>{s.label}</span><span className="edu-text-gold">{s.value}</span></label>
              <input type="range" min={s.min} max={s.max} value={s.value} onChange={e => s.set(Number(e.target.value))} className="edu-w-full edu-accent-gold" />
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-mt-4">
          <button onClick={runDetection} disabled={!imgRef.current}
            className="edu-px-4 edu-py-2 edu-rounded-lg edu-bg-gold edu-text-white edu-text-sm edu-font-semibold edu-hover-bg-gold-80 edu-transition edu-disabled-opacity-40 edu-flex edu-items-center edu-gap-1-5">
            <IconPlay className="edu-w-4 edu-h-4" /> Nhận diện
          </button>
          <button onClick={downloadAll} disabled={!detectedItems.length}
            className="edu-px-4 edu-py-2 edu-rounded-lg edu-bg-sky-600 edu-text-white edu-text-sm edu-font-semibold edu-hover-bg-sky-700 edu-transition edu-disabled-opacity-40 edu-flex edu-items-center edu-gap-1-5">
            <IconDownload className="edu-w-4 edu-h-4" /> Download all ({detectedItems.filter(i => i.canvas && i.box).length})
          </button>
          <button onClick={saveAll} disabled={!detectedItems.length || saving}
            className="edu-px-4 edu-py-2 edu-rounded-lg edu-bg-emerald-600 edu-text-white edu-text-sm edu-font-semibold edu-hover-bg-emerald-700 edu-transition edu-disabled-opacity-40 edu-flex edu-items-center edu-gap-1-5">
            {saving ? <LoaderCircle className="edu-w-4 edu-h-4 edu-animate-spin" /> : <Save className="edu-w-4 edu-h-4" />}
            {saving ? 'Đang lưu...' : `Lưu tất cả (${detectedItems.length})`}
          </button>
          <span className="edu-text-xs edu-text-ink-40">{status}</span>
        </div>
      </div>

      {/* Preview canvas */}
      <div className={`edu-bg-white edu-rounded-xl edu-border edu-border-ink-8 edu-p-4 edu-mb-4 edu-overflow-auto ${showPreview ? '' : "edu-hidden"}`}>
        <div className="edu-relative edu-inline-block edu-max-w-full">
          <canvas ref={srcCanvasRef} className="edu-block edu-max-w-full" />
          <svg ref={boxLayerRef} className="edu-absolute edu-top-0 edu-left-0 edu-pointer-events-none" />
        </div>
      </div>

      {/* Results */}
      {showResults && (
        <div className="edu-bg-white edu-rounded-xl edu-border edu-border-ink-8 edu-p-4">
          <div className="edu-flex edu-items-center edu-justify-between edu-mb-3">
            <span className="edu-text-xs edu-text-ink-40">Tìm thấy <span className="edu-text-gold edu-font-semibold">{detectedItems.length}</span> phần tử</span>
            <button onClick={addItem} className="edu-px-3 edu-py-1 edu-rounded-lg edu-border edu-border-dashed edu-border-ink-20 edu-text-11px edu-font-semibold edu-text-ink-40 edu-hover-border-gold-40 edu-hover-text-gold edu-transition">
              + Thêm thủ công
            </button>
          </div>

          <div className="edu-space-y-2">
            {detectedItems.map((item, idx) => (
              <div key={idx} className="edu-flex edu-items-start edu-gap-3 edu-p-3 edu-rounded-xl edu-bg-ink-03 edu-border edu-border-ink-8">
                <div className="edu-relative edu-shrink-0">
                  {item.canvas && item.box ? (
                    <CropPreview srcCanvas={item.canvas} box={item.box} pad={pad} />
                  ) : (
                    <div className="edu-w-20 edu-h-20 edu-rounded-lg edu-border edu-border-dashed edu-border-ink-20 edu-flex edu-items-center edu-justify-center edu-text-10px edu-text-ink-30">Ảnh</div>
                  )}
                  <span className="edu-absolute edu-top-0-5 edu-left-0-5 edu-px-1 edu-py-0-5 edu-rounded edu-bg-gold edu-text-9px edu-font-bold edu-text-white">#{idx + 1}</span>
                </div>

                <div className="edu-flex-1 edu-min-w-0-179d12 edu-space-y-1-5">
                  <div className="edu-flex edu-gap-2">
                    <input value={item.name} onChange={e => updateItem(idx, 'name', e.target.value)}
                      className="edu-flex-1 edu-px-2 edu-py-1-5 edu-rounded-lg edu-border edu-border-ink-10 edu-text-xs edu-bg-white edu-text-ink edu-focus-outline-none edu-focus-ring-1 edu-focus-ring-gold-30" placeholder="Tên item..." />
                  </div>
                  <div className="edu-flex edu-gap-2 edu-items-center">
                    <Coins className="edu-w-3-5 edu-h-3-5 edu-text-ink-40" />
                    <input type="number" value={item.price} min={0} onChange={e => updateItem(idx, 'price', Math.max(0, Number(e.target.value) || 0))}
                      className="edu-w-16 edu-px-2 edu-py-1 edu-rounded-lg edu-border edu-border-ink-10 edu-text-xs edu-bg-white edu-text-ink edu-font-mono edu-focus-outline-none" />
                    <label className="edu-flex edu-items-center edu-gap-1 edu-cursor-pointer edu-text-10px edu-text-ink-50">
                      <input type="checkbox" checked={item.isDefault} onChange={e => updateItem(idx, 'isDefault', e.target.checked)} className="edu-rounded" />
                      Mặc định
                    </label>
                  </div>
                  <div className="edu-flex edu-gap-2 edu-items-center">
                    <span className="edu-text-10px edu-text-ink-40 edu-w-8">Gán</span>
                    <select value={item.assignTo} onChange={e => {
                      const val = e.target.value;
                      updateItem(idx, 'assignTo', val);
                      updateItem(idx, 'mode', val ? 'update' : 'create');
                    }} className="edu-flex-1 edu-px-2 edu-py-1 edu-rounded-lg edu-border edu-border-ink-10 edu-text-xs edu-bg-white edu-text-ink edu-focus-outline-none">
                      <option value="">— Tạo mới —</option>
                      {existingItems.map(ei => (
                        <option key={ei.code} value={ei.code}>{ei.name} ({ei.code})</option>
                      ))}
                    </select>
                    <span className={`edu-text-9px edu-font-semibold edu-px-1-5 edu-py-0-5 edu-rounded ${item.mode === 'update' ? "edu-bg-amber-100 edu-text-amber-700" : "edu-bg-emerald-100 edu-text-emerald-700"}`}>
                      {item.mode === 'update' ? 'CẬP NHẬT' : 'TẠO MỚI'}
                    </span>
                  </div>
                </div>

                <button onClick={() => removeItem(idx)} title="Xóa" className="edu-p-1-5 edu-rounded-lg edu-hover-bg-red-50 edu-text-ink-30 edu-hover-text-red-500 edu-transition edu-shrink-0"><X className="edu-w-4 edu-h-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
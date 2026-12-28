import fs from 'node:fs';
import path from 'node:path';
const dir='public/avatars/avatar_home';
const files=fs.readdirSync(dir);
const png=files.filter(f=>f.endsWith('.png'));
if(png.length) throw new Error(`avatar_home còn PNG: ${png.join(', ')}`);
const svg=files.filter(f=>f.endsWith('.svg'));
for(const f of svg){
  const s=fs.readFileSync(path.join(dir,f),'utf8');
  if(!s.startsWith('<svg ')||!s.includes('data:image/webp;base64,')) throw new Error(`${f} không phải SVG bọc WebP`);
  const m=s.match(/width="(\d+)" height="(\d+)"/);
  if(!m||+m[1]<=0||+m[2]<=0) throw new Error(`${f} thiếu kích thước`);
}
const home=fs.readFileSync('src/components/home/HomeCharacter.jsx','utf8');
if(home.includes('.png')) throw new Error('HomeCharacter còn tham chiếu PNG');
if(!home.includes('20261228-avatar-svg')) throw new Error('thiếu cache-bust avatar SVG');
console.log(`check-avatar-home-svg OK (${svg.length} SVG, 0 PNG)`);

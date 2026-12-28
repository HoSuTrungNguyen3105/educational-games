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
/* Nguyên chốt 2026-12-29: nhân vật thường chỉ còn bản _v3 (v6 cũ đổi
 * thành v3, xoá v3 cũ); riêng Anos giữ v6/v7/v8. */
const renamed=['artist','astronaut','ballerina','fairy','ghost_halloween','princess','santa','scientist','vampire'];
for(const n of renamed){
  if(!files.includes(`${n}_v3.svg`)) throw new Error(`thiếu ${n}_v3.svg sau đổi tên v6->v3`);
  if(files.includes(`${n}_v6.svg`)) throw new Error(`${n}_v6.svg phải đã xoá`);
}
const strayV6=files.filter(f=>f.endsWith('_v6.svg')&&!f.startsWith('anos_'));
if(strayV6.length) throw new Error(`avatar thường còn _v6: ${strayV6.join(', ')}`);
for(const f of ['anos_base_v6.svg','anos_demon_v6.svg','anos_demon_v7.svg','anos_base_v8.svg','anos_demon_v8.svg']){
  if(!files.includes(f)) throw new Error(`Anos phải giữ ${f}`);
}
const home=fs.readFileSync('src/components/home/HomeCharacter.jsx','utf8');
if(home.includes('.png')) throw new Error('HomeCharacter còn tham chiếu PNG');
if(home.includes('20261225-v6')) throw new Error('HomeCharacter còn nhánh ưu tiên v6 thường');
if(!home.includes('20261229-avatar-v3')) throw new Error('thiếu cache-bust avatar v3');
console.log(`check-avatar-home-svg OK (${svg.length} SVG, 0 PNG, v6 thường đã thành v3, Anos giữ v6/v7/v8)`);

import fs from 'node:fs';
const assert=(c,m)=>{if(!c)throw new Error(m)};
const lib=fs.readFileSync('src/lib/spinWheel.js','utf8');
const admin=fs.readFileSync('src/pages/teacher/SpinWheelAdmin.jsx','utf8');
const student=fs.readFileSync('src/pages/user/SpinWheel.jsx','utf8');
const validator=fs.readFileSync('server/src/lib/gameConfigValidators.js','utf8');
const library=fs.readFileSync('src/pages/teacher/ImageLibrary.jsx','utf8');
const names=['spin-coin-5.svg','spin-coin-10.svg','spin-coin-15.svg','spin-coin-20.svg','spin-coin-30.svg','spin-coin-50.svg','spin-rare-100.svg','spin-lucky.svg'];
for(const name of names){
  assert(lib.includes(name),`segment missing ${name}`);
  const file=`public/${name}`; assert(fs.existsSync(file),`missing ${file}`);
  const svg=fs.readFileSync(file,'utf8'); assert(!svg.includes('base64')&&!svg.includes('linearGradient')&&!svg.includes('radialGradient'),`${name} must be flat vector, not AI raster`);
  assert(fs.statSync(file).size<40000,`${name} too large`);
}
assert(admin.includes('imageService.upload(pending.file, "spin-wheel")'),'submit must upload to image library');
assert(admin.includes('pendingImages')&&admin.includes('accept="image/*"'),'admin upload picker');
assert(!admin.includes('value={seg.icon}'),'admin must not edit emoji icon');
assert(student.includes('<image')&&student.includes('spinSegmentImage(result)'),'student wheel + result use image');
assert(validator.includes('seg.image'),'validator accepts image');
assert(library.includes('Ảnh vòng quay may mắn'),'image library section');
assert(fs.readFileSync('src/lib/sidebarMenu.js','utf8').includes('update:2027-01-02-spin-image-base-fix'),'badge');
console.log('check-spin-wheel-images OK 8');

assert(lib.includes("/educational-games/spin-coin-5.svg")&&!lib.includes('icon:"/spin-'),"spin defaults must include base path");
assert(lib.includes("handleSpinImageError"),"spin fallback");

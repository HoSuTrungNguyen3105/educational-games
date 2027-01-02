import fs from 'node:fs';
const assert=(c,m)=>{if(!c)throw new Error(m)};
const api=fs.readFileSync('src/pet/petApi.js','utf8');
const page=fs.readFileSync('src/pages/PetPage.jsx','utf8');
for(const name of ['pet-food-thuong.svg','pet-food-dinh-duong.svg','pet-food-cao-cap.svg']){
  assert(api.includes(name),`FOODS missing ${name}`);
  const file=`public/${name}`; assert(fs.existsSync(file),`missing ${file}`);
  const svg=fs.readFileSync(file,'utf8'); assert(svg.includes('data:image/webp;base64,'),`${name} not generated image`);
  assert(fs.statSync(file).size<40000,`${name} too large`);
}
assert((page.match(/<FoodCard/g)||[]).length===2,'Kho + modal must use FoodCard');
assert(page.includes('loading="lazy"')&&page.includes('decoding="async"'),'lazy image');
assert(fs.readFileSync('src/lib/sidebarMenu.js','utf8').includes('update:2027-01-02-pet-catalog-art-food'),'badge');
console.log('check-pet-food-images OK 3');

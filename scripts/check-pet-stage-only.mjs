import fs from 'node:fs';
const pet=fs.readFileSync('src/pages/PetPage.jsx','utf8');
const css=fs.readFileSync('src/styles/components/pet/pet-live.css','utf8');
const checks=[
 ['no character avatar on pet stage', !pet.includes('AnimatedUserAvatar')],
 ['embedded stage clips overflow', pet.includes('"order-1 overflow-hidden"')],
 ['four explicit action classes', ['feed','chin','back','schedule'].every(k=>pet.includes(`pet-action--${k}`)&&css.includes(`.pet-action--${k} { background-color:`))],
 ['pet centred in stage', css.includes('margin-left: -92px')],
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n).join(', '));process.exit(1)}
console.log('check-pet-stage-only OK',checks.length);

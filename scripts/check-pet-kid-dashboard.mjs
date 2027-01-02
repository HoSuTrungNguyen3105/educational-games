import fs from 'node:fs';
const read=(p)=>fs.readFileSync(p,'utf8');
const css=read('src/styles/components/pet/pet-live.css');
const pet=read('src/pages/PetPage.jsx');
const kid=read('src/pages/user/KidDashboard.jsx');
const nav=read('src/pages/user/kid/kidNav.js');
const routes=read('src/routes.jsx');
const home=read('src/components/home/HomeAcademyCategories.jsx');
const checks=[
 ['no harmful header-height selector', !/\.pet-page > div > div:first-child\s*\{[^}]*height/.test(css)],
 ['grid height on grid itself', pet.includes('lg:h-[calc(100dvh-96px)]')],
 ['embedded prop', pet.includes('PetPage({ embedded = false })')],
 ['embedded hides own header', pet.includes('{!embedded && (')],
 ['embedded stage first', pet.includes('order-1 overflow-hidden')],
 ['kid embeds pet', kid.includes('exploreKey === "pet"') && kid.includes('<PetPage embedded />')],
 ['nav shortcut pet', nav.includes('key: "pet"') && nav.includes('pet: PawPrint')],
 ['old /pet route kept', routes.includes('pet: () => <PetPage />')],
 ['home entry to kid pet', home.includes('goTo("/kid-dashboard/x-pet")')],
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n).join(', '));process.exit(1)}
console.log('check-pet-kid-dashboard OK',checks.length);

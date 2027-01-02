import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const tab=read('src/pages/teacher/class-tools/GroupsTab.jsx');
const css=read('src/styles/admin-parent.css');
const menu=read('src/lib/sidebarMenu.js');
const checks=[
 ['group+pin selects',tab.includes('options={groupOptions}')&&tab.includes('options={pinOptions}')&&tab.includes('"Không ghim"')],
 ['group column wide',css.includes('.class-tools-groups-tab__header-cell--5{width:140px')],
 ['pin column wide',css.includes('.class-tools-groups-tab__header-cell--6{width:164px')],
 ['select min-width + arrow room',css.includes('min-width:128px')&&css.includes('padding:.4375rem 1.875rem .4375rem .625rem')],
 ['pin select wider',css.includes('.class-tools-groups-tab__cell--6 .class-tools-groups-tab__cell-select{min-width:152px}')],
 ['table scrolls not squeeze',css.includes('.class-tools-groups-tab__table{min-width:1180px}')&&css.includes('@media (max-width:720px){.class-tools-groups-tab__table{min-width:1120px}}')],
 ['badge update',menu.includes('update:2027-01-02-select-nhom-ghim')],
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n));process.exit(1)}
console.log('check-class-tools-select OK',checks.length);

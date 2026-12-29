import fs from 'node:fs';import assert from 'node:assert';
import {annotateTemplateDuplicates,duplicateCleanupPlan} from '../server/src/lib/templateDuplicates.js';
const list=annotateTemplateDuplicates([
 {_id:'keep',name:'Anh Hùng Nhí Lịch Sử',category:'history',type:'play-to-learn',status:'published',htmlUrl:'https://x/a.html',thumbnail:'https://x/a.png',gamesCount:1},
 {_id:'dup',name:'Anh Hung Nhi Lich Su',category:'history',type:'play-to-learn',status:'draft',htmlUrl:'',thumbnail:'',gamesCount:0},
 {_id:'same-html',name:'Tên khác',category:'quiz',type:'play-to-learn',status:'draft',htmlUrl:'https://x/a.html',thumbnail:'',gamesCount:0},
 {_id:'attached',name:'Anh Hùng Nhí Lịch Sử',category:'history',type:'play-to-learn',status:'draft',htmlUrl:'https://x/b.html',thumbnail:'',gamesCount:2},
 {_id:'solo',name:'Riêng',category:'quiz',type:'play-to-learn',status:'published',htmlUrl:'https://x/c.html',thumbnail:'https://x/c.png',gamesCount:0},
]);
assert.equal(list.find(t=>t._id==='keep').duplicateOf,null);
assert.deepEqual(duplicateCleanupPlan(list).deletable.map(t=>t._id).sort(),['dup','same-html']);
assert.deepEqual(duplicateCleanupPlan(list).skipped.map(t=>t._id),['attached']);
const sidebar=fs.readFileSync('src/lib/sidebarMenu.js','utf8');
assert(sidebar.indexOf("'Kho trò chơi'")<sidebar.indexOf("'Kho mẫu & lưu trữ'"));
assert(!sidebar.includes('Kho mẫu trò chơi'));
const app=fs.readFileSync('src/pages/teacher/TeacherApp.jsx','utf8');
assert(app.includes('#/dashboard/templates?tab=storage'));assert(!app.includes('TemplateStoragePage'));
const page=fs.readFileSync('src/pages/teacher/TemplateManagement.jsx','utf8');
assert(page.includes('Kho lưu trữ & cần dọn'));assert(page.includes('<TemplateStoragePage'));
const route=fs.readFileSync('server/src/routes/setup.js','utf8');
assert(route.includes('/templates/cleanup-duplicates'));
console.log('check-template-merge OK');

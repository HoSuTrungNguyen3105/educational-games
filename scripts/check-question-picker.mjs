import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const picker=read('src/components/teacher/QuestionPicker.jsx');
const create=read('src/pages/teacher/AssignmentCreate.jsx');
const edit=read('src/pages/teacher/AssignmentEdit.jsx');
const css=read('src/styles/components/question-picker.css');
const checks=[
 ['matrix',picker.includes('Số câu theo môn và lớp')],
 ['pagination',picker.includes('Chuyển trang câu hỏi')&&picker.includes('10, 20, 50')],
 ['range+all',picker.includes('Chọn khoảng')&&picker.includes('câu đang lọc')],
 ['search+selected',picker.includes('Tìm câu hỏi')&&picker.includes('Chỉ câu đã chọn')],
 ['create uses picker + full bank',create.includes('<QuestionPicker')&&create.includes('limit: 5000')&&!create.includes('rangeAll')],
 ['edit uses picker',edit.includes('<QuestionPicker')],
 ['css semantic',css.includes('.question-picker__matrix')&&css.includes('@media(max-width:720px)')],
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n));process.exit(1)}
console.log('check-question-picker OK',checks.length);

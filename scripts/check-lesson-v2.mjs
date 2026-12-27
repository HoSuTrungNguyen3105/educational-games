import assert from "node:assert/strict";
import { migrateFreeToFlow, moveElementBetweenPages, sanitizeRichHtml, sanitizeSvgMarkup } from "../src/lib/lessonV2.js";
const legacy={objectives:"Nhận biết\nVận dụng",pages:[
 {id:"p1",background:"paper",elements:[
  {id:"decor1",type:"decor",x:900,y:500,w:100,h:100,props:{emoji:"⭐"}},
  {id:"math3-divide-2digit-q1",type:"question",x:100,y:100,w:900,h:400,props:{prompt:"84:4?",points:10,correctAnswer:"a",options:[{id:"a",content:"21"}]}},
  {id:"img1",type:"image",x:100,y:520,w:400,h:150,props:{imageUrl:"https://example.com/a.png",alt:"Minh họa"}}
 ]},
 {id:"p2",elements:[{id:"t2",type:"text",x:100,y:100,w:900,h:100,props:{text:"Trang 2"}}]}
]};
const v2=migrateFreeToFlow(legacy);
assert.equal(v2.schemaVersion,2); assert.deepEqual(v2.objectives,["Nhận biết","Vận dụng"]);
assert.equal(v2.pages[0].layoutMode,"flow"); assert.equal(v2.pages[0].background,"paper");
assert.equal(v2.pages[0].elements[0].id,"math3-divide-2digit-q1");
assert.equal(v2.pages[0].elements.find(e=>e.id==="decor1").type,"icon");
assert.ok(v2.assets.some(a=>a.id==="icon-star"&&a.svgMarkup.includes("<svg")));
assert.ok(v2.assets.some(a=>a.url?.endsWith("a.png")));
const moved=moveElementBetweenPages(v2.pages,{elementId:"math3-divide-2digit-q1",toPageId:"p2",toIndex:0});
assert.equal(moved[1].elements[0].id,"math3-divide-2digit-q1"); assert.equal(moved[1].elements[0].order,0);
assert.equal(sanitizeRichHtml('<p onclick="x()">Hi<script>alert(1)</script><a href="javascript:x()">link</a></p>'),"<p>Hilink</p>");
assert.ok(!sanitizeSvgMarkup('<svg onload="x()"><script>alert(1)</script><circle r="4"/></svg>').includes("script"));
console.log("lesson-v2 harness PASS");

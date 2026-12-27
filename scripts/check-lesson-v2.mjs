import assert from "node:assert/strict";
import { dedupeAdjacentRichHtml, migrateFreeToFlow, moveElementBetweenPages, normalizeLessonNarration, sanitizeRichHtml, sanitizeSvgMarkup } from "../src/lib/lessonV2.js";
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
for (const page of v2.pages) for (const el of page.elements) {
  for (const key of ["x","y","w","h","z"]) assert.equal(Object.hasOwn(el,key),false,`${el.id} còn ${key} top-level`);
  assert.ok(el.layout && Number.isFinite(el.layout.x));
}
const free=migrateFreeToFlow({pages:[{id:"pf",layoutMode:"free",narration:"Ghi chú…",elements:[
 {id:"f1",type:"text",order:0,x:10,y:20,w:300,h:100,z:7,props:{text:"Nội dung tự do"}},
 {id:"r1",type:"rich_html",order:1,layout:{x:10,y:140,w:300,h:80,z:8},props:{html:"<p><strong>Nội dung nổi bật</strong></p>"}},
 {id:"r2",type:"rich_html",order:2,x:10,y:240,w:300,h:80,props:{html:"<p><strong>Nội dung nổi bật</strong></p>"}},
 {id:"r3",type:"rich_html",order:3,props:{html:"<script>alert(1)</script>"}},
 {id:"r4",type:"rich_html",order:4,props:{html:"<p>Khác</p>"}},
 {id:"r5",type:"rich_html",order:5,props:{html:"<p><strong>Nội dung nổi bật</strong></p>"}}
]}]});
assert.equal(free.pages[0].elements.find(e=>e.id==="f1").layout.z,7);
assert.deepEqual(free.pages[0].elements.map(e=>e.id),["f1","r1","r4","r5"]);
assert.deepEqual(free.pages[0].elements.map(e=>e.order),[0,1,2,3]);
assert.equal(free.pages[0].narration,"Nội dung tự do. Nội dung nổi bật. Khác. Nội dung nổi bật");
assert.equal(normalizeLessonNarration("  ",[]),"");
assert.equal(dedupeAdjacentRichHtml(free.pages[0].elements).length,4);
console.log("lesson-v2 harness PASS");

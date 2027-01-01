const $=id=>document.getElementById(id),T=THREE;
// Bang mau diu pastel: duong di sang mem, nguy hiem san ho (RED) noi hon nhung khong choi
const RED=0xd96a5a,BLUE=0x6fa8c9,YEL=0xe8c97a,GRN=0x7fb98a,PUR=0xa58ac6,WHT=0xf7f3ea,BRN=0xa97c5f,PINK=0xe8a7bf,COOKIE=0xd9b380,ICE=0xc4e3ee,DARK=0x5a6570;
const ren=new T.WebGLRenderer({antialias:false,powerPreference:"high-performance"});document.body.prepend(ren.domElement);
const cam=new T.PerspectiveCamera(78,1,.05,280);cam.rotation.order='YXZ';
function size(){ren.setPixelRatio(Math.min(devicePixelRatio,1.25));ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
const scene=new T.Scene();scene.background=new T.Color(0xdceef7);scene.fog=new T.Fog(0xdceef7,80,250);
scene.add(new T.HemisphereLight(WHT,0x9db8a8,1.05));
const ink=new T.LineBasicMaterial({color:0x5a6a72,transparent:true,opacity:.55});
function mesh(geo,c,x,y,z,par=scene){const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.add(new T.LineSegments(new T.EdgesGeometry(geo,30),ink));par.add(m);return m}
const box=(w,h,d,c,x,y,z,par)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,par);
const cyl=(r,h,c,x,y,z,par,n=12)=>mesh(new T.CylinderGeometry(r,r,h,n),c,x,y,z,par);
const ball=(r,c,x,y,z,par)=>mesh(new T.SphereGeometry(r,10,8),c,x,y,z,par);

const plats=[],nets=[],bars=[],rollers=[],hammers=[],pistons=[],fans=[],zips=[],cps=[],stars=[],movers=[],tiles=[];

// Sàn: tâm (x,z), mặt trên y, rộng w, dài d, hướng th. r = sàn tròn.
function plat(x,y,z,w,d,c,o={}){
 const th=o.th||0,k=o.k||0;let m;
 if(o.r){m=cyl(o.r,.4,c,x,y-.2,z,scene,24)}
 else{m=box(w,.3,Math.hypot(d,k*d),c,x,y-.15,z);m.rotation.order='YXZ';m.rotation.set(-Math.atan(k),th,0)}
 const q={m,x,y,z,w,d,th,k:0,shake:0,dx:0,dy:0,dz:0,cos:Math.cos(th),sin:Math.sin(th),...o};plats.push(q);return q}

// Một đoạn đường từ A tới B: s = quãng đường dọc, u = lệch sang bên
function lane(A,B){
 const vx=B.x-A.x,vz=B.z-A.z,D=Math.hypot(vx,vz),dx=vx/D,dz=vz/D,L=D-A.r-B.r;
 const F={L,dx,dz,rx:dz,rz:-dx,th:Math.atan2(dx,dz),y0:A.y,y1:B.y,
  at(u,s){return{x:A.x+dx*(A.r+s)+dz*u,z:A.z+dz*(A.r+s)-dx*u}},
  loc(x,z){const a=x-A.x,b=z-A.z;return{u:a*dz-b*dx,s:a*dx+b*dz-A.r}},
  plat(u,s,y,w,d,c,o={}){const p=F.at(u,s);return plat(p.x,y,p.z,w,d,c,{th:F.th,...o})},
  deco(u,s,y){const p=F.at(u,s);const g=new T.Group();g.position.set(p.x,y,p.z);g.rotation.y=F.th;scene.add(g);return g}};
 return F}

/* ---------- ĐẢO ---------- */
const R=34;
const isle=(name,deg,r,y,c)=>({name,x:Math.sin(deg*Math.PI/180)*R,z:-Math.cos(deg*Math.PI/180)*R,r,y,c});
const hub={name:'Quảng trường',x:0,z:0,r:9,y:0,c:GRN};
const N=isle('Đảo Bánh Quy',0,4.5,4,COOKIE),NE=isle('Đảo Kẹo Mút',45,4.5,5,PINK),E=isle('Đảo Xoáy',90,4.5,2,BLUE),SE=isle('Đảo Nhà Máy',135,4.5,2,PUR),
 S=isle('Đảo Quỷ Màu',180,4.5,0,RED),SW=isle('Đảo Băng',225,4.5,2,ICE),W=isle('Đảo Búa',270,4.5,3,YEL),NW=isle('Đảo Trên Mây',315,4.5,7,WHT);
const isles=[hub,N,NE,E,SE,S,SW,W,NW];
function flag(x,y,z){cyl(.06,2.4,DARK,x,y+1.2,z);return box(.9,.5,.06,RED,x+.5,y+2.1,z)}
for(const I of isles){
 plat(I.x,I.y,I.z,0,0,I.c,{r:I.r,isle:I});cyl(.9,24,BRN,I.x,I.y-12.4,I.z);
 const fx=I===hub?0:I.x,fz=I===hub?6.5:I.z;
 cps.push({I,x:fx,y:I.y,z:fz,flag:flag(fx+1.6,I.y,fz)});
 if(I!==hub){const g=new T.Group();g.position.set(I.x-1.6,I.y+1.3,I.z);scene.add(g);
  mesh(new T.OctahedronGeometry(.55),YEL,0,0,0,g).material.emissive.setHex(0x8a6d2f);
  mesh(new T.TorusGeometry(.8,.07,6,16),WHT,0,0,0,g);stars.push({g,I,got:false})}
}

/* ---------- 4 ĐƯỜNG TỪ QUẢNG TRƯỜNG ---------- */
let F;
// Bắc: lưới leo + bánh quy sập
F=lane(hub,N);
{const g=F.deco(0,4,0);for(let i=-2;i<=2;i+=.5)box(.06,4,.06,BRN,i,2,0,g);for(let h=.5;h<4;h+=.5)box(4,.06,.06,BRN,0,h,0,g)}
nets.push({F,s:4,y:0,top:4});F.plat(0,5.7,4,4,3.4,PUR);
for(let i=0;i<5;i++)F.plat(Math.sin(i*1.4)*1.2,9.2+i*2.6,4,1.7,1.6,COOKIE,{crumble:1});
// Đông: khúc gỗ sọc + thanh quay
F=lane(hub,E);
for(const[u,at,len,y]of[[-.9,2.8,5,.4],[.9,6.3,4,.8]]){F.plat(u,at,y,.65,len,WHT);for(let o=-len/2+.6;o<len/2;o+=1.1){const q=F.at(u,at+o);box(.68,.33,.35,RED,q.x,y-.15,q.z).rotation.y=F.th}}
F.plat(0,13.5,1.4,5,10,BLUE);
for(const[s,v]of[[11,2],[16,-2.6]]){const q=F.at(0,s);cyl(.2,1,WHT,q.x,1.9,q.z);const m=box(5,.25,.25,YEL,q.x,2,q.z);bars.push({m,v,x:q.x,y:2,z:q.z})}
F.plat(0,20,2,2.4,2.4,COOKIE);
// Nam: quỷ gọi màu
F=lane(hub,S);
F.plat(0,2,0,4,3,WHT);
for(let row=0;row<6;row++)for(let col=0;col<3;col++){const n=(col+row)%3;tiles.push(F.plat((col-1)*2.2,5+row*2.6,0,2,2.2,[RED,BLUE,YEL][n],{tile:n}))}
F.plat(0,20.6,0,4,2.4,WHT);
const demon=F,demonBall=(()=>{const p=F.at(7,11),m=ball(1.4,PUR,p.x,3.5,p.z);for(const s of[-.45,.45])ball(.3,WHT,-s,.3,1.25,m);m.rotation.y=Math.atan2(F.at(0,11).x-p.x,F.at(0,11).z-p.z);return m})();
// Tây: cầu hẹp + búa kẹo
F=lane(hub,W);
F.plat(0,2.5,.6,2,4,WHT);F.plat(0,6.8,1.3,1.6,3.4,PINK);F.plat(0,12,2,1.4,5.5,WHT);F.plat(0,17.5,2.6,1.6,3.6,PINK);F.plat(0,20.8,2.8,2,2.2,WHT);
for(const[s,ph]of[[6.8,0],[12,1.6],[17.5,3.1]]){const p=F.at(0,s),g=new T.Group();g.position.set(p.x,8,p.z);g.rotation.y=F.th;scene.add(g);box(.1,4.6,.1,WHT,0,-2.3,0,g);
 const m=cyl(.7,.6,PINK,0,-4.6,0,g,18);m.rotation.x=Math.PI/2;hammers.push({g,m,ph})}

/* ---------- 8 ĐƯỜNG VÒNG NGOÀI ---------- */
// Bắc → Đông Bắc: khối treo dây đung đưa
F=lane(N,NE);
for(let i=0;i<6;i++){const q=F.plat(0,1.4+i*3,4+(i+1)/7,1.7,1.7,BRN,{swing:.9,ph:i*.9,F});for(const s of[-.7,.7])cyl(.03,4,DARK,s,2.1,0,q.m,4)}
// Đông Bắc → Đông: đĩa kẹo xoáy + cầu trượt ống
F=lane(NE,E);
for(let i=0;i<3;i++){const u=i%2?1:-1,s=2+i*3.6;const q=F.plat(u,s,5,2.6,2.6,WHT,{r:1.5,spin:i%2?1.6:-1.6});
 for(let a=0;a<3;a++)box(2.9,.1,.3,[RED,GRN,PINK][a],0,.21,0,q.m).rotation.y=a*1.05}
F.plat(0,14.3,3.5,2.6,7,YEL,{k:-.43,slide:1});
for(let s=11.5;s<18;s+=1.6){const p=F.at(0,s),m=mesh(new T.TorusGeometry(1.8,.16,6,16),(s/1.6|0)%2?RED:BLUE,p.x,5-(s-10.8)*.43+.9,p.z);m.rotation.y=F.th}
// Đông → Đông Nam: băng chuyền + piston đẩy
F=lane(E,SE);
const belts=[];
for(const[s,v]of[[4.25,-2.5],[12.75,2.5]]){F.plat(0,s,2,2.8,8.5,DARK,{belt:v});
 for(let i=0;i<8;i++){const g=F.deco(0,s,2);const m=box(2.6,.04,.18,YEL,0,.03,0,g);belts.push({m,v,off:i})}}
for(const[s,ph]of[[3,0],[8.5,2.1],[14,4.2]]){const g=F.deco(0,s,2);const m=box(1.4,1.2,1,RED,3,.7,0,g);box(2.5,.25,.25,WHT,1.9,0,0,m);pistons.push({m,F,s,y:2,ph})}
// Đông Nam → Nam: sàn băng + donut lăn
F=lane(SE,S);
F.plat(0,4.5,1.5,3.2,8.4,ICE,{ice:1});F.plat(0,13.5,.6,3.2,8.4,ICE,{ice:1});
for(const[s,y,ph]of[[4,1.5,0],[7,1.5,2],[12,.6,4],[15,.6,1]]){const g=F.deco(0,s,y);const m=mesh(new T.TorusGeometry(.5,.25,8,16),ph%4?RED:BRN,0,.7,0,g);rollers.push({m,F,s,y,ph})}
// Nam → Tây Nam: sàn nhấp nháy theo nhịp
F=lane(S,SW);
for(let i=0;i<6;i++)F.plat(i%2?.9:-.9,1.6+i*3,(i+1)*2/7,2,2,i%2?PUR:GRN,{blink:i%2});
// Tây Nam → Tây: thùng lăn + đi dây thăng bằng
F=lane(SW,W);
F.plat(0,4,2.3,1.8,6.6,RED,{roll:1.7});
const drum=(()=>{const g=F.deco(0,4,1),m=cyl(1.2,6.6,RED,0,0,0,g,14);m.rotation.x=Math.PI/2;for(let a=0;a<6;a++)box(.3,6.4,.08,WHT,Math.sin(a*1.047)*1.2,0,Math.cos(a*1.047)*1.2,m).rotation.y=a*1.047;return m})();
F.plat(0,8.8,2.5,1.8,2,COOKIE);
F.plat(0,13,2.7,.35,7,BRN);F.plat(0,17.5,2.9,1.6,1.6,COOKIE);
// Tây → Tây Bắc: bạt nhún
F=lane(W,NW);
for(const[s,y]of[[3,2.6],[10,4.2]]){F.plat(0,s,y,2.6,2.6,PINK,{r:1.4,tramp:1});const p=F.at(0,s);cyl(1,1,BRN,p.x,y-.9,p.z)}
F.plat(0,6.5,5,2,2,COOKIE);F.plat(0,14.5,7,3,3,COOKIE);
// Tây Bắc → Bắc: cột kẹo + thang máy + quạt gió
F=lane(NW,N);
for(const[u,s,y]of[[-.8,1.8,6.4],[.8,4.4,5.6],[-.8,7,4.8]]){F.plat(u,s,y,1.3,1.3,PINK,{r:.75});const p=F.at(u,s);cyl(.3,14,WHT,p.x,y-7.2,p.z)}
movers.push(F.plat(0,10.2,3,2.2,2.2,BLUE,{lift:{base:4,amp:2.2,sp:1.1}}));
F.plat(0,13.4,2,2.8,2.8,DARK,{fan:1});
{const p=F.at(0,13.4),rot=new T.Group();rot.position.set(p.x,2.1,p.z);scene.add(rot);box(2.2,.05,.3,WHT,0,0,0,rot);box(.3,.05,2.2,WHT,0,0,0,rot);
 const air=new T.Mesh(new T.CylinderGeometry(1.3,1.3,5,16,1,true),new T.MeshBasicMaterial({color:WHT,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));air.position.set(p.x,4.5,p.z);scene.add(air);fans.push({x:p.x,z:p.z,y:2,top:6.5,rot})}
F.plat(0,16.6,4.2,2,2,COOKIE);

/* ---------- DÂY ĐU (đường tắt về quảng trường) ---------- */
function zip(a,b){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),m=cyl(.04,v.length(),DARK,0,0,0,scene,5);
 m.position.copy(A).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
 const h=cyl(.32,1.8,WHT,A.x,A.y-1,A.z,scene,14);for(const k of[-.7,0,.7])cyl(.34,.18,RED,0,k,0,h,14);for(const P of[A,B])cyl(.1,2.4,BRN,P.x,P.y-1.2,P.z);zips.push({A,B,h})}
zip([NW.x+2,NW.y+2.2,NW.z+2],[-5,2.2,-5]);
zip([NE.x-2,NE.y+2.2,NE.z+2],[5,2.2,-5]);

/* ---------- THÁP TRUNG TÂM ---------- */
cyl(.6,50,WHT,0,25,0);for(let h=1;h<50;h+=1.4)cyl(.66,.45,RED,0,h,0);
const tower=[],poles=[];
const goal=mesh(new T.TorusGeometry(1.3,.55,12,28),PINK,0,16,0);

/* ---------- TẦNG THỬ THÁCH DÀY ĐẶC ---------- */
const bags=[],safes=[],routes={},wires=[];
const RAD=Math.PI/180,polar=(deg,r)=>({x:Math.sin(deg*RAD)*r,z:-Math.cos(deg*RAD)*r});
function striped(x,y0,y1,z,r=.22){cyl(r,y1-y0,WHT,x,(y0+y1)/2,z,scene,8);for(let h=y0+.4;h<y1;h+=1.3)cyl(r+.04,.35,DARK,x,h,z,scene,8)}
function disc(x,y,z,r=1,c=WHT,o={}){const q=plat(x,y,z,0,0,c,{r,...o});cyl(r*.55,.25,DARK,0,-.3,0,q.m,12);if(!o.hang)striped(x,y-7,y-.4,z,.16);else for(const k of[-1,1])wires.push(x+k*r*.8,y,z,x,y+6,z);return q}
// cột đệm treo: đụng là bị hất văng
function bag(x,y,z,th,ph){const g=new T.Group();g.position.set(x,y+7,z);g.rotation.y=th;scene.add(g);box(.06,3.8,.06,DARK,0,-1.9,0,g);
 const m=cyl(.5,2.6,WHT,0,-5,0,g,14);for(const h of[-.8,0,.8])cyl(.53,.22,RED,0,h,0,m,14);bags.push({g,m,ph,th,cool:0})}
// lưới ngang đàn hồi
function netFloor(F,s,y,w,d){const q=F.plat(0,s,y,w,d,WHT,{spring:8});q.m.material.transparent=true;q.m.material.opacity=.25;
 for(let i=-w/2;i<=w/2;i+=.5)box(.06,.06,d,BRN,i,.17,0,q.m);for(let i=-d/2;i<=d/2;i+=.5)box(w,.06,.06,BRN,0,.17,i,q.m);return q}
// khối đệm to
function pad(F,u,s,y){const q=F.plat(u,s,y,2.4,2.4,WHT,{spring:5});box(2.4,1,2.4,WHT,0,-.65,0,q.m);for(const k of[-.6,.6])box(.8,.05,1.6,PINK,k,.17,0,q.m);return q}

// Đông Nam: nấm đĩa trên cột sọc
F=lane(hub,SE);routes.SE=[1.5,4.6,7.7,10.8,13.9,17,19.6].map((v,i)=>{const p=F.at(i%2?1.1:-1.1,v);return disc(p.x,[.5,1.4,.9,2,1.4,2.3,2][i],p.z,.95,i%2?YEL:WHT)});
// Tây Nam: cầu dây võng + cột đệm
F=lane(hub,SW);routes.SW=[];
for(let i=0;i<10;i++){const s=1+i*2.05,y=.2+i*.2-Math.sin(i/9*Math.PI)*.8,q=F.plat(0,s,y,2,1.2,BRN);routes.SW.push(q);
 for(const u of[-1.2,1.2]){const a=F.at(u,s),b=F.at(u,s+2.05);striped(a.x,y-.2,y+1.2,a.z,.07);wires.push(a.x,y+1.2,a.z,b.x,y+1.4,b.z)}}
for(const[v,ph]of[[6,0],[14,2.4]]){const p=F.at(0,v);bag(p.x,0,p.z,F.th,ph)}
// Đông Bắc: lốp treo + lưới nhún
F=lane(hub,NE);routes.NE=[1.5,4.6,7.7].map((v,i)=>{const p=F.at(i%2?.8:-.8,v),q=disc(p.x,.8+i*.9,p.z,1,DARK,{hang:1});mesh(new T.TorusGeometry(1,.22,8,18),DARK,0,.05,0,q.m).rotation.x=Math.PI/2;return q});
routes.NE.push(netFloor(F,11.5,3,3,4),netFloor(F,16.3,4,3,3.6),F.plat(0,19.8,4.6,2,1.6,COOKIE));
// Tây Bắc: khối đệm leo cao dần
F=lane(hub,NW);routes.NW=[[-1,2,1],[1,5.2,2.2],[-1,8.4,3.4],[1,11.6,4.5],[-1,14.8,5.6],[0,18.6,6.6]].map(([u,v,y])=>pad(F,u,v,y));
{const p=F.at(0,10);bag(p.x,3.4,p.z,F.th,1)}

// ĐƯỜNG TRÊN KHÔNG: vòng tròn cao quanh tháp
const SKY=11,ring=[];
for(let i=0;i<40;i++){const deg=i*9+4.5,p=polar(deg,20),y=SKY+Math.sin(i*.9)*.6,th=Math.atan2(Math.cos(deg*RAD),Math.sin(deg*RAD));let q;
 const k=i%5;
 if(k===0)q=disc(p.x,y,p.z,1.1,YEL);
 else if(k===1){q=plat(p.x,y,p.z,.8,2.2,BRN,{th});const l=cyl(.4,2.2,WHT,0,-.3,0,q.m,12);l.rotation.x=Math.PI/2;for(const e of[-1,1])wires.push(p.x,y,p.z,p.x+e,y+6,p.z)}
 else if(k===2){q=disc(p.x,y,p.z,1.2,WHT,{spin:i%2?1.5:-1.5});for(let a=0;a<3;a++)box(2.3,.08,.25,RED,0,.22,0,q.m).rotation.y=a*1.05}
 else if(k===3)q=disc(p.x,y,p.z,1,COOKIE,{crumble:1});
 else q=disc(p.x,y,p.z,1.1,PINK,{hang:1});
 ring.push(q)}
routes.sky=[...ring,ring[0]];
for(let i=0;i<8;i++){const deg=i*45+27,p=polar(deg,20);bag(p.x,SKY,p.z,Math.atan2(Math.cos(deg*RAD),Math.sin(deg*RAD)),i*1.3)}
// 2 thang máy từ quảng trường lên đường trên không
for(const deg of[22.5,202.5]){const a=polar(deg,10.6),j=polar(deg,14),m=polar(deg,17.2);
 const lift=plat(a.x,0,a.z,2.4,2.4,BLUE,{lift:{base:5.6,amp:5.5,sp:.55}});striped(a.x,-8,-.5,a.z);
 const J=disc(j.x,SKY,j.z,1.7,GRN);disc(m.x,SKY,m.z,1,WHT);
 safes.push({x:j.x,z:j.z,r:2});const I={name:'Trạm trên không',x:j.x,z:j.z};cps.push({I,x:j.x,y:SKY,z:j.z,flag:flag(j.x+1,SKY,j.z)})}
// 4 sao trên không
for(const i of[5,15,25,35]){const q=ring[i],I={x:q.x,z:q.z,y:q.y},g=new T.Group();g.position.set(q.x,q.y+1.3,q.z);scene.add(g);
 mesh(new T.OctahedronGeometry(.55),YEL,0,0,0,g).material.emissive.setHex(0x8a6d2f);mesh(new T.TorusGeometry(.8,.07,6,16),WHT,0,0,0,g);stars.push({g,I,got:false})}
// khúc gỗ treo cáp: ôm rồi trượt từ trên không xuống đảo
for(const[i,I]of[[14,SE],[24,SW]]){const q=ring[i];zip([q.x,q.y+2.2,q.z],[I.x,I.y+2.4,I.z])}

// THÁP 20 TẦNG: mỗi tầng 2 bậc, mỗi bậc cao 1.2
for(let i=1;i<=40;i++){const a=i*.62,x=Math.sin(a)*5,z=Math.cos(a)*5,y=i*1.2,th=a+Math.PI/2;let q;
 if(i%2===0){q=disc(x,y,z,1.5,i%4?YEL:GRN,{hang:1,floor:i/2});const I={name:'Tầng '+i/2,x,z};cps.push({I,x,y,z,f:i/2,yaw:Math.atan2(x,z)-1.9,flag:flag(x*1.22,y,z*1.22)})}
 else{const k=(i>>1)%5;
  if(k===0){q=plat(x,y,z,.9,2.8,WHT,{th});const l=cyl(.45,2.8,WHT,0,-.35,0,q.m);l.rotation.x=Math.PI/2;for(const v of[-.9,0,.9])cyl(.47,.3,DARK,0,v,0,l)}
  else if(k===1){q=disc(x,y,z,1.2,WHT,{hang:1,spin:1.4});for(const r of[.35,.7,1.05])mesh(new T.TorusGeometry(r,.07,6,18),PINK,0,.22,0,q.m).rotation.x=Math.PI/2}
  else if(k===2)q=disc(x,y,z,1.1,COOKIE,{hang:1,crumble:1});
  else if(k===3)q=plat(x,y,z,1.8,1.8,PUR,{th,blink:i%4>>1});
  else q=plat(x,y,z,1.6,2,BRN,{th,swing:.6,ph:i,F:{rx:Math.sin(a),rz:Math.cos(a)}})}}
// cột đệm quanh tháp
for(let i=0;i<6;i++){const a=i*2.3,x=Math.sin(a)*6.6,z=Math.cos(a)*6.6;bag(x,8+i*7,z,a,i)}
// cột kẹo leo được (giữ W) lên tầng 3
for(const a of[1.3,4.4]){const x=Math.sin(a)*7.6,z=Math.cos(a)*7.6;striped(x,0,9,z,.25);mesh(new T.TorusGeometry(.6,.2,8,14,Math.PI),RED,x-.6,9,z);poles.push({x,z,top:8.6})}
// chướng ngại rải rác trên cao
for(let i=0;i<50;i++){const a=i*2.4,d=10+i*5%8,x=Math.sin(a)*d,z=Math.cos(a)*d,y=14+i*.7;
 const q=disc(x,y,z,.8+i%3*.3,[PINK,WHT,COOKIE,ICE][i%4],{hang:1,spin:0});if(i%5===0)mesh(new T.TorusGeometry(.9,.3,8,18),BRN,0,1.8,0,q.m)}
// tầng dưới đảo: rơi xuống vẫn còn chỗ đáp, đĩa hồng bật ngược lên
for(let i=0;i<90;i++){const a=i*2.4,d=6+i*11%35,x=Math.sin(a)*d,z=Math.cos(a)*d,y=-5-i%4;
 if(i%3===0)disc(x,y,z,1.8,PINK,{spring:20});else disc(x,y,z,1.3,i%3>1?YEL:WHT,{})}

// BẪY KHÓ TẦNG 11-20
const at=(i,r=5)=>({a:i*.62,x:Math.sin(i*.62)*r,z:Math.cos(i*.62)*r,y:i*1.2});
for(const i of[23,31,37]){const q=at(i),m=box(5,.25,.25,RED,q.x,q.y+1,q.z);bars.push({m,v:i%2?1.6:-1.6,x:q.x,y:q.y+1,z:q.z})}
for(const i of[27,35]){const q=at(i),g=new T.Group();g.position.set(q.x,q.y+5.4,q.z);g.rotation.y=q.a+Math.PI/2;scene.add(g);box(.1,4.6,.1,DARK,0,-2.3,0,g);
 const m=cyl(.7,.6,PINK,0,-4.6,0,g,18);m.rotation.x=Math.PI/2;hammers.push({g,m,ph:i})}
for(const i of[25,29,33,39]){const q=at(i);bag(q.x,q.y-1,q.z,q.a,i)}

// rừng cột, đĩa và dây phía ngoài
let prev=null;
for(let i=0;i<64;i++){const a=i*5.625*RAD,d=42+i*13%15,x=Math.sin(a)*d,z=Math.cos(a)*d,h=3+i*11%19;
 striped(x,-14,h,z,.2);cyl(1+i%3*.35,.35,i%4?WHT:DARK,x,h*(i%2?.7:.4),z,scene,12);
 if(prev){wires.push(prev.x,prev.h,prev.z,x,h,z,prev.x,prev.h-3,prev.z,x,h-5,z)}prev={x,z,h};
 if(i%3===0)wires.push(x,h,z,0,15,0)}
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wires,3));scene.add(new T.LineSegments(g,ink))}

/* ---------- KHU CẦU TRƯỢT CẦU VỒNG (phía nam, rộng hơn + nghỉ + khám phá) ---------- */
// Lấy cảm hứng khu vui chơi cầu trượt nhiều màu: ống, xoắn, đôi, leo lưới, đu, thăng bằng, khu nghỉ.
const coins=[],benchPts=[];
const quests=[['tube','Trượt ống cầu vồng'],['spiral','Trượt xoắn ốc'],['double','Trượt cầu trượt đôi'],
 ['climb','Leo lưới lên đỉnh'],['swing','Đứng trên xích đu'],['balance','Qua cầu thăng bằng'],
 ['merry','Quay vòng quay ngựa gỗ'],['rest','Nghỉ ở ghế dưới bóng cây'],['coins','Thu thập 20 xu vàng'],
 ['race','Đua từ cầu vào quảng trường cầu trượt'],['water','Trượt Tháp Nước xuống hồ phao'],
 ['sky','Chinh phục Màn Đỉnh Cao Cầu Vồng'],['rings','Chui qua 3 vòng cầu vồng'],['summit','Chạm Đỉnh Vinh Quang']].map(([id,n])=>({id,n,done:false}));
let coinN=0,bonus=0,racing=false,raceT=0,raceCool=0,restT=0,restCool=0;
function quest(id){const q=quests.find(o=>o.id===id);if(!q||q.done)return;q.done=true;
 const done=quests.filter(o=>o.done).length;
 say(done===quests.length?`HOÀN THÀNH ${done}/${quests.length} thử thách công viên!`:`Thử thách xong: ${q.n} (${done}/${quests.length}) +100 điểm`,3.5)}
const score=()=>coinN*10+quests.filter(q=>q.done).length*100+bonus;
function coin(x,y,z){const g=new T.Group();g.position.set(x,y+1,z);scene.add(g);
 const m=cyl(.34,.09,YEL,0,0,0,g,16);m.rotation.x=Math.PI/2;const m2=cyl(.2,.11,0xf2dd9a,0,0,0,g,12);m2.rotation.x=Math.PI/2;
 coins.push({g,y:y+1,got:false})}
function slidePlat(x1,y1,z1,x2,y2,z2,w,c,tag){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),th=Math.atan2(dx,dz),k=(y2-y1)/len;
 const q=plat((x1+x2)/2,(y1+y2)/2,(z1+z2)/2,w,len,c,{th,k,slide:1,tag});
 for(const s of[-1,1]){const rx=Math.cos(th)*s*(w/2+.08),rz=-Math.sin(th)*s*(w/2+.08);
  const rail=box(.16,.5,len,c==YEL?RED:WHT,(x1+x2)/2+rx,(y1+y2)/2+.25,(z1+z2)/2+rz);
  rail.rotation.order='YXZ';rail.rotation.set(-Math.atan(k),th,0)}
 return q}
function stairs(x,z,th,top,n=4,w=3){for(let i=0;i<n;i++){const d=i*1.1+0.6;
 plat(x+Math.sin(th)*d,top*(i+1)/(n+1),z+Math.cos(th)*d,w,1.2,i%2?YEL:BLUE,{th})}}
function palm(x,y,z,h=5){cyl(.22,h,BRN,x,y+h/2,z);
 for(let j=0;j<6;j++){const l=box(3,.14,.8,GRN,x+Math.cos(j*1.05)*1.4,y+h,z+Math.sin(j*1.05)*1.4);l.rotation.set(0,-j*1.05,-.35)}
 ball(.35,COOKIE,x+.4,y+h-.4,z+.2)}
function bench(x,y,z,th){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=th;scene.add(g);
 plat(x,y+.55,z,2.2,.8,BRN,{th});
 box(2.2,.14,.8,BRN,0,.55,0,g);box(2.2,.7,.12,BRN,0,1.05,-.42,g);
 for(const s of[-.9,.9])box(.14,.55,.7,DARK,s,.27,0,g);benchPts.push({x,y,z})}
function roof(x,y,z,r,c){for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])cyl(.12,3,DARK,x+a*r*.8,y+1.5,z+b*r*.8);
 mesh(new T.ConeGeometry(r*1.5,1.6,4),c,x,y+3.8,z).rotation.y=Math.PI/4}
function parkStar(x,y,z,name){const g=new T.Group();g.position.set(x,y+1.3,z);scene.add(g);
 mesh(new T.OctahedronGeometry(.55),YEL,0,0,0,g).material.emissive.setHex(0x8a6d2f);
 mesh(new T.TorusGeometry(.8,.07,6,16),WHT,0,0,0,g);stars.push({g,I:{name,x,z,y},got:false})}
function parkCp(x,y,z,name){const I={name,x,z};cps.push({I,x,y,z,yaw:Math.PI,flag:flag(x+1.6,y,z)});safes.push({x,z,r:9})}

// Cầu chính từ Đảo Quỷ Màu (0,34) vào khu cầu trượt + điểm đua
plat(0,.6,40.5,3,2.4,WHT,{tag:'race-start'});plat(0,.9,43,3,2.4,YEL);plat(0,.6,45.5,3,2.4,WHT);
for(const z of[40.5,43,45.5])coin(0,1.2,z);
zip([0,3.2,36.5],[0,6.4,53.5]); // đu dây tắt vào tháp cầu trượt đôi

// Cầu trượt đôi vàng + tháp mái đỏ (lối vào)
plat(0,4,55,5.4,3.4,YEL);stairs(0,49.8,0,4,4,3.4);roof(0,4,55,2.6,RED);
slidePlat(-1.15,4,56.6,-1.15,.4,63.6,1.9,YEL,'double');
slidePlat(1.15,4,56.6,1.15,.4,63.6,1.9,YEL,'double');
box(.25,.7,7.4,RED,0,2.4,60.1).rotation.x=.47;
palm(-4.5,0,53);palm(4.5,0,53);
plat(0,.28,66,4.4,3,PINK,{tag:'race-end'});

// Tháp ống cầu vồng phía tây
plat(-10,6,60,4.4,4.4,PUR);stairs(-10,67,Math.PI,6,6,3);roof(-10,6,60,2.4,YEL);
slidePlat(-8.4,6,61.5,-1.8,.5,69.5,1.8,RED,'tube');
for(let i=0;i<7;i++){const t=i/6,x=-8.4+6.6*t,z=61.5+8*t,y=6-5.5*t;
 const ring=mesh(new T.TorusGeometry(1.45,.2,6,16),[RED,BLUE,YEL,GRN][i%4],x,y+.95,z);
 ring.rotation.y=Math.atan2(6.6,8)}
parkStar(-10,6,58.6,'Đỉnh ống cầu vồng');

// Tháp xoắn ốc phía đông + cột leo
plat(10,7,60,0,0,BLUE,{r:2.3});cyl(.45,14,BRN,10,0,60);roof(10,7,60,2,RED);
striped(13,0,7,60,.25);poles.push({x:13,z:60,top:6.6});plat(11.6,6.8,60,3,.9,WHT);
for(let i=0;i<13;i++){const a1=i*.55,a2=(i+1)*.55;
 slidePlat(10+Math.sin(a1)*3.2,6.8-i*.48,60+Math.cos(a1)*3.2,
  10+Math.sin(a2)*3.2,6.8-(i+1)*.48,60+Math.cos(a2)*3.2,1.8,[RED,YEL,BLUE,GRN][i%4],'spiral')}
parkStar(10,7,58.4,'Đỉnh xoắn ốc');
zip([10,9.4,57.5],[2,3.4,37]); // đu dây về Đảo Quỷ Màu

// Leo lưới tây bắc + cầu trượt nhỏ
plat(-13,5,56,3.4,3.4,GRN,{tag:'climb'});roof(-13,5,56,1.8,BLUE);
{const F=lane({x:-13,z:49,r:0,y:0},{x:-13,z:56,r:0,y:5});
 nets.push({F,s:4.4,y:0,top:5});
 for(let i=-1.6;i<=1.6;i+=.53)box(.06,5,.06,BRN,-13+i,2.5,53.4);
 for(let h=.5;h<5;h+=.55)box(3.4,.06,.06,BRN,-13,h,53.4)}
slidePlat(-14.4,5,57,-17,.5,62,1.6,BLUE,'double');

// Xà đơn + cầu thăng bằng đông bắc
plat(13,1,55,.45,8,BRN);plat(13,1.2,59.8,2,2,COOKIE,{tag:'balance'});
for(const z of[51.4,58.6]){for(const s of[-1.4,1.4])cyl(.1,3.2,DARK,13+s,1.6,z)}
box(3,.14,.14,DARK,13,3.2,51.4);box(3,.14,.14,DARK,13,3.2,58.6);
for(let z=52.4;z<58.4;z+=.9)box(2.8,.08,.08,WHT,13,3.2,z);
for(let z=52.5;z<58;z+=1.4)coin(13,1.6,z);

// Xích đu tây nam
for(const s of[-4.4,4.4]){cyl(.14,3.8,DARK,-11+s,1.9,73);cyl(.14,3.8,DARK,-11+s,1.9,71.8)}
box(9.4,.18,.18,RED,-11,3.8,72.4);
[-14,-11,-8].forEach((x,i)=>{const q=plat(x,.95,72.4,1.7,.65,[RED,YEL,BLUE][i],
 {swing:.85,ph:i*1.4,F:{rx:0,rz:1},tag:'swing'});
 for(const s of[-.7,.7])cyl(.035,2.7,DARK,s,1.5,0,q.m,5)});

// Bạt nhún + vòng quay đông nam
for(const[x,z]of[[-5,75],[-1,77.5]]){plat(x,.7,z,0,0,PINK,{r:1.7,tramp:1});cyl(1.1,.8,BRN,x,.1,z)}
{const q=plat(7,.55,74.5,0,0,PUR,{r:2.7,spin:.9,tag:'merry'});
 cyl(.25,1.6,DARK,0,.8,0,q.m);
 for(let a=0;a<4;a++){const hx=Math.sin(a*1.57)*2,hz=Math.cos(a*1.57)*2;
  cyl(.06,1.1,WHT,hx,.75,hz,q.m,6);ball(.32,[RED,YEL,BLUE,GRN][a],hx,1.45,hz,q.m)}}
plat(12,.8,70,.45,6,BRN,{th:.6});plat(14.2,1.2,74.5,.45,6,BRN,{th:-.45});
plat(11,1.5,78.5,0,0,COOKIE,{r:1.4,tag:'balance'});
for(const[x,y,z]of[[11,1.6,68.5],[12.6,2,72.5],[13,2.4,76.5],[11,2.2,78.5]])coin(x,y,z);

// Khu nghỉ: đài phun nước, ghế, bóng cây, dù
plat(0,.5,72,0,0,WHT,{r:2.5});plat(0,.62,72,0,0,ICE,{r:2});
cyl(.22,2.2,WHT,0,1.6,72);ball(.5,BLUE,0,2.9,72);
for(let a=0;a<6;a++){const jet=cyl(.05,1.6,ICE,Math.sin(a*1.05)*.8,2.2,72+Math.cos(a*1.05)*.8,scene,5);
 jet.rotation.set(Math.cos(a*1.05)*.6,0,-Math.sin(a*1.05)*.6)}
bench(-4.2,0,72,Math.PI/2);bench(4.2,0,72,-Math.PI/2);bench(0,0,76.2,Math.PI);bench(-7,0,67,.7);bench(7,0,67,-.7);
palm(-6.5,0,69.5,5.5);palm(6.5,0,69.5,5.5);palm(-6,0,76.5,5);palm(3.8,0,79,5);
{const um=mesh(new T.ConeGeometry(2.6,1,10),PINK,-3.5,3.4,78.5);cyl(.09,3.4,DARK,-3.5,1.7,78.5);
 bench(-3.5,0,78.5,0)}

// Đảo picnic tây + đảo hồ đông (mở rộng hai bên)
for(let i=0;i<4;i++){const t=i/3;plat(-16.5-6*t,.8+Math.sin(t*Math.PI)*1.2,71+6*t,0,0,[YEL,PINK,BLUE,GRN][i],{r:1.5,tramp:i%2?1:0});
 coin(-16.5-6*t,1.8+Math.sin(t*Math.PI)*1.2,71+6*t)}
for(let i=0;i<4;i++){const t=i/3;plat(16.5+6*t,.9+t*.4,71+6*t,.5,3.4,BRN,{th:Math.atan2(6,6)});
 coin(16.5+6*t,1.7+t*.4,71+6*t)}
bench(-27,0,79,0);bench(-29.5,0,82,1.2);palm(-24.5,0,82.5,5.5);palm(-30,0,77.5,5);
box(3,.16,1.4,COOKIE,-27,.85,81.5);for(const s of[-1.2,1.2])box(.16,.85,1.2,BRN,-27+s,.42,81.5);
plat(-27,.7,75.5,0,0,PINK,{r:1.6,tramp:1});parkStar(-27,0,83,'Đảo picnic');
plat(27,.14,80,0,0,ICE,{r:4.6,ice:1});palm(31.5,0,76.5,5);bench(23,0,84.5,-.8);
for(const[x,z]of[[25,78],[29,82],[27,80]])coin(x,.6,z);

// Xu rải trên các tuyến khám phá
for(const[x,y,z]of[[-4,1,58],[4,1,58],[-14,1,66],[14,1,66],[-8,1,79],[8,1,79],[0,1,80],
 [-11,1.6,69],[11,1.6,69],[-3,1.2,66],[3,1.2,66],[-16,1,57],[16,1,57]])coin(x,y,z);

// Nền cát + cỏ đặt SAU các bục để bục phía trên luôn đáp được
plat(0,.08,64,0,0,0xecd9ac,{r:11.5});
plat(0,0,64,0,0,GRN,{r:18});
plat(-27,0,80,0,0,GRN,{r:7.5});
plat(27,0,80,0,0,GRN,{r:7.5});
for(const[x,z]of[[-16,58],[16,58],[-15,78],[15,63]])palm(x,0,z,5.2);

/* ---------- THÁP NƯỚC 3 TẦNG (phía nam: cầu thang, lan can, sàn quan sát, hồ phao) ---------- */
// Cảm hứng công viên nước: tháp nhiều tầng đi vào được, lan can quanh sàn, máng trượt xuống hồ.
function stairRun(x,z,th,y0,y1,n=10,w=2.6,c=BLUE){for(let i=0;i<n;i++){const d=(i+.5)*.62; // bac thap .32: di len muot, khong phai nhay
 plat(x+Math.sin(th)*d,y0+(y1-y0)*(i+1)/n,z+Math.cos(th)*d,w,.75,i%2?WHT:c,{th})}}
function railing(x,y,z,w,d,gapN=0,gapS=0){ // lan can quanh sàn chữ nhật, chừa lối vào phía bắc/nam
 const hw=w/2,hd=d/2,post=(px,pz)=>cyl(.05,1.05,WHT,px,y+.52,pz,scene,6);
 for(const s of[-1,1]){ // hai cạnh đông/tây đủ lan can
  for(let i=0;i<=4;i++)post(x+s*hw,z-hd+d*i/4);
  for(const h of[.55,1.02])box(.07,.07,d,BLUE,x+s*hw,y+h,z)}
 for(const[zz,gap]of[[z-hd,gapN],[z+hd,gapS]]){const seg=(w-gap)/2;
  for(const s of[-1,1]){if(seg<.4)continue;const cx=x+s*(gap/2+seg/2);
   for(let i=0;i<=2;i++)post(cx-seg/2+seg*i/2,zz);
   for(const h of[.55,1.02])box(seg,.07,.07,BLUE,cx,y+h,zz)}}}
// Lối đi từ khu nghỉ xuống tháp nước + cổng vào
plat(0,.12,85,3.4,7,WHT);plat(0,.12,89.5,4,3,YEL);
for(const s of[-1,1]){cyl(.16,3.4,BLUE,s*1.9,1.7,84.8);ball(.34,PINK,s*1.9,3.6,84.8)}
box(4.4,.35,.35,YEL,0,3.45,84.8);
coin(0,1,83);coin(0,2.2,88.5);
// Ba sàn quan sát xếp tầng, cột đỡ + cầu thang trong tháp
const WT={x:0,z:95};
for(const[fy,fw,fc]of[[3.2,8,BLUE],[6.4,7,YEL],[9.6,6,PINK]]){
 plat(WT.x,fy,WT.z,fw,6.4,fc);
 for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])cyl(.17,fy,DARK,WT.x+a*(fw/2-.4),fy/2,WT.z+b*2.8);
 railing(WT.x,fy,WT.z,fw,6.4,fy<9?3:0,fy>3?3:0);
 coin(WT.x+fw/2-1,fy+.4,WT.z-2.2);coin(WT.x-fw/2+1,fy+.4,WT.z+2.2)}
stairRun(0,85.4,0,.1,3.2,10,3,BLUE);           // mặt đất -> tầng 1 (lối vào phía bắc, ngoài sàn)
stairRun(-3.1,97.9,Math.PI,3.2,6.4,10,1.7,YEL); // tầng 1 -> tầng 2 dọc mép tây
stairRun(3.1,92.1,0,6.4,9.6,10,1.7,PINK);       // tầng 2 -> tầng 3 dọc mép đông
roof(WT.x,9.6,WT.z,3.4,BLUE);                  // mái che sàn quan sát trên cùng
parkStar(WT.x,9.6,WT.z-2.4,'Đỉnh Tháp Nước');
// Máng trượt nước rộng từ tầng 3 xuống hồ phao phía nam
slidePlat(0,9.6,98.2,0,.7,107,2.7,BLUE,'water');
for(let i=0;i<5;i++){const t=i/4;coin(0,9.6-8.9*t+.6,98.2+8.8*t)}
plat(0,.3,110,0,0,ICE,{r:5.6,ice:1});          // hồ nước nông trơn nhẹ
{const rim=mesh(new T.TorusGeometry(5.6,.32,8,28),YEL,0,.42,110);rim.rotation.x=Math.PI/2}
for(const[fx,fz,fc]of[[-2.6,108.6,RED],[2.4,109.4,PINK],[-1.4,112.2,YEL],[2.8,112,GRN]]){
 const ring=mesh(new T.TorusGeometry(.85,.3,8,18),fc,fx,.55,fz);ring.rotation.x=Math.PI/2;
 const ring2=mesh(new T.TorusGeometry(.85,.12,6,18),WHT,fx,.72,fz);ring2.rotation.x=Math.PI/2}
palm(-6.5,0,104,5.5);palm(6.5,0,104,5.5);palm(-7,0,112,5);palm(7,0,113,5);
bench(-5.5,0,108.5,Math.PI/2);bench(5.5,0,108.5,-Math.PI/2);
plat(0,0,100,0,0,GRN,{r:15.5});                // nền cỏ tháp nước + hồ
safes.push({x:0,z:100,r:15});
parkCp(4.6,0,88,'Tháp Nước');


/* ---------- MÀN ĐỈNH CAO CẦU VỒNG (phía đông hồ băng) ---------- */
// Tuyến leo cao dần: bạt nhún -> sàn xoay -> vòng cầu vồng -> đu cáp -> đỉnh.
plat(34,.8,80,0,0,PINK,{r:1.8,tramp:1,tag:'sky'});cyl(1.2,.8,BRN,34,.1,80);
plat(38,3.2,76,0,0,BLUE,{r:1.7,spin:1.2});plat(42,5.4,80,0,0,YEL,{r:1.6,spin:-1.4});
plat(46,7.6,76,2.2,2.2,GRN,{swing:.8,ph:1,F:{rx:0,rz:1}});
plat(50,9.8,80,0,0,PUR,{r:1.6,crumble:1});plat(54,12,76,2.4,2.4,WHT,{blink:0});
for(let i=0;i<3;i++){const x=58+i*4,y=13.5+i*1.6,z=80-i*2;
 plat(x,y,z,0,0,[RED,YEL,BLUE][i],{r:1.5,tag:'rings'});
 const ring=mesh(new T.TorusGeometry(1.55,.2,8,22),[RED,GRN,PINK][i],x,y+1.7,z);ring.rotation.y=Math.PI/2;
 coin(x,y+.6,z)}
plat(70,18.6,72,3,3,COOKIE);parkCp(70,18.6,72,'Màn Đỉnh Cao');
zip([70,21,72],[78,24,64]);
plat(78,21.8,64,0,0,PINK,{r:1.8,tramp:1});plat(82,24.6,60,0,0,BLUE,{r:1.6,spin:1.6});
plat(86,27.4,64,4.6,4.6,YEL,{tag:'summit'});roof(86,27.4,64,2.4,RED);
parkStar(86,27.4,62.2,'Đỉnh Vinh Quang');coin(86,28.2,64);coin(82,25.4,60);coin(78,22.6,64);
plat(86,0,64,0,0,GRN,{r:10});safes.push({x:62,z:76,r:18},{x:86,z:64,r:8});
for(const[x,z]of[[38,86],[58,86],[76,70],[92,58]])palm(x,0,z,5.5);
bench(84,0,70,.6);bench(88,0,58,-.6);

parkCp(3.4,0,64,'Khu Cầu Trượt Cầu Vồng');
parkCp(-27,0,80,'Đảo picnic');parkCp(27,0,84,'Đảo hồ băng');

function parkUpdate(dt){
 raceCool-=dt;restCool-=dt;
 for(const c of coins){if(c.got)continue;c.g.rotation.y+=3*dt;c.g.position.y=c.y+Math.sin(t*3+c.g.position.x)*.1;
  if(c.g.position.distanceTo(v3.set(p.x,p.y+1,p.z))<1.25){c.got=true;c.g.visible=false;coinN++;
   if(coinN>=20)quest('coins');else if(coinN%5===0)say(`Xu vàng ${coinN} · Điểm ${score()}`)}}
 const tag=p.on&&p.on.tag;
 if(tag&&tag!=='race-start'&&tag!=='race-end')quest(tag);
 if(tag==='race-start'&&!racing&&raceCool<=0){racing=true;raceT=0;say('ĐUA! Chạy qua cầu tới quảng trường cầu trượt!',2.5)}
 if(racing){raceT+=dt;
  if(tag==='race-end'){racing=false;raceCool=8;const b=Math.max(0,Math.round(300-raceT*12));bonus+=b;
   quest('race');say(`Đua xong ${raceT.toFixed(1)} giây! Thưởng ${b} điểm`,3.5)}
  else if(raceT>60){racing=false;raceCool=5;say('Hết giờ đua, quay lại vạch xuất phát nhé')}}
 const nearBench=benchPts.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<2.1&&Math.abs(p.y-b.y)<1.2);
 if(nearBench&&p.on){restT+=dt;
  if(restT>2&&restCool<=0){restT=0;restCool=20;quest('rest');
   if(!fx.shield){fx.shield=1;say('Nghỉ ngơi dưới bóng cây: hồi khiên kẹo dẻo!')}else say('Nghỉ một chút cho khỏe nhé!')}}
 else restT=0;
}

/* ---------- TRANG TRÍ ---------- */
for(let i=0;i<46;i++){const a=i*2.4,d=47+i*7%19,x=Math.sin(a)*d,z=Math.cos(a)*d,h=i*5%13-2;cyl(.35,30,i%3?WHT:BRN,x,h-15,z);
 if(i%4==0)for(let j=0;j<5;j++){const l=box(2.8,.15,.7,GRN,x+Math.cos(j*1.26)*1.2,h,z+Math.sin(j*1.26)*1.2);l.rotation.set(0,-j*1.26,-.3)}
 else if(i%4==1){const m=cyl(1.8,.4,[RED,BLUE,PUR][i%3],x,h+1.4,z,scene,20);m.rotation.set(Math.PI/2,0,a)}
 else if(i%4==2){mesh(new T.ConeGeometry(1.2,2.8,10),BRN,x,h+1.2,z).rotation.x=Math.PI;ball(1.4,PINK,x,h+3.4,z)}
 else mesh(new T.ConeGeometry(2.8,1.6,4),YEL,x,h+.8,z)}
const sea=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshLambertMaterial({color:0xecc9d8}));sea.rotation.x=-Math.PI/2;sea.position.y=-14;scene.add(sea);

/* ---------- NGƯỜI CHƠI ---------- */
const jelly=box(.9,.9,.9,PUR,0,0,0);for(const s of[-.2,.2])box(.2,.25,.05,WHT,s,.1,.46,jelly);
const shadow=new T.Mesh(new T.CircleGeometry(.35,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.4,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
cam.rotation.order='YXZ';scene.add(cam);for(const s of[-1,1]){const h=box(.11,.1,.45,0xf1c39a,s*.34,-.34,-.6,cam);h.rotation.set(.3,s*.2,0)}
let p,cp=0,yaw=0,pitch=-.1,t=0,time=0,falls=0,run=false,started=false,away=0,clock=0,call=0,coyote=0,toast='',toastT=0,last=0,zipZ=null,zipU=0;
let hard=false,jumpBuf=0;
// VẬT PHẨM
const KINDS={jump:{n:'Kẹo lò xo: nhảy cao',c:GRN,t:12},speed:{n:'Soda: chạy nhanh',c:BLUE,t:10},float:{n:'Kẹo bông: rơi chậm',c:PINK,t:12},shield:{n:'Khiên kẹo dẻo: đỡ 1 cú',c:YEL,t:1}};
const fx={jump:0,speed:0,float:0,shield:0},items=[],types=Object.keys(KINDS);let safeT=0;
function item(k,x,y,z){const g=new T.Group(),c=KINDS[k].c;g.position.set(x,y+1,z);scene.add(g);
 if(k==='speed'){cyl(.22,.6,c,0,0,0,g);cyl(.09,.25,WHT,0,.42,0,g)}
 else if(k==='shield')mesh(new T.TorusGeometry(.3,.13,8,16),c,0,0,0,g);
 else{ball(.32,c,0,0,0,g);if(k==='jump')cyl(.04,.6,WHT,0,-.45,0,g);else{ball(.22,c,.25,.15,0,g);ball(.22,c,-.25,.1,0,g)}}
 items.push({g,k,y:y+1,wait:0})}
types.forEach((k,i)=>item(k,-3+i*2,0,3));
cps.filter(c=>c.f>1&&c.f<20).forEach(c=>item(types[c.f%4],c.x*.85,c.y,c.z*.85));
[N,E,S,W].forEach((I,i)=>item(types[i],I.x+1.8,I.y,I.z));
item('float',2.6,9.6,93);item('shield',0,0,69.5);item('speed',0,.6,40.5);item('jump',-27,0,80);item('float',27,0,80);
function takeItems(dt){safeT-=dt;for(const k of['jump','speed','float'])fx[k]=Math.max(0,fx[k]-dt);
 for(const it of items){if(it.wait>0){it.wait-=dt;it.g.visible=it.wait<=0;continue}
  it.g.rotation.y+=2*dt;it.g.position.y=it.y+Math.sin(t*3)*.12;
  if(it.g.position.distanceTo(v3.set(p.x,p.y+1,p.z))<1.2){fx[it.k]=KINDS[it.k].t;it.wait=20;it.g.visible=false;say(KINDS[it.k].n)}}}
function hit(){if(safeT>0)return;if(fx.shield){fx.shield=0;safeT=1.5;say('Khiên đã đỡ!')}else die()}
const K={},v3=new T.Vector3();
const say=(m,s=2.5)=>{toast=m;toastT=s};
const got=()=>stars.filter(s=>s.got).length;
const PH=window.ParkourPhysics,inside=PH.inside,height=PH.height;
let grid=null;const nearPlats=(x,z)=>grid?grid.near(x,z):plats;
function respawn(){const c=cps[cp];p={x:c.x,y:c.y+.05,z:c.z,vy:0,j:0,on:null,vx:0,vz:0,kx:0,kz:0};zipZ=null;away=0;
 for(const q of plats)if(q.shake){q.shake=0;q.m.visible=true}
 yaw=c.yaw??(c.I===hub?0:Math.atan2(c.x,c.z))}
const die=()=>{falls++;respawn()};
function reset(){cp=0;time=falls=0;coinN=bonus=raceT=restT=0;racing=false;quests.forEach(q=>q.done=false);coins.forEach(c=>{c.got=false;c.g.visible=true});for(const k in fx)fx[k]=0;for(const it of items){it.wait=0;it.g.visible=true}pitch=-.1;for(const s of stars){s.got=false;s.g.visible=true}for(const q of tower){q.locked=true;q.m.visible=false}
 cps.forEach(c=>c.flag.material.color.setHex(RED));respawn();say('Leo tháp giữa công viên!',4)}
function menu(msg,done){run=false;syncLockSoon();if(msg)$('msg').textContent=msg;started=!done;$('play').textContent=done?'Chơi lại':'Chơi tiếp';$('again').hidden=!!done;$('menu').style.display='flex';document.exitPointerLock?.();for(const k in K)K[k]=0;if(typeof joyEnd==='function')joyEnd()}
function play(){if(!started){reset();started=true}run=true;$('menu').style.display='none';focusGame();if(fine)lock();syncLockSoon()}
function jump(){if(!run)return;if(zipZ){zipZ=null;p.vy=6;p.j=1;return}
 const ground=p.on||coyote>0;if(ground||p.j<2){p.vy=(ground?8:7)*(fx.jump?1.35:1);p.j=ground?1:2;p.on=null;coyote=0}}
const cv=ren.domElement,fine=matchMedia('(pointer:fine)').matches;
cv.tabIndex=-1;cv.style.outline='none';
// Focus thang vao canvas/window game ngay khi bam Choi: khong focus thi
// WASD lan dau bi trang cha/iframe nuot, phai click 2-3 lan moi nhan.
function focusGame(){try{window.focus()}catch(e){}try{cv.focus({preventScroll:true})}catch(e){try{cv.focus()}catch(_){}}}
let lockAt=0,lockBusy=false;
function lock(){if(!fine||document.pointerLockElement===cv||lockBusy)return;
 // Chrome chan khoa lai ~1.25s sau khi Esc: cho het cooldown roi moi xin lai,
 // tranh loi promise lam mat luot bam tiep theo.
 if(Date.now()-lockAt<1300)return;lockBusy=true;
 const done=()=>{lockBusy=false;syncLock()};
 try{const r=cv.requestPointerLock({unadjustedMovement:true});
  if(r?.then)r.then(done).catch(()=>{try{const r2=cv.requestPointerLock();if(r2?.then)r2.then(done).catch(done);else done()}catch(e){done()}});
  else done();
 }catch(e){try{cv.requestPointerLock()}catch(_){}done()}}
function syncLockSoon(){setTimeout(()=>{try{syncLock()}catch(e){}},60)}
function syncLock(){const locked=document.pointerLockElement===cv;document.body.classList.toggle('locked',locked);const tip=$('locktip');if(tip)tip.hidden=!(run&&fine&&!locked)}
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv)lockAt=Date.now();syncLock()});
document.addEventListener('pointerlockerror',syncLock);
// Bam bat cu dau trong game (khong chi canvas) khi dang choi desktop la khoa
// chuot ngay: HUD/nut phu tren canvas truoc day nuot click nen khong khoa duoc.
document.addEventListener('pointerdown',e=>{if(run&&fine&&e.pointerType==='mouse')lock()},true);
$('play').onclick=e=>{e.currentTarget.blur();play()};$('again').onclick=e=>{e.currentTarget.blur();started=false;play()};
$('mode').onclick=e=>{e.currentTarget.blur();hard=!hard;e.currentTarget.textContent=`Chế độ: ${hard?'Khó':'Thường'} (bấm để đổi)`;away=0;jelly.visible=false;
 for(const q of plats){q.shake=0;if(!q.locked)q.m.visible=true}};
$('quit').onclick=e=>{e.currentTarget.blur();menu('Đang tạm dừng')};$('back').onclick=e=>{e.currentTarget.blur();if(run)die()};
// Chuan hoa phim theo ca e.code lan e.key: WASD nhan ngay ca khi bo go/
// layout doi key, mui ten ban phim so (Numpad8/2/4/6) cung di chuyen duoc.
const NUMPAD={Numpad8:'ArrowUp',Numpad2:'ArrowDown',Numpad4:'ArrowLeft',Numpad6:'ArrowRight'};
const KEYNAME={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',m:'KeyM',r:'KeyR',b:'KeyB',' ':'Space',arrowup:'ArrowUp',arrowdown:'ArrowDown',arrowleft:'ArrowLeft',arrowright:'ArrowRight'};
const MOVEKEYS=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
function normKey(e){if(NUMPAD[e.code])return NUMPAD[e.code];if(MOVEKEYS.has(e.code)||['KeyM','KeyR','KeyB'].includes(e.code))return e.code;
 return KEYNAME[String(e.key||'').toLowerCase()]||e.code}
function isTyping(e){const t=e.target;return!!t&&(t.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(t.tagName))}
addEventListener('keydown',e=>{if(isTyping(e)||e.metaKey||e.ctrlKey||e.altKey)return;const code=normKey(e);
 if(MOVEKEYS.has(code))e.preventDefault();
 if(code==='KeyB'&&!e.repeat)document.body.classList.toggle('bw');
 K[code]=1;if(!run)return;
 if(code==='Space'&&!e.repeat){jumpBuf=.12;jump()}if(code==='KeyM')menu('Đang tạm dừng');if(code==='KeyR'&&!e.repeat)die()},true);
$('bw').onclick=e=>{e.currentTarget.blur();document.body.classList.toggle('bw');focusGame()};
addEventListener('keyup',e=>{K[normKey(e)]=0},true);
// Mat focus (click ra ngoai/doi tab) thi nha het phim + joystick, tranh ket phim chay mai
function releaseKeys(){for(const k in K)K[k]=0;try{joyEnd()}catch(e){}try{dpadEnd()}catch(e){}}
addEventListener('blur',releaseKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseKeys()});
addEventListener('pointerdown',()=>{if(run)focusGame()},true);
const jb=$('j');jb.onpointerdown=e=>{e.preventDefault();K.Space=1;jump()};
jb.onpointerup=jb.onpointercancel=jb.onpointerleave=()=>K.Space=0;
// Nút tròn di chuyển kiểu PUBG Mobile: kéo càng xa chạy càng nhanh, thả là dừng
const joy={x:0,y:0,id:null},stick=$('stick'),knob=$('knob');
function joySet(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,
 max=r.width/2-14;let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy);
 if(d>max){dx*=max/d;dy*=max/d}
 joy.x=dx/max;joy.y=dy/max;
 const jm=Math.hypot(joy.x,joy.y);if(jm<.08){joy.x=0;joy.y=0}else{const a=Math.round(Math.atan2(joy.y,joy.x)/(Math.PI/4))*(Math.PI/4);joy.x=Math.cos(a)*Math.min(1,jm);joy.y=Math.sin(a)*Math.min(1,jm)}
 knob.style.transform=`translate(${dx}px,${dy}px)`}
function joyEnd(){joy.x=0;joy.y=0;joy.id=null;knob.style.transform=''}
stick.onpointerdown=e=>{e.preventDefault();joy.id=e.pointerId;stick.setPointerCapture(e.pointerId);joySet(e)};
stick.onpointermove=e=>{if(joy.id===e.pointerId)joySet(e)};
stick.onpointerup=stick.onpointercancel=()=>joyEnd();
// D-pad 4 nút mobile: giữ đúng hướng camera, giữ 2 nút kề = đi chéo.
// Trước đây chỉ có joystick tròn, tick ▲▼◀▶ trông như nút nhưng kéo lệch
// là nhân vật đi chéo/sai hướng và khó giữ thẳng trên màn nhỏ.
const dpad={up:0,down:0,left:0,right:0};
document.querySelectorAll('.dbtn').forEach(btn=>{
 const dir=btn.dataset.dir;
 const on=e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);dpad[dir]=1;btn.classList.add('on')};
 const off=e=>{dpad[dir]=0;btn.classList.remove('on')};
 btn.addEventListener('pointerdown',on);btn.addEventListener('pointerup',off);
 btn.addEventListener('pointercancel',off);btn.addEventListener('lostpointercapture',off);
 btn.addEventListener('contextmenu',e=>e.preventDefault());
});
function dpadEnd(){for(const k in dpad)dpad[k]=0;document.querySelectorAll('.dbtn.on').forEach(b=>b.classList.remove('on'))}
let drag=null;
function look(dx,dy,s){yaw-=dx*s;pitch=Math.max(-1.45,Math.min(1.45,pitch-dy*s))}
cv.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);if(e.pointerType==='mouse'&&run)lock()};
cv.onpointermove=e=>{if(document.pointerLockElement===cv)look(e.movementX,e.movementY,.0025);else if(drag&&drag.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y,.006);drag.x=e.clientX;drag.y=e.clientY}};
cv.onpointerup=cv.onpointercancel=()=>drag=null;

let dynPlats=null;
function world(dt){
 const s5=clock%5;
 for(const q of dynPlats){q.dx=q.dy=q.dz=0;if(q.locked){q.m.visible=false;continue}
  if(q.swing){const v=Math.sin(t*1.5+q.ph)*q.swing,x=q.x+q.F.rx*v,z=q.z+q.F.rz*v;q.dx=x-q.m.position.x;q.dz=z-q.m.position.z;q.m.position.x=x;q.m.position.z=z}
  if(q.lift){const y=q.lift.base+Math.sin(t*q.lift.sp)*q.lift.amp;q.dy=y-q.y;q.y=y;q.m.position.y=y-.15}
  if(q.spin)q.m.rotation.y+=q.spin*dt;
  if(q.blink!==undefined){const c=(t+q.blink*2)%4;q.m.visible=!hard||c<2.8;q.m.material.emissive.setHex(hard&&c>2&&(t*8|0)%2?0x666666:0)}
  if(q.tile!==undefined)q.m.visible=!(hard&&s5>2.5&&s5<4&&q.tile!==call);
  if(q.shake){q.shake+=dt;q.m.visible=q.shake<=.55;if(q.shake>3.5){q.shake=0;q.m.visible=true}}}
 for(const b of bars)b.m.rotation.y+=b.v*dt;
 for(const r of rollers){r.u=Math.sin(t*2.4+r.ph)*1.2;r.m.position.x=r.u;r.m.rotation.z+=dt*5}
 for(const h of hammers){h.g.rotation.z=Math.sin(t*2+h.ph)*.9}
 for(const q of pistons){q.u=2.2-1.6*Math.sqrt(Math.max(0,-Math.cos(t*1.8+q.ph)));q.m.position.x=q.u}
 for(const b of belts)b.m.position.z=(((b.off*1.05+t*b.v)%8.4)+8.4)%8.4-4.2;
 drum.rotation.y+=1.6*dt;
 for(const f of fans)f.rot.rotation.y+=12*dt;
 for(const s of stars){s.g.rotation.y+=2*dt;s.g.position.y=s.I.y+1.3+Math.sin(t*2)*.15}
 goal.rotation.y+=dt;
}

function update(dt,final=true){
 t+=dt;time+=dt;toastT-=dt;
 const d=demon.loc(p.x,p.z),inDemon=Math.abs(d.u)<4&&d.s>3&&d.s<19.5;
 let note='';
 if(inDemon){const before=clock;clock+=dt;if(before===0||before%5>clock%5)call=Math.random()*3|0;if(hard)note=`Quỷ gọi màu ${['ĐỎ','XANH','VÀNG'][call]}!`}else clock=0;
 demonBall.material.color.setHex(inDemon?[RED,BLUE,YEL][call]:PUR);
 world(dt);
 const f=(K.KeyW||K.ArrowUp||dpad.up?1:0)-(K.KeyS||K.ArrowDown||dpad.down?1:0)-joy.y,s=(K.KeyD||K.ArrowRight||dpad.right?1:0)-(K.KeyA||K.ArrowLeft||dpad.left?1:0)+joy.x,raw=Math.hypot(f,s),len=raw||1,mag=Math.min(1,raw);
 if(zipZ){ // đang đu dây
  zipU+=dt*14/zipZ.A.distanceTo(zipZ.B);v3.lerpVectors(zipZ.A,zipZ.B,Math.min(zipU,1));
  p.x=v3.x;p.y=v3.y-2;p.z=v3.z;p.vy=0;zipZ.h.position.set(v3.x-Math.sin(yaw)*.9,v3.y-1,v3.z-Math.cos(yaw)*.9);
  if(zipU>=1){zipZ=null;p.j=1}
  note='Đang ôm gỗ trượt cáp! (Nhảy để buông)';
 }else{
  const on=p.on;
  if(on){p.x+=on.dx;p.z+=on.dz;p.y+=on.dy;
   if(on.spin){const a=on.spin*dt,x=p.x-on.x,w=p.z-on.z;p.x=on.x+x*Math.cos(a)+w*Math.sin(a);p.z=on.z-x*Math.sin(a)+w*Math.cos(a)}
   const fx=Math.sin(on.th),fz=Math.cos(on.th);
   if(on.slide){p.x+=fx*5*dt;p.z+=fz*5*dt}
   if(on.belt){p.x+=fx*on.belt*dt;p.z+=fz*on.belt*dt}
   if(on.roll){p.x+=fz*on.roll*dt;p.z-=fx*on.roll*dt}}
  const wx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*(fx.speed?9:6)*mag/len,wz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*(fx.speed?9:6)*mag/len;
  const grip=on&&on.ice?Math.min(1,dt*1.8):1;p.vx+=(wx-p.vx)*grip;p.vz+=(wz-p.vz)*grip;
  const old=p.y;
  // Di chuyển tách trục X rồi Z + chặn cạnh sàn: đâm tường thì trượt dọc
  // tường, không xuyên vào trong sàn rồi bị hất/đẩy ra khi qua khu vực khác.
  const cands=nearPlats(p.x,p.z);
  const sideBlock=(nx,nz)=>{for(const q of cands)if(q!==on&&PH.sideHit(q,nx,nz,p.y)&&!PH.sideHit(q,p.x,p.z,p.y))return true;return false};
  let nx=p.x+(p.vx+p.kx)*dt;if(sideBlock(nx,p.z)){nx=p.x;p.vx=0;p.kx=0}p.x=nx;
  let nz=p.z+(p.vz+p.kz)*dt;if(sideBlock(p.x,nz)){nz=p.z;p.vz=0;p.kz=0}p.z=nz;
  p.kx*=Math.pow(.05,dt);p.kz*=Math.pow(.05,dt);
  p.vy=Math.max(p.vy-20*dt,fx.float?-4:-20);
  // Leo lưới: W leo lên ngay, S tụt xuống ngay, không giữ phím thì bám yên.
  // Bản cũ luôn đẩy lùi khỏi lưới nên W phải bấm 2-3 lần mới ăn.
  for(const n of nets){const l=n.F.loc(p.x,p.z);if(Math.abs(l.u)<2.2&&p.y<n.top&&p.y>n.y-1&&l.s<n.s+.5&&l.s>n.s-.7){
   const push=Math.min(l.s,n.s-.35)-l.s;p.x+=n.F.dx*push;p.z+=n.F.dz*push;p.j=0;
   p.vy=f>0||K.Space?5:f<0?-3.5:0}}
  for(const q of fans)if(Math.hypot(p.x-q.x,p.z-q.z)<1.4&&p.y>q.y-.5&&p.y<q.top){p.vy=Math.min(p.vy+55*dt,7);p.j=1}
  p.y+=p.vy*dt;p.on=null;
  if(p.vy<=0){const g=PH.pickGround(nearPlats(p.x,p.z),p.x,p.z,old,p.y,!!on);
   if(g){const q=g.q;p.y=g.h;p.vy=0;p.on=q;p.j=0;
    if(hard&&q.crumble&&!q.shake)q.shake=.001;if(q.tramp){p.vy=14;p.j=1;p.on=null}if(q.spring){p.vy=q.spring;p.j=1;p.on=null}}}
  for(const c of poles)if(Math.hypot(p.x-c.x,p.z-c.z)<.8&&p.y<c.top){p.j=0;p.vy=f>0||K.Space?5.5:f<0?-3.5:0}
  for(const z of zips)if(v3.set(p.x,p.y+2,p.z).distanceTo(z.A)<1.3){zipZ=z;zipU=0;break}
 }
 coyote=p.on?.12:coyote-dt;jumpBuf-=dt;if(jumpBuf>0&&(p.on||coyote>0)){jumpBuf=0;jump()}
 for(const z of zips)if(z!==zipZ)z.h.position.set(z.A.x,z.A.y-1,z.A.z);
 // chướng ngại
 for(const b of bars){const a=b.m.rotation.y,x=p.x-b.x,w=p.z-b.z,along=x*Math.cos(a)-w*Math.sin(a),side=x*Math.sin(a)+w*Math.cos(a);
  if(Math.abs(along)<2.5&&Math.abs(side)<.35&&p.y<b.y+.1&&p.y>b.y-1.1)hit()}
 for(const r of rollers){const l=r.F.loc(p.x,p.z);if(Math.abs(l.u-r.u)<.75&&Math.abs(l.s-r.s)<.45&&p.y<r.y+1.1&&p.y>r.y-1)hit()}
 for(const h of hammers){h.g.updateMatrixWorld();h.m.getWorldPosition(v3);if(Math.hypot(v3.x-p.x,v3.z-p.z)<.85&&Math.abs(v3.y-p.y-.9)<1.3)hit()}
 for(const q of pistons){const l=q.F.loc(p.x,p.z),edge=q.u-.95;
  if(Math.abs(l.s-q.s)<.75&&l.u>edge&&l.u<q.u+.7&&p.y<q.y+1.3&&p.y>q.y-.8){const k=edge-l.u;p.x+=q.F.rx*k;p.z+=q.F.rz*k}}
 for(const b of bags){b.g.rotation.z=Math.sin(t*1.8+b.ph)*.6;b.g.updateMatrixWorld();b.m.getWorldPosition(v3);b.cool-=dt;
  if(b.cool<0&&!zipZ&&Math.hypot(v3.x-p.x,v3.z-p.z)<.8&&Math.abs(v3.y-p.y-.9)<1.9){const dir=Math.cos(t*1.8+b.ph)<0?-1:1;p.kx=Math.cos(b.th)*11*dir;p.kz=-Math.sin(b.th)*11*dir;p.vy=4;p.j=1;p.on=null;b.cool=.8;say('BỤP!',.8)}}
 // thạch đuổi khi bạn ở ngoài đảo quá lâu
 const safe=!hard||zipZ||[...isles,...safes].some(I=>Math.hypot(p.x-I.x,p.z-I.z)<I.r+.5);
 if(safe){away=0;jelly.visible=false}
 else{away+=dt;if(away>12){if(!jelly.visible){jelly.visible=true;jelly.position.set(p.x+Math.sin(yaw)*11,p.y+3,p.z+Math.cos(yaw)*11);say('Thạch tím đang đuổi!')}
   v3.set(p.x,p.y+1,p.z).sub(jelly.position);const l=v3.length();if(l<.9){jelly.visible=false;hit()}else{jelly.position.addScaledVector(v3,2.4*dt/l);jelly.lookAt(p.x,jelly.position.y,p.z)}}}
 // cờ, sao, đích
 cps.forEach((c,i)=>{if(i!==cp&&!(c.f<cps[cp].f)&&Math.hypot(p.x-c.x,p.z-c.z)<3.5&&Math.abs(p.y-c.y)<1){cp=i;cps.forEach((o,j)=>o.flag.material.color.setHex(j===i?GRN:RED));say(`Đã lưu: ${c.I.name}`)}});
 for(const st of stars)if(!st.got&&st.g.position.distanceTo(v3.set(p.x,p.y+1,p.z))<1.3){st.got=true;st.g.visible=false;
  if(got()===stars.length)say(`Đã gom đủ ${stars.length} sao!`,4);else say(`Sao ${got()}/${stars.length}`)}
 takeItems(dt);parkUpdate(dt);
 const top=hard?20:10;goal.position.y=top*2.4+3;
 if(p.on&&p.on.floor>=top)menu(`Phá đảo tầng ${top}!! ${time.toFixed(1)} giây, ngã ${falls} lần, ${got()} sao`,true);
 if(cps[cp].f&&p.y<cps[cp].y-7)die();
 if(p.y<-9)die();
 // bóng dưới chân để canh điểm đáp
 let low=-99;for(const q of nearPlats(p.x,p.z))if(q.m.visible&&inside(q,p.x,p.z,0)){const h=height(q,p.x,p.z);if(h<=p.y+.1&&h>low)low=h}
 shadow.visible=low>-99;shadow.position.set(p.x,low+.04,p.z);
 cam.position.set(p.x,p.y+1.6,p.z);cam.rotation.set(pitch,yaw,0);
 if(!final)return;
 const hudTxt=note||(toastT>0?toast:`Tầng ${Math.max(0,Math.floor((p.y+.1)/2.4))}/${top} · Sao ${got()}/${stars.length} · Xu ${coinN} · Thử thách ${quests.filter(q=>q.done).length}/${quests.length} · Điểm ${score()} · ${time.toFixed(0)}s`+(racing?` · ĐUA ${raceT.toFixed(1)}s`:''));
 if(hudTxt!==lastHud){lastHud=hudTxt;$('hud').textContent=hudTxt}
 for(const k of['jump','speed','float','shield']){const el=$('ab-'+k);if(el){el.classList.toggle('on',!!fx[k]);const v=fx[k]?(k==='shield'?'Có':Math.ceil(fx[k])+'s'):'—';const b=el.querySelector('b');if(b.textContent!==v)b.textContent=v}}
 if((frame=(frame+1)%15)===0)drawMap();
}
let frame=0,lastHud='';
const map=$('map').getContext('2d');
let mapBase=null;
function drawMap(){const k=1.12,X=x=>130+x*k,Y=z=>92+z*k,dot=(x,z,r,col)=>{map.fillStyle=col;map.beginPath();map.arc(X(x),Y(z),r,0,7);map.fill()};
 if(mapBase){map.clearRect(0,0,260,260);map.drawImage(mapBase,0,0)}
 else{map.clearRect(0,0,260,260);
 for(const q of plats)if(q.m.visible&&!q.isle)dot(q.m.position.x,q.m.position.z,3,'#999');}
 for(const I of isles)dot(I.x,I.z,I.r*k,'#cbd5e1');
 dot(0,64,18*k,'#fde68a');dot(62,76,16*k,'#fbcfe8');dot(86,64,10*k,'#fde68a');dot(0,100,15.5*k,'#bae6fd');dot(0,110,5.6*k,'#7dd3fc');dot(-27,80,7.5*k,'#bbf7d0');dot(27,80,7.5*k,'#bae6fd');
 if(!mapBase){mapBase=document.createElement('canvas');mapBase.width=mapBase.height=260;mapBase.getContext('2d').drawImage($('map'),0,0)}
 for(const s of stars)if(!s.got)dot(s.I.x,s.I.z,8,'#e0a800');
 dot(0,0,10,'#d96a8a');
 map.save();map.translate(X(p.x),Y(p.z));map.rotate(-yaw);map.fillStyle='#d96a5a';map.beginPath();map.moveTo(0,-14);map.lineTo(9,9);map.lineTo(-9,9);map.fill();map.restore()}
// Bước vật lí cố định 120Hz: máy lag/màn 120Hz đều cho cùng kết quả,
// không xuyên sàn khi khung hình dài, W/S ăn ngay ở bước kế tiếp.
const STEP=1/120;let acc=0;
function loop(now){let dt=Math.max(0,Math.min((now-last)/1000,.1));last=now;
 if(run){acc+=dt;let n=0;while(run&&acc>=STEP&&n<12){acc-=STEP;n++;update(STEP,acc<STEP)}if(n===12)acc=0}
 ren.render(scene,cam);requestAnimationFrame(loop)}
for(const q of tower)q.m.visible=false;
reset();cam.position.set(0,26,52);cam.rotation.set(-.45,0,0);
// GỘP VẬT ĐỨNG YÊN để giảm số lần vẽ
function bake(){
 const dyn=new Set([demonBall,goal,jelly,shadow,cam,...bars.map(o=>o.m),...rollers.map(o=>o.m),...hammers.map(o=>o.g),...pistons.map(o=>o.m),...belts.map(o=>o.m),drum,...fans.map(o=>o.rot),...zips.map(o=>o.h),...stars.map(o=>o.g),...items.map(o=>o.g),...coins.map(o=>o.g),...bags.map(o=>o.g),...cps.map(o=>o.flag),
  ...plats.filter(q=>q.swing||q.lift||q.spin||q.crumble||q.blink!==undefined||q.tile!==undefined).map(q=>q.m)]);
 const tris=new Map(),lines=[];scene.updateMatrixWorld(true);
 for(const root of[...scene.children]){let skip=root.isLight;root.traverse(o=>{if(dyn.has(o)||(o.isMesh&&o.material.transparent))skip=true});if(skip)continue;
  root.traverse(o=>{if(!o.isMesh&&!o.isLineSegments)return;
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);const P=g.attributes.position.array;
   if(o.isLineSegments){for(const v of P)lines.push(v);return}
   const c=o.material.color.getHex();if(!tris.has(c))tris.set(c,[[],[]]);const[a,n]=tris.get(c);for(const v of P)a.push(v);for(const v of g.attributes.normal.array)n.push(v)});
  scene.remove(root)}
 const geo=(a,n)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));if(n)g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
 for(const[c,[a,n]]of tris)scene.add(new T.Mesh(geo(a,n),new T.MeshLambertMaterial({color:c})));
 scene.add(new T.LineSegments(geo(lines),ink));
}
grid=PH.buildGrid(plats);
dynPlats=plats.filter(q=>q.swing||q.lift||q.spin||q.blink!==undefined||q.tile!==undefined||q.crumble||q.locked);
bake();
requestAnimationFrame(loop);

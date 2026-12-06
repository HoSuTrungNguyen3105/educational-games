var e=`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Đua Xe Đèo Dốc</title>
<link href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@500;700;800&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#0b0f14;--fg:#eef2f6;--mut:#93a1b1;--acc:#ffb020;--panel:rgba(8,12,18,.62);--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0b0f14}}
:root[data-theme="dark"]{--bg:#0b0f14}
*{margin:0;padding:0;box-sizing:border-box}
html,body{height:100%;background:var(--bg);color:var(--fg);font-family:'Saira Condensed','Arial Narrow',sans-serif;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
#c{position:fixed;inset:0;width:100%;height:100%}
.hud{position:fixed;inset:0;pointer-events:none;display:none}
body.play .hud{display:block}
.pos{position:absolute;left:16px;top:calc(var(--sat) + 8px);font-size:68px;font-weight:800;line-height:1;text-shadow:0 2px 8px #000a}
.pos small{font-size:28px;color:var(--mut)}
.lb{position:absolute;left:16px;top:calc(var(--sat) + 84px);list-style:none;background:var(--panel);border-radius:8px;padding:6px 10px;min-width:190px;font-size:16px;font-weight:500}
.lb li{display:flex;gap:8px;padding:1px 0}
.lb b{width:16px}.lb span{flex:1}.lb em{font-style:normal;color:var(--mut)}
.lb .me{color:var(--acc);font-weight:700}
.side{position:absolute;right:16px;top:calc(var(--sat) + 10px);text-align:right;text-shadow:0 2px 8px #000a}
.lap{font-size:24px;font-weight:700}#time{font-size:30px;font-weight:800;color:var(--acc)}
#mm{display:block;margin-top:6px;margin-left:auto;background:var(--panel);border-radius:10px;width:140px;height:140px}
.spd{position:absolute;right:18px;bottom:calc(var(--sab) + 14px);text-align:right;text-shadow:0 2px 8px #000a}
.spd b{font-size:72px;font-weight:800;line-height:1}.spd span{font-size:20px;color:var(--mut);margin-left:4px}
.nit{position:absolute;left:50%;bottom:calc(var(--sab) + 16px);transform:translateX(-50%);width:min(240px,40vw);height:12px;background:var(--panel);border-radius:6px;overflow:hidden;border:1px solid #fff3}
.nit i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#1fd1f9,#6a5cff)}
#cd{position:fixed;inset:0;display:grid;place-items:center;font-size:min(30vw,220px);font-weight:800;color:#fff;text-shadow:0 4px 24px #000;pointer-events:none}
.touch{position:fixed;left:0;right:0;bottom:calc(var(--sab) + 70px);display:none;justify-content:space-between;padding:0 16px}
.touch div{display:flex;gap:10px;align-items:flex-end}
.touch button{width:68px;height:68px;border-radius:50%;background:#ffffff1f;border:2px solid #fff4;color:#fff;font:700 22px 'Saira Condensed',sans-serif;touch-action:none}
.touch button:active{background:#ffffff50}
@media (pointer:coarse){body.play .touch{display:flex}.lb{display:none}}
.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 100%,#0b0f14ee,#0b0f14bb);padding:16px}
.ov.hide{display:none}
.card{width:min(460px,100%);padding:26px 24px;background:#10161fe6;border:1px solid #fff2;border-radius:14px;text-align:center}
.card h1{font-size:clamp(38px,9vw,56px);font-weight:800;line-height:1;letter-spacing:.01em}
.card p{color:var(--mut);margin:10px 0 16px;font-size:18px;line-height:1.3}
.sw{display:flex;gap:10px;justify-content:center;margin-bottom:18px}
.sw button{width:42px;height:42px;border-radius:50%;border:3px solid transparent;cursor:pointer}
.sw button.on{border-color:#fff;box-shadow:0 0 0 2px var(--acc)}
.go{background:var(--acc);color:#1a1100;border:0;border-radius:10px;padding:12px 34px;font:800 24px 'Saira Condensed',sans-serif;cursor:pointer}
.go:hover{filter:brightness(1.08)}
.keys{margin-top:14px;font-size:15px;color:var(--mut)}
.rows{text-align:left;margin:12px 0 16px}
.rows div{display:flex;gap:10px;padding:5px 8px;border-radius:6px;font-size:19px}
.rows div.me{background:#ffb02022;color:var(--acc);font-weight:700}
.rows b{width:24px}.rows span{flex:1}.rows em{font-style:normal;color:var(--mut)}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div class="hud" id="hud">
  <div class="pos"><span id="pos">1</span><small>/<span id="tot"></span></small></div>
  <ol class="lb" id="lb"></ol>
  <div class="side"><div class="lap">Vòng <span id="lap">1</span>/3</div><div id="time">0:00.00</div><canvas id="mm" width="280" height="280"></canvas></div>
  <div class="spd"><b id="kmh">0</b><span>km/h</span></div>
  <div class="nit"><i id="nit"></i></div>
</div>
<div id="cd"></div>
<div class="touch">
  <div><button data-k="l">◀</button><button data-k="r">▶</button></div>
  <div><button data-k="n">N₂O</button><button data-k="b">Phanh</button><button data-k="g">Ga</button></div>
</div>

<div class="ov" id="menu"><div class="card">
  <h1>Đua Xe Đèo Dốc</h1>
  <p>Mỗi trận một đường đua mới: cua gắt, cua chữ S, lên dốc xuống đèo. Đối thủ ngẫu nhiên 5, 6 hoặc 10 bot.</p>
  <div class="sw" id="sw"></div>
  <button class="go" id="start">Vào đua</button>
  <div class="keys">← → lái · ↑ ga · ↓ phanh · Shift/Space nitro<br>Thấy biển cảnh báo cua thì nhả ga và phanh trước khi vào cua</div>
</div></div>
<div class="ov hide" id="res"><div class="card">
  <h1 id="rt"></h1><p id="rs"></p><div class="rows" id="rows"></div>
  <button class="go" id="again">Đua lại</button>
</div></div>

<script>
const $=id=>document.getElementById(id);
const SEG=200,RW=2000,CAMH=1400,CAMD=.84,DRAW=200,LAPS=3,MAXS=SEG*60,PZ=CAMH*CAMD;
const ACC=MAXS/4,BRK=MAXS*1.2,DEC=MAXS/5,OFFD=MAXS/2,OFFL=MAXS/4,CENT=.28;
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+.999)),pick=a=>a[ri(0,a.length-1)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,p)=>a+(b-a)*p;
const THEMES=[
 {g:['#2f7d3a','#287031'],r:['#4b5059','#454a52'],rum:['#d32f2f','#f5f5f5'],sky:['#2b6cb0','#cfe8f5'],mt:'#41707a',fog:'#cfe8f5',deco:'pine',tc:['#1f5a2e','#2a7a3c']},
 {g:['#d9a85a','#cf9d4e'],r:['#5a4f48','#524840'],rum:['#7c3a1d','#f3e6d0'],sky:['#d9822b','#f8d9a0'],mt:'#a8643a',fog:'#f8d9a0',deco:'rock',tc:['#8a5a3a','#a8714a']},
 {g:['#2b4a3f','#264238'],r:['#3a3d4f','#34374a'],rum:['#e11d6a','#f1f5f9'],sky:['#2a1b5e','#ff9a6a'],mt:'#4a2a6a',fog:'#ff9a6a',deco:'pine',tc:['#173a2c','#1f4d3a']}
];
const NAMES=['Minh Tốc','Hải Phong','Lan Chi','Quang Bão','Thảo Vy','Đức Gió','Nam Lửa','Bảo Sét','Khoa Nitro','An Drift','Huy Phanh','Mai Cua'];
const SW=['#ef4444','#3b82f6','#22c55e','#f59e0b','#a855f7'];
let cv=$('c'),ctx=cv.getContext('2d'),W=0,H=0,mm=$('mm').getContext('2d');
let segs=[],TL=0,th=THEMES[0],pts=[],cars=[],player,state='menu',raceT=0,cd=0,bgOff=0,nitro=100,fr=0,playerCol=SW[0],shake=0;
const K={l:0,r:0,g:0,b:0,n:0};

// ---------- TRACK ----------
const lastY=()=>segs.length?segs[segs.length-1].p2.w.y:0;
function addSeg(c,y){const n=segs.length,y1=lastY();segs.push({i:n,p1:{w:{y:y1,z:n*SEG},c:{},s:{}},p2:{w:{y:y,z:(n+1)*SEG},c:{},s:{}},curve:c,spr:[],cars:[],clip:0})}
const eIn=(a,b,p)=>a+(b-a)*p*p,eOut=(a,b,p)=>a+(b-a)*(1-(1-p)*(1-p)),eIO=(a,b,p)=>a+(b-a)*(.5-Math.cos(p*Math.PI)/2);
function road(e,h,l,c,dy){const sy=lastY(),ey=sy+dy*SEG,t=e+h+l;
 for(let i=0;i<e;i++)addSeg(eIn(0,c,i/e),eIO(sy,ey,(i+1)/t));
 for(let i=0;i<h;i++)addSeg(c,eIO(sy,ey,(e+i+1)/t));
 for(let i=0;i<l;i++)addSeg(eOut(c,0,i/l),eIO(sy,ey,(e+h+i+1)/t))}
function warn(st,end,c){const d=Math.sign(c);
 segs[st+2].spr.push({t:'sign',o:-d*1.3,d});
 for(let i=st+22;i<end-12;i+=7)segs[i].spr.push({t:'chev',o:-d*1.28,d})}
function gen(){
 segs=[];th=pick(THEMES);road(20,30,20,0,0);
 while(segs.length<1500){
  const d=Math.random()<.5?-1:1,k=ri(0,8),st=segs.length,y=lastY()/SEG,hd=y>35?-1:y<-35?1:(Math.random()<.5?-1:1),H=()=>hd*ri(12,40);let c=0;
  if(k==0)road(ri(15,35),ri(30,80),ri(15,35),0,0);
  else if(k==1){c=d*rnd(2,3.5);road(25,ri(40,70),25,c,0)}
  else if(k==2){c=d*rnd(4,5.5);road(20,ri(30,50),20,c,0)}
  else if(k==3){c=d*rnd(6,7.5);road(15,ri(35,55),15,c,0)}
  else if(k==4){c=d*rnd(3,5);road(20,35,20,c,0);road(20,35,20,-c*rnd(.7,1.1),0)}
  else if(k==5)road(ri(25,40),ri(20,50),ri(25,40),0,H());
  else if(k==6){c=d*rnd(2.5,5);road(25,ri(40,60),25,c,H())}
  else if(k==7){const h=ri(15,30);road(30,10,30,0,h);road(30,10,30,0,-h)}
  else{c=d*rnd(5,7);road(18,ri(35,50),18,c,0);road(15,25,15,0,0)}
  if(Math.abs(c)>=4)warn(st,segs.length,c);
 }
 road(40,40,40,0,-lastY()/SEG);
 TL=segs.length*SEG;
 for(let i=6;i<segs.length;i+=ri(2,5)){const s=pick([-1,1]);segs[i].spr.push({t:'deco',o:s*rnd(1.4,3.4),v:Math.random()});if(Math.random()<.4)segs[i].spr.push({t:'deco',o:-s*rnd(1.4,3.4),v:Math.random()})}
 // minimap
 const N=segs.length,mean=segs.reduce((a,q)=>a+q.curve,0)/N;let cum=0,x=0,y=0;pts=[];
 for(let i=0;i<N;i++){cum+=segs[i].curve-mean;const h=Math.PI*2*i/N+cum*.0045;x+=Math.cos(h);y+=Math.sin(h);pts.push([x,y])}
 const ex=x,ey=y;pts=pts.map((p,i)=>[p[0]-ex*i/N,p[1]-ey*i/N]);
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),sc=236/Math.max(Math.max(...xs)-x0,Math.max(...ys)-y0);
 pts=pts.map(p=>[20+(p[0]-x0)*sc,20+(p[1]-y0)*sc]);
}
const segAt=z=>segs[Math.floor((((z%TL)+TL)%TL)/SEG)];

// ---------- CARS ----------
function setup(){
 gen();const N=pick([5,6,10]),slot=ri(0,N),nm=NAMES.slice().sort(()=>Math.random()-.5);cars=[];
 for(let i=0;i<=N;i++){const p=i==slot;
  const c={name:p?'BẠN':nm.pop(),col:p?playerCol:\`hsl(\${ri(0,360)} 72% 50%)\`,z:PZ+(N-i)*420,x:i%2?.45:-.45,sp:0,mx:MAXS*(p?1:rnd(.8,.96)),sk:rnd(.94,1),lane:rnd(-.7,.7),lt:0,p,fin:0};
  cars.push(c);if(p)player=c}
 nitro=100;raceT=0;$('tot').textContent=cars.length;
}
function bots(dt){
 const n=segs.length;
 for(const b of cars){if(b.p)continue;
  const s=segAt(b.z);let ca=0;for(let k=1;k<=14;k++)ca=Math.max(ca,Math.abs(segs[(s.i+k*3)%n].curve));
  let tg=b.mx*b.sk*(1-clamp((ca-2)*.1,0,.5));tg*=1+clamp((player.z-b.z)/(SEG*120),-.07,.09);
  if(b.fin)tg*=.4;
  b.lt-=dt;if(b.lt<=0){b.lt=rnd(2,5);b.lane=rnd(-.75,.75)}
  let want=b.lane;
  for(const o of cars){if(o===b)continue;const dz=o.z-b.z;
   if(dz>0&&dz<SEG*4&&Math.abs(o.x-b.x)<.45){want=o.x>b.x?o.x-.55:o.x+.55;if(dz<SEG*1.5)tg=Math.min(tg,o.sp*.97)}}
  want=clamp(want,-.85,.85);b.x+=clamp(want-b.x,-.6,.6)*dt*2.2;
  if(Math.abs(b.sp-tg)<ACC*dt)b.sp=tg;else b.sp+=(b.sp<tg?ACC*.7:-MAXS*.4)*dt;
  b.sp=Math.max(0,b.sp);b.z+=b.sp*dt;
  if(!b.fin&&b.z>=LAPS*TL)b.fin=raceT;
 }
}
function update(dt){
 if(state=='count'){cd-=dt;
  if(cd<=1){state='race';raceT=0;$('cd').textContent='GO!';setTimeout(()=>{if(state=='race')$('cd').textContent=''},900)}
  else $('cd').textContent=Math.ceil(cd-1);return}
 raceT+=dt;
 const done=!!player.fin,ps=segAt(player.z),sp=player.sp/MAXS,dxs=dt*2*sp;
 const g=done?0:K.g,b=done?1:K.b,l=done?0:K.l,r=done?0:K.r;
 const boost=!done&&K.n&&nitro>0&&g&&player.sp>MAXS*.3;
 nitro=boost?Math.max(0,nitro-30*dt):Math.min(100,nitro+5*dt);
 player.x+=(r-l)*dxs-dxs*sp*ps.curve*CENT;
 player.sp+=(g?ACC*(boost?2.2:1):-DEC)*dt-(b?BRK*dt:0);
 const off=Math.abs(player.x)>1.05;
 if(off&&player.sp>OFFL)player.sp-=OFFD*dt;
 player.x=clamp(player.x,-2.8,2.8);player.sp=clamp(player.sp,0,player.mx*(boost?1.35:1));
 player.boost=boost;player.off=off;
 player.z+=player.sp*dt;
 if(!player.fin&&player.z>=LAPS*TL){player.fin=raceT;$('cd').textContent='VỀ ĐÍCH!';setTimeout(()=>$('cd').textContent='',1800);setTimeout(showRes,2400)}
 bots(dt);
 for(const c of cars){if(c.p)continue;const dz=c.z-player.z;
  if(dz>0&&dz<SEG*1.3&&Math.abs(c.x-player.x)<.32&&player.sp>c.sp){player.sp=c.sp*.85;player.x+=(player.x>=c.x?1:-1)*.04;shake=.25}}
 shake=Math.max(0,shake-dt);
}
const ranked=()=>cars.slice().sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.z-a.z);
const fmt=t=>{const m=Math.floor(t/60),s=t%60;return m+':'+(s<10?'0':'')+s.toFixed(2)};

// ---------- RENDER ----------
function proj(p,cx,cy,cz){p.c.x=-cx;p.c.y=p.w.y-cy;p.c.z=p.w.z-cz;p.s.sc=CAMD/p.c.z;p.s.x=Math.round(W/2+p.s.sc*p.c.x*W/2);p.s.y=Math.round(H/2-p.s.sc*p.c.y*H/2);p.s.w=Math.round(p.s.sc*RW*W/2)}
function poly(x1,y1,x2,y2,x3,y3,x4,y4,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.lineTo(x4,y4);ctx.closePath();ctx.fill()}
function drawSeg(s,n){
 const a=s.p1.s,b=s.p2.s,al=Math.floor(s.i/3)%2,T=th,r1=a.w/7,r2=b.w/7;
 ctx.fillStyle=T.g[al];ctx.fillRect(0,b.y,W,a.y-b.y+1);
 poly(a.x-a.w-r1,a.y,a.x-a.w,a.y,b.x-b.w,b.y,b.x-b.w-r2,b.y,T.rum[al]);
 poly(a.x+a.w+r1,a.y,a.x+a.w,a.y,b.x+b.w,b.y,b.x+b.w+r2,b.y,T.rum[al]);
 poly(a.x-a.w,a.y,a.x+a.w,a.y,b.x+b.w,b.y,b.x-b.w,b.y,T.r[al]);
 if(al){const l1=a.w/28,l2=b.w/28;for(const f of[-.34,.34])poly(a.x+a.w*f-l1,a.y,a.x+a.w*f+l1,a.y,b.x+b.w*f+l2,b.y,b.x+b.w*f-l2,b.y,'#e9eef5')}
 if(s.i<2)for(let k=0;k<10;k++){const f1=-1+k*.2,f2=f1+.2;poly(a.x+a.w*f1,a.y,a.x+a.w*f2,a.y,b.x+b.w*f2,b.y,b.x+b.w*f1,b.y,(k+s.i)%2?'#fff':'#111')}
 ctx.globalAlpha=1-Math.exp(-Math.pow(n/DRAW,2)*3.2);ctx.fillStyle=T.fog;ctx.fillRect(0,b.y,W,a.y-b.y+1);ctx.globalAlpha=1;
}
function arrow(x,y,s,d,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+d*s,y);ctx.lineTo(x-d*s*.6,y-s);ctx.lineTo(x-d*s*.6,y-s*.4);ctx.lineTo(x-d*s*1.1,y-s*.4);ctx.lineTo(x-d*s*1.1,y+s*.4);ctx.lineTo(x-d*s*.6,y+s*.4);ctx.lineTo(x-d*s*.6,y+s);ctx.closePath();ctx.fill()}
function deco(sp,x,y,u){
 const T=th;
 if(sp.t=='deco'){
  const h=u*(.8+sp.v*.5);
  if(T.deco=='pine'){ctx.fillStyle='#4a3326';ctx.fillRect(x-u*.03,y-h*.2,u*.06,h*.2);
   for(let i=0;i<3;i++){ctx.fillStyle=T.tc[i%2];const by=y-h*(.12+i*.28),w=h*(.34-i*.07);ctx.beginPath();ctx.moveTo(x-w,by);ctx.lineTo(x+w,by);ctx.lineTo(x,by-h*.42);ctx.fill()}}
  else{ctx.fillStyle=T.tc[0];ctx.beginPath();ctx.ellipse(x,y-h*.14,h*.3,h*.18,0,Math.PI,0);ctx.fill();ctx.fillStyle=T.tc[1];ctx.beginPath();ctx.ellipse(x+h*.1,y-h*.1,h*.2,h*.1,0,Math.PI,0);ctx.fill()}
 }else if(sp.t=='sign'){
  ctx.fillStyle='#ccd';ctx.fillRect(x-u*.012,y-u*.5,u*.024,u*.5);
  ctx.fillStyle='#ffd23c';ctx.fillRect(x-u*.17,y-u*.7,u*.34,u*.28);ctx.strokeStyle='#111';ctx.lineWidth=Math.max(1,u*.015);ctx.strokeRect(x-u*.17,y-u*.7,u*.34,u*.28);
  arrow(x,y-u*.56,u*.1,sp.d,'#111');
 }else{
  ctx.fillStyle='#ccd';ctx.fillRect(x-u*.01,y-u*.3,u*.02,u*.3);
  ctx.fillStyle='#e8392b';ctx.fillRect(x-u*.14,y-u*.5,u*.28,u*.22);arrow(x,y-u*.39,u*.07,sp.d,'#fff');
 }
}
function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function car(x,y,w,col,brake,tag,boost){
 const h=w*.6,D='#0c0f14';
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x,y,w*.58,w*.08,0,0,7);ctx.fill();
 ctx.fillStyle=D;ctx.fillRect(x-w*.5,y-h*.4,w*.15,h*.4);ctx.fillRect(x+w*.35,y-h*.4,w*.15,h*.4);
 rr(x-w*.46,y-h*.64,w*.92,h*.5,w*.06,col);
 rr(x-w*.33,y-h*1,w*.66,h*.44,w*.08,col);
 rr(x-w*.27,y-h*.94,w*.54,h*.28,w*.05,'#10161f');
 ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x-w*.24,y-h*.92,w*.2,h*.08);
 const g=ctx.createLinearGradient(0,y-h,0,y);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(0,0,0,.3)');
 ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x-w*.46,y-h*.64,w*.92,h*.5,w*.06);ctx.fill();
 ctx.fillStyle=D;ctx.fillRect(x-w*.5,y-h*.8,w,h*.07);ctx.fillRect(x-w*.36,y-h*.74,w*.05,h*.1);ctx.fillRect(x+w*.31,y-h*.74,w*.05,h*.1);
 const lc=brake?'#ff3326':'#9b1c1c';
 if(brake){ctx.fillStyle='rgba(255,50,40,.35)';ctx.beginPath();ctx.arc(x-w*.33,y-h*.5,w*.12,0,7);ctx.arc(x+w*.33,y-h*.5,w*.12,0,7);ctx.fill()}
 ctx.fillStyle=lc;ctx.fillRect(x-w*.43,y-h*.55,w*.22,h*.1);ctx.fillRect(x+w*.21,y-h*.55,w*.22,h*.1);
 ctx.fillStyle=D;ctx.fillRect(x-w*.44,y-h*.24,w*.88,h*.12);
 rr(x-w*.12,y-h*.4,w*.24,h*.12,w*.015,'#f4f6f8');
 ctx.fillStyle='#555';ctx.beginPath();ctx.arc(x-w*.28,y-h*.1,w*.04,0,7);ctx.arc(x+w*.28,y-h*.1,w*.04,0,7);ctx.fill();
 if(boost){ctx.fillStyle='rgba(80,200,255,.85)';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(x+s*w*.28-w*.05,y-h*.08);ctx.lineTo(x+s*w*.28,y+h*(.25+Math.random()*.2));ctx.lineTo(x+s*w*.28+w*.05,y-h*.08);ctx.fill()}}
 if(tag&&w>44){ctx.font='700 '+Math.max(11,w*.15)+'px "Saira Condensed",sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(tag,x,y-h*1.15);ctx.shadowBlur=0}
}
function render(){
 const T=th,hz=H*.5,camPos=player.z-PZ,base=segAt(camPos),bp=(((camPos%TL)+TL)%TL%SEG)/SEG,sp=player.sp/MAXS;
 bgOff+=base.curve*sp*.016*.02*60/60;
 ctx.save();if(shake>0&&state!='menu')ctx.translate(rnd(-5,5),rnd(-5,5));
 let g=ctx.createLinearGradient(0,0,0,hz);g.addColorStop(0,T.sky[0]);g.addColorStop(1,T.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,hz+2);
 const off=bgOff*W;ctx.fillStyle=T.mt;ctx.beginPath();ctx.moveTo(0,hz);
 for(let x=0;x<=W+24;x+=24)ctx.lineTo(x,hz-(50+34*Math.sin((x+off)*.004)+22*Math.sin((x+off)*.011+1))*H/700);
 ctx.lineTo(W+24,hz);ctx.fill();
 ctx.fillStyle=T.g[0];ctx.fillRect(0,hz,W,H-hz);
 const py=lerp(base.p1.w.y,base.p2.w.y,bp);
 let dx=-(base.curve*bp),x=0,maxy=H;
 for(const s of segs)s.cars.length=0;
 for(const c of cars)if(!c.p){const d=c.z-camPos;if(d>0&&d<DRAW*SEG)segAt(c.z).cars.push(c)}
 for(let n=0;n<DRAW;n++){
  const s=segs[(base.i+n)%segs.length],lp=s.i<base.i,cz=camPos-(lp?TL:0);
  proj(s.p1,player.x*RW-x,py+CAMH,cz);proj(s.p2,player.x*RW-x-dx,py+CAMH,cz);
  x+=dx;dx+=s.curve;s.clip=maxy;
  if(s.p1.c.z<=CAMD||s.p2.s.y>=s.p1.s.y||s.p2.s.y>=maxy)continue;
  drawSeg(s,n);maxy=s.p1.s.y;
 }
 for(let n=DRAW-1;n>=0;n--){
  const s=segs[(base.i+n)%segs.length],a=s.p1.s,b=s.p2.s;
  if(s.p1.c.z<=CAMD)continue;
  const fa=1-(1-Math.exp(-Math.pow(n/DRAW,2)*3.2))*.9,cl=a.y>s.clip;
  for(const q of s.spr){if(a.w<8)continue;ctx.globalAlpha=fa;if(cl){ctx.save();ctx.beginPath();ctx.rect(0,0,W,s.clip);ctx.clip()}
   deco(q,a.x+a.w*q.o,a.y,a.w);if(cl)ctx.restore();ctx.globalAlpha=1}
  for(const c of s.cars){const p=(c.z%SEG)/SEG,u=lerp(a.w,b.w,p),cx=lerp(a.x,b.x,p)+u*c.x,cy=lerp(a.y,b.y,p);if(u<5)continue;
   ctx.globalAlpha=fa;if(cl){ctx.save();ctx.beginPath();ctx.rect(0,0,W,s.clip);ctx.clip()}
   car(cx,cy,u*.3,c.col,c.sp<MAXS*.5&&n<30,c.name,false);if(cl)ctx.restore();ctx.globalAlpha=1}
 }
 // player
 const pS=segAt(player.z),pp=(player.z%SEG)/SEG,sc=CAMD/PZ,u=sc*RW*W/2;
 const py2=H/2-sc*lerp(pS.p1.c.y,pS.p2.c.y,pp)*H/2;
 if(player.boost){ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<16;i++){const a=Math.random()*6.283,r1=Math.min(W,H)*(.35+Math.random()*.2);ctx.moveTo(W/2+Math.cos(a)*r1,H*.55+Math.sin(a)*r1*.7);ctx.lineTo(W/2+Math.cos(a)*r1*1.5,H*.55+Math.sin(a)*r1*1.5*.7)}ctx.stroke()}
 const bump=state=='race'?(Math.random()-.5)*2*sp*(player.off?7:1.2)*H/700:0;
 ctx.save();ctx.translate(W/2,py2+bump);ctx.rotate((K.r-K.l)*sp*.05);
 car(0,0,u*.3,player.col,K.b&&state=='race',null,player.boost);ctx.restore();ctx.restore();
}

// ---------- HUD ----------
let lbT=0;
function hud(){
 const r=ranked(),me=r.indexOf(player);
 $('pos').textContent=me+1;$('lap').textContent=Math.min(LAPS,Math.floor(player.z/TL)+1);
 $('time').textContent=fmt(player.fin||Math.max(0,raceT));$('kmh').textContent=Math.round(player.sp/MAXS*250);$('nit').style.width=nitro+'%';
 if(++fr%6==0){const row=(c,i)=>\`<li class="\${c.p?'me':''}"><b>\${i+1}</b><span>\${c.name}</span><em>\${i&&!r[0].fin?'+'+Math.round((r[0].z-c.z)/100)+'m':''}</em></li>\`;
  let h=r.slice(0,5).map(row).join('');if(me>4)h+='<li><b></b><span>…</span></li>'+row(player,me);$('lb').innerHTML=h}
 mm.clearRect(0,0,280,280);mm.lineWidth=7;mm.lineJoin='round';mm.strokeStyle='#ffffff55';mm.beginPath();
 for(let i=0;i<pts.length;i+=3)i?mm.lineTo(pts[i][0],pts[i][1]):mm.moveTo(pts[i][0],pts[i][1]);mm.closePath();mm.stroke();
 for(const c of cars){const p=pts[Math.floor((((c.z%TL)+TL)%TL)/SEG)];mm.fillStyle=c.p?'#ffb020':c.col;mm.beginPath();mm.arc(p[0],p[1],c.p?11:7,0,7);mm.fill();if(c.p){mm.strokeStyle='#fff';mm.lineWidth=3;mm.stroke()}}
}
function showRes(){
 state='over';$('cd').textContent='';const r=ranked(),me=r.indexOf(player)+1;
 $('rt').textContent=me==1?'🏆 Vô địch!':me<=3?'🏁 Hạng '+me+' — lên bục!':'🏁 Hạng '+me+'/'+r.length;
 $('rs').textContent=me==1?'Bạn thắng '+(r.length-1)+' đối thủ.':'Tập thở đều ở các cua gắt rồi đua lại nhé.';
 $('rows').innerHTML=r.map((c,i)=>\`<div class="\${c.p?'me':''}"><b>\${i+1}</b><span>\${c.name}</span><em>\${c.fin?fmt(c.fin):'đang đua'}</em></div>\`).join('');
 $('res').classList.remove('hide');
}

// ---------- LOOP / INPUT ----------
function resize(){const d=Math.min(devicePixelRatio||1,1.5);W=cv.width=Math.round(innerWidth*d);H=cv.height=Math.round(innerHeight*d)}
addEventListener('resize',resize);resize();
let last=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(state=='menu'){for(const c of cars)c.z+=2600*dt;player.sp=MAXS*.3;player.x=0}
 else if(state!='over')update(dt);
 render();if(state!='menu')hud()}
const km={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'g',KeyW:'g',ArrowDown:'b',KeyS:'b',ShiftLeft:'n',ShiftRight:'n',Space:'n'};
addEventListener('keydown',e=>{if(km[e.code]){K[km[e.code]]=1;e.preventDefault()}});
addEventListener('keyup',e=>{if(km[e.code]){K[km[e.code]]=0;e.preventDefault()}});
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;
 b.addEventListener('pointerdown',e=>{e.preventDefault();K[k]=1});
 for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>K[k]=0)});
$('sw').innerHTML=SW.map((c,i)=>\`<button style="background:\${c}" class="\${i?'':'on'}" aria-label="Màu xe \${i+1}"></button>\`).join('');
document.querySelectorAll('#sw button').forEach((b,i)=>b.onclick=()=>{playerCol=SW[i];document.querySelectorAll('#sw button').forEach(x=>x.classList.remove('on'));b.classList.add('on');if(player)player.col=playerCol});
$('start').onclick=()=>{setup();$('menu').classList.add('hide');document.body.classList.add('play');state='count';cd=4;$('cd').textContent='3'};
$('again').onclick=()=>{$('res').classList.add('hide');document.body.classList.remove('play');$('menu').classList.remove('hide');setup();state='menu'};
setup();requestAnimationFrame(loop);
<\/script>
</body>
</html>
`;export{e as default};
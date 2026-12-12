var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>⛵ Đua Thuyền Giấy</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#bfe8ff,#7ecbf2 45%,#2e8fd6);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#hud{display:flex;align-items:center;gap:8px;padding:6px 8px 6px 60px;background:#1d2e4a;border-bottom:4px solid #f4b942;box-shadow:0 5px 14px rgba(22,35,58,.35);z-index:5}
#hud h1{font-family:"Baloo 2","Fredoka","Segoe UI",system-ui,sans-serif;font-size:18px;font-weight:800;flex:1;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st{background:#fffbf2;border:2.5px solid #1d2e4a;border-radius:999px;padding:2px 12px;font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:15px;color:#1d2e4a;box-shadow:2px 2px 0 #1d2e4a;white-space:nowrap}
#stage{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;align-items:center;padding:10px;overflow:hidden}
.btn{border:3px solid #1d2e4a;font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:18px;color:#1d2e4a;padding:9px 24px;border-radius:14px;background:#f4b942;box-shadow:3px 3px 0 #1d2e4a;cursor:pointer;touch-action:manipulation}
.btn:active{transform:translate(3px,3px);box-shadow:0 0 0 #1d2e4a}
.btn.alt{background:#fffbf2}
#over{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(22,35,58,.55);padding:12px}
#over.h{display:none}
.panel{background:#fffbf2;color:#1d2e4a;border:3px solid #1d2e4a;border-radius:22px;padding:18px 24px;text-align:center;max-width:420px;width:100%;box-shadow:4px 4px 0 #1d2e4a;animation:pop .35s cubic-bezier(.2,1.4,.4,1)}
@keyframes pop{from{transform:scale(.7);opacity:0}}
.panel h2{font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-size:30px;line-height:1.1;color:#e4572e}
.panel p{font-size:16px;font-weight:600;margin:10px 0 16px;line-height:1.45}
#homeBackBtn{position:fixed;z-index:2147483000;top:calc(env(safe-area-inset-top,0px) + 10px);left:calc(env(safe-area-inset-left,0px) + 10px);width:42px;height:42px;border-radius:14px;display:grid;place-items:center;cursor:pointer;font-size:20px;font-weight:800;line-height:1;color:#1d2e4a;background:#fffbf2;border:3px solid #1d2e4a;box-shadow:0 4px 0 #1d2e4a,0 8px 14px rgba(0,0,0,.22)}
#homeBackBtn:active{transform:translateY(3px);box-shadow:0 1px 0 #1d2e4a}
.msg{min-height:30px;font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:19px;text-align:center;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35);padding:2px 6px}
.msg.dark{color:#1d2e4a;text-shadow:none}
.choice{border:3px solid #1d2e4a;border-radius:16px;background:#fffbf2;box-shadow:3px 3px 0 #1d2e4a;font-family:inherit;font-weight:800;color:#1d2e4a;cursor:pointer;touch-action:manipulation}
.choice:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #1d2e4a}
.choice.good{background:#b7f0c9!important}.choice.bad{background:#ffc9c2!important;animation:shake .3s}
@keyframes shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
canvas{display:block;touch-action:none;border-radius:16px;max-width:100%}
@media (max-width:420px){#hud h1{font-size:15px}.st{font-size:13px;padding:2px 8px}}

#river{flex:1;min-height:0;width:100%;max-width:560px;display:flex;flex-direction:column;justify-content:space-evenly;gap:8px}
.lane{position:relative;height:74px;background:rgba(255,255,255,.35);border:3px solid #1d2e4a;border-radius:16px;overflow:hidden}
.lane .finish{position:absolute;right:6px;top:0;bottom:0;width:14px;background:repeating-conic-gradient(#1d2e4a 0 25%,#fff 0 50%) 0 0/14px 14px;opacity:.8}
.boat{position:absolute;top:50%;transform:translate(-50%,-50%);font-size:46px;transition:none}
.lane .who{position:absolute;left:8px;top:4px;font-weight:800;font-size:13px;color:#1d2e4a;background:#fffbf2;border:2px solid #1d2e4a;border-radius:999px;padding:0 8px}
#ctrl{display:flex;gap:12px;width:100%;max-width:560px;padding-top:8px}
#ctrl button{flex:1;font-size:20px;padding:16px 6px}
#ctrl button.next{background:#ffe9a8;outline:4px solid #e4572e}
</style></head><body>
<div id="hud"><h1>Đua Thuyền Giấy</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">🏁 0%</div></div>
<div id="stage"><div class="msg" id="msg">Chèo luân phiên ◀ ▶ thật nhanh!</div>
<div id="river">
<div class="lane"><span class="who">Bạn ⛵</span><div class="finish"></div><span class="boat" id="b0">⛵</span></div>
<div class="lane"><span class="who">Tí 🛶</span><div class="finish"></div><span class="boat" id="b1">🛶</span></div>
<div class="lane"><span class="who">Tèo 🚣</span><div class="finish"></div><span class="boat" id="b2">🚣</span></div>
</div>
<div id="ctrl"><button class="btn alt" id="padL">◀ Chèo trái</button><button class="btn alt" id="padR">Chèo phải ▶</button></div></div>
<div id="over"><div class="panel"><h2 id="oT"></h2><p id="oP"></p><button class="btn" id="oB"></button></div></div>
<button id="homeBackBtn" type="button" aria-label="Về trang chủ">&#8592;</button>
<script>

const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let score=0,hi=0,t0=0,reported=false,playing=false,timers=[];
try{hi=+localStorage.getItem('edu-paper-boat-race-hi')||0}catch(e){}
function every(ms,fn){const id=setInterval(fn,ms);timers.push(id);return id}
function after(ms,fn){const id=setTimeout(fn,ms);timers.push(id);return id}
function clearTimers(){timers.forEach(id=>{clearInterval(id);clearTimeout(id)});timers=[]}
function setScore(v){score=Math.max(0,v);$('sc').textContent=score}
function addScore(v){setScore(score+v)}
function info(t){if($('inf').textContent!==t)$('inf').textContent=t}
let actx=null;
function tone(f,d){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.type='triangle';g.gain.value=.07;o.connect(g);g.connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+(d||.15));o.stop(actx.currentTime+(d||.15))}catch(e){}}
const sfxGood=()=>{tone(660);setTimeout(()=>tone(880),90)};
const sfxBad=()=>tone(180,.25);
function showOver(t,p,b){$('oT').textContent=t;$('oP').textContent=p;$('oB').textContent=b;$('over').classList.remove('h')}
function hideOver(){$('over').classList.add('h')}
function begin(){clearTimers();setScore(0);reported=false;t0=Date.now();playing=true;hideOver()}
function finishGame(t,p,correct,total){
  playing=false;clearTimers();
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-paper-boat-race-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


const DIST=160;
let pos=[0,0,0],vel=0,lastSide=null,raceT=0,aiBase=[0,6.2,6.9],finished=false;
function draw(){
  for(let i=0;i<3;i++)$('b'+i).style.left=(6+clamp(pos[i]/DIST,0,1)*86)+'%';
  info('🏁 '+Math.min(100,Math.floor(pos[0]/DIST*100))+'% · ⏱ '+raceT.toFixed(0)+'s');
}
function paddle(side){
  if(!playing)return;
  if(side!==lastSide){vel=Math.min(26,vel+5.2);tone(side==='L'?440:560,.08)}
  else{vel=Math.min(26,vel+1.2);tone(300,.08)}
  lastSide=side;
  $('padL').classList.toggle('next',side==='R');
  $('padR').classList.toggle('next',side==='L');
}
$('padL').addEventListener('pointerdown',e=>{e.preventDefault();paddle('L')});
$('padR').addEventListener('pointerdown',e=>{e.preventDefault();paddle('R')});
addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.key==='ArrowLeft'||e.key==='a')paddle('L');
  if(e.key==='ArrowRight'||e.key==='d')paddle('R');
});
function startGame(){
  begin();pos=[0,0,0];vel=0;lastSide=null;raceT=0;finished=false;
  aiBase=[0,R(5.6,6.6),R(6.2,7.3)];
  $('padL').classList.add('next');$('padR').classList.remove('next');
  $('msg').textContent='Chèo luân phiên ◀ ▶ thật nhanh!';
  draw();
  let last=performance.now();
  const iv=every(50,()=>{
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
    if(!playing)return;
    raceT+=dt;
    vel*=Math.pow(.32,dt);
    pos[0]+=vel*dt;
    pos[1]+=aiBase[1]*(1+.25*Math.sin(raceT*1.7))*dt;
    pos[2]+=aiBase[2]*(1+.25*Math.cos(raceT*1.3+2))*dt;
    draw();
    if(pos[0]>=DIST||(pos[1]>=DIST&&pos[2]>=DIST)||raceT>75){
      const place=1+(pos[1]>pos[0]?1:0)+(pos[2]>pos[0]?1:0);
      const bonus=place===1?150:place===2?80:30;
      setScore(Math.max(20,Math.round(320-raceT*4))+bonus);
      finishGame(place===1?'Vô địch! 🏆⛵':'Về hạng '+place+'! ⛵','Thời gian '+raceT.toFixed(1)+' giây.',4-place,3);
    }
  });
}
draw();

showOver('⛵ Đua Thuyền Giấy','Chèo luân phiên trái – phải thật nhanh (chạm 2 nút hoặc phím ← →) để thuyền giấy về đích trước bạn 🛶 và 🚣. Chèo cùng một bên hoài thuyền sẽ chậm đấy!','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
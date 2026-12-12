var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>🦋 Bắt Bướm Vườn Hoa</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#ffe3f1,#fff6d8 55%,#b8e986);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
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

#garden{flex:1;min-height:0;width:100%;max-width:560px;position:relative;border:3px solid #1d2e4a;border-radius:20px;overflow:hidden;
 background:radial-gradient(circle at 15% 85%,#ffb7d5 0 26px,transparent 27px),radial-gradient(circle at 85% 80%,#ffd93d 0 24px,transparent 25px),
 radial-gradient(circle at 60% 92%,#ff8fab 0 22px,transparent 23px),linear-gradient(#cdeffd 0 55%,#9ede7a 56%)}
.critter{position:absolute;font-size:42px;background:none;border:none;cursor:pointer;transform:translate(-50%,-50%);
 transition:left 1.15s linear,top 1.15s linear;padding:6px;touch-action:manipulation}
#net{position:absolute;font-size:44px;pointer-events:none;transform:translate(-50%,-50%);opacity:.85;z-index:3}
</style></head><body>
<div id="hud"><h1>Bắt Bướm Vườn Hoa</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">⏱ 45 · ❤️❤️❤️</div></div>
<div id="stage"><div class="msg dark" id="msg">Bắt bướm 🦋, tránh ong 🐝!</div><div id="garden"><div id="net">🥅</div></div></div>
<div id="over"><div class="panel"><h2 id="oT"></h2><p id="oP"></p><button class="btn" id="oB"></button></div></div>
<button id="homeBackBtn" type="button" aria-label="Về trang chủ">&#8592;</button>
<script>

const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let score=0,hi=0,t0=0,reported=false,playing=false,timers=[];
try{hi=+localStorage.getItem('edu-butterfly-net-hi')||0}catch(e){}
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
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-butterfly-net-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


let timeLeft=45,lives=3,caught=0,spawnAcc=0;
const garden=$('garden');
garden.addEventListener('pointermove',e=>{
  const r=garden.getBoundingClientRect(),net=$('net');
  net.style.left=(e.clientX-r.left)+'px';net.style.top=(e.clientY-r.top)+'px';
});
function spawn(){
  const bee=Math.random()<.24;
  const b=document.createElement('button');b.className='critter';b.textContent=bee?'🐝':'🦋';
  b.style.left=R(10,90)+'%';b.style.top=R(12,80)+'%';
  garden.appendChild(b);
  const move=()=>{b.style.left=R(8,92)+'%';b.style.top=R(10,82)+'%'};
  const iv=every(1150,move);requestAnimationFrame(move);
  const life=after(R(3800,5600),()=>{clearInterval(iv);b.remove()});
  b.onclick=()=>{
    if(!playing)return;
    clearInterval(iv);clearTimeout(life);b.remove();
    if(bee){lives--;addScore(-10);sfxBad();$('msg').textContent='Ái! Ong đốt rồi 🐝 Còn '+lives+' trái tim'}
    else{caught++;addScore(10);sfxGood();$('msg').textContent='Bắt được bướm! 🦋 Tổng '+caught+' con'}
    if(lives<=0)finishGame('Ong đốt nhiều quá! 🐝','Bạn bắt được '+caught+' con bướm.',caught,caught+3);
  };
}
function startGame(){
  begin();timeLeft=45;lives=3;caught=0;spawnAcc=0;
  garden.querySelectorAll('.critter').forEach(x=>x.remove());
  $('msg').textContent='Bắt bướm 🦋, tránh ong 🐝!';
  spawn();spawn();
  every(100,()=>{
    if(!playing)return;
    timeLeft-=.1;spawnAcc+=.1;
    const level=1+Math.floor((45-timeLeft)/15);
    if(spawnAcc>Math.max(.55,1.05-level*.16)){spawnAcc=0;spawn()}
    info('⏱ '+Math.max(0,Math.ceil(timeLeft))+' · '+'❤️'.repeat(Math.max(0,lives))+' · Màn '+level);
    if(timeLeft<=0)finishGame('Hết giờ! 🦋','Bạn bắt được '+caught+' con bướm xinh.',caught,caught+(3-lives));
  });
}

showOver('🦋 Bắt Bướm Vườn Hoa','Chạm vào bướm 🦋 để bắt (+10) trong vườn hoa. Đừng chạm ong 🐝, ong đốt mất 1 trái tim! Chơi trong 45 giây.','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
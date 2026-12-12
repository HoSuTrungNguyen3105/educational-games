var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>🎣 Câu Cá Số</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#c9f2ff,#8fdcf5 50%,#3aa7d6);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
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

#target{font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:24px;background:#fffbf2;border:3px solid #1d2e4a;
 border-radius:999px;padding:4px 22px;box-shadow:3px 3px 0 #1d2e4a}
#pond{flex:1;min-height:0;width:100%;max-width:540px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);
 gap:10px;padding:12px 2px}
.fish{position:relative;border:3px solid #1d2e4a;border-radius:20px;background:rgba(255,255,255,.45);box-shadow:3px 3px 0 #1d2e4a;
 font-size:52px;cursor:pointer;touch-action:manipulation;animation:swim 2.6s ease-in-out infinite alternate}
.fish .num{position:absolute;top:6px;right:8px;background:#f4b942;border:2.5px solid #1d2e4a;border-radius:999px;
 min-width:36px;height:36px;display:grid;place-items:center;font-size:20px;font-weight:800;color:#1d2e4a;font-family:"Baloo 2","Segoe UI",system-ui,sans-serif}
.fish.sel{background:#ffe9a8;outline:4px solid #e4572e}
.fish.good{background:#b7f0c9}.fish.bad{background:#ffc9c2;animation:shake .3s}
@keyframes swim{from{transform:translateX(-6px)}to{transform:translateX(6px)}}
</style></head><body>
<div id="hud"><h1>Câu Cá Số</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">Câu 1/10 · ⏱ 90</div></div>
<div id="stage"><div id="target">🎯 Mục tiêu: ?</div><div class="msg" id="msg">Chạm 2 con cá cộng lại bằng mục tiêu!</div><div id="pond"></div></div>
<div id="over"><div class="panel"><h2 id="oT"></h2><p id="oP"></p><button class="btn" id="oB"></button></div></div>
<button id="homeBackBtn" type="button" aria-label="Về trang chủ">&#8592;</button>
<script>

const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let score=0,hi=0,t0=0,reported=false,playing=false,timers=[];
try{hi=+localStorage.getItem('edu-number-fishing-hi')||0}catch(e){}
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
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-number-fishing-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


let round=1,target=10,sel=[],mistakes=0,timeLeft=90,lock=false;
function deal(){
  lock=false;sel=[];
  target=RI(7,12)+Math.min(8,round);
  const a=RI(1,target-1),b=target-a;
  const nums=[a,b];
  while(nums.length<6){const n=RI(1,Math.min(18,target+4));nums.push(n)}
  $('target').textContent='🎯 Mục tiêu: '+target+'  (? + ? = '+target+')';
  $('msg').textContent='Câu '+round+'/10: chọn 2 con cá cộng lại bằng '+target;
  const pond=$('pond');pond.innerHTML='';
  shuffle(nums).forEach(n=>{
    const f=document.createElement('button');f.className='fish';
    f.innerHTML='🐟<span class="num">'+n+'</span>';
    f.style.animationDelay=(Math.random()*1.4)+'s';
    f.onclick=()=>{
      if(!playing||lock)return;
      const idx=sel.indexOf(f);
      if(idx>=0){sel.splice(idx,1);f.classList.remove('sel');return}
      sel.push(f);f.classList.add('sel');tone(520);
      if(sel.length===2){
        const vals=sel.map(x=>+x.querySelector('.num').textContent);
        if(vals[0]+vals[1]===target){
          lock=true;sel.forEach(x=>x.classList.add('good'));sfxGood();addScore(30);
          $('msg').textContent='Đúng! '+vals[0]+' + '+vals[1]+' = '+target+' 🎣';
          if(round>=10){addScore(Math.max(0,Math.ceil(timeLeft)));after(800,()=>finishGame('Câu cá siêu giỏi! 🎣','Bạn giải đúng cả 10 câu cộng.',10,10+mistakes))}
          else{round++;after(900,deal)}
        }else{
          mistakes++;sfxBad();addScore(-5);
          sel.forEach(x=>x.classList.add('bad'));
          $('msg').textContent=vals[0]+' + '+vals[1]+' = '+(vals[0]+vals[1])+', chưa bằng '+target+' đâu!';
          const bad=sel.slice();sel=[];
          setTimeout(()=>bad.forEach(x=>x.classList.remove('bad','sel')),450);
        }
      }};
    pond.appendChild(f);
  });
  info('Câu '+round+'/10 · ⏱ '+Math.max(0,Math.ceil(timeLeft)));
}
function startGame(){
  begin();round=1;mistakes=0;timeLeft=90;deal();
  every(250,()=>{
    if(!playing)return;
    timeLeft-=.25;
    info('Câu '+round+'/10 · ⏱ '+Math.max(0,Math.ceil(timeLeft)));
    if(timeLeft<=0)finishGame('Hết giờ câu cá! 🎣','Bạn qua được '+(round-1)+' câu.',round-1,round-1+mistakes);
  });
}

showOver('🎣 Câu Cá Số','Mỗi câu, chạm 2 con cá có số cộng lại bằng số mục tiêu. Ví dụ mục tiêu 10 thì câu cá 4 và cá 6. Đúng 10 câu là thắng!','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
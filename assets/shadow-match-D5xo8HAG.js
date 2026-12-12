var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>👥 Ghép Bóng</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#fdf3d8,#fde8c9 60%,#d9f2d0);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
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

#board{flex:1;min-height:0;width:100%;max-width:520px;display:grid;grid-template-columns:1fr 1fr;gap:10px}
.col{display:grid;grid-template-rows:repeat(6,1fr);gap:8px;min-height:0}
.cell{font-size:clamp(30px,7vh,46px);display:grid;place-items:center;padding:2px}
.cell.sel{background:#ffe9a8;outline:4px solid #f4b942}
.cell.done{opacity:.35;background:#b7f0c9}
.shadow{filter:brightness(0);opacity:.55}
.cell.done .shadow{filter:none;opacity:1}
</style></head><body>
<div id="hud"><h1>Ghép Bóng</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">Màn 1/3</div></div>
<div id="stage"><div class="msg dark" id="msg">Chạm con vật rồi chạm cái bóng của nó 👇</div><div id="board"><div class="col" id="left"></div><div class="col" id="right"></div></div></div>
<div id="over"><div class="panel"><h2 id="oT"></h2><p id="oP"></p><button class="btn" id="oB"></button></div></div>
<button id="homeBackBtn" type="button" aria-label="Về trang chủ">&#8592;</button>
<script>

const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let score=0,hi=0,t0=0,reported=false,playing=false,timers=[];
try{hi=+localStorage.getItem('edu-shadow-match-hi')||0}catch(e){}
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
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-shadow-match-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


const POOL=['🐶','🐱','🐰','🦊','🐼','🐸','🦁','🐷','🐵','🦉','🐢','🦋'];
let round=1,sel=null,matched=0,mistakes=0,totalMatched=0,elapsed=0;
function startGame(){begin();round=1;mistakes=0;totalMatched=0;elapsed=0;
  every(500,()=>{elapsed+=.5;info('Màn '+round+'/3 · ⏱ '+Math.floor(elapsed)+'s')});
  deal();
}
function deal(){
  sel=null;matched=0;
  const animals=shuffle(POOL).slice(0,6);
  const L=$('left'),Rr=$('right');L.innerHTML='';Rr.innerHTML='';
  animals.forEach(a=>{
    const b=document.createElement('button');b.className='choice cell';b.textContent=a;b.dataset.a=a;
    b.onclick=()=>{if(!playing||b.classList.contains('done'))return;
      L.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=a;tone(520)};
    L.appendChild(b);
  });
  shuffle(animals).forEach(a=>{
    const b=document.createElement('button');b.className='choice cell';b.dataset.a=a;
    b.innerHTML='<span class="shadow">'+a+'</span>';
    b.onclick=()=>{if(!playing||b.classList.contains('done'))return;
      if(!sel){$('msg').textContent='Chạm con vật trước đã nhé! 👈';return}
      if(sel===a){
        b.classList.add('done');
        L.querySelectorAll('.cell').forEach(x=>{if(x.dataset.a===a){x.classList.add('done');x.classList.remove('sel')}});
        sel=null;matched++;totalMatched++;addScore(20);sfxGood();
        $('msg').textContent='Đúng rồi! 🎉 Còn '+(6-matched)+' cặp nữa';
        if(matched===6){
          if(round>=3){addScore(Math.max(0,60-Math.floor(elapsed)));finishGame('Ghép bóng siêu giỏi! 👥','Bạn ghép đúng cả 18 cặp trong '+Math.floor(elapsed)+' giây.',18,18+mistakes)}
          else{round++;$('msg').textContent='Qua màn '+round+'! 🌟';after(800,deal)}
        }
      }else{
        mistakes++;addScore(-5);sfxBad();b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),350);
        $('msg').textContent='Chưa đúng, nhìn kỹ hình dáng nhé! 👀';
      }};
    Rr.appendChild(b);
  });
  info('Màn '+round+'/3 · ⏱ '+Math.floor(elapsed)+'s');
}

showOver('👥 Ghép Bóng','Chạm vào một con vật, rồi chạm vào cái bóng đúng của nó. Ghép hết 6 cặp để qua màn — có 3 màn đấy!','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
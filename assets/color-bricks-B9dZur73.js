var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>🧱 Xếp Gạch Màu</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#fff3d6,#ffe3c2 55%,#ffd9a8);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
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

#prompt{font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:21px;text-align:center}
#brick{width:118px;height:52px;border:3px solid #1d2e4a;border-radius:12px;box-shadow:3px 3px 0 #1d2e4a;margin:8px auto 4px;
 display:grid;place-items:center;font-size:26px;transition:background .15s}
#timebar{width:min(320px,86%);height:14px;border:3px solid #1d2e4a;border-radius:999px;background:#fffbf2;overflow:hidden;margin:4px auto}
#timefill{height:100%;background:#22b573;width:100%}
#bins{flex:1;min-height:0;width:100%;max-width:540px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;align-items:end;padding-top:6px}
.bin{display:flex;flex-direction:column;justify-content:flex-end;height:100%;border:3px solid #1d2e4a;border-radius:14px;background:rgba(255,255,255,.55);
 box-shadow:3px 3px 0 #1d2e4a;cursor:pointer;padding:5px;touch-action:manipulation;font-family:inherit}
.bin .stack{flex:1;display:flex;flex-direction:column-reverse;gap:3px;min-height:0;overflow:hidden}
.mini{height:15px;border:2px solid #1d2e4a;border-radius:5px;flex:none}
.bin .lab{font-weight:800;font-size:15px;text-align:center;padding-top:4px;color:#1d2e4a}
</style></head><body>
<div id="hud"><h1>Xếp Gạch Màu</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">❤️❤️❤️ · Màn 1</div></div>
<div id="stage"><div id="prompt">Gạch màu gì đây?</div>
<div id="brick">🧱</div>
<div id="timebar"><div id="timefill"></div></div>
<div class="msg dark" id="msg" style="min-height:26px">Chạm thùng đúng màu nhé!</div>
<div id="bins"></div></div>
<div id="over"><div class="panel"><h2 id="oT"></h2><p id="oP"></p><button class="btn" id="oB"></button></div></div>
<button id="homeBackBtn" type="button" aria-label="Về trang chủ">&#8592;</button>
<script>

const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let score=0,hi=0,t0=0,reported=false,playing=false,timers=[];
try{hi=+localStorage.getItem('edu-color-bricks-hi')||0}catch(e){}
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
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-color-bricks-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


const COLORS=[
 {name:'ĐỎ',c:'#e4572e'},{name:'VÀNG',c:'#f4b942'},{name:'XANH DƯƠNG',c:'#4b9dff'},{name:'XANH LÁ',c:'#22b573'}
];
let cur=0,hearts=3,streak=0,correct=0,attempts=0,timeLeft=4,timeMax=4,stacks=[0,0,0,0],lock=false;
const binsEl=$('bins');
COLORS.forEach((col,i)=>{
  const b=document.createElement('button');b.className='bin';
  b.innerHTML='<div class="stack" id="stack'+i+'"></div><div class="lab">'+(i+1)+'. '+col.name+'</div>';
  b.onclick=()=>choose(i);
  binsEl.appendChild(b);
});
function level(){return 1+Math.floor(correct/8)}
function render(){
  $('brick').style.background=COLORS[cur].c;
  $('prompt').textContent='Đặt gạch màu '+COLORS[cur].name+' vào thùng nào?';
  info('❤️'.repeat(Math.max(0,hearts))+' · Màn '+level()+' · 🔥'+streak);
  COLORS.forEach((col,i)=>{
    const st=$('stack'+i);st.innerHTML='';
    for(let k=0;k<stacks[i];k++){const m=document.createElement('div');m.className='mini';m.style.background=col.c;st.appendChild(m)}
  });
}
function nextBrick(){
  lock=false;cur=RI(0,3);
  timeMax=Math.max(1.8,4.2-level()*.45);timeLeft=timeMax;
  render();
}
function loseHeart(why){
  hearts--;streak=0;sfxBad();
  $('msg').textContent=why+' Còn '+hearts+' trái tim.';
  render();
  if(hearts<=0){finishGame('Tháp gạch dừng lại 🧱','Bạn xếp đúng '+correct+' viên gạch.',correct,attempts);return true}
  return false;
}
function choose(i){
  if(!playing||lock)return;
  attempts++;
  if(i===cur){
    lock=true;correct++;streak++;sfxGood();
    addScore(10+Math.min(20,streak*2));
    stacks[i]++;
    if(stacks[i]>=8){stacks[i]=0;addScore(50);$('msg').textContent='Thùng '+COLORS[i].name+' đầy 8 viên! +50 🎉'}
    else $('msg').textContent='Đúng màu '+COLORS[i].name+'! 🔥 Chuỗi '+streak;
    render();after(260,nextBrick);
  }else{
    if(!loseHeart('Sai màu rồi! Gạch này màu '+COLORS[cur].name+'.')){lock=true;after(500,nextBrick)}
  }
}
addEventListener('keydown',e=>{const n=+e.key;if(n>=1&&n<=4)choose(n-1)});
function startGame(){
  begin();hearts=3;streak=0;correct=0;attempts=0;stacks=[0,0,0,0];
  $('msg').textContent='Chạm thùng đúng màu nhé!';
  nextBrick();
  every(100,()=>{
    if(!playing||lock)return;
    timeLeft-=.1;
    $('timefill').style.width=clamp(timeLeft/timeMax*100,0,100)+'%';
    $('timefill').style.background=timeLeft<1?'#e4572e':'#22b573';
    if(timeLeft<=0){attempts++;if(!loseHeart('Chậm quá, gạch rơi mất rồi!')){lock=true;after(500,nextBrick)}}
  });
}
render();

showOver('🧱 Xếp Gạch Màu','Gạch màu rơi xuống, chạm thùng đúng màu của gạch (hoặc phím 1–4) để xếp tháp. Xếp đầy 8 viên một thùng được thưởng lớn. Sai hoặc chậm quá mất 1 trái tim!','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
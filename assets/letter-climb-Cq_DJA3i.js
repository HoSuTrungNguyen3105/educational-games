var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>🧗 Leo Núi Chữ</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#cdeffd,#fdf3d8 55%,#c9a86a);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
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

#mountain{flex:1;min-height:0;width:100%;max-width:520px;position:relative}
#peak{position:absolute;top:2px;left:50%;transform:translateX(-50%);font-size:44px}
#slope{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:0;height:0;
 border-left:min(200px,42vw) solid transparent;border-right:min(200px,42vw) solid transparent;border-bottom:min(46vh,340px) solid #8a9a5b}
#climber{position:absolute;font-size:40px;transform:translate(-50%,-50%);transition:left .5s,top .5s;z-index:2}
#wordBox{text-align:center}
#hint{font-size:44px}
#slots{font-family:"Baloo 2","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:38px;letter-spacing:8px}
#opts{display:flex;gap:10px;justify-content:center;padding:8px 0 2px;width:100%}
#opts button{width:76px;height:76px;font-size:34px;font-family:"Baloo 2","Segoe UI",system-ui,sans-serif}
</style></head><body>
<div id="hud"><h1>Leo Núi Chữ</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">Từ 1/6 · ❤️❤️❤️</div></div>
<div id="stage"><div id="mountain"><div id="slope"></div><div id="peak">🚩</div><div id="climber">🧗</div></div>
<div id="wordBox"><span id="hint">🐱</span> <span id="slots">_ _ _</span></div>
<div class="msg dark" id="msg" style="min-height:26px">Chữ tiếp theo là chữ gì?</div>
<div id="opts"></div></div>
<div id="over"><div class="panel"><h2 id="oT"></h2><p id="oP"></p><button class="btn" id="oB"></button></div></div>
<button id="homeBackBtn" type="button" aria-label="Về trang chủ">&#8592;</button>
<script>

const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let score=0,hi=0,t0=0,reported=false,playing=false,timers=[];
try{hi=+localStorage.getItem('edu-letter-climb-hi')||0}catch(e){}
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
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-letter-climb-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


const WORDS=[
 {w:'MEO',e:'🐱',vi:'mèo'},{w:'CHO',e:'🐶',vi:'chó'},{w:'HOA',e:'🌸',vi:'hoa'},
 {w:'SACH',e:'📚',vi:'sách'},{w:'BANH',e:'🍰',vi:'bánh'},{w:'TRUONG',e:'🏫',vi:'trường'}
];
let wi=0,pos=0,hearts=3,correctLetters=0,totalLetters=0,wordsDone=0,lock=false;
function progress(){
  const p=totalLetters?correctLetters/totalLetters:0;
  const c=$('climber');
  c.style.left=(50-p*0)+'%';
  c.style.top=(92-p*80)+'%';
  info('Từ '+(wi+1)+'/'+WORDS.length+' · '+'❤️'.repeat(Math.max(0,hearts)));
}
function ask(){
  lock=false;
  const item=WORDS[wi];
  $('hint').textContent=item.e;
  $('slots').textContent=item.w.split('').map((ch,i)=>i<pos?ch:'_').join(' ');
  $('msg').textContent='Viết tên "'+item.vi+'" — chữ tiếp theo là?';
  const need=item.w[pos];
  const opts=new Set([need]);
  while(opts.size<3){const ch=pick('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));if(ch!==need)opts.add(ch)}
  const box=$('opts');box.innerHTML='';
  shuffle([...opts]).forEach(ch=>{
    const b=document.createElement('button');b.className='choice';b.textContent=ch;
    b.onclick=()=>{
      if(!playing||lock)return;
      if(ch===need){
        lock=true;b.classList.add('good');sfxGood();addScore(20);
        pos++;correctLetters++;progress();
        $('slots').textContent=item.w.split('').map((c,i)=>i<pos?c:'_').join(' ');
        if(pos>=item.w.length){
          wordsDone++;addScore(30);
          $('msg').textContent='Đúng rồi: '+item.w+' = '+item.vi+' '+item.e+' 🎉';
          wi++;pos=0;
          if(wi>=WORDS.length){addScore(hearts*20);after(900,()=>finishGame('Lên tới đỉnh núi! 🚩🧗','Bạn viết đúng cả 6 từ.',wordsDone,WORDS.length))}
          else after(1100,ask);
        }else after(450,ask);
      }else{
        b.classList.add('bad');sfxBad();hearts--;progress();
        $('msg').textContent='Chưa đúng, chữ đó không nằm ở đây. Còn '+hearts+' trái tim.';
        if(hearts<=0)after(700,()=>finishGame('Mệt quá, nghỉ chút nhé 🧗','Bạn viết đúng '+wordsDone+' từ.',wordsDone,WORDS.length));
      }};
    box.appendChild(b);
  });
  progress();
}
function startGame(){
  begin();wi=0;pos=0;hearts=3;correctLetters=0;wordsDone=0;
  totalLetters=WORDS.reduce((s,x)=>s+x.w.length,0);
  ask();
}

showOver('🧗 Leo Núi Chữ','Ghép chữ cái để viết đúng tên con vật, đồ vật (viết không dấu, ví dụ MÈO viết là MEO). Chọn đúng chữ tiếp theo để leo lên đỉnh núi!','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
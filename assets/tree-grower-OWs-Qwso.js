var e=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>🌳 Trồng Cây Xanh</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{height:100%;overflow:hidden;font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;color:#1d2e4a}
body{display:flex;flex-direction:column;background:linear-gradient(#cdeffd,#eafbe7 55%,#8fd07a);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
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

#treeWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:100%}
#tree{line-height:1;transition:font-size .5s}
#ground{width:min(420px,90%);height:26px;background:#7a4a21;border:3px solid #1d2e4a;border-radius:50%;margin-top:-8px}
#q{width:100%;max-width:520px}
#opts{display:grid;gap:8px;width:100%;max-width:520px;padding:6px 0 2px}
#opts button{font-size:17px;padding:12px 10px}
.meters{display:flex;gap:8px;padding:4px}
.meter{background:#fffbf2;border:2.5px solid #1d2e4a;border-radius:999px;padding:2px 12px;font-weight:800;box-shadow:2px 2px 0 #1d2e4a}
</style></head><body>
<div id="hud"><h1>Trồng Cây Xanh</h1><div class="st">Điểm <b id="sc">0</b></div><div class="st" id="inf">🌱 Mầm non</div></div>
<div id="stage"><div class="meters"><span class="meter" id="mWater">💧 0</span><span class="meter" id="mSun">☀️ 0</span><span class="meter" id="mHeart">❤️❤️❤️</span></div>
<div id="treeWrap"><div id="tree">🌰</div><div id="ground"></div></div>
<div class="msg dark" id="q">Sẵn sàng trồng cây chưa?</div>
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
try{hi=+localStorage.getItem('edu-tree-grower-hi')||0}catch(e){}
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
  const nw=score>hi;if(nw){hi=score;try{localStorage.setItem('edu-tree-grower-hi',hi)}catch(e){}}
  if(!reported){reported=true;try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'game-over',data:{score:score,timeUsed:Math.round((Date.now()-t0)/1000),coinReward:Math.floor(score/20),correct:correct||0,totalQuestions:total||0}},'*')}catch(e){}}
  tone(784,.3);setTimeout(()=>tone(1046,.35),150);
  showOver(t,p+' Điểm: '+score+(nw?' · Kỷ lục mới! 🏆':' (kỷ lục '+hi+')'),'↺ Chơi lại');
}
$('oB').onclick=()=>startGame();
$('homeBackBtn').onclick=()=>{try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'quit',data:{}},'*');return}}catch(e){}location.href='/'};


const STAGES=[['🌰','Hạt giống',54],['🌱','Mầm non',64],['🌿','Cây non',84],['🪴','Cây nhỏ',104],['🌳','Cây xanh',128],['🌳','Cây lớn',150],['🌸','Cây ra hoa',150],['🍏','Cây đậu quả',150],['🍎','Cây táo sai quả',150]];
const QS=[
 {q:'Hạt giống cần gì đầu tiên để nảy mầm?',o:['Nước 💧','Kẹo 🍬','Đá 🪨'],a:0,f:'Hạt uống nước rồi mới nứt vỏ nảy mầm.'},
 {q:'Mặt trời giúp lá cây làm gì?',o:['Ngủ ngon 😴','Tạo thức ăn nuôi cây ☀️','Đổi màu đỏ 🔴'],a:1,f:'Lá dùng ánh nắng để tạo thức ăn — gọi là quang hợp.'},
 {q:'Rễ cây có nhiệm vụ gì?',o:['Hút nước dưới đất 💧','Bay lên trời 🕊️','Kêu chíp chíp 🐤'],a:0,f:'Rễ hút nước và giữ cây đứng vững.'},
 {q:'Lá cây thường có màu gì?',o:['Tím 💜','Xanh lá 💚','Đen 🖤'],a:1,f:'Chất diệp lục làm lá có màu xanh.'},
 {q:'Cây xanh nhả ra khí gì cho chúng ta thở?',o:['Khói 💨','Ô-xi 🫧','Hơi nước nóng ♨️'],a:1,f:'Cây nhả ô-xi, chúng ta hít ô-xi để thở.'},
 {q:'Ai giúp hoa thụ phấn để kết quả?',o:['Ong 🐝','Cá 🐟','Mèo 🐱'],a:0,f:'Ong mang phấn hoa đi khắp vườn.'},
 {q:'Trồng nhiều cây giúp ích gì?',o:['Không khí trong lành 🌤️','Đường ồn hơn 📢','Nhà tối hơn 🌑'],a:0,f:'Cây lọc không khí và cho bóng mát.'},
 {q:'Quả táo chín thường có màu gì?',o:['Xanh dương 🔵','Đỏ hoặc vàng 🍎','Tím đen 🟣'],a:1,f:'Táo chín đỏ au, ngọt và giòn.'}
];
let stage=0,hearts=3,water=0,sun=0,correct=0,lock=false;
function render(){
  const s=STAGES[Math.min(stage,STAGES.length-1)];
  $('tree').textContent=stage>=8?'🌳🍎':stage===7?'🌳🍏':s[0];
  $('tree').style.fontSize=s[2]+'px';
  $('mWater').textContent='💧 '+water;$('mSun').textContent='☀️ '+sun;
  $('mHeart').textContent='❤️'.repeat(Math.max(0,hearts))||'💔';
  info(s[0]+' '+s[1]);
}
function ask(){
  lock=false;
  const item=QS[stage],box=$('opts');box.innerHTML='';
  $('q').textContent='Câu '+(stage+1)+'/'+QS.length+': '+item.q;
  shuffle(item.o.map((t,i)=>({t,ok:i===item.a}))).forEach(o=>{
    const b=document.createElement('button');b.className='choice';b.textContent=o.t;
    b.onclick=()=>{
      if(!playing||lock)return;
      if(o.ok){
        lock=true;b.classList.add('good');sfxGood();correct++;addScore(30);
        water++;sun++;stage++;render();
        $('q').textContent='Đúng rồi! '+item.f;
        if(stage>=QS.length){addScore(hearts*20);after(900,()=>finishGame('Cây táo sai quả! 🍎🌳','Bạn chăm cây thật giỏi.',correct,QS.length))}
        else after(1100,ask);
      }else{
        b.classList.add('bad');sfxBad();hearts--;render();
        $('q').textContent='Chưa đúng, thử lại nhé! Còn '+hearts+' trái tim.';
        if(hearts<=0)after(700,()=>finishGame('Cây cần chăm thêm 🌧️','Đừng buồn, trồng lại nhé!',correct,QS.length));
      }};
    box.appendChild(b);
  });
}
function startGame(){begin();stage=0;hearts=3;water=0;sun=0;correct=0;render();ask()}
render();

showOver('🌳 Trồng Cây Xanh','Trả lời đúng câu hỏi về cây xanh để tưới nước 💧, đón nắng ☀️ và giúp cây lớn lên thành cây táo 🍎. Sai mất 1 trái tim!','▶ Bắt đầu');
<\/script></body></html>
`;export{e as default};
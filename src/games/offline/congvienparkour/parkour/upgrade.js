// NÂNG CẤP: âm thanh, bảng thử thách, kỷ lục. Nạp SAU game.js
(()=>{
const KEY='parkour-records';
let rec={};try{rec=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(rec))}catch(e){}};

/* ---- Âm thanh (tự tạo, không cần tệp nhạc) ---- */
let ac=null;
function beep(freqs,len=.09,type='triangle',vol=.08){
 if(rec.mute)return;
 try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();
  freqs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+i*len;
   o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,s);g.gain.exponentialRampToValueAtTime(.001,s+len);
   o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+len)})}catch(e){}}

/* ---- Bảng trong menu ---- */
const panel=document.createElement('div'),sound=document.createElement('button');
panel.style.cssText='width:min(420px,100%);font:13px/1.7 sans-serif;columns:2 170px';
const label=()=>sound.textContent='Âm thanh: '+(rec.mute?'Tắt':'Bật');
sound.onclick=()=>{rec.mute=!rec.mute;save();label();beep([660])};
label();$('msg').after(sound,panel);
function draw(){
 const line=t=>`<div>${t}</div>`;
 panel.innerHTML=quests.map(q=>line(`${q.done?'✅':'⬜'} ${q.n}`)).join('')
  +line(`<b>Kỷ lục điểm: ${rec.score||0}</b>`)
  +line(`<b>Tầng 10 (Thường): ${rec.easy?rec.easy+'s':'chưa có'}</b>`)
  +line(`<b>Tầng 20 (Khó): ${rec.hard?rec.hard+'s':'chưa có'}</b>`)}

/* ---- Gắn vào game ---- */
const snap=()=>({coin:coinN,star:got(),fall:falls,cp,quest:quests.filter(q=>q.done).length,item:items.filter(i=>i.wait>0).length});
const oldUpdate=update;
update=function(dt){
 const a=snap();oldUpdate(dt);const b=snap();
 if(b.fall>a.fall)beep([300,200,120],.12,'sawtooth',.06);
 else if(b.quest>a.quest)beep([523,659,784,1047],.1);
 else if(b.star>a.star)beep([784,988,1319]);
 else if(b.coin>a.coin)beep([988,1319],.06,'square',.04);
 else if(b.item>a.item)beep([440,660,880],.07);
 else if(b.cp!==a.cp)beep([523,784],.1);
};
const oldJump=jump;
jump=function(){const before=p.j,riding=zipZ;oldJump();if(run&&(p.j!==before||riding))beep([p.j>1?520:390],.08,'sine')};
const oldMenu=menu;
menu=function(msg,done){
 if(done){const k=hard?'hard':'easy',s=+time.toFixed(1);
  if(!rec[k]||s<rec[k]){rec[k]=s;msg+=' · KỶ LỤC MỚI!'}
  beep([523,659,784,1047,1319],.14)}
 rec.score=Math.max(rec.score||0,score());save();
 oldMenu(msg,done);draw()};
draw();
})();

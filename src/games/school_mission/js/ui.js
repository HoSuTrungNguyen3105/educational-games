// ===== UI: thông báo, popup +xu, cộng thưởng, tiến độ nhiệm vụ, hộp thoại =====
function toast(t){const e=$("toast");e.textContent=t;e.style.display="block";clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display="none",2200)}
function pop(s){ft.push({x:me.x,y:me.y-90,s,t:1.4})}
function gain(c,x){
    // Thú cưng cấp ≥10 có kỹ năng "Bạn đồng hành": +10% XP học tập
    let petBonus = 0;
    if (S.pet && S.pet.level >= 10) petBonus = Math.round(x * 0.1);
    S.coins += c; S.xp += x + petBonus;
    pop("+" + c + "🪙 +" + (x + petBonus) + "XP");
    // Học bài cũng giúp thú cưng nhận EXP
    if (typeof window.schoolPetGainExp === "function") window.schoolPetGainExp(Math.max(1, Math.round(x / 2)));
    const need = S.lv * 50;
    if (S.xp >= need) {
        S.xp -= need; S.lv++; S.gems += 2;
        toast("🎉 Lên cấp " + S.lv + "! " + (S.lv == 2 ? "Mở Vườn trường 🌸" : S.lv == 3 ? "Mở Sân thể thao 🏃" : "+2 💎"));
    }
    save();
}
function prog(k,n=1){const q=QU.find(x=>x.k==k);if(!q)return;S.q[k]=(S.q[k]||0)+n;if(S.q[k]>=q.n){S.q[k]=0;S.coins+=q.c;S.gems+=q.g;const pts=q.p||10;S.qp=(S.qp||0)+pts;S.qdone=S.qdone||{};S.qdone[k]=(S.qdone[k]||0)+1;realCoin(q.c,"quest:"+k);setTimeout(()=>toast("✅ Xong nhiệm vụ \""+q.t+"\"! +"+q.c+"🪙 +"+q.g+"💎 +"+pts+"⭐ điểm nhiệm vụ"),600)}save()}

/* ── CHỈ ĐƯỜNG (GIỜ HỌC + NHIỆM VỤ) ──────────────────────────────────
   Ưu tiên 1: đang giờ học/thi theo TKB → chỉ vào đúng lớp của tiết đó.
   Ưu tiên 2: nhiệm vụ đang làm = nhiệm vụ đầu tiên trong QU chưa xong hôm nay.
   questDest: đích cuối (phòng/khu vực) của nhiệm vụ.
   questWaypoint: điểm cần tới NGAY trong cảnh hiện tại (đích cuối nếu
   cùng cảnh, không thì cửa/cầu thang dẫn sang cảnh chứa đích) — hai hàm
   vẽ (render.js 2D, world3d.js 3D) dùng điểm này để vẽ vòng sáng +
   mũi tên nhún nhảy và mũi tên ở mép màn hình khi đích ngoài khung. */
function activeQuest(){return QU.find(q=>!(S.qdone&&S.qdone[q.k]))||null}
function questDest(q){
 if(!q)return null;
 const k=q.k;
 if(k=="math"||k=="eng"||k=="sci"||k=="van")return{sc:"hall",x:DX[k]+25,y:225,label:RM[k].n+" · Hành lang tầng 1"};
 if(k=="read")return{sc:"hall2",x:DX.lib+25,y:225,label:"Thư viện · Hành lang tầng 2"};
 if(k=="exam"){
  const p=(typeof findCurrentPeriod=="function"&&(findCurrentPeriod()||findNextPeriod()))||null;
  if(p&&RM[p.subject])return{sc:"hall",x:DX[p.subject]+25,y:225,label:RM[p.subject].n+" · Vào lớp làm bài"};
  return{sc:"hall",x:1700,y:225,label:"Một lớp học · Hành lang tầng 1"};
 }
 if(k=="flower")return{sc:"out",x:1020,y:1290,label:"Vườn trường"};
 if(k=="pet")return{sc:"out",x:2110,y:1290,label:"Vườn thú cưng"};
 return null; // chat: làm ở bất cứ đâu, không có đích cố định
}
function questWaypoint(){
 // ƯU TIÊN 1 — đang giờ học/thi theo thời khóa biểu: mũi tên chỉ vào đúng
 // lớp của tiết hiện tại để bé tự đi theo (game không tự dịch chuyển bé
 // vào lớp nữa). Vào đúng lớp rồi thì chỉ tới chỗ giáo viên; bé ngồi vào
 // bàn là PEND (world.js) tự bắt đầu bài học/thi.
 const cur=(typeof findCurrentPeriod=="function")?findCurrentPeriod():null;
 if(cur&&RM[cur.subject]&&DX[cur.subject]!=null){
  const cd=cur.subject=="lib"
   ?{sc:"hall2",x:DX.lib+25,y:225,label:RM.lib.n+" · Vào thư viện"}
   :{sc:"hall",x:DX[cur.subject]+25,y:225,label:RM[cur.subject].n+" · Vào lớp "+(cur.type=="exam"?"thi":"học")};
  if(sc=="room"){
   if(rk==cur.subject)return{x:500,y:235,label:"Tới chỗ "+(RM[rk].t||"giáo viên")+" để "+(cur.type=="exam"?"thi":"học")};
   return{x:500,y:572,label:"Ra hành lang"};
  }
  if(cd.sc==sc)return{x:cd.x,y:cd.y,label:cd.label};
  if(sc=="out")return{x:1600,y:505,label:"Vào cổng trường"};
  if(sc=="can")return{x:700,y:750,label:"Ra sân trường"};
  if(sc=="hall"&&cd.sc=="hall2")return{x:3235,y:300,label:"Lên cầu thang · Tầng 2"};
  if(sc=="hall2")return{x:3235,y:300,label:"Xuống cầu thang · Tầng 1"};
  return null;
 }
 // ƯU TIÊN 2 — nhiệm vụ ngày đang làm dở.
 const q=activeQuest();if(!q)return null;
 const d=questDest(q);if(!d)return null;
 if(sc=="room"){
  if(q.k==rk||(q.k=="read"&&rk=="lib")||q.k=="exam")return{x:500,y:235,label:rk=="lib"?"Chọn một cuốn sách để đọc":"Tới chỗ "+(RM[rk]?RM[rk].t:"giáo viên")+" để học"};
  return{x:500,y:572,label:"Ra hành lang"};
 }
 if(d.sc==sc)return{x:d.x,y:d.y,label:d.label};
 if(sc=="out")return{x:1600,y:505,label:"Vào cổng trường"};
 if(sc=="can")return{x:700,y:750,label:"Ra sân trường"};
 if(sc=="hall"&&d.sc=="hall2")return{x:3235,y:300,label:"Lên cầu thang · Tầng 2"};
 if(sc=="hall"&&d.sc=="out")return{x:35,y:300,label:"Ra sân trường"};
 if(sc=="hall2")return{x:3235,y:300,label:"Xuống cầu thang · Tầng 1"};
 return null;
}

/* ── Phần thưởng đổi ra coin THẬT trong ví của tài khoản ──
   Game không tự cộng coin thật (không có token trong iframe) mà bắn sự kiện
   cho trang cha: src/pages/SchoolMissionPage.jsx kiểm tra trần mỗi ngày rồi gọi
   /auth/me/wallet. Kết quả gửi ngược lại qua "school-coin-result" (js/sync.js). */
function realCoin(n,reason){
    n=Math.round(Number(n)||0);
    if(!(n>0)||window.parent===window)return;
    try{window.parent.postMessage({type:"school-coin",data:{amount:n,reason}}, "*")}catch(e){}
}

/* Chỉ điểm cao mới thưởng: đúng ≥80% của một lần học → 10🪙, đúng hết → 15🪙.
   Trả về dòng chữ để hiển thị trong bảng kết quả (rỗng khi chưa tới mốc). */
function scoreBonus(ok,total,tag){
    if(!(total>0))return "";
    if(ok>=total)return realCoin(15,"perfect:"+tag),"+15 🪙 ví thật — đúng hết câu!";
    if(ok>=Math.ceil(total*0.8))return realCoin(10,"highscore:"+tag),"+10 🪙 ví thật — làm bài tốt!";
    return "";
}
function modal(h){$("box").innerHTML=h;$("modal").style.display="flex";open_=true}
function close_(){$("modal").style.display="none";open_=false}

const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/BoyCharacter3D-Nwmw2Fn-.js","assets/rolldown-runtime-C0FnF6B9.js","assets/jsx-runtime-CKeovgl0.js"])))=>i.map(i=>d[i]);
import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{t as r}from"./x-dEZ5UxGI.js";import{t as i}from"./createLucideIcon-DMZCQHJW.js";import{t as a}from"./arrow-left-DwsZL7rA.js";import{t as o}from"./ban-DDLKAR4U.js";import{t as s}from"./dices-CRb824XT.js";import{t as c}from"./rotate-ccw-FH5M-rG9.js";import{t as l}from"./save-BhPneH_G.js";import{t as u}from"./preload-helper-C7XEsXvV.js";import{a as d,d as f,i as p,l as m,n as h,r as g,s as _}from"./dressUpAvatar-Cu2r5dBF.js";import{Ir as v,Lr as y,Or as b,Pr as x,b as S,x as C,y as w}from"./index-CCbEP-d5.js";var T=i(`arrow-big-up`,[[`path`,{d:`M9 19a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-6a1 1 0 0 1 1-1h3.293a.707.707 0 0 0 .5-1.207l-7.086-7.086a1 1 0 0 0-1.414 0l-7.086 7.086a.707.707 0 0 0 .5 1.207H8a1 1 0 0 1 1 1z`,key:`106j91`}]]),E=i(`footprints`,[[`path`,{d:`M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z`,key:`1dudjm`}],[`path`,{d:`M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z`,key:`l2t8xc`}],[`path`,{d:`M16 17h4`,key:`1dejxt`}],[`path`,{d:`M4 13h4`,key:`1bwh8b`}]]),D=i(`rotate-3d`,[[`path`,{d:`m15.194 13.707 3.814 1.86-1.86 3.814`,key:`16shm9`}],[`path`,{d:`M16.47214 7.52786 A 5 10 0 1 0 13 21.79796`,key:`1245p8`}],[`path`,{d:`M21.79796 11 A 10 5 0 1 0 19 15.57071`,key:`1i40ks`}]]),O=e(t(),1),k=n(),A=[`https://raw.githubusercontent.com/HoSuTrungNguyen3105/educational-games/main/body`,`https://cdn.jsdelivr.net/gh/HoSuTrungNguyen3105/educational-games@main/body`];function j(e){return String(e||`body_01`).replace(/_01$/,``).replace(/_/g,`-`)}function M(e){return A.map(t=>`${t}/${e}.glb`)}var N=S.map(e=>({bodyId:e.id,name:e.name,thumb:e.fallbackImg,slug:j(e.id)})),P=26,F=560,I=700,L=620;function R({children:e,bounds:t,jumpSignal:n=0,className:r=``,controlsLabel:i=`Điều khiển nhân vật`}){let o=(0,O.useRef)(null),[s,c]=(0,O.useState)(90),l=t??s,[u,d]=(0,O.useState)(0),[f,p]=(0,O.useState)(1),[m,h]=(0,O.useState)(`idle`),[g,_]=(0,O.useState)(!1),v=(0,O.useRef)(null),y=(0,O.useRef)(1),b=(0,O.useRef)(0),S=(0,O.useRef)(1),C=(0,O.useRef)(!1),w=(0,O.useRef)(n);(0,O.useEffect)(()=>{if(t!=null)return;let e=o.current;if(!e||typeof ResizeObserver>`u`)return;let n=()=>{let t=e.clientWidth||0;c(Math.max(30,Math.floor(t/2-90)))};n();let r=new ResizeObserver(n);return r.observe(e),()=>r.disconnect()},[t]);let D=(0,O.useCallback)(e=>Math.max(-l,Math.min(l,e)),[l]),A=(0,O.useCallback)((e,t)=>{h(e),v.current&&window.clearTimeout(v.current),v.current=window.setTimeout(()=>h(C.current?`walk`:`idle`),t)},[]),j=(0,O.useCallback)(e=>{let t=D(e);return b.current=t,d(t),t},[D]),M=(0,O.useCallback)(e=>{_(!1),S.current!==e&&(S.current=e,p(e)),j(b.current+e*P),A(`walk`,F)},[j,A]),N=(0,O.useCallback)(()=>{A(`jump`,I)},[A]);(0,O.useEffect)(()=>{n!==w.current&&(w.current=n,N())},[n,N]),(0,O.useEffect)(()=>{if(C.current=g,!g)return;let e=window.setInterval(()=>{let e=y.current,t=b.current+e*P;(t>l||t<-l)&&(e=-e,y.current=e),S.current!==e&&(S.current=e,p(e)),j(b.current+e*P),h(`walk`)},L);return()=>window.clearInterval(e)},[g,l,j]),(0,O.useEffect)(()=>()=>{v.current&&window.clearTimeout(v.current)},[]);let R=e=>{e.key===`ArrowLeft`?(e.preventDefault(),M(-1)):e.key===`ArrowRight`?(e.preventDefault(),M(1)):(e.key===` `||e.key===`Spacebar`)&&(e.preventDefault(),N())},z=e=>e.stopPropagation();return(0,k.jsxs)(`div`,{ref:o,className:`mav relative outline-none ${r}`,tabIndex:0,role:`application`,"aria-label":`${i}. Dùng phím mũi tên trái phải để đi, phím cách để nhảy.`,onKeyDown:R,"data-motion":m,"data-pos-x":u,"data-facing":f,children:[(0,k.jsx)(`div`,{className:`mav__figure will-change-transform`,style:{transform:`translateX(${u}px) scaleX(${f})`,transition:`transform 240ms ease`},children:(0,k.jsx)(`div`,{className:`av-state-${m}`,children:e})}),(0,k.jsx)(`div`,{className:`mav__shadow pointer-events-none`,"aria-hidden":`true`,style:{transform:`translateX(calc(-50% + ${u}px)) scale(${m===`jump`?.58:1})`,opacity:m===`jump`?.45:1}}),(0,k.jsxs)(`div`,{className:`mav__controls`,onPointerDown:z,onClick:z,children:[(0,k.jsxs)(`button`,{type:`button`,className:`mav__btn`,onClick:()=>M(-1),"aria-label":`Đi sang trái`,children:[(0,k.jsx)(a,{size:15}),(0,k.jsx)(`span`,{children:`Trái`})]}),(0,k.jsxs)(`button`,{type:`button`,className:`mav__btn`,onClick:()=>M(1),"aria-label":`Đi sang phải`,children:[(0,k.jsx)(x,{size:15}),(0,k.jsx)(`span`,{children:`Phải`})]}),(0,k.jsxs)(`button`,{type:`button`,className:`mav__btn`,onClick:N,"aria-label":`Nhảy lên`,children:[(0,k.jsx)(T,{size:15}),(0,k.jsx)(`span`,{children:`Nhảy`})]}),(0,k.jsxs)(`button`,{type:`button`,className:`mav__btn${g?` mav__btn--on`:``}`,onClick:()=>_(e=>!e),"aria-pressed":g,"aria-label":`Tự đi dạo`,children:[(0,k.jsx)(E,{size:15}),(0,k.jsx)(`span`,{children:g?`Dừng dạo`:`Tự đi dạo`})]})]}),(0,k.jsx)(`style`,{children:`
        .mav__shadow {
          position: absolute;
          left: 50%;
          bottom: 34px;
          width: 46%;
          max-width: 190px;
          height: 16px;
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(30, 20, 10, 0.28), rgba(30, 20, 10, 0) 70%);
          transition: transform 240ms ease, opacity 200ms ease;
          z-index: 0;
        }
        /* Chuỗi chiều cao PHẢI liền mạch từ .mav xuống nhân vật:
         * CharacterStage (.character-stage) dùng height:100% và mọi con
         * của nó đều position:absolute — thiếu height ở .mav__figure /
         * lớp .av-state-* là sân khấu sập về 0px, nhân vật biến mất dù
         * nút điều khiển (absolute) vẫn hiện. Trang chủ không dính vì
         * .gq-hero__char có height cố định và CharacterStage là con trực
         * tiếp, không qua hai lớp bọc này. */
        .mav { height: 100%; }
        .mav__figure { position: relative; z-index: 1; height: 100%; }
        .mav__figure > div { height: 100%; }
        .mav__controls {
          position: absolute;
          right: 6px;
          bottom: 6px;
          z-index: 5;
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 4px;
          max-width: 78%;
        }
        .mav__btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 8px;
          border-radius: 999px;
          border: 1px solid rgba(60, 42, 20, 0.18);
          background: rgba(255, 255, 255, 0.88);
          color: #4a3826;
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(60, 42, 20, 0.15);
          transition: transform 120ms ease, background 120ms ease;
        }
        .mav__btn:hover { transform: translateY(-1px); background: #ffffff; }
        .mav__btn--on { background: #ffe1ee; border-color: #f07ca8; color: #a1134f; }
        .mav:focus-visible { box-shadow: inset 0 0 0 2px rgba(240, 124, 168, 0.55); border-radius: 18px; }
      `})]})}var z=.22,B=.62,V=560,H=700,U=620;function ee({Bean:e,slug:t,rotY:n=0,jumpSignal:r=0,onError:i,controlsLabel:o=`Điều khiển nhân vật 3D`}){let[s,c]=(0,O.useState)(0),[l,u]=(0,O.useState)(0),[d,f]=(0,O.useState)(`idle`),[p,m]=(0,O.useState)(!1),h=(0,O.useRef)(null),g=(0,O.useRef)(1),_=(0,O.useRef)(0),v=(0,O.useRef)(!1),y=(0,O.useRef)(r),b=(0,O.useCallback)(e=>Math.max(-.62,Math.min(B,e)),[]),S=(0,O.useCallback)((e,t)=>{f(e),h.current&&window.clearTimeout(h.current),h.current=window.setTimeout(()=>f(v.current?`walk`:`idle`),t)},[]),C=(0,O.useCallback)(e=>{let t=b(e);return _.current=t,c(t),t},[b]),w=(0,O.useCallback)(e=>{m(!1),u(e),C(_.current+e*z),S(`walk`,V)},[C,S]),D=(0,O.useCallback)(()=>{S(`jump`,H)},[S]);(0,O.useEffect)(()=>{r!==y.current&&(y.current=r,D())},[r,D]),(0,O.useEffect)(()=>{if(v.current=p,!p)return;let e=window.setInterval(()=>{let e=g.current,t=_.current+e*z;(t>B||t<-.62)&&(e=-e,g.current=e),u(e),C(_.current+e*z),f(`walk`)},U);return()=>window.clearInterval(e)},[p,C]),(0,O.useEffect)(()=>()=>{h.current&&window.clearTimeout(h.current)},[]);let A=e=>{e.key===`ArrowLeft`?(e.preventDefault(),w(-1)):e.key===`ArrowRight`?(e.preventDefault(),w(1)):(e.key===` `||e.key===`Spacebar`)&&(e.preventDefault(),D())},j=e=>e.stopPropagation();return(0,k.jsxs)(`div`,{className:`mb3 relative outline-none h-full w-full`,tabIndex:0,role:`application`,"aria-label":`${o}. Dùng phím mũi tên trái phải để đi, phím cách để nhảy.`,onKeyDown:A,"data-motion":d,children:[(0,k.jsx)(O.Suspense,{fallback:(0,k.jsx)(`div`,{className:`flex h-full w-full items-center justify-center px-2 text-center text-[13px] font-bold text-ink/50`,children:`Đang tải nhân vật 3D…`}),children:(0,k.jsx)(e,{slug:t,rotY:n,posX:s,faceDir:l,motion:d,onError:i})}),(0,k.jsxs)(`div`,{className:`mb3__controls`,onPointerDown:j,onClick:j,children:[(0,k.jsxs)(`button`,{type:`button`,className:`mb3__btn`,onClick:()=>w(-1),"aria-label":`Đi sang trái`,children:[(0,k.jsx)(a,{size:15}),(0,k.jsx)(`span`,{children:`Trái`})]}),(0,k.jsxs)(`button`,{type:`button`,className:`mb3__btn`,onClick:()=>w(1),"aria-label":`Đi sang phải`,children:[(0,k.jsx)(x,{size:15}),(0,k.jsx)(`span`,{children:`Phải`})]}),(0,k.jsxs)(`button`,{type:`button`,className:`mb3__btn`,onClick:D,"aria-label":`Nhảy lên`,children:[(0,k.jsx)(T,{size:15}),(0,k.jsx)(`span`,{children:`Nhảy`})]}),(0,k.jsxs)(`button`,{type:`button`,className:`mb3__btn${p?` mb3__btn--on`:``}`,onClick:()=>m(e=>!e),"aria-pressed":p,"aria-label":`Tự đi dạo`,children:[(0,k.jsx)(E,{size:15}),(0,k.jsx)(`span`,{children:p?`Dừng dạo`:`Tự đi dạo`})]})]}),(0,k.jsx)(`style`,{children:`
        .mb3__controls {
          position: absolute;
          right: 6px;
          bottom: 58px;
          z-index: 5;
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 4px;
          max-width: 78%;
        }
        .mb3__btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 8px;
          border-radius: 999px;
          border: 1px solid rgba(60, 42, 20, 0.18);
          background: rgba(255, 255, 255, 0.88);
          color: #4a3826;
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(60, 42, 20, 0.15);
          transition: transform 120ms ease, background 120ms ease;
        }
        .mb3__btn:hover { transform: translateY(-1px); background: #ffffff; }
        .mb3__btn--on { background: #ffe1ee; border-color: #f07ca8; color: #a1134f; }
        .mb3:focus-visible { box-shadow: inset 0 0 0 2px rgba(240, 124, 168, 0.55); border-radius: 18px; }
      `})]})}var te=(0,O.lazy)(()=>u(()=>import(`./BoyCharacter3D-Nwmw2Fn-.js`),__vite__mapDeps([0,1,2]))),ne={avatar:{title:`Tùy chỉnh Avatar`,defaultState:()=>d(),sanitize:e=>f(`avatar`,e),tabs:e=>g().kidTabs(e),cfg:(e,t)=>g().kidTabCfg(e,t)},pet:{title:`Tùy chỉnh Thú cưng`,defaultState:()=>g().pet.defaults,sanitize:e=>f(`pet`,e),tabs:()=>[{k:`animal`,l:`Loài`},...g().pet.tabs],cfg:e=>{if(e===`animal`){let e=g();return{kind:`svg`,ids:Object.keys(e.pet.animals),vb:`0 0 200 200`,nullable:!1,pv:t=>e.pet.preview({animal:t})}}let t=g().pet.opts[e];return{kind:t.colors?`dot`:`svg`,ids:t.ids,vb:t.vb,nullable:!0,dot:e=>e===`stripe`?`linear-gradient(#5aa9e6 50%,#fff 50%)`:t.map[e],pv:e=>t.map[e]||``}}}},re={avatar:[`body`,`skin`,`face`,`hair`,`hairColor`],pet:[`animal`]},ie=e=>e[Math.floor(Math.random()*e.length)];function W({kind:e=`avatar`,initial:t,onClose:n,onSave:i}){let a=ne[e],[u,d]=(0,O.useState)(()=>a.sanitize(t)||a.defaultState()),[f,x]=(0,O.useState)(()=>a.tabs(a.sanitize(t)||a.defaultState())[0]?.k),[S,T]=(0,O.useState)(!1),[E,A]=(0,O.useState)(null),[M,P]=(0,O.useState)(`wave`),[F,I]=(0,O.useState)(`2d`),[L,z]=(0,O.useState)(0),[B,V]=(0,O.useState)(0),[H,U]=(0,O.useState)(0),[W,G]=(0,O.useState)(0),K=(0,O.useRef)(null);(0,O.useEffect)(()=>{if(e!==`avatar`)return;let t=setTimeout(()=>P(`idle`),1900);return()=>clearTimeout(t)},[e]);function ae(e){e.target.closest(`button`)||(K.current={x:e.clientX,turn:F===`3d`?B:L},e.currentTarget.setPointerCapture?.(e.pointerId))}function oe(e){let t=K.current;if(!t)return;if(F===`3d`){V(t.turn+(e.clientX-t.x)*.012);return}let n=Math.max(-1,Math.min(1,t.turn+(e.clientX-t.x)/130));z(n)}function q(){K.current=null,F!==`3d`&&z(0)}(0,O.useEffect)(()=>{h();let e=e=>{e.key===`Escape`&&n()};return document.addEventListener(`keydown`,e),()=>document.removeEventListener(`keydown`,e)},[n]);let J=(0,O.useMemo)(()=>a.tabs(u),[a,u]),Y=J.find(e=>e.k===f)||J[0],X=Y?.k,Z=X?a.cfg(X,u):null,Q=e===`avatar`?j(u.body):`body`;function se(e){d(g().applyBody(u,e)),U(e=>e+1)}function $(t){if(X){if(e===`avatar`&&X===`body`){d(g().applyBody(u,t)),U(e=>e+1);return}d(a.sanitize({...u,[X]:t||null})),e===`avatar`&&G(e=>e+1)}}function ce(){let t=re[e],n={...u};for(let e of a.tabs(u)){if(t.includes(e.k))continue;let r=a.cfg(e.k,u);n[e.k]=ie(r.nullable?[null,...r.ids]:r.ids)}d(a.sanitize(n)),e===`avatar`&&G(e=>e+1)}function le(){d(a.sanitize(a.defaultState()))}async function ue(){T(!0),A(null);try{try{localStorage.setItem(_(e),JSON.stringify({v:1,value:u,updatedAt:new Date().toISOString()}))}catch{}await i(e,u),T(!1),e===`avatar`&&G(e=>e+1),A({ok:!0,text:`Đã lưu vào hồ sơ`}),setTimeout(n,650)}catch{T(!1),A({ok:!1,text:`Đã lưu trên máy, chưa lên được hồ sơ`})}}let de=Z?.ids||[],fe=(0,O.useMemo)(()=>m(e,u),[e,u]);return(0,k.jsx)(`div`,{className:`fixed inset-0 z-50 flex flex-col`,style:{background:`var(--stage)`,paddingTop:`var(--sat)`,paddingBottom:`var(--sab)`},children:(0,k.jsxs)(`div`,{className:`w-full flex-1 min-h-0 flex flex-col overflow-hidden`,style:{border:`1px solid var(--line)`},children:[(0,k.jsxs)(`div`,{className:`flex items-center justify-between px-4 py-3 shrink-0`,style:{background:`var(--card)`,borderBottom:`1px solid var(--line)`},children:[(0,k.jsx)(`h3`,{className:`font-display text-base font-bold text-ink`,children:a.title}),(0,k.jsx)(`button`,{onClick:n,"aria-label":`Đóng`,className:`text-ink/40 hover:text-ink px-1`,children:(0,k.jsx)(r,{className:`w-5 h-5`})})]}),(0,k.jsxs)(`div`,{className:`flex-1 min-h-0 flex flex-col md:flex-row`,children:[e===`avatar`?(0,k.jsxs)(`div`,{className:`relative shrink-0 h-[30vh] sm:h-[36vh] md:h-auto md:w-[44%] md:max-w-md p-3 md:p-5 md:border-r md:border-black/10 select-none`,style:{background:`var(--bg)`,borderBottom:`1px solid var(--line)`,touchAction:`pan-y`},onPointerDown:ae,onPointerMove:oe,onPointerUp:q,onPointerCancel:q,children:[F===`3d`?(0,k.jsx)(ee,{Bean:te,slug:Q,rotY:B,jumpSignal:W+H,onError:()=>I(`2d`)},Q):(0,k.jsx)(R,{className:`du-stage-movable h-full w-full`,jumpSignal:W,children:(0,k.jsx)(w,{bodyId:u.body,accessories:u,mood:M,turnX:L,celebrateKey:H,label:a.title})}),(0,k.jsx)(`button`,{type:`button`,onClick:()=>{F===`3d`?V(e=>Math.round(e/Math.PI)*Math.PI+Math.PI):z(e=>e===0?.85:0)},"aria-label":`Xoay nhân vật`,"aria-pressed":F===`3d`?Math.round(B/Math.PI)%2!=0:L!==0,title:`Xoay nhân vật (hoặc kéo ngang trên nhân vật)`,className:`absolute left-3 bottom-3 w-11 h-11 rounded-2xl grid place-items-center text-white shadow-lg transition active:scale-95`,style:{background:`rgba(29,43,82,0.85)`},children:(0,k.jsx)(D,{className:`w-5 h-5`})}),(0,k.jsx)(`button`,{type:`button`,onClick:()=>I(F===`3d`?`2d`:`3d`),"aria-label":F===`3d`?`Xem nhân vật 2D`:`Xem nhân vật 3D`,"aria-pressed":F===`3d`,title:F===`3d`?`Xem nhân vật 2D`:`Xem nhân vật 3D`,className:`absolute right-3 top-3 z-20 h-11 rounded-2xl px-3.5 grid place-items-center text-white text-sm font-extrabold shadow-lg transition active:scale-95`,style:{background:`rgba(29,43,82,0.85)`},children:F===`3d`?`🎨 2D`:`🧊 3D`})]}):(0,k.jsx)(`div`,{className:`shrink-0 h-[30vh] sm:h-[36vh] md:h-auto md:w-[44%] md:max-w-md flex items-center justify-center p-3 md:p-5 md:border-r md:border-black/10`,style:{background:`var(--bg)`,borderBottom:`1px solid var(--line)`},children:(0,k.jsx)(`div`,{className:`eg-du w-full h-full`,role:`img`,"aria-label":a.title,dangerouslySetInnerHTML:{__html:fe}})}),(0,k.jsxs)(`div`,{className:`flex-1 min-h-0 flex flex-col`,children:[F===`3d`&&e===`avatar`?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsxs)(`div`,{className:`px-3 py-2 shrink-0`,style:{background:`var(--card)`,borderBottom:`1px solid var(--line)`},children:[(0,k.jsx)(`p`,{className:`text-sm font-bold text-ink`,children:`Chọn nhân vật 3D`}),(0,k.jsx)(`p`,{className:`text-xs text-ink/50`,children:`Chọn ở đây cũng đổi luôn thân nhân vật 2D của bé.`})]}),(0,k.jsx)(`div`,{className:`flex-1 min-h-0 overflow-y-auto px-3 py-3`,style:{background:`var(--card)`},children:(0,k.jsx)(`div`,{className:`grid grid-cols-3 min-[420px]:grid-cols-4 lg:grid-cols-5 gap-2`,children:N.map(e=>{let t=u.body===e.bodyId;return(0,k.jsxs)(`button`,{onClick:()=>se(e.bodyId),"aria-pressed":t,title:e.name,className:`du-card`,style:{background:`var(--stage)`,borderColor:t?`var(--accent)`:`var(--line)`,boxShadow:t?`0 0 0 2px var(--accent)`:`0 1px 2px rgba(30,20,10,.08)`},children:[(0,k.jsx)(`span`,{className:`du-card__pv`,children:(0,k.jsx)(`img`,{src:C(e.thumb),alt:e.name,className:`h-full w-full object-contain`,draggable:!1})}),(0,k.jsx)(`span`,{className:`du-card__name`,children:e.name}),t&&(0,k.jsx)(`span`,{className:`du-card__badge`,children:(0,k.jsx)(b,{className:`w-3 h-3`})})]},e.bodyId)})})})]}):(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(`div`,{className:`flex gap-1.5 px-3 py-2 overflow-x-auto shrink-0`,style:{background:`var(--card)`,borderBottom:`1px solid var(--line)`},children:J.map(e=>(0,k.jsx)(`button`,{onClick:()=>x(e.k),className:`flex-none rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${e.k===Y?.k?`text-white`:`text-ink/60 hover:text-ink`}`,style:e.k===Y?.k?{background:`var(--accent)`}:{background:`var(--bg)`},children:e.l},e.k))}),(0,k.jsx)(`div`,{className:`flex-1 min-h-0 overflow-y-auto px-3 py-3`,style:{background:`var(--card)`},children:(0,k.jsxs)(`div`,{className:`grid grid-cols-3 min-[420px]:grid-cols-4 lg:grid-cols-5 gap-2`,children:[Z?.nullable&&(0,k.jsxs)(`button`,{onClick:()=>$(null),"aria-pressed":!u[X],className:`du-card`,style:{background:`var(--stage)`,borderColor:u[X]?`var(--line)`:`var(--accent)`,boxShadow:u[X]?`0 1px 2px rgba(30,20,10,.08)`:`0 0 0 2px var(--accent)`},title:`Không dùng`,children:[(0,k.jsx)(`span`,{className:`du-card__pv`,children:(0,k.jsx)(o,{className:`w-6 h-6 text-ink/35`})}),(0,k.jsx)(`span`,{className:`du-card__name`,children:`Không dùng`}),!u[X]&&(0,k.jsx)(`span`,{className:`du-card__badge`,children:(0,k.jsx)(b,{className:`w-3 h-3`})})]}),de.map(t=>{let n=u[X]===t,r=Z.label?Z.label(t):p(e,X,t);return(0,k.jsxs)(`button`,{onClick:()=>$(t),"aria-pressed":n,title:r,className:`du-card`,style:{background:`var(--stage)`,borderColor:n?`var(--accent)`:`var(--line)`,boxShadow:n?`0 0 0 2px var(--accent)`:`0 1px 2px rgba(30,20,10,.08)`},children:[(0,k.jsx)(`span`,{className:`du-card__pv`,children:Z.kind===`dot`?(0,k.jsx)(`span`,{className:`w-[52%] aspect-square rounded-full border border-black/10`,style:{background:Z.dot(t)}}):(0,k.jsx)(`svg`,{viewBox:Z.vbFor?Z.vbFor(t):Z.vb,width:`100%`,height:`100%`,preserveAspectRatio:`xMidYMid meet`,children:(0,k.jsx)(`g`,{dangerouslySetInnerHTML:{__html:Z.pv(t)}})})}),(0,k.jsx)(`span`,{className:`du-card__name`,children:r}),n&&(0,k.jsx)(`span`,{className:`du-card__badge`,children:(0,k.jsx)(b,{className:`w-3 h-3`})})]},String(t))})]})})]}),(0,k.jsxs)(`div`,{className:`px-4 py-3 shrink-0 space-y-2`,style:{background:`var(--card)`,borderTop:`1px solid var(--line)`},children:[E&&(0,k.jsx)(`p`,{className:`text-center text-xs font-semibold ${E.ok?`text-green-600`:`text-red-500`}`,children:E.text}),(0,k.jsxs)(`div`,{className:`flex gap-2`,children:[(0,k.jsxs)(v,{onClick:ce,className:`flex-1 inline-flex items-center justify-center gap-1.5`,children:[(0,k.jsx)(s,{className:`w-4 h-4`}),` Ngẫu nhiên`]}),(0,k.jsxs)(v,{onClick:le,className:`flex-1 inline-flex items-center justify-center gap-1.5`,children:[(0,k.jsx)(c,{className:`w-4 h-4`}),` Mặc lại`]})]}),(0,k.jsx)(y,{onClick:ue,disabled:S,className:`w-full justify-center inline-flex items-center gap-1.5`,children:S?`Đang lưu...`:(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(l,{className:`w-4 h-4`}),` Lưu vào hồ sơ`]})}),(0,k.jsx)(`style`,{children:`
                .du-card {
                  position: relative;
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  gap: 2px;
                  padding: 6px 4px 5px;
                  border: 2px solid var(--line);
                  border-radius: 16px;
                  cursor: pointer;
                  transition: transform 130ms ease, box-shadow 130ms ease, border-color 130ms ease;
                }
                .du-card:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(30,20,10,.14) !important; }
                .du-card__pv {
                  width: 100%;
                  aspect-ratio: 1 / 1;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  overflow: hidden;
                  border-radius: 10px;
                  pointer-events: none;
                }
                .du-card__name {
                  font-size: 11px;
                  font-weight: 600;
                  line-height: 1.15;
                  text-align: center;
                  color: var(--ink, #333);
                  display: -webkit-box;
                  -webkit-line-clamp: 2;
                  -webkit-box-orient: vertical;
                  overflow: hidden;
                  pointer-events: none;
                }
                .du-card__badge {
                  position: absolute;
                  top: -7px;
                  right: -7px;
                  width: 20px;
                  height: 20px;
                  border-radius: 999px;
                  display: grid;
                  place-items: center;
                  background: var(--accent);
                  color: #fff;
                  box-shadow: 0 2px 6px rgba(30,20,10,.25);
                  pointer-events: none;
                }
              `})]})]})]})]})})}export{M as n,W as t};
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/pdf-CqeeJplZ.js","assets/preload-helper-C7XEsXvV.js","assets/index-sgWUDsl9.js","assets/rolldown-runtime-C0FnF6B9.js","assets/jsx-runtime-CKeovgl0.js","assets/api-STcQ_dPK.js","assets/x-BGf3Fmac.js","assets/createLucideIcon-DMZCQHJW.js","assets/react-Dlsnd8OS.js","assets/socket-CGYzPQ-f.js","assets/userAuth.store-DP3Z-zkJ.js","assets/aiApi-CSgKLOdp.js","assets/dressUpAvatar-J0dam97F.js","assets/index-Ci9ZyzN1.css"])))=>i.map(i=>d[i]);
import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{t as r}from"./preload-helper-C7XEsXvV.js";import{i,t as a}from"./aiApi-CSgKLOdp.js";var o=e(t(),1),s=`eduplay_cv`,c=`cvs`,l=1;function u(){return new Promise((e,t)=>{if(typeof indexedDB>`u`){t(Error(`Trình duyệt không hỗ trợ lưu trữ cục bộ.`));return}let n=indexedDB.open(s,l);n.onupgradeneeded=()=>{let e=n.result;e.objectStoreNames.contains(c)||e.createObjectStore(c,{keyPath:`id`})},n.onsuccess=()=>e(n.result),n.onerror=()=>t(n.error||Error(`Không mở được kho lưu trữ.`))})}function d(e,t,n){return new Promise((r,i)=>{let a=e.transaction(c,t),o=a.objectStore(c),s;try{s=n(o)}catch(e){i(e);return}a.oncomplete=()=>r(s),a.onerror=()=>i(a.error||Error(`Lỗi giao dịch lưu trữ.`)),a.onabort=()=>i(a.error||Error(`Giao dịch lưu trữ bị hủy.`))})}function f(e){return new Promise((t,n)=>{e.onsuccess=()=>t(e.result),e.onerror=()=>n(e.error)})}async function ee(e){let t=await u();try{let n=`cv_`+Date.now()+`_`+Math.random().toString(36).slice(2,8),r={id:n,name:e.name||`CV`,type:e.type||`application/octet-stream`,size:e.size||0,savedAt:new Date().toISOString(),blob:e};return await d(t,`readwrite`,e=>e.put(r)),{id:n,name:r.name,type:r.type,size:r.size,savedAt:r.savedAt}}finally{t.close()}}async function p(){let e=await u();try{return(await d(e,`readonly`,e=>f(e.getAll()))||[]).map(e=>({id:e.id,name:e.name,type:e.type,size:e.size,savedAt:e.savedAt})).sort((e,t)=>(t.savedAt||``).localeCompare(e.savedAt||``))}finally{e.close()}}async function m(e){let t=await u();try{return(await d(t,`readonly`,t=>f(t.get(e))))?.blob||null}finally{t.close()}}async function te(e){let t=await u();try{await d(t,`readwrite`,t=>t.delete(e))}finally{t.close()}}var h=null,g=null;async function _(){if(h)return h;g||(g=r(()=>import(`./pdf.worker.min-eScMOv5j.js`).then(e=>e.default),[]));let[{default:e},t]=await Promise.all([r(()=>import(`./pdf-CqeeJplZ.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13])),g]);return e.GlobalWorkerOptions.workerSrc=t,h=e,h}function v(e,t){return e?.type===`application/pdf`||/\.pdf$/i.test(t||``)}async function y(e){if(!e)return``;try{let t=await _(),n=await e.arrayBuffer(),r=await t.getDocument({data:n,isEvalSupported:!1,disableAutoFetch:!0,fontExtraProperties:!0}).promise,i=``,a=Math.min(r.numPages,5);for(let e=1;e<=a;e+=1){let t=await(await r.getPage(e)).getTextContent();for(let e of t.items||[])e&&typeof e.str==`string`&&e.str.trim()&&(i+=e.str+` `)}try{await r.destroy()}catch{}return i.replace(/\s+/g,` `).trim()}catch{return``}}async function ne(e,t,n){if(!e)return``;try{let r=await m(e);return!r||!v(r,n)&&t!==`application/pdf`?``:await y(r)}catch{return``}}var b=n(),x=`ut_me`,S=`ut_cv_id`,C=`ut_draft`;function w(e){return String(e||``).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F]/gu,``).trim()}function re(e){return String(e||``).toLowerCase().replace(/(^|\s|\/|\[)(\S)/g,(e,t,n)=>t+n.toUpperCase())}function T(e){return String(e||``).replace(/[&<>"]/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`})[e])}function ie(e){let t={emails:[],subject:``,position:``,company:``,phone:``};(String(e||``).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g)||[]).forEach(e=>{e=e.toLowerCase().replace(/[.]+$/,``),t.emails.indexOf(e)<0&&t.emails.push(e)});let n=String(e||``).split(/\r?\n/);for(let e=0;e<n.length;e++){let r=w(n[e]).match(/(?:ti[êe]u\s*đ[ềe]\s*(?:email|mail)|subject|title)\s*[:：\-]\s*(.+)$/i);if(r){t.subject=r[1].trim();break}}let r=(n.map(w).filter(Boolean)[0]||``).match(/^(.+?)\s+(?:TUYỂN DỤNG|TUYEN DUNG|tuyển dụng|tuyển|hiring|recruit(?:s|ing)?)\s+(.+)$/i);if(r&&(t.company=r[1].replace(/^[^\p{L}\p{N}]+/u,``).trim(),t.position=r[2].trim()),!t.position&&t.subject){let e=t.subject.match(/\[([^\]]+)\]/);e&&(t.position=e[1].trim())}if(!t.position){let n=String(e||``).match(/(?:v[ịi]\s*tr[íi]|position)\s*[:：]\s*(.+)/i);n&&(t.position=w(n[1]))}!t.company&&t.emails[0]&&(t.company=t.emails[0].split(`@`)[1].split(`.`)[0]);let i=String(e||``).match(/(?:\+?84|0)[\s.]?\d{2,3}[\s.]?\d{3}[\s.]?\d{3,4}/);return i&&(t.phone=i[0]),t}function E(e){return e?e<1024?e+` B`:e<1048576?(e/1024).toFixed(1)+` KB`:(e/1048576).toFixed(1)+` MB`:``}function D(){let[e,t]=(0,o.useState)(``),[n,r]=(0,o.useState)(``),[s,c]=(0,o.useState)(``),[l,u]=(0,o.useState)(``),[d,f]=(0,o.useState)(``),[h,g]=(0,o.useState)(``),[_,v]=(0,o.useState)(``),[y,w]=(0,o.useState)(``),[D,O]=(0,o.useState)(!1),[k,A]=(0,o.useState)(``),[j,M]=(0,o.useState)([]),[N,P]=(0,o.useState)(``),[F,I]=(0,o.useState)(!1),[L,R]=(0,o.useState)(``),[z,B]=(0,o.useState)(``),V=(0,o.useRef)(null),[H,U]=(0,o.useState)(`single`),[ae,W]=(0,o.useState)(!1),G=(0,o.useRef)(null),K=(0,o.useRef)({subj:!1,body:!1,to:!1}),q=(0,o.useMemo)(()=>ie(e),[e]);(0,o.useEffect)(()=>{try{let e=JSON.parse(localStorage.getItem(x)||`{}`);r(e.name||``),c(e.phone||``),u(e.intro||``)}catch{}try{P(localStorage.getItem(S)||``)}catch{}try{let e=localStorage.getItem(C);if(e){let n=JSON.parse(e);typeof n.post==`string`&&t(n.post),typeof n.to==`string`&&f(n.to),typeof n.subj==`string`&&g(n.subj),typeof n.body==`string`&&v(n.body),n.dirty&&typeof n.dirty==`object`&&(K.current={...K.current,...n.dirty}),typeof n.savedAt==`string`&&B(n.savedAt)}}catch{}p().then(M).catch(()=>M([]))},[]),(0,o.useEffect)(()=>{let e=async e=>{let t=G.current;if(!t||e.source!==t.contentWindow)return;let n=e.data||{};if(n.type!==`bulk-ai`||typeof n.prompt!=`string`)return;let r=e=>{try{t.contentWindow.postMessage({type:`bulk-ai-result`,id:n.id,...e},`*`)}catch{}};try{let e=await i({message:n.prompt+`

Chỉ trả về DUY NHẤT một JSON hợp lệ theo đúng dạng đã yêu cầu, không thêm chữ nào khác, không dùng markdown.`}),t=String(e?.answer||``).trim().replace(/^```(?:json)?\s*/i,``).replace(/\s*```$/,``),a=t.indexOf(`{`),o=t.lastIndexOf(`}`);a>=0&&o>a&&(t=t.slice(a,o+1)),r({ok:!0,data:JSON.parse(t)})}catch(e){r({ok:!1,error:e?.message||`AI không phản hồi`})}};return window.addEventListener(`message`,e),()=>window.removeEventListener(`message`,e)},[]);let J=(0,o.useCallback)(e=>{try{let t=JSON.parse(localStorage.getItem(x)||`{}`);localStorage.setItem(x,JSON.stringify({...t,...e}))}catch{}},[]),oe=(0,o.useCallback)(()=>{let t=new Date().toISOString();try{localStorage.setItem(C,JSON.stringify({post:e,to:d,subj:h,body:_,dirty:K.current,savedAt:t})),J({name:n,phone:s,intro:l});try{localStorage.setItem(S,N)}catch{}B(t),w(`Đã lưu thông tin và bản nháp lúc `+new Date(t).toLocaleTimeString(`vi-VN`)+`. Lần sau vào là gửi luôn.`)}catch{w(`Không lưu được bản nháp (có thể do hết dung lượng).`)}},[e,d,h,_,n,s,l,N,J]),Y=(0,o.useCallback)(()=>{let e=n.trim()||`HỌ VÀ TÊN`,t=q.subject;return t?(t=t.replace(/HỌ\s*(VÀ|&|VA)?\s*TÊN(\s*(CỦA\s*)?(BẠN|ỨNG VIÊN))?/i,e).replace(/\[?\s*(TÊN|NAME)\s*(CỦA BẠN|ỨNG VIÊN)?\s*\]?/i,t=>t.length>3?e:t),t):q.position?`[Ứng tuyển] `+q.position+` - `+e:``},[n,q]),X=(0,o.useCallback)(()=>{let e=n.trim()||`[Họ và tên]`,t=s.trim()||`[Số điện thoại]`,r=q.position?re(q.position):`[Vị trí ứng tuyển]`,i=q.company||`quý công ty`,a=l.trim()||`Em rất quan tâm đến vị trí này và mong muốn có cơ hội học hỏi, đóng góp cùng đội ngũ.`;return`Kính gửi Anh/Chị bộ phận Nhân sự `+i+`,

Em tên là `+e+`, em đã xem thông tin tuyển dụng và xin gửi CV ứng tuyển vị trí `+r+` tại `+i+`.

`+a+`

Em xin gửi kèm CV trong email này. Rất mong nhận được phản hồi và có cơ hội trao đổi trực tiếp với Anh/Chị.

Em xin chân thành cảm ơn!

Trân trọng,
`+e+`
SĐT/Zalo: `+t},[n,s,q,l]),Z=(0,o.useCallback)(()=>{K.current.to||f(q.emails[0]||``),K.current.subj||g(Y()),K.current.body||v(X())},[q,Y,X]);(0,o.useEffect)(()=>{K.current={subj:!1,body:!1,to:!1},Z(),q.emails.length>1?w(`Có `+q.emails.length+` email trong bài: `+q.emails.join(`, `)+`. Đang chọn email đầu tiên, bạn có thể sửa ở ô Gửi đến.`):w(`Nhớ đính kèm CV trước khi bấm gửi. Trình duyệt không thể tự đính kèm file hay tự bấm gửi thay bạn.`)},[q,Z]);let se=(0,o.useMemo)(()=>{let e=encodeURIComponent(d.trim()),t=encodeURIComponent(h),n=encodeURIComponent(_);return`https://mail.google.com/mail/u/5/?view=cm&fs=1&to=`+e+`&su=`+t+`&body=`+n},[d,h,_]),ce=(0,o.useMemo)(()=>{let e=encodeURIComponent(h),t=encodeURIComponent(_);return`mailto:`+d.trim()+`?subject=`+e+`&body=`+t},[d,h,_]),le=e=>{r(e),J({name:e})},ue=e=>{c(e),J({phone:e})},de=e=>{u(e),J({intro:e})},fe=async()=>{A(``),O(!0);try{let e=``;if(N){let t=j.find(e=>e.id===N);e=await ne(N,t?.type,t?.name)}let t=l.trim()||n.trim()||`ứng viên`,r=`Bạn là trợ lý viết email ứng tuyển. Hãy viết MỘT đoạn giới thiệu bản thân NGẮN GỌN (1-2 câu, tối đa 40 từ), ngôi thứ nhất, giọng văn lịch sự, phù hợp gửi nhà tuyển dụng. `+(e?`Dựa trên nội dung CV sau để tóm tắt kinh nghiệm/kỹ năng nổi bật nhất: "`+e.slice(0,1500)+`". `:`Thông tin ứng viên: `+t+`. `)+(q.position?`Vị trí ứng tuyển: `+q.position+`. `:``)+(q.company?`Công ty: `+q.company+`. `:``)+`Chỉ trả về đoạn văn, không thêm tiêu đề, không giải thích.`,o=await i({message:r}),s=String(o?.answer||``).trim();if(!s)throw new a(`AI không trả lời được. Hãy thử lại.`,{kind:`badResponse`});u(s),J({intro:s})}catch(e){let t=e instanceof a?e.message:`Không tạo được giới thiệu. Hãy thử lại.`;A(t)}finally{O(!1)}},pe=async e=>{let t=e.target.files&&e.target.files[0];if(e.target.value=``,t){if(R(``),t.size>10485760){R(`CV quá lớn (tối đa 10MB).`);return}I(!0);try{let e=await ee(t);M(t=>[e,...t]),P(e.id);try{localStorage.setItem(S,e.id)}catch{}w(`Đã lưu CV "`+e.name+`". Lần sau chỉ cần chọn lại và gửi.`)}catch(e){R(e?.message||`Không lưu được CV.`)}finally{I(!1)}}},me=e=>{P(e);try{localStorage.setItem(S,e)}catch{}},he=async e=>{try{if(await te(e),M(t=>t.filter(t=>t.id!==e)),N===e){P(``);try{localStorage.removeItem(S)}catch{}}}catch{}},ge=async e=>{let t=await m(e);if(!t)return;let n=URL.createObjectURL(t),r=document.createElement(`a`);r.href=n,r.download=j.find(t=>t.id===e)?.name||`CV`,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),2e3)},_e=()=>{let e=`Đến: `+d+`
Tiêu đề: `+h+`

`+_,t=()=>w(`Đã sao chép nội dung.`);if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(e).then(t,()=>{let n=document.createElement(`textarea`);n.value=e,document.body.appendChild(n),n.select();try{document.execCommand(`copy`)}catch{}n.remove(),t()});else{let n=document.createElement(`textarea`);n.value=e,document.body.appendChild(n),n.select();try{document.execCommand(`copy`)}catch{}n.remove(),t()}},Q=[];q.emails.length&&Q.push({k:`Email`,v:q.emails.join(`, `)}),q.position&&Q.push({k:`Vị trí`,v:q.position}),q.company&&Q.push({k:`Công ty`,v:q.company}),q.subject&&Q.push({k:`Tiêu đề`,v:q.subject});let $=j.find(e=>e.id===N)||null;return(0,b.jsxs)(`main`,{className:`td-main`,children:[(0,b.jsx)(`h1`,{className:`td-h1`,children:`📩 Dán tin tuyển dụng, có ngay email ứng tuyển`}),(0,b.jsx)(`p`,{className:`td-sub`,children:`Trang tự nhận diện email nhận CV, tiêu đề, vị trí, công ty và soạn sẵn thư cho bạn. Có AI hỗ trợ viết giới thiệu + lưu CV để lần sau gửi nhanh.`}),(0,b.jsxs)(`div`,{className:`td-tabs`,role:`tablist`,children:[(0,b.jsx)(`button`,{type:`button`,role:`tab`,"aria-selected":H===`single`,className:`td-tab`+(H===`single`?` on`:``),onClick:()=>U(`single`),children:`📩 Ứng tuyển đơn`}),(0,b.jsx)(`button`,{type:`button`,role:`tab`,"aria-selected":H===`bulk`,className:`td-tab`+(H===`bulk`?` on`:``),onClick:()=>{U(`bulk`),W(!0)},children:`📬 Ứng tuyển hàng loạt`})]}),H===`single`&&(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)(`div`,{className:`td-card`,children:[(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-post`,children:`1. Dán nội dung tin tuyển dụng`}),(0,b.jsx)(`textarea`,{id:`td-post`,className:`td-input td-ta`,placeholder:`Dán toàn bộ bài đăng tuyển dụng vào đây…`,value:e,onChange:e=>t(e.target.value)}),(0,b.jsx)(`div`,{className:`td-tags`,children:Q.length?Q.map((e,t)=>(0,b.jsxs)(`span`,{className:`td-tag`,children:[e.k,`: `,(0,b.jsx)(`b`,{children:T(e.v)})]},t)):(0,b.jsx)(`span`,{className:`td-note`,children:`Chưa nhận diện được gì. Hãy dán nội dung tin tuyển dụng.`})})]}),(0,b.jsxs)(`div`,{className:`td-card`,children:[(0,b.jsx)(`label`,{className:`td-label`,children:`2. Thông tin của bạn (được nhớ cho lần sau)`}),(0,b.jsxs)(`div`,{className:`td-row`,children:[(0,b.jsxs)(`div`,{children:[(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-name`,children:`Họ và tên`}),(0,b.jsx)(`input`,{id:`td-name`,className:`td-input`,placeholder:`Nguyễn Văn A`,autoComplete:`name`,value:n,onChange:e=>le(e.target.value)})]}),(0,b.jsxs)(`div`,{children:[(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-phone`,children:`Số điện thoại / Zalo`}),(0,b.jsx)(`input`,{id:`td-phone`,className:`td-input`,placeholder:`0901234567`,autoComplete:`tel`,value:s,onChange:e=>ue(e.target.value)})]})]}),(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-intro`,children:`Giới thiệu ngắn về bạn (tuỳ chọn)`}),(0,b.jsx)(`textarea`,{id:`td-intro`,className:`td-input td-ta-sm`,placeholder:`Ví dụ: Em vừa tốt nghiệp ngành CNTT, có kinh nghiệm với NodeJS và Java.`,value:l,onChange:e=>de(e.target.value)}),(0,b.jsx)(`div`,{className:`td-btns`,children:(0,b.jsx)(`button`,{type:`button`,className:`td-btn td-p`,onClick:fe,disabled:D,children:D?`AI đang viết…`:`✨ AI viết giới thiệu`})}),k&&(0,b.jsx)(`div`,{className:`td-err`,children:k})]}),(0,b.jsxs)(`div`,{className:`td-card`,children:[(0,b.jsx)(`label`,{className:`td-label`,children:`3. CV của bạn (lưu lại để lần sau không phải tải lại)`}),j.length===0&&!F&&(0,b.jsx)(`p`,{className:`td-note`,children:`Chưa có CV nào. Tải lên CV (PDF/ảnh, tối đa 10MB) để lưu lại.`}),j.length>0&&(0,b.jsx)(`div`,{className:`td-cv-list`,children:j.map(e=>(0,b.jsxs)(`div`,{className:`td-cv-item`+(N===e.id?` selected`:``),children:[(0,b.jsxs)(`label`,{className:`td-cv-radio`,children:[(0,b.jsx)(`input`,{type:`radio`,name:`td-cv`,checked:N===e.id,onChange:()=>me(e.id)}),(0,b.jsx)(`span`,{className:`td-cv-name`,children:T(e.name)}),(0,b.jsx)(`span`,{className:`td-cv-size`,children:E(e.size)})]}),(0,b.jsxs)(`div`,{className:`td-cv-actions`,children:[(0,b.jsx)(`button`,{type:`button`,className:`td-link`,onClick:()=>ge(e.id),children:`Tải`}),(0,b.jsx)(`button`,{type:`button`,className:`td-link td-danger`,onClick:()=>he(e.id),children:`Xóa`})]})]},e.id))}),(0,b.jsxs)(`div`,{className:`td-btns`,children:[(0,b.jsx)(`input`,{ref:V,type:`file`,accept:`.pdf,image/*`,className:`td-hide`,onChange:pe}),(0,b.jsx)(`button`,{type:`button`,className:`td-btn`,onClick:()=>V.current&&V.current.click(),disabled:F,children:F?`Đang lưu…`:`⬆ Tải CV lên`})]}),L&&(0,b.jsx)(`div`,{className:`td-err`,children:L})]}),(0,b.jsxs)(`div`,{className:`td-card`,children:[(0,b.jsx)(`label`,{className:`td-label`,children:`4. Email sẽ gửi`}),(0,b.jsxs)(`div`,{id:`td-toWrap`,children:[(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-to`,children:`Gửi đến`}),(0,b.jsx)(`input`,{id:`td-to`,className:`td-input`,placeholder:`email@congty.vn`,value:d,onChange:e=>{K.current.to=!0,f(e.target.value)}})]}),(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-subj`,children:`Tiêu đề`}),(0,b.jsx)(`input`,{id:`td-subj`,className:`td-input`,value:h,onChange:e=>{K.current.subj=!0,g(e.target.value)}}),(0,b.jsx)(`label`,{className:`td-label`,htmlFor:`td-body`,children:`Nội dung`}),(0,b.jsx)(`textarea`,{id:`td-body`,className:`td-input td-ta-lg`,value:_,onChange:e=>{K.current.body=!0,v(e.target.value)}}),(0,b.jsxs)(`div`,{className:`td-btns`,children:[(0,b.jsx)(`a`,{className:`td-btn td-p`,href:se,target:`_blank`,rel:`noopener`,children:`Mở trong Gmail`}),(0,b.jsx)(`a`,{className:`td-btn`,href:ce,children:`Mở ứng dụng Mail`}),(0,b.jsx)(`button`,{className:`td-btn`,type:`button`,onClick:_e,children:`Sao chép nội dung`}),(0,b.jsx)(`button`,{className:`td-btn td-save`,type:`button`,onClick:oe,children:`💾 Lưu thông tin & bản nháp`})]}),$&&(0,b.jsxs)(`div`,{className:`td-note td-ok`,children:[`CV đính kèm: `,T($.name),` — nhớ chọn file này khi mở Gmail/Mail.`]}),z&&(0,b.jsxs)(`div`,{className:`td-note td-ok`,children:[`Đã lưu bản nháp lúc `,new Date(z).toLocaleString(`vi-VN`),`.`]}),(0,b.jsx)(`div`,{className:`td-note`,children:y})]})]}),ae&&(0,b.jsx)(`div`,{style:{display:H===`bulk`?`block`:`none`},children:(0,b.jsx)(`iframe`,{ref:G,title:`Trợ lý ứng tuyển hàng loạt`,srcDoc:`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Trợ lý ứng tuyển hàng loạt</title>
<style>
:root{--bg:#f6f7fb;--card:#fff;--tx:#1b1f2a;--mu:#667085;--bd:#e3e6ee;--ac:#4f46e5;--acx:#fff;--ok:#12805c;--wn:#b45309;--er:#b42318;
box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#12141b;--card:#1b1e28;--tx:#eceef5;--mu:#9aa1b4;--bd:#2c3040;--ac:#818cf8;--acx:#12141b;--ok:#4ade80;--wn:#fbbf24;--er:#f87171}}
:root[data-theme="dark"]{--bg:#12141b;--card:#1b1e28;--tx:#eceef5;--mu:#9aa1b4;--bd:#2c3040;--ac:#818cf8;--acx:#12141b;--ok:#4ade80;--wn:#fbbf24;--er:#f87171}
*{box-sizing:border-box}
html{scroll-padding-top:env(safe-area-inset-top,0px)}
body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:1100px;margin:0 auto;padding:16px 14px 48px}
h1{font-size:1.4rem;margin:4px 0 2px}h2{font-size:1rem;margin:0 0 8px}
.sub{color:var(--mu);margin:0 0 14px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:14px;margin-bottom:14px}
label{display:block;font-size:.8rem;color:var(--mu);margin:8px 0 3px}
textarea,input{width:100%;font:inherit;color:var(--tx);background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:9px}
textarea{resize:vertical;min-height:120px}
.g3{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.btn{display:inline-block;text-decoration:none;cursor:pointer;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;font-weight:600;padding:8px 13px;border-radius:10px}
.btn.p{background:var(--ac);color:var(--acx);border-color:var(--ac)}
.btn[disabled]{opacity:.5;cursor:not-allowed}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.bar{height:8px;background:var(--bg);border:1px solid var(--bd);border-radius:99px;overflow:hidden;margin:8px 0}
.bar i{display:block;height:100%;background:var(--ok);width:0}
.stats{display:flex;gap:14px;flex-wrap:wrap;color:var(--mu);font-size:.9rem}
.stats b{color:var(--tx)}
.wrap{display:grid;grid-template-columns:340px 1fr;gap:14px;align-items:start}
.list{max-height:70vh;overflow-y:auto}
.it{border:1px solid var(--bd);border-radius:12px;padding:10px;margin-bottom:8px;cursor:pointer;background:var(--card)}
.it.sel{border-color:var(--ac);box-shadow:0 0 0 1px var(--ac)}
.it .t{font-weight:600}.it .m{color:var(--mu);font-size:.82rem;word-break:break-all}
.chip{display:inline-block;font-size:.72rem;padding:1px 8px;border-radius:99px;border:1px solid var(--bd);margin-right:6px}
.s-sent{color:var(--ok)}.s-opened{color:var(--wn)}.s-skip{color:var(--mu)}
.sc{float:right;font-weight:700;color:var(--ac)}
ul.why{margin:6px 0 0;padding-left:18px;color:var(--mu)}
.note{font-size:.82rem;color:var(--mu);margin-top:8px}
.empty{color:var(--mu);text-align:center;padding:24px}
@media(max-width:800px){.wrap{grid-template-columns:1fr}.list{max-height:none}.g3{grid-template-columns:1fr}}
</style>
</head>
<body>
<main>
<h1>📬 Trợ lý ứng tuyển hàng loạt</h1>
<p class="sub">Dán nhiều tin tuyển dụng, AI viết thư riêng cho từng vị trí, bạn duyệt và gửi lần lượt với nhịp độ an toàn.</p>

<div class="card">
  <h2>1. Hồ sơ của bạn (lưu trên trình duyệt)</h2>
  <div class="g3">
    <div><label for="name">Họ và tên</label><input id="name" placeholder="Nguyễn Văn A"></div>
    <div><label for="phone">SĐT / Zalo</label><input id="phone" placeholder="0901234567"></div>
  </div>
  <label for="cv">Tóm tắt CV: học vấn, kỹ năng, dự án, kinh nghiệm (AI dùng để so khớp và viết thư)</label>
  <textarea id="cv" placeholder="Ví dụ: Tốt nghiệp CNTT ĐH Bách Khoa Đà Nẵng 2025. Biết Java, NodeJS, SQL. Làm đồ án web bán hàng bằng Spring Boot…"></textarea>
</div>

<div class="card">
  <h2>2. Dán tin tuyển dụng</h2>
  <textarea id="post" placeholder="Dán một hoặc nhiều tin. Nếu dán nhiều tin cùng lúc, ngăn cách bằng một dòng chỉ có ---"></textarea>
  <div class="btns"><button class="btn p" id="add">Thêm vào hàng đợi</button></div>
</div>

<div class="card">
  <h2>3. Hàng đợi</h2>
  <div class="stats" id="stats"></div>
  <div class="bar"><i id="pb"></i></div>
  <div class="btns">
    <button class="btn p" id="next">Mở thư kế tiếp</button>
    <button class="btn" id="aiall">AI viết cho tất cả</button>
    <button class="btn" id="clear">Xoá đã gửi</button>
  </div>
  <div class="note" id="gmsg">Mỗi lần mở thư có thời gian chờ 30 giây để tránh bị coi là spam.</div>
</div>

<div class="wrap">
  <div class="list" id="list"></div>
  <div class="card" id="ed"></div>
</div>
</main>

<script>
// Cau noi AI cho ban tich hop trong EduPlay: trang cha (TuyenDungPage)
// nhan prompt qua postMessage, goi AI cua EduPlay roi tra JSON ve.
// Mo doc lap (khong co trang cha) thi window.claude khong ton tai san
// o day la undefined -> cac nut AI tu an, thu mau van dung duoc.
window.claude = window.claude || (function () {
  var seq = 0, pending = {};
  window.addEventListener("message", function (e) {
    var d = e.data || {};
    if (d.type === "bulk-ai-result" && pending[d.id]) {
      var p = pending[d.id]; delete pending[d.id];
      if (d.ok) p.res(d.data); else p.rej(new Error(d.error || "AI khong phan hoi"));
    }
  });
  return {
    use: function () {
      return Promise.resolve({
        json: function (prompt) {
          return new Promise(function (res, rej) {
            var id = ++seq; pending[id] = { res: res, rej: rej };
            parent.postMessage({ type: "bulk-ai", id: id, prompt: String(prompt) }, "*");
            setTimeout(function () {
              if (pending[id]) { delete pending[id]; rej(new Error("AI phan hoi qua lau")); }
            }, 90000);
          });
        }
      });
    }
  };
})();
<\/script>
<script>
(function(){
var $=function(i){return document.getElementById(i)};
var S={items:[],sel:null},P={name:"",phone:"",cv:""},sample=null,busy=false,cool=0;
var ST={new:"Chưa gửi",opened:"Đã mở",sent:"Đã gửi",skip:"Bỏ qua"};

function load(){try{var d=JSON.parse(localStorage.getItem("ut3")||"{}");S.items=d.items||[];P=d.P||P}catch(e){}
  $("name").value=P.name;$("phone").value=P.phone;$("cv").value=P.cv;}
function save(){try{localStorage.setItem("ut3",JSON.stringify({items:S.items,P:P}))}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function clean(s){return s.replace(/[\\u{1F000}-\\u{1FFFF}\\u{2600}-\\u{27BF}\\uFE0F]/gu,"").trim()}
function tc(s){return s.toLowerCase().replace(/(^|\\s|\\/|\\[)(\\S)/g,function(m,a,b){return a+b.toUpperCase()})}

function parse(t){
  var r={to:"",company:"",position:"",subjT:""};
  var em=(t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+/g)||[]).map(function(e){return e.toLowerCase()});
  r.to=em[0]||"";
  var L=t.split(/\\r?\\n/);
  for(var i=0;i<L.length;i++){var m=clean(L[i]).match(/(?:ti[êe]u\\s*đ[ềe]\\s*(?:email|mail)|subject|title)\\s*[:：\\-]\\s*(.+)$/i);if(m){r.subjT=m[1].trim();break}}
  var f=L.map(clean).filter(Boolean)[0]||"";
  var m2=f.match(/^(.+?)\\s+(?:TUYỂN DỤNG|TUYEN DUNG|tuyển dụng|tuyển|hiring)\\s+(.+)$/i);
  if(m2){r.company=m2[1].replace(/^[^\\p{L}\\p{N}]+/u,"").trim();r.position=m2[2].trim()}
  if(!r.position&&r.subjT){var b=r.subjT.match(/\\[([^\\]]+)\\]/);if(b)r.position=b[1].trim()}
  if(!r.company&&r.to)r.company=r.to.split("@")[1].split(".")[0];
  return r;
}
function mkSubj(it){
  var n=P.name.trim()||"HỌ VÀ TÊN";
  if(!it.subjT)return "[Ứng tuyển] "+(it.position||"")+" - "+n;
  return it.subjT.replace(/HỌ\\s*(VÀ|&)?\\s*TÊN(\\s*(CỦA\\s*)?(BẠN|ỨNG VIÊN))?/i,n);
}
function mkBody(it){
  var n=P.name.trim()||"[Họ và tên]",co=it.company||"quý công ty",pos=it.position?tc(it.position):"[Vị trí]";
  var intro=it.intro||"Em rất quan tâm đến vị trí này và mong muốn có cơ hội học hỏi, đóng góp cùng đội ngũ.";
  return "Kính gửi Anh/Chị bộ phận Nhân sự "+co+",\\n\\nEm tên là "+n+", em xin gửi CV ứng tuyển vị trí "+pos+" tại "+co+".\\n\\n"+intro+"\\n\\nEm xin gửi kèm CV trong email này. Rất mong nhận được phản hồi từ Anh/Chị.\\n\\nEm xin chân thành cảm ơn!\\n\\nTrân trọng,\\n"+n+"\\nSĐT/Zalo: "+(P.phone||"[SĐT]");
}
function regen(it){if(!it.ed){it.subj=mkSubj(it);it.body=mkBody(it)}}
function cur(){return S.items.filter(function(x){return x.id===S.sel})[0]}

function addPosts(){
  var t=$("post").value.trim();if(!t)return;
  t.split(/\\n\\s*-{3,}\\s*\\n/).filter(function(x){return x.trim().length>20}).forEach(function(raw){
    var p=parse(raw),it={id:Date.now()+Math.random().toString(36).slice(2,6),raw:raw,to:p.to,company:p.company,position:p.position,subjT:p.subjT,status:"new",score:null,why:[],intro:"",ed:false};
    regen(it);S.items.push(it);S.sel=it.id;
  });
  $("post").value="";save();render();
}

function link(it){
  var s=encodeURIComponent(it.subj),b=encodeURIComponent(it.body),t=encodeURIComponent(it.to);
  return {g:"https://mail.google.com/mail/u/5/?view=cm&fs=1&to="+t+"&su="+s+"&body="+b,m:"mailto:"+it.to+"?subject="+s+"&body="+b};
}

function renderStats(){
  var c={new:0,opened:0,sent:0,skip:0};S.items.forEach(function(i){c[i.status]++});
  var tot=S.items.length||1;
  $("stats").innerHTML='<span>Tổng <b>'+S.items.length+'</b></span><span>Chưa gửi <b>'+c.new+'</b></span><span>Đã mở <b>'+c.opened+'</b></span><span>Đã gửi <b>'+c.sent+'</b></span><span>Bỏ qua <b>'+c.skip+'</b></span>';
  $("pb").style.width=Math.round(c.sent/tot*100)+"%";
  $("next").disabled=cool>0||!S.items.some(function(i){return i.status==="new"&&i.to});
  $("aiall").hidden=!sample;
}
function renderList(){
  if(!S.items.length){$("list").innerHTML='<div class="empty">Chưa có tin nào. Dán tin tuyển dụng ở bước 2.</div>';return}
  $("list").innerHTML=S.items.map(function(i){
    return '<div class="it'+(i.id===S.sel?" sel":"")+'" data-id="'+i.id+'">'+(i.score!=null?'<span class="sc">'+esc(i.score)+'%</span>':"")+
    '<div class="t">'+esc(i.position?tc(i.position):"(chưa rõ vị trí)")+'</div><div class="m">'+esc(i.company)+" · "+esc(i.to||"thiếu email")+'</div>'+
    '<div><span class="chip s-'+i.status+'">'+ST[i.status]+'</span></div></div>'}).join("");
}
function renderEd(){
  var it=cur(),e=$("ed");
  if(!it){e.innerHTML='<div class="empty">Chọn một thư trong hàng đợi để xem và sửa.</div>';return}
  var l=link(it);
  e.innerHTML='<h2>Thư gửi '+esc(it.company)+'</h2>'+
  (it.score!=null?'<div><b>Mức phù hợp: '+esc(it.score)+'%</b><ul class="why">'+it.why.map(function(w){return"<li>"+esc(w)+"</li>"}).join("")+'</ul></div>':"")+
  '<label>Gửi đến</label><input id="eto" value="'+esc(it.to)+'">'+
  '<label>Tiêu đề</label><input id="esu" value="'+esc(it.subj)+'">'+
  '<label>Nội dung</label><textarea id="ebo" style="min-height:260px">'+esc(it.body)+'</textarea>'+
  '<div class="btns"><a class="btn p" id="lg" target="_blank" rel="noopener" href="'+esc(l.g)+'">Mở Gmail</a><a class="btn" id="lm" href="'+esc(l.m)+'">Mail</a>'+
  (sample?'<button class="btn" id="eai">AI viết lại</button>':"")+
  '<button class="btn" id="esent">Đã gửi ✓</button><button class="btn" id="eskip">Bỏ qua</button><button class="btn" id="edel">Xoá</button></div>'+
  '<div class="note" id="emsg">Nhớ đính kèm CV trước khi bấm gửi trong Gmail.</div>';
  function upd(){it.to=$("eto").value;it.subj=$("esu").value;it.body=$("ebo").value;it.ed=true;save();var k=link(it);$("lg").href=k.g;$("lm").href=k.m;renderList()}
  ["eto","esu","ebo"].forEach(function(id){$(id).addEventListener("input",upd)});
  $("lg").addEventListener("click",function(){if(it.status==="new"){it.status="opened";save();renderList();renderStats()}});
  $("esent").onclick=function(){it.status="sent";go(it);};
  $("eskip").onclick=function(){it.status="skip";go(it);};
  $("edel").onclick=function(){S.items=S.items.filter(function(x){return x!==it});S.sel=S.items[0]?S.items[0].id:null;save();render()};
  if($("eai"))$("eai").onclick=function(){aiOne(it)};
}
function go(it){var n=S.items.filter(function(x){return x.status==="new"})[0];if(n)S.sel=n.id;save();render()}
function render(){renderStats();renderList();renderEd()}

async function aiOne(it){
  if(!sample||busy)return;busy=true;
  var m=$("emsg")||$("gmsg");m.textContent="AI đang đọc tin và viết thư…";
  try{
    var r=await sample.json("Bạn là cố vấn tuyển dụng. Dựa trên TÓM TẮT CV và TIN TUYỂN DỤNG dưới đây, trả về DUY NHẤT một JSON dạng {\\"score\\":số nguyên 0-100 là mức phù hợp,\\"reasons\\":[2-3 ý ngắn bằng tiếng Việt: điểm khớp hoặc điểm thiếu],\\"intro\\":\\"đoạn giới thiệu 3-4 câu bằng tiếng Việt, xưng em, lịch sự, nêu đúng điểm khớp giữa CV và yêu cầu, tuyệt đối không bịa kinh nghiệm không có trong CV\\"}.\\n\\nTÓM TẮT CV:\\n"+(P.cv||"(chưa có, hãy viết đoạn giới thiệu chung và đặt score 50)")+"\\n\\nTIN TUYỂN DỤNG:\\n"+it.raw);
    it.score=Math.max(0,Math.min(100,parseInt(r.score,10)||0));it.why=(r.reasons||[]).slice(0,3).map(String);it.intro=String(r.intro||"");
    it.ed=false;regen(it);save();
  }catch(e){if(m)m.textContent="AI không chạy được: "+(e&&e.message?e.message:"lỗi")+". Bạn vẫn dùng được thư mẫu."}
  busy=false;render();
}
async function aiAll(){
  var todo=S.items.filter(function(i){return i.score==null&&i.status==="new"});
  for(var k=0;k<todo.length;k++){$("gmsg").textContent="AI đang xử lý "+(k+1)+"/"+todo.length+"…";await aiOne(todo[k]);if(todo[k].score==null)break}
  $("gmsg").textContent="Xong. Xem từng thư và sửa nếu cần.";
}

function nextMail(){
  var it=S.items.filter(function(i){return i.status==="new"&&i.to})[0];if(!it)return;
  S.sel=it.id;it.status="opened";save();window.open(link(it).g,"_blank","noopener");
  cool=30;render();
  var t=setInterval(function(){cool--;$("gmsg").textContent=cool>0?"Chờ "+cool+" giây trước thư kế tiếp (tránh bị đánh dấu spam).":"Sẵn sàng. Đánh dấu thư vừa rồi là Đã gửi nếu đã gửi xong.";if(cool<=0){clearInterval(t);cool=0;renderStats()}},1000);
}

$("add").onclick=addPosts;
$("next").onclick=nextMail;
$("aiall").onclick=aiAll;
$("clear").onclick=function(){S.items=S.items.filter(function(i){return i.status!=="sent"});S.sel=S.items[0]?S.items[0].id:null;save();render()};
$("list").addEventListener("click",function(e){var d=e.target.closest(".it");if(d){S.sel=d.getAttribute("data-id");renderList();renderEd()}});
["name","phone","cv"].forEach(function(id){$(id).addEventListener("input",function(){P[id]=$(id).value;S.items.forEach(regen);save();renderEd()})});

load();if(S.items[0])S.sel=S.items[0].id;render();
try{window.claude&&claude.use("sample").then(function(s){sample=s;render()},function(){})}catch(e){}
})();
<\/script>
</body>
</html>
`,className:`td-frame`})})]})}export{D as default};
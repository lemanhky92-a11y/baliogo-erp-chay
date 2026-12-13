(function(){try{
 if(location.pathname!=='/'||window.__chatNut)return;window.__chatNut=1;
 var css=document.createElement('style');css.textContent='#chatNut{position:fixed;right:18px;bottom:18px;z-index:99998;width:54px;height:54px;border-radius:50%;background:#F7A01A;color:#fff;font-size:24px;border:0;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}#chatNut i{position:absolute;top:-4px;right:-4px;background:#E2231F;color:#fff;font:600 11px system-ui;border-radius:10px;min-width:18px;padding:2px 5px;font-style:normal;display:none}#chatBox{position:fixed;right:18px;bottom:84px;z-index:99999;width:820px;height:600px;max-width:calc(100vw - 16px);max-height:calc(100vh - 100px);background:#fff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.4);display:none;flex-direction:column;overflow:hidden;border:1px solid #d9d9d9}#chatBox.on{display:flex}#chatBox .tb{background:#2b1d17;color:#fff;font:600 14px system-ui;padding:8px 12px;display:flex;align-items:center;gap:8px;cursor:move}#chatBox .tb span{flex:1}#chatBox .tb button{background:none;border:0;color:#fff;font-size:16px;cursor:pointer;padding:2px 8px}#chatBox iframe{flex:1;border:0;width:100%}#chatBox.lon{width:calc(100vw - 36px);height:calc(100vh - 100px)}@media(max-width:700px){#chatBox{left:0;right:0;top:0;bottom:0;width:100%;height:100vh;height:100dvh;max-width:none;max-height:none;border-radius:0;border:0}#chatBox .tb{padding:10px 8px;cursor:default;min-height:44px}#chatBox .tb button{font-size:20px;padding:6px 12px}#chatBox .tb #chatCap,#chatBox .tb #chatLon{display:none}#chatBox .tb #chatDong{font-size:22px;background:#E2231F;border-radius:8px;padding:4px 14px}#chatBox.on~#chatNut{display:none}}';document.head.appendChild(css);
 var nut=document.createElement('button');nut.id='chatNut';nut.title='Chat nội bộ';nut.innerHTML='💬<i id="chatBadge"></i>';
 var box=document.createElement('div');box.id='chatBox';box.innerHTML='<div class="tb"><span>💬 Chat nội bộ</span><button id="chatBell" title="Bật/tắt thông báo tin nhắn mới trên máy này">🔔</button><button id="chatCap" title="Chụp màn hình ERP đang xem và đính vào tin nhắn">📷 Chụp màn hình</button><button id="chatLon" title="Phóng to / thu nhỏ">⤢</button><button id="chatDong" title="Đóng khung chat">—</button></div>';
 var fr=null;
 function ps(){if(!(history.state&&history.state.chat))history.pushState({chat:1},'')}
 function mkFr(){if(fr)return;fr=document.createElement('iframe');box.appendChild(fr);fr.contentWindow.location.replace('/chat?nhung=1')}
 function mo(){mkFr();box.classList.add('on');ps()}
 var inConv=false;function blank(){try{return !fr.contentDocument||!fr.contentDocument.getElementById('lst')}catch(e){return true}}
 function nap(){try{fr.contentWindow.location.replace('/chat?nhung=1')}catch(e){}}
 addEventListener('popstate',function(){if(!box.classList.contains('on'))return;var cv=inConv;setTimeout(function(){var bl=blank();if(cv){inConv=false;if(bl)nap();else{try{fr.contentWindow.postMessage({chat:'back'},location.origin)}catch(e){}}ps()}else{box.classList.remove('on');if(bl)nap()}},120)});
 nut.onclick=function(){box.classList.contains('on')?box.classList.remove('on'):mo()};
 document.body.appendChild(box);document.body.appendChild(nut);setTimeout(mkFr,1500);
 box.querySelector('#chatDong').onclick=function(){box.classList.remove('on');if(history.state&&history.state.chat)history.back()};var dg=box.querySelector('#chatDong');function mb(){dg.textContent=innerWidth<=700?'✕ Đóng':'—'}mb();addEventListener('resize',mb);
 box.querySelector('#chatLon').onclick=function(){box.classList.toggle('lon')};
 function gui(m){mo();var go=function(){fr.contentWindow.postMessage(m,location.origin)};fr.contentDocument&&fr.contentDocument.readyState==='complete'?go():setTimeout(go,900)}
 function taiLib(){return window.html2canvas?Promise.resolve():new Promise(function(ok,no){var s=document.createElement('script');s.src='/vendor/html2canvas.js';s.onload=ok;s.onerror=function(){no(new Error('Không tải được bộ chụp màn hình'))};document.head.appendChild(s)})}
 box.querySelector('#chatCap').onclick=function(){var bt=this;bt.textContent='Đang chụp...';box.style.visibility='hidden';nut.style.visibility='hidden';var sel=document.getElementById('chatSel');sel&&(sel.style.display='none');
  taiLib().then(function(){return html2canvas(document.body,{scale:1,useCORS:true,logging:false,ignoreElements:function(e){return e===box||e===nut}})}).then(function(c){box.style.visibility='';nut.style.visibility='';bt.textContent='📷 Chụp màn hình';
   var d=c.toDataURL('image/jpeg',0.82).split(',')[1];var ten='man-hinh-ERP-'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.jpg';gui({chat:'dinh-kem',ten:ten,loai:'image/jpeg',b64:d,text:''})}).catch(function(e){box.style.visibility='';nut.style.visibility='';bt.textContent='📷 Chụp màn hình';alert(e.message||'Chụp màn hình lỗi')})};
 // nút "Gửi qua chat" khi bôi đen chữ trên ERP
 var sb=document.createElement('button');sb.id='chatSel';sb.textContent='💬 Gửi qua chat';sb.style.cssText='position:fixed;z-index:99997;display:none;background:#2b1d17;color:#fff;border:0;border-radius:16px;padding:6px 12px;font:600 13px system-ui;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.35)';document.body.appendChild(sb);var selTxt='';
 document.addEventListener('mouseup',function(e){if(e.target===sb||box.contains(e.target))return;setTimeout(function(){var s=window.getSelection(),t=s?String(s).trim():'';if(t.length<2){sb.style.display='none';return}selTxt=t.slice(0,3000);var r=s.getRangeAt(0).getBoundingClientRect();sb.style.left=Math.min(innerWidth-130,Math.max(4,r.left))+'px';sb.style.top=Math.max(4,r.top-36)+'px';sb.style.display='block'},10)});
 sb.onmousedown=function(e){e.preventDefault()};sb.onclick=function(){sb.style.display='none';gui({chat:'chen-chu',text:selTxt})};
 // thông báo đẩy (Web Push)
 var swR=null,coPush='serviceWorker' in navigator&&'PushManager' in window;
 function hdr(){return {'content-type':'application/json','x-erp-token':encodeURIComponent(localStorage.getItem('erpTok')||'')}}
 function apiC(h,b){return fetch('/chat/api/'+h,{method:'POST',headers:hdr(),body:JSON.stringify(b||{})}).then(function(r){return r.json()})}
 function u8(b){var p='='.repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,'+').replace(/_/g,'/')),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
 function bell(on){var b=document.getElementById('chatBell');if(b){b.style.opacity=on?'1':'.45';b.title=on?'Thông báo đang BẬT trên máy này (bấm để tắt)':'Thông báo đang TẮT (bấm để bật)'}}
 function dkPush(){return navigator.serviceWorker.register('/sw.js').then(function(r){swR=r;return navigator.serviceWorker.ready}).then(function(r){return apiC('push-khoa').then(function(k){return r.pushManager.getSubscription().then(function(s){return s||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k.key)})})})}).then(function(s){return apiC('push-dk',{sub:s.toJSON()})}).then(function(){bell(true)})}
 function tatPush(){return navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}).then(function(s){if(!s)return;return apiC('push-huy',{endpoint:s.endpoint}).then(function(){return s.unsubscribe()})}).then(function(){bell(false)})}
 box.querySelector('#chatBell').onclick=function(){
  if(!coPush){alert('Trình duyệt này không hỗ trợ thông báo. Trên iPhone cần thêm ERP vào Màn hình chính trước.');return}
  if(Notification.permission==='denied'){alert('Thông báo đang bị chặn. Trên iPhone: Cài đặt > Thông báo > ERP Baliogo > Cho phép thông báo. Trên máy tính: bấm biểu tượng ổ khoá cạnh địa chỉ, chọn Thông báo = Cho phép.');return}
  if(Notification.permission!=='granted'){Notification.requestPermission().then(function(p){if(p!=='granted'){alert('Anh/chị chưa cho phép thông báo.');return}return dkPush().then(function(){alert('Đã bật thông báo tin nhắn mới trên máy này.')})}).catch(function(e){alert('Không bật được thông báo: '+(e.message||e))});return}
  navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}).catch(function(){return null}).then(function(s){
   if(s){return tatPush().then(function(){alert('Đã tắt thông báo trên máy này.')})}
   return dkPush().then(function(){alert('Đã bật thông báo tin nhắn mới trên máy này.')})}).catch(function(e){alert('Không bật được thông báo: '+(e.message||e))})};
 if(coPush){bell(false);navigator.serviceWorker.register('/sw.js').then(function(){return navigator.serviceWorker.ready}).then(function(r){return r.pushManager.getSubscription()}).then(function(s){if(s&&Notification.permission==='granted')dkPush()}).catch(function(){});
  navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.chat==='mo'){mo();fr.contentWindow.postMessage({chat:'mo-phong',p:e.data.p},location.origin)}})}
 var qs=new URLSearchParams(location.search).get('chat');if(qs){mo();setTimeout(function(){fr&&fr.contentWindow.postMessage({chat:'mo-phong',p:qs},location.origin)},1800)}
 window.addEventListener('message',function(e){if(e.origin!==location.origin)return;var d=e.data||{};
  if(d.chat==='goi'&&window.chatGoi){window.chatGoi(d.ma,d.ten)}
  if(d.chat==='vao'){inConv=!!d.on}
  if(d.chat==='xem'){box.classList.remove('on');if(typeof window.moLinkXem==='function')window.moLinkXem(d.x);else location.href='/?xem='+encodeURIComponent(d.x)}
  if(d.chat==='tim-phieu'){var ds=[],dm=null;try{ds=window.chatTimPhieu?window.chatTimPhieu(d.q):[]}catch(x){}try{if(!d.q&&window.chatPhieuDangXem)dm=window.chatPhieuDangXem()}catch(x){}fr.contentWindow.postMessage({chat:'ds-phieu',ds:ds,dangMo:dm?{tieu:dm.tieu}:null},location.origin)}
  if(d.chat==='lay-phieu'){var P=null;try{P=d.t?window.chatLayPhieu(d.t,d.id):(window.chatPhieuDangXem&&window.chatPhieuDangXem())}catch(x){}fr.contentWindow.postMessage(P?{chat:'phieu',P:P}:{chat:'phieu',loi:'Không lấy được nội dung phiếu này (có thể anh/chị chưa có quyền xem).'},location.origin)}
  });
 // kéo cửa sổ bằng thanh tiêu đề
 var tb=box.querySelector('.tb'),dx=0,dy=0,k=false;
 tb.onmousedown=function(e){if(e.target.tagName==='BUTTON')return;k=true;var r=box.getBoundingClientRect();dx=e.clientX-r.left;dy=e.clientY-r.top;fr&&(fr.style.pointerEvents='none');e.preventDefault()};
 document.addEventListener('mousemove',function(e){if(!k)return;box.style.left=Math.max(0,e.clientX-dx)+'px';box.style.top=Math.max(0,e.clientY-dy)+'px';box.style.right='auto';box.style.bottom='auto'});
 document.addEventListener('mouseup',function(){k=false;fr&&(fr.style.pointerEvents='')});
 function dem(){var t=localStorage.getItem('erpTok');if(!t)return;
  fetch('/chat/api/chua-doc',{method:'POST',headers:{'content-type':'application/json','x-erp-token':encodeURIComponent(t)},body:'{}'}).then(function(r){return r.json()}).then(function(j){var b=document.getElementById('chatBadge');if(!b||j.loi)return;b.style.display=j.n?'block':'none';b.textContent=j.n>99?'99+':j.n;try{if(navigator.setAppBadge){j.n?navigator.setAppBadge(j.n):navigator.clearAppBadge()}}catch(e){}
   var mo2=document.getElementById('chatBox').classList.contains('on')&&document.visibilityState==='visible';
   if(window.__chatN!==undefined&&j.n>window.__chatN&&!mo2)banner(j.n);window.__chatN=j.n}).catch(function(){})}
 function banner(n){var d=document.getElementById('chatBn');if(!d){d=document.createElement('div');d.id='chatBn';d.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:100000;background:#2b1d17;color:#fff;border-left:5px solid #F7A01A;border-radius:12px;padding:12px 16px;font:600 15px system-ui;box-shadow:0 8px 28px rgba(0,0,0,.45);max-width:92vw;cursor:pointer';d.onclick=function(){d.style.display='none';document.getElementById('chatNut').click()};document.body.appendChild(d)}
  d.textContent='💬 Có tin nhắn mới ('+n+' chưa đọc). Bấm để mở';d.style.display='block';clearTimeout(d._t);d._t=setTimeout(function(){d.style.display='none'},7000);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}
  try{var ac=new (window.AudioContext||window.webkitAudioContext)(),o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(ac.destination);o.start();setTimeout(function(){o.stop()},180)}catch(e){}}
 dem();setInterval(dem,6000);
}catch(e){}})();
;(function(){try{
var ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}]};
var cs=document.createElement('style');cs.textContent='#goiBox{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:100001;background:#2b1d17;color:#fff;border-radius:16px;padding:14px 18px;min-width:260px;max-width:92vw;box-shadow:0 10px 40px rgba(0,0,0,.5);font:14px system-ui;display:none;text-align:center}#goiBox.on{display:block}#goiBox b{font-size:16px;display:block;margin-bottom:2px}#goiBox small{color:#ddd}#goiBox .bt{margin-top:12px;display:flex;gap:10px;justify-content:center}#goiBox button{border:0;border-radius:24px;padding:10px 18px;font:600 14px system-ui;cursor:pointer;color:#fff}#goiBox .ok{background:#1aa260}#goiBox .no{background:#E2231F}#goiBox .mu{background:#555}';document.head.appendChild(cs);
var bx=document.createElement('div');bx.id='goiBox';document.body.appendChild(bx);
var au=document.createElement('audio');au.autoplay=true;au.setAttribute('playsinline','');document.body.appendChild(au);
var pc=null,ms=null,cid=null,peer=null,peerTen='',tmr=null,t0=0,ringT=null,ac=null,ringI=null,pending=null,muted=false;
function tok(){return localStorage.getItem('erpTok')}
function api(h,b){var t=tok();if(!t)return Promise.reject();return fetch('/chat/api/'+h,{method:'POST',headers:{'content-type':'application/json','x-erp-token':encodeURIComponent(t)},body:JSON.stringify(b||{})}).then(function(r){return r.json()})}
function send(m){return api('goi',{den:peer,m:Object.assign({id:cid},m)})}
function bip(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=480;g.gain.value=.15;o.connect(g);g.connect(ac.destination);o.start();setTimeout(function(){o.stop()},350)}catch(e){}}
function ring(on){clearInterval(ringI);if(on){bip();ringI=setInterval(bip,1600)}}
function ui(h){bx.innerHTML=h;bx.classList.add('on')}
function an(){bx.classList.remove('on');bx.innerHTML=''}
function dung(gui,ly){ring(false);clearTimeout(ringT);clearInterval(tmr);if(gui&&peer&&cid)send({t:'end',ly:ly||''}).catch(function(){});if(pc){try{pc.close()}catch(e){}pc=null}if(ms){ms.getTracks().forEach(function(t){t.stop()});ms=null}au.srcObject=null;var cu=cid;cid=null;pending=null;muted=false;if(ly){ui('<b>'+(peerTen||'')+'</b><small>'+ly+'</small>');setTimeout(function(){if(!cid)an()},2500)}else an();peer=null}
function dangGoi(){var s=Math.floor((Date.now()-t0)/1000);var el=document.getElementById('goiT');if(el)el.textContent=('0'+Math.floor(s/60)).slice(-2)+':'+('0'+s%60).slice(-2)}
function trongCuoc(){ui('<b>'+peerTen+'</b><small id="goiT">00:00</small><div class="bt"><button class="mu" id="goiMu">'+(muted?'🔇 Bật mic':'🎤 Tắt mic')+'</button><button class="no" id="goiEnd">📞 Kết thúc</button></div>');document.getElementById('goiEnd').onclick=function(){dung(true,'Đã kết thúc cuộc gọi')};document.getElementById('goiMu').onclick=function(){muted=!muted;if(ms)ms.getAudioTracks().forEach(function(t){t.enabled=!muted});trongCuoc()};dangGoi()}
function taoPc(){pc=new RTCPeerConnection(ICE);ms.getTracks().forEach(function(t){pc.addTrack(t,ms)});pc.ontrack=function(e){au.srcObject=e.streams[0];au.play&&au.play().catch(function(){})};pc.onconnectionstatechange=function(){if(!pc)return;if(pc.connectionState==='connected'){clearTimeout(ringT);t0=Date.now();clearInterval(tmr);tmr=setInterval(dangGoi,1000);trongCuoc()}else if(pc.connectionState==='failed'){dung(true,'Mất kết nối cuộc gọi')}}}
function doiIce(){return new Promise(function(ok){if(pc.iceGatheringState==='complete')return ok();var f=false;function x(){if(f)return;f=true;ok()}pc.onicegatheringstatechange=function(){if(pc.iceGatheringState==='complete')x()};setTimeout(x,4000)})}
function mic(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return Promise.reject(new Error('Trình duyệt không hỗ trợ gọi thoại (cần mở bằng https).'));return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
window.chatGoi=function(ma,ten){if(cid){return}peer=String(ma);peerTen=ten||ma;cid='c'+Date.now()+Math.random().toString(36).slice(2,6);ui('<b>'+peerTen+'</b><small>Đang xin quyền micro…</small>');
 mic().then(function(s){ms=s;taoPc();return pc.createOffer({offerToReceiveAudio:true})}).then(function(o){return pc.setLocalDescription(o)}).then(doiIce).then(function(){return send({t:'offer',sdp:pc.localDescription.sdp})}).then(function(){ui('<b>'+peerTen+'</b><small>Đang đổ chuông…</small><div class="bt"><button class="no" id="goiEnd">📞 Huỷ</button></div>');document.getElementById('goiEnd').onclick=function(){dung(true,'Đã huỷ cuộc gọi')};ringT=setTimeout(function(){dung(true,'Không ai nghe máy')},45000)}).catch(function(e){var m=e&&e.message?e.message:'Không gọi được (kiểm tra quyền micro).';dung(false,m)})};
function den(m){if(cid){api('goi',{den:m.tu,m:{t:'end',id:m.id,ly:'busy'}});return}cid=m.id;peer=m.tu;peerTen=m.ten||m.tu;pending=m;ring(true);ui('<b>📞 '+peerTen+'</b><small>đang gọi cho anh/chị…</small><div class="bt"><button class="ok" id="goiOk">Nghe</button><button class="no" id="goiNo">Từ chối</button></div>');
 document.getElementById('goiNo').onclick=function(){dung(true,'')};
 document.getElementById('goiOk').onclick=function(){ring(false);ui('<b>'+peerTen+'</b><small>Đang kết nối…</small>');mic().then(function(s){ms=s;taoPc();return pc.setRemoteDescription({type:'offer',sdp:pending.sdp})}).then(function(){return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)}).then(doiIce).then(function(){return send({t:'answer',sdp:pc.localDescription.sdp})}).then(function(){ringT=setTimeout(function(){if(pc&&pc.connectionState!=='connected')dung(true,'Không nối được cuộc gọi')},20000)}).catch(function(e){dung(true,e&&e.message?e.message:'Không nghe được (kiểm tra quyền micro).')})};
 ringT=setTimeout(function(){dung(false,'Cuộc gọi nhỡ')},45000)}
function poll(){if(!tok())return;api('goi-poll').then(function(j){(j.e||[]).forEach(function(m){
 if(m.t==='offer')den(m);
 else if(m.id!==cid)return;
 else if(m.t==='answer'&&pc){clearTimeout(ringT);ui('<b>'+peerTen+'</b><small>Đang kết nối…</small>');pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(function(){dung(true,'Lỗi kết nối')})}
 else if(m.t==='end'){dung(false,m.ly==='busy'?'Máy bận':(pending&&!pc?'Cuộc gọi nhỡ':'Cuộc gọi đã kết thúc'))}})}).catch(function(){})}
setInterval(poll,2000);
}catch(e){console.error('goi',e)}})();

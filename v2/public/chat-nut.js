(function(){try{
 if(location.pathname!=='/'||window.__chatNut)return;window.__chatNut=1;
 var css=document.createElement('style');css.textContent='#chatNut{position:fixed;right:18px;bottom:18px;z-index:99998;width:54px;height:54px;border-radius:50%;background:#F7A01A;color:#fff;font-size:24px;border:0;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}#chatNut i{position:absolute;top:-4px;right:-4px;background:#E2231F;color:#fff;font:600 11px system-ui;border-radius:10px;min-width:18px;padding:2px 5px;font-style:normal;display:none}#chatBox{position:fixed;right:18px;bottom:84px;z-index:99999;width:820px;height:600px;max-width:calc(100vw - 16px);max-height:calc(100vh - 100px);background:#fff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.4);display:none;flex-direction:column;overflow:hidden;border:1px solid #d9d9d9}#chatBox.on{display:flex}#chatBox .tb{background:#2b1d17;color:#fff;font:600 14px system-ui;padding:8px 12px;display:flex;align-items:center;gap:8px;cursor:move}#chatBox .tb span{flex:1}#chatBox .tb button{background:none;border:0;color:#fff;font-size:16px;cursor:pointer;padding:2px 8px}#chatBox iframe{flex:1;border:0;width:100%}#chatBox.lon{width:calc(100vw - 36px);height:calc(100vh - 100px)}@media(max-width:700px){#chatBox{right:0;bottom:0;width:100vw;height:100vh;max-height:none;border-radius:0}}';document.head.appendChild(css);
 var nut=document.createElement('button');nut.id='chatNut';nut.title='Chat nội bộ';nut.innerHTML='💬<i id="chatBadge"></i>';
 var box=document.createElement('div');box.id='chatBox';box.innerHTML='<div class="tb"><span>💬 Chat nội bộ</span><button id="chatCap" title="Chụp màn hình ERP đang xem và đính vào tin nhắn">📷 Chụp màn hình</button><button id="chatLon" title="Phóng to / thu nhỏ">⤢</button><button id="chatDong" title="Thu nhỏ xuống nút chat">—</button></div>';
 var fr=null;
 function mo(){if(!fr){fr=document.createElement('iframe');fr.src='/chat?nhung=1';box.appendChild(fr)}box.classList.add('on');}
 nut.onclick=function(){box.classList.contains('on')?box.classList.remove('on'):mo()};
 document.body.appendChild(box);document.body.appendChild(nut);
 box.querySelector('#chatDong').onclick=function(){box.classList.remove('on')};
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
 // kéo cửa sổ bằng thanh tiêu đề
 var tb=box.querySelector('.tb'),dx=0,dy=0,k=false;
 tb.onmousedown=function(e){if(e.target.tagName==='BUTTON')return;k=true;var r=box.getBoundingClientRect();dx=e.clientX-r.left;dy=e.clientY-r.top;fr&&(fr.style.pointerEvents='none');e.preventDefault()};
 document.addEventListener('mousemove',function(e){if(!k)return;box.style.left=Math.max(0,e.clientX-dx)+'px';box.style.top=Math.max(0,e.clientY-dy)+'px';box.style.right='auto';box.style.bottom='auto'});
 document.addEventListener('mouseup',function(){k=false;fr&&(fr.style.pointerEvents='')});
 function dem(){var t=localStorage.getItem('erpTok');if(!t)return;
  fetch('/chat/api/chua-doc',{method:'POST',headers:{'content-type':'application/json','x-erp-token':encodeURIComponent(t)},body:'{}'}).then(function(r){return r.json()}).then(function(j){var b=document.getElementById('chatBadge');if(!b||j.loi)return;b.style.display=j.n?'block':'none';b.textContent=j.n>99?'99+':j.n}).catch(function(){})}
 dem();setInterval(dem,15000);
}catch(e){}})();

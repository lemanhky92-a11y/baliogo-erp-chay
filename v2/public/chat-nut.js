(function(){try{
 if(location.pathname!=='/'||window.__chatNut)return;window.__chatNut=1;
 var a=document.createElement('a');a.href='/chat';a.title='Chat nội bộ';
 a.style.cssText='position:fixed;right:14px;bottom:14px;z-index:99999;background:#F7A01A;color:#fff;font:600 15px system-ui,sans-serif;padding:10px 14px;border-radius:24px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.3)';
 a.innerHTML='💬 Chat <span id="chatBadge" style="display:none;background:#E2231F;border-radius:10px;padding:1px 7px;margin-left:4px;font-size:12px"></span>';
 document.body.appendChild(a);
 function dem(){var t=localStorage.getItem('erpTok');if(!t)return;
  fetch('/chat/api/chua-doc',{method:'POST',headers:{'content-type':'application/json','x-erp-token':encodeURIComponent(t)},body:'{}'}).then(function(r){return r.json()}).then(function(j){var b=document.getElementById('chatBadge');if(!b||j.loi)return;b.style.display=j.n?'inline':'none';b.textContent=j.n>99?'99+':j.n}).catch(function(){})}
 dem();setInterval(dem,20000);
}catch(e){}})();

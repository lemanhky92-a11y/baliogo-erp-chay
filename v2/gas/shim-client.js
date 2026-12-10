// Thay google.script.run / google.script.url của Google Apps Script bằng gọi máy chủ mới (POST /rpc).
(function(){
 function mk(ok,fail){return new Proxy({},{get:function(_,n){
  if(n==='withSuccessHandler')return function(f){return mk(f,fail)};
  if(n==='withFailureHandler')return function(f){return mk(ok,f)};
  if(n==='withUserObject')return function(){return mk(ok,fail)};
  return function(){var a=[].slice.call(arguments);
   fetch('/rpc',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fn:n,args:a})})
    .then(function(r){return r.json().then(function(j){if(!r.ok||j.loi)throw new Error(j.loi||('HTTP '+r.status));return j})})
    .then(function(j){ok&&ok(j.kq)}).catch(function(e){fail?fail(e):console.error(e)});};}})}
 window.google={script:{run:mk(null,null),url:{getLocation:function(cb){var p={},ps={};new URLSearchParams(location.search).forEach(function(v,k){p[k]=v;(ps[k]=ps[k]||[]).push(v)});cb({parameter:p,parameters:ps,hash:location.hash.replace(/^#/,''),queryString:location.search.replace(/^\?/,'')})}}}};
})();

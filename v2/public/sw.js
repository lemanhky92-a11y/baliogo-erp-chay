self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('push',function(e){var d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  return self.registration.showNotification(d.t||'Tin nhắn mới',{body:d.b||'',tag:d.g||('chat-'+(d.p||'')),renotify:true,icon:'/icons/i192.png',badge:'/icons/i192.png',data:{p:d.p,m:d.m,u:d.u}})}))});
self.addEventListener('notificationclick',function(e){e.notification.close();var dt=e.notification.data||{},p=dt.p,m=dt.m;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  if(dt.u){for(var j=0;j<cs.length;j++){if(cs[j].url.indexOf(location.origin+'/chat')!==0&&cs[j].navigate)return cs[j].navigate(dt.u).then(function(c){return c&&c.focus()})}return self.clients.openWindow(dt.u)} // thông báo phê duyệt: mở ERP mục Phê duyệt
  for(var i=0;i<cs.length;i++){if(cs[i].url.indexOf(location.origin+'/chat')===0){cs[i].postMessage({chat:'mo',p:p,t:m});return cs[i].focus()}}
  return self.clients.openWindow('/chat?p='+(p||'')+(m?'&t='+m:''))}))});

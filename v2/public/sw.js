self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('push',function(e){var d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  if(cs.some(function(c){return c.visibilityState==='visible'&&c.focused}))return;
  return self.registration.showNotification(d.t||'Tin nhắn mới',{body:d.b||'',tag:'chat-'+(d.p||''),renotify:true,icon:'/chat-icon.png',data:{p:d.p}})}))});
self.addEventListener('notificationclick',function(e){e.notification.close();var p=e.notification.data&&e.notification.data.p;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  for(var i=0;i<cs.length;i++){if(cs[i].url.indexOf(location.origin)===0){cs[i].postMessage({chat:'mo',p:p});return cs[i].focus()}}
  return self.clients.openWindow('/?chat='+(p||'1'))}))});

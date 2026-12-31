self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('push',function(e){var d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  return self.registration.showNotification(d.t||'Tin nhắn mới',{body:d.b||'',tag:d.g||('chat-'+(d.p||'')),renotify:true,icon:'/icons/i192.png',badge:'/icons/i192.png',data:{p:d.p,m:d.m,u:d.u}})}))});
self.addEventListener('notificationclick',function(e){e.notification.close();var dt=e.notification.data||{},p=dt.p,m=dt.m;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  if(dt.u){for(var j=0;j<cs.length;j++){if(cs[j].url.indexOf(location.origin+'/chat')!==0&&cs[j].navigate)return cs[j].navigate(dt.u).then(function(c){return c&&c.focus()})}return self.clients.openWindow(dt.u)} // thông báo phê duyệt: mở ERP mục Phê duyệt
  // 31/12: khung chat nhúng (?nhung=1) không nghe tin từ SW nên trước đây bấm thông báo chỉ mở tin cuối nhóm; gửi cho trang chat riêng, không có thì trang ERP chính (chat-nut.js chuyển tiếp kèm số tin)
  var tr=function(c){var u=new URL(c.url);return u.searchParams.get('nhung')?'':u.pathname};
  for(var k=0;k<2;k++)for(var i=0;i<cs.length;i++){if(tr(cs[i])===(k?'/':'/chat')){cs[i].postMessage({chat:'mo',p:p,t:m});return cs[i].focus()}}
  return self.clients.openWindow('/chat?p='+(p||'')+(m?'&t='+m:''))}))});

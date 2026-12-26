/* NBA 經理人・離線版＋手機通知
   離線：只管遊戲本身（index.html、icon.png），其他網址一律不碰（跟以前一樣）
   通知（2026-12-26 S4）：收到線上聯盟伺服器送來的通知就顯示；點通知打開遊戲 */
const C='nba-manager';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 const sc=new URL(self.registration.scope).pathname,p=u.pathname,app=(p===sc||p===sc+'index.html'),icon=(p===sc+'icon.png');if(!app&&!icon)return;
 e.respondWith((async()=>{const cache=await caches.open(C),key=app?sc+'index.html':p,hit=await cache.match(key),oldP=hit&&app?hit.clone().text():Promise.resolve(null);
  const net=(async()=>{try{const res=await fetch(u.href,{cache:'no-store'});if(!res.ok)return null;
    if(app){const t=await res.text();if(t.lastIndexOf('</html>')<0)return null;/* 沒下載完整：不換、繼續用手機裡的 */
     const old=await oldP.catch(()=>null);await cache.put(key,new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}}));
     if(old!==null&&old!==t){const cl=await self.clients.matchAll();cl.forEach(c=>c.postMessage({nbaUpdated:1}));}
     return new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}});}
    await cache.put(key,res.clone());return res;}catch(err){return null;}})();
  if(hit){e.waitUntil(net);return hit;}
  const n=await net;return n||fetch(r);})());});

/* ---- 手機通知 ---- */
const NBA_SRV_DEF='https://nba-league.ben880722.workers.dev';
async function nbaSrv(){try{const c=await caches.open('nba-cfg');const r=await c.match('srv');if(r){const t=(await r.text()).trim();if(t)return t;}}catch(e){}return NBA_SRV_DEF;}
self.addEventListener('message',e=>{const d=e.data||{};if(d.nbaSrv)e.waitUntil(caches.open('nba-cfg').then(c=>c.put('srv',new Response(String(d.nbaSrv)))));});
self.addEventListener('push',e=>{e.waitUntil((async()=>{let L=[];
  try{const d=e.data?e.data.json():null;if(d&&d.title)L=[d];}catch(err){}
  if(!L.length){/* 讀不到內容（備用）：用自己的訂閱網址去伺服器拿 */try{const s=await self.registration.pushManager.getSubscription();if(s){const r=await fetch(await nbaSrv(),{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({op:'pull',ep:s.endpoint})});const j=await r.json();if(j&&j.ok)L=j.notes||[];}}catch(err){}}
  if(!L.length)L=[{title:'NBA 經理人',body:'線上聯盟有事情需要你，打開遊戲看看',tag:'nba'}];
  const sc=self.registration.scope;
  for(const n of L.slice(0,3))await self.registration.showNotification(n.title||'NBA 經理人',{body:n.body||'',tag:n.tag||undefined,renotify:!!n.tag,icon:sc+'icon.png',badge:sc+'icon.png',data:{url:n.url||sc}});
 })());});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||self.registration.scope;
 e.waitUntil((async()=>{const cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});const want=new URL(url,self.registration.scope).pathname;
  for(const c of cl){try{if(new URL(c.url).pathname===want&&'focus' in c)return c.focus();}catch(err){}}
  for(const c of cl){if('focus' in c){try{await c.navigate(url);}catch(err){}return c.focus();}}
  return self.clients.openWindow(url);})());});

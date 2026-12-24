#!/usr/bin/env python3
import json,base64,os
G='/home/claude/game/'
man=json.load(open(G+'assets/assets.json'))
assets={k:'data:image/webp;base64,'+base64.b64encode(open(G+'assets/'+v,'rb').read()).decode() for k,v in man.items()}
data=open(G+'build/data.json').read(); chits=open(G+'build/chits.json').read()
files=['core','rules','phases1','ship','phases2','effects','phases3','endgame','ai']
js='\n'.join(open(G+'engine/%s.js'%f).read() for f in files)+'\n'+open(G+'ui/ui.js').read()
t=open(G+'ui/template.html').read()
t=t.replace('__ASSETS__',json.dumps(assets)).replace('__DATA__',data).replace('__CHITS__',chits).replace('__JS__',js.replace('</script>','<\\/script>'))
open(G+'dist/interstellar.html','w').write(t); print(round(len(t)/1e6,2),'MB')

import hashlib
ver=hashlib.sha1(t.encode()).hexdigest()[:10]
open(G+'sw.js','w').write('''const VER="%s";const CACHE="interstellar-"+VER;
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(["./","index.html","manifest.webmanifest"])))});
self.addEventListener("message",e=>{if(e.data==="SKIP_WAITING")self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
'''%ver)
print('sw',ver)

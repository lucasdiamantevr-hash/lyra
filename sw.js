const prefix = 'lyra-shell-' + self.registration.scope + ':';
const cacheName = prefix + '5.4-google';
const shell = [
  './index.html','./estilo.css','./conteudo.js','./conteudo.json','./progresso.js',
  './percurso.js','./correcao.js','./aulas.js','./ia.js','./estudo.js','./fonetica-dados.js','./fonetica.js','./pronuncia-audio.js','./pronuncia-visual.js','./pronuncia-ui.js','./pronuncia.css','./treino.js','./app.js','./design.js','./audio-player.js','./audio-catalog.js','./audio.css','./editorial.js','./editorial.css','./atlas-ilustracoes.svg','./design.css','./conhecimento.js','./arte-simbolo.svg','./arte-constelacao.svg','./arte-mapa.svg','./instalacao.js','./manifest.webmanifest',
  './icone-180.png','./icone-192.png','./icone-512.png'
];
const resources = new Set(shell.map(path => new URL(path,self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(shell.map(path => new Request(path,{cache:'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET')return;
  const url = new URL(event.request.url);
  url.search='';url.hash='';
  const index = new URL('./index.html',self.registration.scope).href;
  const entry = event.request.mode==='navigate' && url.href===self.registration.scope ? index : url.href;
  if(!resources.has(entry))return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(entry)) || fetch(event.request);
  })());
});

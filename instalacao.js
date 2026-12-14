if ('serviceWorker' in navigator && ['http:','https:'].includes(location.protocol)) {
  const status = document.querySelector('#offline-status');
  function setStatus(text) { status.hidden=false;status.textContent=text; }
  navigator.serviceWorker.register('./sw.js').then(registration=>{
    function updateStatus() {
      if(registration.waiting&&navigator.serviceWorker.controller) {
        setStatus('Atualização disponível. Feche todas as janelas da Lyra e abra novamente.');
      } else if(navigator.serviceWorker.controller) {
        setStatus('Disponível offline neste dispositivo.');
      }
    }
    registration.addEventListener('updatefound',()=>{
      registration.installing?.addEventListener('statechange',updateStatus);
    });
    navigator.serviceWorker.addEventListener('controllerchange',updateStatus);
    updateStatus();
  }).catch(()=>setStatus('O modo offline não pôde ser configurado neste endereço.'));
}

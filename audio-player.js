const AudioLyra = (() => {
  const names={en:'Inglês',zh:'Mandarim',ja:'Japonês'};
  const phonetic=new Set(['tone','tone-neutral']);
  const simplify=t=>String(t).normalize('NFC').toLowerCase().replace(/[’‘]/gu,"'").replace(/[.!?。！？]+$/gu,'').replace(/\s+/gu,' ').trim();
  const search=t=>simplify(t).normalize('NFD').replace(/\p{M}/gu,'');
  let audio,url,ticket=0,active=null,mode='single',queue=[],sequence=0;
  const index=new Map(AudioCatalog.map(x=>[x.lang+':'+simplify(x.text), x]));
  const byId=new Map(AudioCatalog.map(x=>[x.id,x]));
  const prefsKey='lyra-audio-prefs-v1';
  let prefs={favorites:[],history:[],rate:1};
  try {
   const item=JSON.parse(localStorage.getItem(prefsKey)||'null');
   if(item) {
    if(Array.isArray(item.favorites))prefs.favorites=item.favorites.filter(x=>byId.has(x));
    if(Array.isArray(item.history))prefs.history=item.history.filter(x=>byId.has(x)).slice(0,50);
    if(typeof item.rate==='number'&&item.rate>=.65&&item.rate<=1.25)prefs.rate=item.rate;
   }
  }catch{}
  function persist(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs));}catch{}}
  function find(text,lang){return index.get(lang+':'+simplify(text));}
  function stop() {
    ticket++;mode='single';queue=[];active=null;
    if(audio){audio.pause();audio.removeAttribute('src');audio.load();}
    if(url){URL.revokeObjectURL(url);url=null;}
  }
  function ensure() {
    if(audio)return audio;
    audio=document.createElement('audio');
    audio.preload='none';
    audio.controls=true;
    audio.setAttribute('aria-label','Reprodutor da Lyra');
    audio.onended=()=>{
      const current=active;
      current?.status?.('Áudio concluído.');
      if(mode==='repeat'&&current){audio.currentTime=0;void audio.play().catch(()=>{});}
      if(mode==='sequence'&&queue[sequence+1]){sequence++;void playEntry(queue[sequence],prefs.rate,headerStatus,true);}
    };
    return audio;
  }
  function headerStatus(text){const status=document.querySelector('#audio-status');if(status)status.textContent=text;}
  const packCache='lyra-audio-packs-v1';
  function packURL(lang){return new URL('audio-'+lang+'.bin?v='+AudioPackRevision[lang],document.baseURI);}
  async function packFromCache(lang){
    if(!('caches' in window))return null;
    try{return await (await caches.open(packCache)).match(packURL(lang));}catch{return null;}
  }
  async function clip(entry) {
    const first=entry.offset,last=first+entry.bytes-1;
    const cached=await packFromCache(entry.lang);
    if(cached)return (await cached.blob()).slice(first,last+1,'audio/mpeg');
    const result=await fetch(packURL(entry.lang),{headers:{Range:'bytes='+first+'-'+last}});
    if(!result.ok)throw Error('Arquivo de áudio indisponível.');
    const body=await result.blob();
    if(result.status===206){
      if(body.size!==entry.bytes)throw Error('Áudio recebido incompleto.');
      return body.slice(0,body.size,'audio/mpeg');
    }
    if(body.size<last+1)throw Error('Pacote de áudio incompleto.');
    return body.slice(first,last+1,'audio/mpeg');
  }
  async function playEntry(entry,rate=1,status=headerStatus,preserve=false,onUnavailable) {
    if(!preserve){mode='single';queue=[];}
    const serial=++ticket,player=ensure();
    if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel();
    player.pause();player.removeAttribute('src');player.load();
    if(url){URL.revokeObjectURL(url);url=null;}
    active={entry,status};
    status('Carregando áudio…');
    const host=document.querySelector('#audio-player');
    if(!host&&document.body) {
      const dock=document.querySelector('#audio-dock')||document.createElement('div');
      dock.id='audio-dock';
      if(!dock.isConnected)document.body.append(dock);
      dock.replaceChildren(player);
    }
    try {
      const sound=await clip(entry);
      if(serial!==ticket)return false;
      url=URL.createObjectURL(sound);player.src=url;player.playbackRate=Number(rate)||1;
      player.onerror=()=>{if(serial===ticket){status('Não foi possível reproduzir este arquivo.');onUnavailable?.();}};
      try {await player.play();}
      catch(error){
       if(serial!==ticket)return false;
       if(error.name==='NotAllowedError'){status('Toque no botão de reprodução do player.');return true;}
       throw error;
      }
      if(serial!==ticket)return false;
      prefs.history=[entry.id,...prefs.history.filter(id=>id!==entry.id)].slice(0,50);
      persist();status('Áudio em reprodução.');
      return true;
    } catch(error){
      if(serial===ticket){status('Arquivo indisponível neste momento.');onUnavailable?.();}
      return false;
    }
  }
  async function savePack(lang,status) {
    if(!('caches' in window)){status('Use o ZIP se o navegador não oferecer cache offline.');return;}
    const target=packURL(lang),response=await fetch(target);
    if(!response.ok)throw Error('Não foi possível baixar o pacote.');
    const expected=AudioCatalog.filter(x=>x.lang===lang).reduce((n,x)=>Math.max(n,x.offset+x.bytes),0);
    const data=await response.blob();
    if(data.size!==expected)throw Error('O pacote chegou incompleto.');
    await (await caches.open(packCache)).put(target,new Response(data,{headers:{'Content-Type':'application/octet-stream'}}));
    status(names[lang]+' disponível offline neste dispositivo.');
  }
  function controls(text,lang,caption='Ouvir') {
    return `<button type="button" data-local-audio="${escape(text)}" data-audio-lang="${lang}">${caption}</button>`;
  }
  function bind(scope=view){
    scope.querySelectorAll('[data-local-audio]').forEach(b=>b.onclick=()=>{
     const lang=b.dataset.audioLang,text=b.dataset.localAudio;
     if(lang==='en')speak(text,1);else PronunciaAudio.speak(text,lang,false,message);
    });
  }
  function draw() {
    heading('Biblioteca de áudio',`<section class="audio-intro">${Editorial.art('flashcards','Cartões ilustrados de estudo')}<p>Pratique com MP3 sintéticos. Os materiais em mandarim e japonês estão sinalizados para revisão fonética.</p></section>
    <section class="card audio-filters"><label>Idioma<select id="audio-language">${Object.entries(names).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
    <label>Categoria<select id="audio-category"></select></label><label>Buscar<input type="search" id="audio-query" placeholder="Termo, tradução ou leitura"></label>
    <label>Exibir<select id="audio-filter"><option value="">Todos</option><option value="favorite">Favoritos</option><option value="history">Histórico</option></select></label></section>
    <section class="card"><div id="audio-player"></div><label>Velocidade<select id="audio-rate"><option value="0.65">0,65×</option><option value="0.8">0,8×</option><option value="1">1×</option><option value="1.25">1,25×</option></select></label>
    <div class="row"><button id="audio-repeat" aria-pressed="false">Repetir faixa</button><button id="audio-sequence">Reproduzir em sequência</button></div>
    <div class="row"><button id="audio-cache">Salvar idioma para ouvir offline</button><a href="audio-en.zip" id="audio-download" download>Baixar MP3 em ZIP</a></div>
    <p id="audio-status" role="status"></p></section><div id="audio-results"></div>`);
    const player=ensure();view.querySelector('#audio-player').append(player);
    const lang=view.querySelector('#audio-language'), category=view.querySelector('#audio-category'), query=view.querySelector('#audio-query'), filter=view.querySelector('#audio-filter');
    const rate=view.querySelector('#audio-rate'),result=view.querySelector('#audio-results'),repeat=view.querySelector('#audio-repeat');
    rate.value=String(prefs.rate);
    rate.onchange=()=>{prefs.rate=Number(rate.value);player.playbackRate=prefs.rate;persist();};
    let selection=[], visible=24;
    const categoryLabel={mtc:'Medicina Chinesa',aula:'Aulas',escuta:'Compreensão',pronuncia:'Pronúncia',tecnologia:'Tecnologia',cotidiano:'Cotidiano',dialogos:'Diálogos',kana:'Hiragana e katakana',numeros:'Números',vocabulario:'Vocabulário'};
    function show(){
      const pool=AudioCatalog.filter(x=>x.lang===lang.value&&(!category.value||x.category===category.value)&&
        search([x.text,x.pt,x.reading].join(' ')).includes(search(query.value)));
      selection=filter.value==='history'?prefs.history.map(id=>byId.get(id)).filter(x=>pool.includes(x)):
        filter.value==='favorite'?pool.filter(x=>prefs.favorites.includes(x.id)):pool;
      result.innerHTML=`<p class="muted">${selection.length} faixas</p>`+(selection.length?selection.slice(0,visible).map((x,i)=>{
        const favorite=prefs.favorites.includes(x.id);
        return `<article class="audio-track"><details><summary>Faixa ${i+1} · ${escape(categoryLabel[x.category]||x.category)} · ${x.seconds.toFixed(1)} s</summary><p lang="${x.lang}">${escape(x.text)}</p>${x.reading?'<p>'+escape(x.reading)+'</p>':''}${x.pt?'<details><summary>Tradução</summary><p>'+escape(x.pt)+'</p></details>':''}${x.guide?'<p>'+escape(x.guide)+'</p>':''}${x.review?'<small>Áudio sintético · revisão fonética pendente</small>':'<small>Áudio sintético</small>'}</details>
        <div class="row"><button data-track="${x.id}">Ouvir</button><button data-favorite="${x.id}" aria-pressed="${favorite}">${favorite?'Remover favorito':'Favoritar'}</button><button data-exercise-audio="${x.id}">Praticar</button></div></article>`;
      }).join(''):'<p>Nenhuma faixa encontrada.</p>')+(selection.length>visible?'<button id="more-audio">Mostrar mais</button>':'');
      result.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>{void playEntry(byId.get(b.dataset.track),prefs.rate);repeat.setAttribute('aria-pressed','false');});
      result.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>{
       const id=b.dataset.favorite;
       prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(x=>x!==id):[...prefs.favorites,id];persist();show();
      });
      result.querySelectorAll('[data-exercise-audio]').forEach(b=>b.onclick=()=>exercise(byId.get(b.dataset.exerciseAudio)));
      bindEvent(result,'#more-audio','click',()=>{visible+=24;show();});
    }
    function setLang(){
      const types=[...new Set(AudioCatalog.filter(x=>x.lang===lang.value).map(x=>x.category))];
      category.innerHTML='<option value="">Todas</option>'+types.map(x=>`<option value="${x}">${categoryLabel[x]||x}</option>`).join('');
      view.querySelector('#audio-download').href='audio-'+lang.value+'.zip';
      headerStatus('');visible=24;show();
      const selected=lang.value;void packFromCache(selected).then(value=>{if(value&&lang.isConnected&&lang.value===selected)headerStatus(names[selected]+' disponível offline neste dispositivo.');});
    }
    lang.onchange=setLang;category.onchange=filter.onchange=query.oninput=()=>{visible=24;show();};
    repeat.onclick=()=>{mode=mode==='repeat'?'single':'repeat';repeat.setAttribute('aria-pressed',String(mode==='repeat'));};
    view.querySelector('#audio-sequence').onclick=()=>{
      if(!selection.length)return;
      mode='sequence';queue=selection;sequence=0;repeat.setAttribute('aria-pressed','false');
      void playEntry(queue[0],prefs.rate,headerStatus,true);
    };
    view.querySelector('#audio-cache').onclick=async e=>{
      const button=e.currentTarget;button.disabled=true;headerStatus('Baixando pacote…');
      try{await savePack(lang.value,headerStatus);}catch(error){headerStatus(error.message);}
      finally{button.disabled=false;}
    };
    setLang();
  }
  function bindEvent(root,selector,event,fn){root.querySelector(selector)?.addEventListener(event,fn);}
  function exercise(entry){
    const tone=phonetic.has(entry.kind)&&entry.lang==='zh';
    const pool=AudioCatalog.filter(x=>x.lang===entry.lang&&x.id!==entry.id&&x.category===entry.category);
    const choices=[entry,...pool.slice(0,3)].sort((a,b)=>a.text.localeCompare(b.text));
    const correct=tone?(entry.kind==='tone-neutral'?0:Fonetica.toneNumbers(entry.reading)[0]):null;
    const translated=entry.pt&&choices.every(x=>x.pt);
    const images={'木':'madeira','火':'fogo','土':'terra','金':'metal','水':'agua','阴':'yin-yang','阳':'yin-yang','针灸':'acupuntura'};
    const illustration=images[entry.text];
    const englishGap=entry.lang==='en'&&entry.text.split(/\s+/).length>=4?entry.text.match(/^(\S+\s+)([\w’'-]+)([\s\S]+)$/u):null;
    heading('Prática auditiva',`<section class="card"><button id="practice-audio">Ouvir referência</button><p id="audio-status" role="status"></p>
    ${tone?'<p>Qual tom está sendo praticado? No tom neutro, escute a última sílaba.</p><div class="row">'+[1,2,3,4,0].map(n=>`<button data-tone="${n}">${n||'Neutro'}</button>`).join('')+'</div>':
      '<p>Identifique o que ouviu.</p><div class="row">'+choices.map(x=>`<button data-choice="${x.id}">${escape(translated?x.pt:x.text)}</button>`).join('')+'</div>'}
    <p id="practice-answer" role="status"></p>
    ${illustration?'<p>Associe a faixa ouvida a uma figura.</p><div class="audio-images">'+[illustration,...Object.values(images).filter(a=>a!==illustration).filter((a,i,arr)=>arr.indexOf(a)===i).slice(0,2)].sort().map(id=>`<button data-audio-image="${id}" aria-label="Ilustração de ${id}">${Editorial.art(id)}</button>`).join('')+'</div><p id="audio-image-feedback" role="status"></p>':''}
    ${englishGap?`<p lang="en">${escape(englishGap[1])} ___ ${escape(englishGap[3].trim())}</p><label>Complete a lacuna<input id="gap-audio" autocomplete="off"></label><button id="gap-check">Conferir lacuna</button><p id="gap-feedback" role="status"></p>`:''}
    <label>Ditado ou tradução<textarea id="practice-dictation" maxlength="800"></textarea></label><button id="practice-check">Conferir resposta</button><p id="practice-feedback" role="status"></p>
    <details><summary>Ver transcrição e tradução</summary><p lang="${entry.lang}">${escape(entry.text)}</p><p>${escape(entry.reading+' '+entry.pt)}</p>${illustration?Editorial.art(illustration):''}</details>
    <p>Para shadowing, ouça uma vez, depois repita acompanhando o ritmo.</p><button id="practice-record">Gravar e comparar</button><button id="practice-stop" disabled>Parar gravação</button><audio id="practice-clip" controls hidden aria-label="Sua gravação local"></audio>
    <button id="practice-back">Voltar à biblioteca</button></section>`);
    view.querySelector('#practice-audio').onclick=()=>void playEntry(entry,prefs.rate);
    view.querySelector('#practice-back').onclick=()=>{PronunciaAudio.cleanup();go('Biblioteca de áudio');};
    view.querySelectorAll('[data-tone],[data-choice]').forEach(b=>b.onclick=()=>{
      view.querySelector('#practice-answer').textContent=(tone?Number(b.dataset.tone)===correct:b.dataset.choice===entry.id)?'Correto.':'Compare novamente com a referência.';
    });
    view.querySelectorAll('[data-audio-image]').forEach(b=>b.onclick=()=>{
      view.querySelector('#audio-image-feedback').textContent=b.dataset.audioImage===illustration?'A imagem corresponde à faixa.':'Ouça novamente e tente outra figura.';
    });
    if(englishGap)view.querySelector('#gap-check').onclick=()=>{
      const answer=view.querySelector('#gap-audio').value;
      if(answer.trim())view.querySelector('#gap-feedback').textContent=simplify(answer)===simplify(englishGap[2])?'Correto.':'Ouça novamente ou confira a transcrição.';
    };
    view.querySelector('#practice-check').onclick=()=>{
      const field=view.querySelector('#practice-dictation'), output=view.querySelector('#practice-feedback');
      if(!field.value.trim())return;
      output.textContent=[entry.text,entry.pt].filter(Boolean).some(x=>search(x)===search(field.value))?'Coincide com uma das referências.':'Compare com a transcrição ou tradução. Uma resposta diferente pode ser válida.';
    };
    const record=view.querySelector('#practice-record'),stopRecord=view.querySelector('#practice-stop');
    record.disabled=!PronunciaAudio.recordingAvailable();
    record.onclick=()=>{
      stop();record.disabled=true;
      void PronunciaAudio.record(t=>{headerStatus(t);stopRecord.disabled=!t.startsWith('Gravando');record.disabled=!stopRecord.disabled;},
        clipUrl=>{const target=view.querySelector('#practice-clip');if(target){target.src=clipUrl;target.hidden=false;}});
    };
    stopRecord.onclick=()=>PronunciaAudio.stop();
  }
  return {draw,find,playEntry,stop,controls,bind};
})();

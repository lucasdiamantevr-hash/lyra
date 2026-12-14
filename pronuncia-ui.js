const Pronuncia = (() => {
  const modeTitles={hanzi:'Ouvir e identificar a escrita',meaning:'Ouvir e identificar o sentido',tone:'Ouvir e identificar o tom',pinyin:'Romanização e escrita',repeat:'Ouvir e repetir',contrast:'Distinguir sons semelhantes'};
  let lang='zh',tab='base',choice=0,mode='hanzi',savedOnly=false,quiz=null,articulation='palatal',tone=0;
  const vocabulary=()=>FoneticaDados[lang];
  const today=()=>Percurso.day();
  function memory() {return state().phonetics??={saved:[],reviews:{}};}
  function update(id,ok) {
    const reviews=memory().reviews,key=id+':'+mode;
    reviews[key]=Fonetica.schedule(reviews[key],today(),ok);
    save();
  }
  function buttons(text,second='',secondLabel='Ouvir exemplo') {
    return `<div class="row"><button data-audio="${escape(text)}">Ouvir</button><button data-audio="${escape(text)}" data-slow>Ouvir devagar</button>${second?'<button data-audio="'+escape(second)+'">'+escape(secondLabel)+'</button>':''}</div>`;
  }
  function draw() {
    PronunciaAudio.cleanup();
    heading('Laboratório de pronúncia',`<div class="phonetics">
      <div class="row phonetics-switch" role="group" aria-label="Idioma">${[['zh','Mandarim'],['ja','Japonês']].map(([id,label])=>`<button data-lang="${id}" aria-pressed="${lang===id}">${label}</button>`).join('')}</div>
      <div class="row phonetics-switch" role="group" aria-label="Atividade">${[['base','Fundamentos'],['atlas','Vocabulário'],['quiz','Revisão auditiva']].map(([id,label])=>`<button data-tab="${id}" aria-pressed="${tab===id}">${label}</button>`).join('')}</div>
      <p id="sound-status" class="muted" role="status"></p>
      <details class="phonetics-voice"><summary>Disponibilidade de áudio</summary><p>Os exemplos usam as vozes do dispositivo. A redução de velocidade pode mudar o ritmo natural.</p><button id="check-voices">Verificar vozes disponíveis</button><p id="voices-result" role="status"></p></details>
      <div id="pronunciation-content"></div></div>`);
    for(const b of view.querySelectorAll('[data-lang]'))b.onclick=()=>{lang=b.dataset.lang;choice=0;mode='hanzi';quiz=null;draw();};
    for(const b of view.querySelectorAll('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;quiz=null;draw();};
    bind('#check-voices','click',()=>{
      const summary=[['zh','Mandarim'],['ja','Japonês']].map(([id,title])=>{
        const list=PronunciaAudio.available(id);
        return title+' '+(list.length?list.map(v=>v.name+' ('+v.lang+(v.localService?', local':'')+')').join(', '):'nenhuma voz compatível detectada');
      });
      view.querySelector('#voices-result').textContent=summary.join('. ')+'.';
    });
    if(tab==='base')drawBase();
    if(tab==='atlas')drawAtlas();
    if(tab==='quiz')drawQuiz();
    const status=view.querySelector('#sound-status');
    view.querySelectorAll('[data-audio]').forEach(b=>b.onclick=()=>PronunciaAudio.speak(b.dataset.audio,lang,b.hasAttribute('data-slow'),text=>{status.textContent=text;if(text==='Áudio concluído.')audioComplete();}));
  }
  function drawBase() {
    const pane=view.querySelector('#pronunciation-content');
    if(lang==='ja'){
      pane.innerHTML=Editorial.art('japones','Paisagem com montanha e ramo florido')+card('Vogais, ritmo e escrita',
        '<p>Conte moras, unidades rítmicas curtas. Uma vogal longa ocupa duas. っ indica um fechamento breve antes da consoante seguinte. ん ocupa sua própria mora. O japonês tem padrões de altura que variam por variedade e palavra; pratique primeiro duração e ritmo com os modelos.</p>'+
        '<p>Hiragana e katakana representam sons. Use o rōmaji como apoio inicial e volte à escrita japonesa ao praticar.</p>'+
        vocabulary().slice(0,5).map(([,written,roman,,,guide,example])=>`<section class="phonetics-row"><h3 lang="ja">${written} <small>${roman}</small></h3><p>${guide}</p>${buttons(example)}</section>`).join('')+
        '<h3>Compare uma mora a mais</h3><p lang="ja">おばさん · おばあさん</p>'+buttons('おばさん','おばあさん','Ouvir avó')+
        '<h3>Compare a pausa de っ</h3><p lang="ja">きて · きって</p>'+buttons('きて','きって','Ouvir com っ')+
        '<canvas id="mouth" width="400" height="195" role="img" aria-label="Esquema dos lábios para a vogal u japonesa">Lábios levemente comprimidos.</canvas><p id="mouth-guide"></p>');
      pane.querySelector('#mouth-guide').textContent=PronunciaVisual.mouth(pane.querySelector('#mouth'),'rounded');
      return;
    }
    const [number,label,roman,points]=FoneticaDados.tones[tone];
    const sound=['妈','麻','马','骂','你好吗？'][tone];
    pane.innerHTML=Editorial.art('mandarim','Rolo de papel com pinceladas caligráficas decorativas')+card('Como ler uma sílaba','<p><strong>qì</strong> combina a inicial <b>q</b>, a final <b>i</b> e o quarto tom. Em <b>hǎo</b>, h é a inicial, ao é a final e ˇ marca o terceiro tom. Uma sílaba pode começar diretamente pela final. Y e w também ajudam a escrever finais no início de sílabas.</p>')+
      card('Tons do mandarim',`<label>Escolha o tom<select id="tones">${FoneticaDados.tones.map(([n,label],i)=>`<option value="${i}" ${i===tone?'selected':''}>${n==='0'?'Neutro':'Tom '+n} · ${label}</option>`).join('')}</select></label>
      <p><strong>${roman}</strong> · ${label}</p><canvas id="tone" width="400" height="180" role="img" aria-label="Trajetória esquemática: ${label}">${label}</canvas>
      <div class="row"><button id="animate-tone">Animar curva</button></div>${buttons(sound)}`)+
      card('Língua, lábios e sopro',
        `<label>Posição da boca<select id="mouth-position"><option value="palatal">Palato · j/q/x</option><option value="retroflex">Ponta elevada · zh/ch/sh</option><option value="nasal">Dorso · final ng</option><option value="rounded">Lábios arredondados · ü</option><option value="open">Mandíbula aberta · a</option></select></label>
        <canvas id="mouth" width="400" height="195" role="img" aria-label="Esquema lateral da boca e da língua">A descrição de articulação segue abaixo.</canvas><p id="mouth-guide"></p>
        <p>O p aspirado libera um sopro perceptível. Tente usar um pedaço de papel próximo aos lábios e compare 八 bā com 趴 pā. As letras do pinyin não têm sempre o valor que têm em português.</p>
        <details><summary>Iniciais do pinyin</summary>${FoneticaDados.initials.map(([names,place,detail,a,b])=>`<section class="phonetics-row"><h3>${names} · ${place}</h3><p>${detail}</p>${buttons(a,b)}</section>`).join('')}</details>
        <details><summary>Finais do pinyin</summary>${FoneticaDados.finals.map(([names,detail,a])=>`<section class="phonetics-row"><h3>${names}</h3><p>${detail}</p>${buttons(a)}</section>`).join('')}</details>`)+
      card('Tons em contexto',
        '<p><b>你好</b> é escrito <b>nǐ hǎo</b>. Na fala, o primeiro terceiro tom normalmente se torna ascendente nesse par. Fora do isolamento, o terceiro tom muitas vezes fica baixo, sem subir até o fim.</p>'+buttons('你好')+
        '<p><b>不</b> é bù, mas antes de outro quarto tom como em <b>不是</b>, soa bú shì. <b>一</b> é yī em isolamento. Compare yí gè, antes de tom 4, e yì tiān, antes de tom 1.</p>'+buttons('不是。一个。一天。')+
        '<p>Em <b>你好吗？</b>, ma é neutro e geralmente curto. Sua altura depende do tom anterior.</p>'+buttons('你好吗？'));
    bind('#tones','change',e=>{tone=Number(e.target.value);draw();});
    const animate=PronunciaVisual.chart(pane.querySelector('#tone'),points);
    bind('#animate-tone','click',animate);
    const picker=pane.querySelector('#mouth-position');picker.value=articulation;
    const redrawMouth=()=>{articulation=picker.value;pane.querySelector('#mouth-guide').textContent=PronunciaVisual.mouth(pane.querySelector('#mouth'),articulation);};
    picker.onchange=redrawMouth;redrawMouth();
  }
  const illustrated=id=>FoneticaDados.zh.slice(0,10).some(c=>c[0]===id);
  const conceptCanvas=id=>illustrated(id)?'<canvas class="association-image" width="400" height="120" role="img" aria-label="Ilustração mnemônica do conceito"></canvas>':'';
  function drawAtlas() {
    const pane=view.querySelector('#pronunciation-content');
    const entries=vocabulary(),entry=entries[choice]||entries[0];
    const [id,written,roman,pt,en,guide,example,meaning,association]=entry,saved=memory().saved.includes(id);
    const toneInfo=lang==='zh'?Fonetica.toneNumbers(roman):[];
    pane.innerHTML=Editorial.art(Editorial.termArt[id]||(lang==='ja'?'japones':'mandarim'),pt)+card(lang==='zh'?'Mandarim em Medicina Chinesa':'Palavras e ritmo',
      `<label>Escolher termo<select id="pronunciation-word">${entries.map(([,text,pinyin,name],i)=>`<option value="${i}" ${i===choice?'selected':''}>${text} · ${pinyin} · ${name}</option>`).join('')}</select></label>
      <div class="phonetics-term"><strong lang="${lang==='zh'?'zh-Hans':'ja'}">${written}</strong><span>${roman}</span></div>
      <p>${pt} · <span lang="en">${en}</span></p><p>${guide}</p><p class="phonetics-association">${association}</p>${conceptCanvas(id)}
      ${toneInfo.length?'<div class="tone-chips">'+toneInfo.map((n,i)=>`<button data-word-tone="${n}" aria-label="Trajetória da sílaba ${i+1}, tom ${n}">${roman.split(/\s+/)[i]} · ${n||'neutro'}</button>`).join('')+'</div><canvas id="word-tone" width="400" height="180" role="img" aria-label="Trajetória tonal da sílaba selecionada"></canvas>':''}
      ${buttons(id==='particle'?example:(lang==='ja'?written.split(' / ')[0]:written))}
      <h3>Em contexto</h3><p lang="${lang==='zh'?'zh-Hans':'ja'}">${example}</p><p>${meaning}</p>${buttons(example)}
      <div class="row"><button id="mark-card" aria-pressed="${saved}">${saved?'Remover dos flashcards':'Adicionar aos flashcards'}</button><button id="practice-word">Ir para revisão auditiva</button></div>`)+
      card('Flashcard de recuperação',Editorial.fields(entry,lang))+card('Compare com a sua voz',recordingControls());
    Editorial.wireAssociations();
    if(illustrated(id))PronunciaVisual.concept(pane.querySelector('.association-image'),id);
    bind('#pronunciation-word','change',e=>{choice=Number(e.target.value);draw();});
    bind('#mark-card','click',()=>{memory().saved=saved?memory().saved.filter(x=>x!==id):[...memory().saved,id];save();draw();});
    bind('#practice-word','click',()=>{tab='quiz';quiz=null;draw();});
    if(toneInfo.length){
      const canvas=pane.querySelector('#word-tone');
      const drawTone=(n,animate=false)=>{
        const [,name,,points]=FoneticaDados.tones.find(t=>Number(t[0])===n);
        canvas.setAttribute('aria-label','Trajetória tonal: '+name);
        const run=PronunciaVisual.chart(canvas,points);if(animate)run();
      };
      drawTone(toneInfo[0]);
      pane.querySelectorAll('[data-word-tone]').forEach(b=>b.onclick=()=>drawTone(Number(b.dataset.wordTone),true));
    }
    bindRecording();
  }
  function recordingControls() {
    if(!PronunciaAudio.recordingAvailable())return '<p>O microfone não está disponível neste navegador ou endereço. Você pode repetir em voz alta e ouvir o modelo novamente.</p>';
    return '<p>Grave até 12 segundos. O áudio fica nesta tela e você compara com o modelo por conta própria.</p><div class="row"><button id="record">Gravar</button><button id="stop-record" disabled>Parar gravação</button></div><p id="record-status" role="status"></p><audio id="record-playback" aria-label="Sua gravação" controls hidden></audio>';
  }
  function bindRecording() {
    bind('#record','click',async e=>{
      const button=e.currentTarget, stop=view.querySelector('#stop-record'), clip=view.querySelector('#record-playback'), status=view.querySelector('#record-status');
      button.disabled=true;clip.hidden=true;clip.removeAttribute('src');
      await PronunciaAudio.record(text=>{
        status.textContent=text;stop.disabled=!text.startsWith('Gravando');button.disabled=!stop.disabled;
      },url=>{clip.src=url;clip.hidden=false;});
    });
    bind('#stop-record','click',()=>PronunciaAudio.stop());
  }
  function shuffled(list) {
    const output=[...list];
    for(let i=output.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[output[i],output[j]]=[output[j],output[i]];}
    return output;
  }
  function candidates() {
    let pool=vocabulary();
    if(mode==='tone')pool=pool.filter(c=>['mother','hemp','horse','scold','particle'].includes(c[0]));
    if(mode==='contrast')pool=pool.filter(c=>(lang==='zh'?['eight','lie','chicken','seven']:['obasan','obaasan','kite','kitte']).includes(c[0]));
    return savedOnly?pool.filter(c=>memory().saved.includes(c[0])):pool;
  }
  function question() {
    const pool=Fonetica.rank(candidates(),mode,memory().reviews,today());
    if(!pool.length)return null;
    const entry=pool.find(c=>c[0]!==quiz?.entry[0])||pool[0], [id,text,roman,pt]=entry;
    const display=c=>mode==='meaning'?c[3]:mode==='contrast'?c[2]:c[1];
    const partners={eight:'lie',lie:'eight',chicken:'seven',seven:'chicken',obasan:'obaasan',obaasan:'obasan',kite:'kitte',kitte:'kite'};
    const others=mode==='contrast'?[vocabulary().find(c=>c[0]===partners[id])]:shuffled(vocabulary().filter(c=>c[0]!==id)).slice(0,3);
    const options=mode==='tone'?FoneticaDados.tones.map(([n,label])=>[n,n==='0'?'Neutro':'Tom '+n+' · '+label]):
      shuffled([entry,...others]).map(c=>[c[0],display(c)]);
    return {entry,options,correct:mode==='tone'?String(Fonetica.toneNumbers(roman)[0]):id,
      audio:id==='particle'?entry[6]:(lang==='ja'?text.split(' / ')[0]:text),heard:false,result:null};
  }
  function drawQuiz() {
    const pane=view.querySelector('#pronunciation-content');
    const enabled=Object.entries(modeTitles).filter(([id])=>id!=='tone'||lang==='zh');
    const pool=candidates(),due=pool.filter(c=>memory().reviews[c[0]+':'+mode]?.due<=today()).length;
    if(!quiz)quiz=question();
    const q=quiz;
    const task=!q?'<p>Adicione cartões no vocabulário ou desmarque Somente meus flashcards.</p>':mode==='repeat'?
      `<p>Ouça, repita e compare. ${q.result===null?'':'A repetição foi registrada como autoavaliação.'}</p>${buttons(q.audio)}
      <p>${q.entry[1]} · ${q.entry[2]}</p>${recordingControls()}<div class="row"><button data-recall="yes" ${(q.result!==null||!q.heard)?'disabled':''}>Consegui repetir</button><button data-recall="no" ${(q.result!==null||!q.heard)?'disabled':''}>Preciso praticar</button></div>`:
      `<p>${mode==='pinyin'?'Escolha a escrita para '+q.entry[2]:mode==='contrast'?'Ouça e escolha a sílaba ou palavra que você ouviu.':mode==='tone'?'Identifique o tom de ma. Se ouvir uma frase, observe o ma final.':'Ouça antes de responder.'}</p>
      ${mode==='pinyin'?'':buttons(q.audio)}
      <div class="quiz-options">${q.options.map(([id,label])=>`<button data-answer="${id}" ${q.result!==null||(!q.heard&&mode!=='pinyin')?'disabled':''}>${escape(label)}</button>`).join('')}</div>
      ${q.result===null?'':`<p role="status">${q.result?'Correto.':'Compare com o modelo.'} <strong>${q.entry[1]} · ${q.entry[2]}</strong> · ${q.entry[3]}</p><p>${q.entry[5]}</p>${conceptCanvas(q.entry[0])}`}`;
    pane.innerHTML=card('Flashcards de pronúncia',`<label>Modalidade<select id="pronunciation-mode">${enabled.map(([id,name])=>`<option value="${id}" ${mode===id?'selected':''}>${name}</option>`).join('')}</select></label>
      <label class="row"><input id="only-saved" type="checkbox" ${savedOnly?'checked':''}>Somente meus flashcards</label>
      <p class="muted">${due} cartões com revisão disponível nesta modalidade.</p>${task}${q?.result!==null&&q?Editorial.fields(q.entry,lang):''}${q?'<button id="next-pronunciation">Próximo cartão</button>':''}`);
    Editorial.wireAssociations();
    const illustration=pane.querySelector('.association-image');
    if(illustration&&q)PronunciaVisual.concept(illustration,q.entry[0]);
    bind('#pronunciation-mode','change',e=>{mode=e.target.value;quiz=null;draw();});
    bind('#only-saved','change',e=>{savedOnly=e.target.checked;quiz=null;draw();});
    bind('#next-pronunciation','click',()=>{quiz=question();draw();});
    pane.querySelectorAll('[data-answer],[data-recall]').forEach(b=>b.onclick=()=>{
      if(!q||q.result!==null)return;
      q.result=b.dataset.answer?b.dataset.answer===q.correct:b.dataset.recall==='yes';
      update(q.entry[0],q.result);draw();
    });
    bindRecording();
  }
  function audioComplete(){
    if(tab!=='quiz'||!quiz||quiz.result!==null)return;
    quiz.heard=true;
    view.querySelectorAll('[data-answer],[data-recall]').forEach(b=>b.disabled=false);
  }
  return {draw,chooseLanguage(value){lang=value;tab='base';choice=0;quiz=null;mode='hanzi';},openReview(){tab="quiz";draw();}};
})();

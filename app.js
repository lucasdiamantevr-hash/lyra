const view = document.querySelector('#view');
const nav = document.querySelector('nav');
const notice = document.querySelector('#notice');
const state = () => Progress.state;
const groups = {
  Hoje:['Início','Aula guiada','Sessão diária'],
  Cursos:['Mapa do curso','Aula A1','Diagnóstico','Laboratórios','Montagem','Frases','Gramática','Vocabulário','Escuta','Fala','Pronúncia'],
  Biblioteca:['Biblioteca','Biblioteca de áudio','Cinco Movimentos','Atlas Zang Fu','Tecnologia','Simuladores'],
  Revisão:['Plano de revisão','Revisão guiada','Revisão','Erros','Flashcards','Revisão de pronúncia'],
  Lyra:['Central Lyra','Conversa','Configurar IA','Meu progresso','Progresso','Rotina']
};
const sections=Object.values(groups).flat();
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize = value => value.trim().toLowerCase().replace(/[’‘]/g,"'").normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.!?]+$/,'').replace(/\s+/g,' ');
const date = value => new Date(value).toLocaleDateString('pt-BR');
const dueErrors = () => Object.entries(state().errors).filter(([,x])=>new Date(x.due)<=new Date()).sort((a,b)=>b[1].count-a[1].count);
const count = () => Object.keys(state().attempts).length;
const exerciseTitle = x => x.type==='Reordenação' ? 'Reordene as palavras' : x.type;
let active = 'Início', exerciseType = '', exerciseIndex=0, timer;
function message(value) {
  notice.textContent=value;
  clearTimeout(timer);
  timer=setTimeout(()=>notice.textContent='',6000);
}
function save() { if(!Progress.save()) message('O navegador não conseguiu salvar. Exporte um backup antes de sair.'); }
function log(text) { state().history.unshift({date:new Date().toISOString(),message:text}); save(); }
function heading(title,body='') { view.innerHTML='<h1>'+title+'</h1>'+body; }
function card(title,body) { return '<section class="card"><h2>'+title+'</h2>'+body+'</section>'; }
function field(label,name,value='') { return `<label>${label}<textarea name="${name}" required>${escape(value)}</textarea></label>`; }
function action(label) { return '<button>'+label+'</button>'; }
function bind(selector,event,fn) { view.querySelector(selector)?.addEventListener(event,fn); }
function theme() {
  const light=state().theme==='light';
  document.documentElement.classList.toggle('light',light);
  document.querySelector('#theme').textContent=light?'Tema escuro':'Tema claro';
}
document.querySelector('#theme').onclick=()=>{state().theme=state().theme==='light'?'dark':'light';theme();save()};
function go(name) {
  AudioLyra.stop();
  if(['Pronúncia','Revisão de pronúncia','Biblioteca de áudio'].includes(active))PronunciaAudio.cleanup();
  active=name; render(); window.scrollTo(0,0); view.querySelector('h1').tabIndex=-1; view.querySelector('h1').focus({preventScroll:true});
}
for(const [name,[first]] of Object.entries(groups)) {
  const button=document.createElement('button');button.dataset.section=name;button.innerHTML=Design.icon(name)+'<span>'+name+'</span>';button.onclick=()=>go(first);nav.append(button);
}
function render() {
  const group=Object.keys(groups).find(key=>groups[key].includes(active));
  for(const button of nav.children) {
    if(button.dataset.section===group)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
  view.classList?.toggle('lesson-stage',['Aula guiada','Revisão guiada'].includes(active));
  screens[active]();
  if(['Início','Frases'].includes(active)){
    const anchor=view.querySelector('.editorial-hero')||view.querySelector('h1');
    anchor.insertAdjacentHTML('afterend',`<button id="praticar">${Editorial.art('ingles')}<span><small>PRÁTICA GUIADA</small><strong>Construa a frase</strong>24 desafios com pistas</span><b aria-hidden="true">›</b></button>`);
    bind('#praticar','click',()=>treino.abrir());
  }
  AudioLyra.bind();
}
function speak(text,speed) {
  const entry=AudioLyra.find(text,'en');
  if(entry){void AudioLyra.playEntry(entry,speed,message,false,()=>speakBrowser(text,speed));return;}
  speakBrowser(text,speed);
}
function speakBrowser(text,speed) {
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)) { message('Síntese de voz indisponível neste navegador.'); return; }
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='en-US';utterance.rate=Number(speed)||1;
  const voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en'));
  const voice=voices.find(v=>v.localService&&v.lang==='en-US')||voices.find(v=>v.localService)||voices[0];
  if(!voice){message('Nenhuma voz em inglês disponível no navegador.');return;}
  utterance.voice=voice;
  utterance.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))message('A voz do sistema não está disponível. Confira as vozes em inglês no dispositivo.');};
  speechSynthesis.speak(utterance);
}
function audioMarkup() { return '<div class="row"><button type="button" data-play>Ouvir de novo</button><label>Velocidade <select name="rate"><option value="0.7">0,7×</option><option value="0.85">0,85×</option><option selected value="1">1×</option></select></label></div>'; }
function setupAudio(container,text) { container.querySelector('[data-play]').onclick=()=>speak(text,container.querySelector('[name=rate]').value); }
function download(name,body,type) {
  const url=URL.createObjectURL(new Blob([body],{type}));
  const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const speakingPrompt='Você é Lyra, minha mentora de inglês. Comece perguntando “Where do you work?”. Faça uma pergunta por vez sobre a loja de informática, o que quero estudar e minha rotina. Deixe que eu termine. Explique em português um erro por vez, com exemplo, e me peça uma nova frase sem modelo.';
function report() {
  const guided=state().guided?.lesson?.done.map((x,i)=>Aulas.tasks[i].prompt+' | '+x.answer+' | '+x.detail+' | '+(x.assisted?'com apoio':'sem dica'))||[];
  const errors=Object.values(state().errors).map(x=>`${x.original} → ${x.correct} | ${x.reason} | ${x.count} ocorrência(s) | revisão ${date(x.due)}`);
  const attempts=content.exercises.filter(x=>state().attempts[x.id]).map(x=>`#${x.id} ${x.skill} | ${state().attempts[x.id].status} | ${state().attempts[x.id].response}`);
  const diagnostics=content.diagnostic.flatMap(([skill],i)=>state().diagnostic[i]?[skill+' | '+state().diagnostic[i].status]:[]);
  return ['Lyra, relatório de estudo','Aula A1 consolidada: '+(state().lesson?'sim':'em andamento'),'Aula guiada',...guided,'Exercícios',...attempts,'Diagnóstico e evidências',...diagnostics,...Percurso.scores.map(([label,ok,total])=>label+': '+ok+'/'+total),...Object.entries(state().personal?.tracks||{}).map(([id,x])=>Percurso.targets.find(t=>t[0]===id)[2]+' | recuperações espaçadas consecutivas: '+x.streak+' | revisão: '+x.due),'Erros e próximas revisões',...errors,'Próxima conversa',speakingPrompt].join('\n');
}
const screens={
'Início'(){
  const lesson=state().guided?.lesson;
  const due=Estudo.pending(state().personal?.tracks||{},Percurso.day()).length+dueErrors().length;
  const action=due?'Começar revisão':lesson?.finishedOn?'Explorar os laboratórios':lesson?'Retomar aula':'Começar aula';
  heading('Vamos praticar?',`<section class="lyra-hero editorial-hero"><div class="hero-copy"><p class="eyebrow">INGLÊS A1 · PRÓXIMA SESSÃO</p><h2>Como montar uma frase</h2><p>Identifique o papel de cada palavra e construa frases sobre trabalho, trilhas e viagens.</p><button id="today">${action}</button><p><small>${lesson?.done.length||0} de 8 atividades registradas</small></p></div>${Editorial.art('jornada','Um livro aberto ao pé de uma trilha entre montanhas').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}</section>
    <div class="study-links"><button id="today-plan">${dailyPlan().filter(x=>x.on).map(x=>x.label+' '+x.minutes+' min').join(' · ')||'Organizar idiomas de hoje'}</button><button id="today-review">${due===1?'1 revisão pendente':due+' revisões pendentes'}</button><button id="today-mentor">Conversar com Lyra</button></div>`);
  view.insertAdjacentHTML('beforeend','<section class="editorial-divider"><h2>Explore a Lyra</h2>'+Editorial.atlasLinks()+'</section>');wireJumps();
  bind('#today','click',()=>go(due?'Plano de revisão':lesson?.finishedOn?'Laboratórios':'Aula guiada'));
  bind('#today-plan','click',()=>go('Rotina'));
  bind('#today-review','click',()=>go('Plano de revisão'));bind('#today-mentor','click',()=>go('Conversa'));
},
'Biblioteca'(){Conhecimento.home();},
'Biblioteca de áudio'(){AudioLyra.draw();},
'Cinco Movimentos'(){Conhecimento.fases();},
'Atlas Zang Fu'(){Conhecimento.atlas();},
'Tecnologia'(){Conhecimento.tech();},
'Simuladores'(){Conhecimento.sim();},
'Central Lyra'(){
  heading('Lyra',`<div class="mentor editorial-mentor">${Editorial.art('lyra','Retrato editorial da mentora Lyra')}<p>Pratique uma conversa em inglês e receba feedback na situação escolhida.</p></div>`+
    jumpList([['Conversar com Lyra','Conversa'],['Configurar IA','Configurar IA'],['Meu progresso','Meu progresso']]));
  wireJumps();
},
'Aula guiada'(){drawGuided('lesson');},
'Revisão guiada'(){drawGuided('review');},
'Mapa do curso'(){
  heading('Curso', Editorial.section('ingles','Inglês','Percurso A1 e prática guiada.','Aula guiada')+Editorial.section('japones','Japonês','Vogais, duração e ritmo.','Pronúncia')+Editorial.section('mandarim','Mandarim','Pinyin, tons e vocabulário em contexto.','Pronúncia')+'<ol class="roadmap">'+Aulas.outline.map(([title,goal],i)=>`<li><h2>${title}</h2><p>${goal}</p>${i===0?'<button id="take-lesson">Abrir aula guiada</button>':'<small>Prevista no currículo</small>'}</li>`).join('')+'</ol>'+jumpList([['Ver níveis A1 a C2','Progresso'],['Ver diagnóstico','Diagnóstico'],['Ler aula original','Aula A1'],['Laboratórios e pronúncia','Laboratórios']]));
  wireJumps();bind('#take-lesson','click',()=>go('Aula guiada'));
},
'Laboratórios'(){
  heading('Praticar',jumpList([['Construir e transformar','Montagem'],['Banco de atividades','Frases'],['Biblioteca de áudio','Biblioteca de áudio'],['Gramática comparada','Gramática'],['Vocabulário contextualizado','Vocabulário'],['Escuta','Escuta'],['Fala','Fala'],['Pronúncia de mandarim e japonês','Pronúncia'],['Conversar com Lyra','Conversa']]));
  wireJumps();
},
'Plano de revisão'(){
  heading('Revisar',Editorial.art('memoria','Circuito ilustrado de recuperação da memória')+jumpList([['Recuperar frases sem consultar','Revisão guiada'],['Revisões do diário','Revisão'],['Consultar diário de erros','Erros'],['Praticar com flashcards','Flashcards'],['Flashcards de pronúncia','Revisão de pronúncia'],['Exercícios de áudio','Biblioteca de áudio']]));
  wireJumps();
},
'Rotina'(){
  const plan=dailyPlan();
  heading('Rotina de estudo',`<form id="study-plan" class="card">${plan.map((x,i)=>`<fieldset><legend>${x.label}</legend><label class="row"><input type="checkbox" name="on${i}" ${x.on?'checked':''}>Incluir na rotina</label><label>Minutos<input name="minutes${i}" type="number" min="1" max="180" value="${x.minutes}" required></label><label>Prioridade<input name="rank${i}" type="number" min="1" max="3" value="${x.rank}" required></label></fieldset>`).join('')}<button class="primary">Salvar rotina</button></form>`+
    jumpList([['Abrir aula de inglês','Aula guiada'],['Praticar japonês e mandarim','Pronúncia']]));
  wireJumps();
  bind('#study-plan','submit',e=>{
    e.preventDefault();
    state().studyPlan=plan.map((x,i)=>({id:x.id,on:e.target.elements['on'+i].checked,minutes:Number(e.target.elements['minutes'+i].value),rank:Number(e.target.elements['rank'+i].value)}));
    save();go('Início');
  });
},
'Meu progresso'(){
  const lesson=state().guided?.lesson;
  const correct=lesson?.done.filter(x=>x.status==='correct')||[];
  const independent=correct.filter(x=>!x.assisted&&x.source==='local').length;
  const retained=Object.values(state().personal?.tracks||{}).filter(x=>x.streak>=2).length;
  heading('Perfil',card('Evidências de aprendizagem',`<p>${independent} respostas locais corretas sem dica na aula guiada. ${correct.length-independent} respostas corretas com apoio ou avaliação contextual.</p><p>${retained} padrões com duas ou mais recuperações espaçadas consecutivas.</p>`)+jumpList([['Configurar IA','Configurar IA'],['Histórico, currículo e backup','Progresso'],['Editar rotina','Rotina']]));
  wireJumps();
},
'Pronúncia'(){Pronuncia.draw();},
'Revisão de pronúncia'(){Pronuncia.openReview();},
'Flashcards'(){drawFlashcards();},
'Montagem'(){drawBuilder();},
'Configurar IA'(){drawAI();},
'Conversa'(){drawConversation();},
'Sessão diária'(){ drawDaily(); },
'Diagnóstico'(){
  heading('Diagnóstico',(Percurso.scores.length?card('Primeira sessão diagnóstica','<ul>'+Percurso.scores.map(([label,ok,total])=>`<li>${label} <strong>${ok}/${total}</strong></li>`).join('')+'</ul><p>O desempenho foi melhor em contexto e com transformação. A escolha entre DO e ARE teve 8/8, enquanto formular perguntas sem apoio teve 2/5. A sessão diária usa produção independente e retomadas em outras datas como evidência de retenção.</p><button id="daily">Ir para sessão diária</button>'):'')+'<p>A1 é a hipótese inicial. Estes itens oferecem uma primeira amostra de cada competência.</p>'+content.diagnostic.map(([skill,prompt,answer,audio],i)=>`<form class="card" data-id="${i}"><h2>${skill}</h2><p>${prompt}</p>${audio?audioMarkup():''}${field('Sua resposta','response',state().diagnostic[i]?.response)}${action('Registrar resposta')}<p role="status">${escape(state().diagnostic[i]?.status)}</p></form>`).join(''));
  bind('#daily','click',()=>go('Sessão diária'));
  view.querySelectorAll('form').forEach((form,i)=>{
    const [, ,expected,audio]=content.diagnostic[i];if(audio)setupAudio(form,audio);
    form.onsubmit=e=>{
      e.preventDefault();const response=form.elements.response.value.trim();if(!response)return;
      const equivalents={trinta:['30','30 minutos','trinta minutos'],'em casa':['casa','na própria casa']};
      const valid=[expected,...(equivalents[expected]||[])].map(normalize);
      const status=expected?(valid.includes(normalize(response))?'Evidência neste item':'Compare com a resposta esperada: '+expected):'Amostra registrada para avaliação com Lyra';
      state().diagnostic[i]={response,status};log('Diagnóstico: '+content.diagnostic[i][0]);form.querySelector('[role=status]').textContent=status;
    };
  });
},
'Aula A1'(){
  heading('The Architecture of a Sentence',
    '<p>Pré-requisito: nenhum. Ao final, escreva três frases novas com sujeito e verbo e transforme uma frase curta acrescentando lugar ou duração.</p>'+
    card('5 min · Recuperação','<p>Sem consultar, escreva “Eu gosto do meu trabalho” e “Eu preciso descansar”. Identifique as palavras que indicam a ação.</p>')+
    card('10 min · Construção',content.grammar.slice(0,4).map(([title,body])=>'<h3>'+title+'</h3><p>'+body+'</p>').join('')+AudioLyra.controls('I work with technology.','en','Ouvir um exemplo'))+
    card('10 min · Produção','<p>Faça uma tradução, uma reordenação, uma correção e uma produção livre. Depois, diga em voz alta o que quer estudar hoje.</p><button id="practice">Praticar no laboratório</button>')+
    card('5 min · Consolidação','<p>Escreva três frases novas sem ler. Use <i>want to</i> ou <i>need to</i> em uma delas e acrescente lugar ou duração a outra. Confira se preservou o sentido e leia as frases em voz alta. Use a revisão amanhã para tentar novamente.</p><button id="done">'+(state().lesson?'Consolidação registrada':'Registrar consolidação')+'</button>'));
  bind('#practice','click',()=>go('Frases'));bind('#done','click',()=>{if(!state().lesson){state().lesson=true;log('Consolidação da aula A1');render();}});
},
'Frases'(){
  const filtered=content.exercises.filter(x=>!exerciseType||exerciseType===x.type);
  const types=[...new Set(content.exercises.map(x=>x.type))];
  heading('Sentence Lab',card('Monte e transforme','<label>Estrutura<select id="pattern"><option>Afirmação</option><option>Negação</option><option>Pergunta</option><option>Passado</option><option>Futuro</option></select></label><p id="tokens" class="row"></p><p id="pattern-note"></p>')+
    '<label>Tipo de atividade<select id="filter"><option value="">Todas</option>'+types.map(x=>`<option ${x===exerciseType?'selected':''}>${x}</option>`).join('')+'</select></label>'+
    filtered.slice(exerciseIndex,exerciseIndex+1).map(x=>`<form class="card" data-exercise="${x.id}"><h2>${x.id}. ${exerciseTitle(x)}</h2><small>${x.level} · ${x.skill}</small><p>${escape(x.prompt)}</p>${x.type==='Reordenação'?'<div class="row" data-words></div>':''}${(x.answer&&AudioLyra.find(x.answer,'en')?'<details><summary>Ouvir modelo</summary>'+AudioLyra.controls(x.answer,'en')+'</details>':'')+field('Sua resposta','response',state().attempts[x.id]?.response)}${action(x.open?'Registrar e ver modelo':'Conferir')}<p role="status"></p></form>`).join('')+
    '<div class="row"><button id="previous-exercise" '+(exerciseIndex===0?'disabled':'')+'>Anterior</button><small>'+ (exerciseIndex+1)+' de '+filtered.length+'</small><button id="next-exercise" '+(exerciseIndex+1>=filtered.length?'disabled':'')+'>Próximo</button></div>');
  const patterns=[
   [['I','subject'],['study','verb'],['English','object']],
   [['I','subject'],["don't",'aux'],['study','verb'],['English','object']],
   [['Do','aux'],['you','subject'],['study','verb'],['English?','object']],
   [['I','subject'],['studied','verb'],['English','object']],
   [['I','subject'],['am going to','aux'],['study','verb'],['English','object']]
  ];
  const picker=view.querySelector('#pattern');
  const draw=()=>{view.querySelector('#tokens').innerHTML=patterns[picker.selectedIndex].map(([word,cls])=>`<span class="${cls}">${word}</span>`).join('');view.querySelector('#pattern-note').textContent=picker.selectedIndex===0?'Sujeito, verbo e complemento.':'Prévia de um conteúdo posterior. Na pergunta, you ajuda a praticar uma troca real.';};
  picker.onchange=draw;draw();bind('#filter','change',e=>{exerciseType=e.target.value;exerciseIndex=0;render()});
  bind('#previous-exercise','click',()=>{exerciseIndex--;render();});
  bind('#next-exercise','click',()=>{exerciseIndex++;render();});
  view.querySelectorAll('[data-exercise]').forEach(form=>{
    const item=content.exercises.find(x=>x.id===Number(form.dataset.exercise));
    const words=form.querySelector('[data-words]');
    if(words) {
      const response=form.elements.response;
      const chips=item.prompt.split(' / ').map(word=>{
        const chip=document.createElement('button');chip.type='button';chip.textContent=word;
        chip.onclick=()=>{response.value=[response.value.trim(),word].filter(Boolean).join(' ');chip.disabled=true;};
        words.append(chip);return chip;
      });
      const reset=document.createElement('button');reset.type='button';reset.textContent='Limpar montagem';
      reset.onclick=()=>{response.value='';chips.forEach(chip=>chip.disabled=false);};
      words.append(reset);
    }
    form.onsubmit=e=>{
      e.preventDefault();const response=form.elements.response.value.trim();if(!response)return;
      const matches=normalize(response)===normalize(item.answer);
      const status=item.open?'Amostra aberta':matches?'Coincide com o modelo':'Confira a resposta';
      state().attempts[item.id]={response,status,date:new Date().toISOString()};
      if(!item.open&&!matches&&['Correção','Reordenação'].includes(item.type))Progress.error('exercise-'+item.id,{original:response,correct:item.answer,reason:item.reason,category:item.skill,exercise:String(item.id)});
      log('Atividade '+item.id+' · '+item.type);const retorno=form.querySelector('[role=status]');
      retorno.className=item.open?'':matches?'acerto':'rever';
      retorno.textContent=(item.open?'Compare com o exemplo. ':matches?'Isso mesmo! ':'Tente novamente. ')+(item.reason||'');
      if(!matches)retorno.insertAdjacentHTML('beforeend','<details><summary>Ver modelo</summary>'+escape(item.answer)+'</details>');
    };
  });
},
 'Gramática'(){
  heading('Grammar Lab',card('DO ou ARE?','<label>Contexto<select id="grammar-context"><option value="need">___ you need a break?</option><option value="tired">___ you tired?</option><option value="working">___ you working now?</option></select></label><div class="row"><button data-aux="Do">Do</button><button data-aux="Are">Are</button></div><p role="status" id="grammar-answer"></p>')+content.grammar.map(([title,body])=>card(title,'<p>'+body+'</p>')).join(''));
  const context=view.querySelector('#grammar-context'), answer=view.querySelector('#grammar-answer');
  context.onchange=()=>{answer.textContent='';};
  view.querySelectorAll('[data-aux]').forEach(btn=>btn.onclick=()=>{
    const expected=context.value==='need'?'Do':'Are';
    const explanation={need:'Need é o verbo principal desta pergunta no presente simples.',tired:'Tired é um adjetivo ligado ao sujeito pelo verbo be.',working:'Working marca a ação em andamento e precisa de are com you.'}[context.value];
    answer.className=btn.dataset.aux===expected?'acerto':'rever';answer.textContent=(btn.dataset.aux===expected?'A escolha funciona. ':'Tente '+expected+'. ')+explanation;
  });
},
'Vocabulário'(){
  heading('Vocabulary Lab',content.vocab.map(([word,translation,kind,chunk,example,ipa,context,frequency],i)=>card(word,`<p>${translation} · ${kind}${ipa?' · '+ipa:''}</p><p><strong>${chunk}</strong><br>${example}</p><div class="row">${AudioLyra.controls(word,'en','Ouvir palavra')}${AudioLyra.controls(example,'en','Ouvir exemplo')}</div><small>${context} · Frequência indicativa: ${frequency}</small><label>Domínio declarado<select data-word="${i}">${['Em estudo','Reconheço','Uso sem modelo'].map(x=>`<option ${state().vocabulary[i]===x?'selected':''}>${x}</option>`).join('')}</select></label>`)).join(''));
  view.querySelectorAll('[data-word]').forEach(select=>select.onchange=()=>{state().vocabulary[select.dataset.word]=select.value;save()});
},
'Escuta'(){
  heading('Listening Lab','<p>A voz é sintetizada. As vozes disponíveis dependem do aparelho e algumas precisam de internet. Complete a prática com fala real nas aulas com Lyra.</p>'+
    content.listening.map(([text,prompt],i)=>`<form class="card"><h2>Escuta ${i+1}</h2>${audioMarkup()}<p>${prompt}</p>${field('Responda em português','response')}${action('Conferir')}<p role="status"></p><details><summary>Transcrição</summary><p lang="en">${text}</p></details><label>Ditado opcional<textarea name="dictation" maxlength="600"></textarea></label><button type="button" data-dictation>Conferir ditado</button><p role="status" data-dictation-result></p></form>`).join(''));
  view.querySelectorAll('form').forEach((form,i)=>{
    const [text,,answer]=content.listening[i];setupAudio(form,text);
    form.querySelector('[data-dictation]').onclick=()=>{
      const answer=form.elements.dictation.value.trim();if(!answer)return;
      const clean=x=>Correcao.normalize(x).replace(/[,.!?]/g,'');
      form.querySelector('[data-dictation-result]').textContent=clean(answer)===clean(text)?'Ditado confere.':'Compare com a transcrição: '+text;
    };
    form.onsubmit=e=>{e.preventDefault();const response=form.elements.response.value.trim();if(!response)return;form.querySelector('[role=status]').textContent='Resposta esperada: '+answer+'. Compare pelo sentido.';log('Escuta '+(i+1)+' · resposta registrada: '+response);};
  });
},
'Fala'(){
  heading('Speaking Lab',card('Escute, repita e personalize','<p>Repita a frase duas vezes, depois troque o lugar ou a duração. Responda em voz alta: <i>What do you want to study today?</i></p>'+audioMarkup())+
    card('Conversa com Lyra','<label>Roteiro selecionável<textarea id="script" readonly>'+speakingPrompt+'</textarea></label><button id="copy">Selecionar roteiro</button><p>Copie o texto e use uma conversa por voz no ChatGPT. Aqui você pode registrar a frase dita como produção oral no laboratório e anotar as correções no diário.</p><button id="journal">Abrir diário</button>'));
  setupAudio(view,'I want to study English at home for thirty minutes.');
  bind('#copy','click',()=>{const el=view.querySelector('#script');el.focus();el.select();message('Texto selecionado. Use a opção Copiar do seu dispositivo.');});
  bind('#journal','click',()=>go('Erros'));
},
'Erros'(){
  heading('Error Journal','<form class="card" id="error-form"><h2>Registrar correção</h2>'+field('Frase original','original')+field('Versão corrigida','correct')+field('Explicação','reason')+'<label>Categoria<input name="category" required></label><label>Exercício ou contexto<input name="exercise" placeholder="Exemplo: conversa com Lyra"></label>'+action('Salvar correção')+'</form>'+
    Object.values(state().errors).map(x=>card(escape(x.original),`<p><strong>${escape(x.correct)}</strong></p><p>${escape(x.reason)}</p><p>${escape(x.category)} · ${x.count} ocorrência(s) · Contexto: ${escape(x.exercise)} · Revisão: ${date(x.due)}</p><p>Recuperações sem consulta: ${x.evidence.map(date).join(', ')||'nenhuma registrada'}</p>`)).join(''));
  bind('#error-form','submit',e=>{
    e.preventDefault();const values=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
    if(['original','correct','reason','category'].some(k=>!values[k]))return message('Preencha os campos obrigatórios.');
    Progress.error('manual-'+normalize(values.original)+'|'+normalize(values.correct),values);log('Correção adicionada ao diário');render();
  });
},
'Revisão'(){
  const due=dueErrors();
  heading('Revisões',due.length?due.map(([key,x],i)=>card(escape(x.original),`<p>Corrija em voz alta antes de conferir.</p><details data-review="${i}"><summary>Conferir e registrar</summary><p>${escape(x.correct)}</p><p>${escape(x.reason)}</p><div class="row"><button data-result="yes">Lembrei sem consulta</button><button data-result="no">Precisei consultar</button></div></details>`)).join(''):'<p>Nenhuma correção vencida. Consulte as datas no diário.</p>');
  view.querySelectorAll('[data-review]').forEach((el,i)=>el.querySelectorAll('button').forEach(button=>button.onclick=()=>{
    Progress.review(due[i][1],button.dataset.result==='yes');log('Revisão registrada');render();
  }));
},
'Progresso'(){
  heading('Progress Center',
    card('Evidências por competência','<p>Um acerto no diagnóstico oferece uma amostra de compreensão ou reconhecimento. Exercícios de frase oferecem prática guiada. Produção espontânea precisa de amostra livre e avaliação em conversa.</p><ul>'+
      content.diagnostic.map(([skill],i)=>`<li>${skill}: ${escape(state().diagnostic[i]?.status||'sem amostra')}</li>`).join('')+'</ul>')+
    card('Mapa curricular',content.curriculum.map(([level,pre,topics,task,goal])=>`<details><summary>${level}</summary><p>Pré-requisito: ${pre}.</p><p>${topics}</p><p>Aplicação: ${task}</p><p>Critério: ${goal}</p></details>`).join(''))+
    card('Backup e continuidade','<p>Exporte antes de atualizar, apagar dados do site ou mudar de dispositivo. A importação substitui o progresso neste aparelho após confirmação.</p><div class="row"><button id="export">Exportar JSON</button><button id="import">Importar JSON</button><input hidden id="backup" type="file" accept=".json,application/json"><button id="report">Baixar relatório para Lyra</button><button id="copy-report">Copiar relatório</button></div>'));
  bind('#export','click',()=>download('lyra-progresso.json',JSON.stringify(state(),null,2),'application/json'));
  bind('#copy-report','click',async()=>{
    try {await navigator.clipboard.writeText(report());message('Relatório copiado.');}
    catch {message('A área de transferência não está disponível. Use Baixar relatório.');}
  });
  bind('#report','click',()=>download('lyra-relatorio.txt',report(),'text/plain;charset=utf-8'));
  bind('#import','click',()=>view.querySelector('#backup').click());
  bind('#backup','change',async e=>{
    const file=e.target.files[0];if(!file)return;
    try { const text=await file.text();if(confirm('Substituir o progresso local pelo conteúdo deste backup?')){const persisted=Progress.import(text);theme();render();message(persisted?'Backup restaurado.':'Restaurado nesta sessão. O navegador bloqueou a gravação.');} }
    catch(err){message(err.message);}finally{e.target.value='';}
  });
}};
function drawDaily() {
  const today=Percurso.day();
  const personal=state().personal ?? {tracks:{},session:null};
  const tracks=personal.tracks;
  const session=personal.session?.day===today?personal.session:null;
  const ids=session?.ids??Percurso.plan(tracks,today);
  const targets=ids.map(id=>Percurso.targets.find(t=>t[0]===id));
  const variants=session?.variants??ids.map(id=>tracks[id]?.attempts||0);
  const practice=targets.map(([id,original,correct,reason,blocks,transform])=>
    `<div><p><strong>${escape(original)}</strong></p><p>${escape(transform)}</p><label>Monte ou transforme<textarea></textarea></label><details><summary>Conferir blocos e explicação</summary><p>${escape(blocks)}</p><p>${escape(correct)} ${escape(reason)}</p></details></div>`).join('');
  const overview=Percurso.targets.map(([id,original,correct])=>{
    const x=tracks[id];
    const status=x?`${x.streak>=2?'Retenção demonstrada nestas atividades':'Em prática'} · ${x.streak} recuperações espaçadas consecutivas · revisão a partir de ${x.due}`:'Aguardando prática';
    return `<li>${escape(original)} → ${escape(correct)}<br><small>${status}</small></li>`;
  }).join('');
  heading('Sessão diária', '<p>30 minutos sugeridos. Faça a recuperação antes de olhar os modelos. As revisões vencidas têm prioridade. Se houver uma vaga, a sessão pode antecipar uma prática sem contar para retenção.</p>'+
    card('Percurso personalizado','<details><summary>Ver os sete padrões e as datas</summary><ul>'+overview+'</ul></details>')+
    (session?.finished?card('5 min · Consolidação',
      '<p>Sessão registrada. Explique em voz alta por que cada verbo ou auxiliar ocupa aquela posição.</p>'+
      targets.map(([id,,,reason],i)=>`<h3>${escape(Percurso.prompt(id,variants[i])[0])}</h3><p>Sua frase: ${escape(session.responses[i])}</p><p>${session.outcomes[i]?'Coincide com o padrão praticado.':'Compare com o modelo. Outras formulações podem ser válidas.'}</p><p><strong>${escape(Percurso.prompt(id,variants[i])[1])}</strong> ${escape(reason)}</p>`).join('')):
      card('5 min · Recuperação ativa','<p>Sem consulta, use as palavras em contexto.</p><p>Em <i>I work here</i> e <i>I need work</i>, diga em qual frase <i>work</i> indica ação. Em <i>I am tired</i>, identifique o verbo e o adjetivo.</p><details><summary>Conferir depois de responder</summary><p>Em <i>I work here</i>, work é verbo. Em <i>I need work</i>, work é substantivo. Em <i>I am tired</i>, am é verbo e tired é adjetivo.</p></details>')+
      card('10 min · Comparação e transformação',practice)+
      card('10 min · Produção independente','<p>Feche os modelos antes de continuar. Escreva frases completas em inglês.</p><button id="produce">Começar produção</button>')));
  bind('#produce','click',()=>{
    heading('Produção independente','<form class="card" id="daily-form">'+ids.map((id,i)=>field(escape(Percurso.prompt(id,variants[i])[0]),'answer'+i)).join('')+action('Registrar e consolidar')+'</form>');
    view.querySelector('textarea').focus();
    bind('#daily-form','submit',e=>{
      e.preventDefault();
      if(state().personal?.session?.day===today&&state().personal.session.finished){drawDaily();return;}
      if(Percurso.day()!==today){message('O dia mudou. Abra a sessão de hoje.');drawDaily();return;}
      const responses=ids.map((_,i)=>e.target.elements['answer'+i].value.trim());
      if(responses.some(x=>!x)){message('Responda as duas atividades.');return;}
      const outcomes=ids.map((id,i)=>Percurso.matches(responses[i],Percurso.prompt(id,variants[i])[1]));
      ids.forEach((id,i)=>{tracks[id]=Percurso.result(tracks[id],today,outcomes[i]);});
      state().personal={tracks,session:{day:today,ids,variants,finished:true,responses,outcomes}};
      log('Sessão personalizada · '+outcomes.filter(Boolean).length+'/2 respostas coincidiram com os modelos');
      drawDaily();
    });
  });
}


function dailyPlan() {
  const labels={en:'Inglês',ja:'Japonês',zh:'Mandarim'};
  const defaults=[{id:'en',on:true,minutes:30,rank:1},{id:'ja',on:true,minutes:5,rank:2},{id:'zh',on:true,minutes:5,rank:3}];
  return (state().studyPlan||defaults).map(x=>({...x,label:labels[x.id]})).sort((a,b)=>a.rank-b.rank);
}
function jumpList(items) {
  return '<div class="jump-list">'+items.map(([label,dest])=>`<button data-jump="${dest}">${label}</button>`).join('')+'</div>';
}
function wireJumps() {
  view.querySelectorAll('[data-jump]').forEach(button=>button.onclick=()=>{if(button.dataset.pronuncia)Pronuncia.chooseLanguage(button.dataset.pronuncia);go(button.dataset.jump);});
}
function drawGuided(kind) {
  const progress=state();
  progress.guided??={lesson:null,review:null};
  const today=Percurso.day();
  const tracks=progress.personal?.tracks||{};
  let session=progress.guided[kind];
  if(kind==='review'&&(!session||(session.finishedOn&&session.finishedOn!==today))) {
    const due=Estudo.pending(tracks,today);
    session=due.length?Estudo.newSession(due.map(([id])=>Aulas.review(id,tracks[id].attempts)),due.map(([id])=>tracks[id].attempts)):null;
  } else if(kind==='lesson'&&!session)session=Estudo.newSession();
  if(!session){heading('Revisão guiada','<p>Nenhuma frase com revisão vencida hoje.</p>');return;}
  progress.guided[kind]=session;save();
  if(session.finishedOn){
    heading(kind==='lesson'?'Aula concluída':'Revisão registrada',card('Suas respostas','<ol>'+session.done.map(x=>`<li><strong>${escape(x.answer)}</strong><p>${escape(x.detail)}</p></li>`).join('')+'</ol>')+jumpList([['Ver próximas revisões','Sessão diária'],['Voltar para Hoje','Início']]));
    wireJumps();return;
  }
  const item=Estudo.task(session);
  const last=session.attempts.at(-1);
  const explanation=last?.status==='retry'&&last.source==='local'?Correcao.assess(last.answer,item):null;
  const feedbackLabel=!last?'':last.status==='correct'?(Correcao.normalize(last.answer)===Correcao.normalize(item.answers[0]||'')?'Resposta correta':'Variante aceitável'):
    last.status==='unassessed'?'Resposta ainda não avaliada':explanation?.category==='ortografia'?'Erro ortográfico':last.source==='ia'?'Revise o sentido ou a estrutura':'Revise a estrutura';
  const feedback=last?`<div class="feedback ${last.status}" role="status"><strong>${feedbackLabel}</strong>${last.status==='retry'?'<p>Você escreveu <del>'+escape(last.answer)+'</del></p>':''}<p>${escape(last.status==='retry'&&session.hints<2?last.hint:last.detail)}</p>${last.status==='retry'&&session.hints>=2?'<p><ins>'+escape(last.correction||item.answers[0]||'')+'</ins></p>':''}</div>`:'';
  const options=item.choices||item.blocks||[];
  heading(kind==='lesson'?'Anatomy of Words and Sentences':'Revisão guiada',
    `<section class="study"><div class="step"><span>${Aulas.phases[item.phase]}</span><span>${session.done.length+1}/${session.ids.length}</span></div>
    <progress max="${session.ids.length}" value="${session.done.length}"></progress><h2>${escape(item.prompt)}</h2>
    <form id="practice-answer">${options.length?'<div class="row chips">'+options.map((o,i)=>`<button type="button" data-option="${i}" aria-pressed="false">${escape(o)}</button>`).join('')+'</div>':''}
    <label>Sua resposta<textarea name="answer" maxlength="600" required>${escape(session.draft)}</textarea></label>
    <div class="row"><button class="primary" type="submit">Conferir resposta</button><button type="button" id="hint">Pedir dica</button></div></form>
    ${session.hints?`<p class="muted">${escape(session.hints===1?item.hint:(item.answers[0]||item.example))}</p>`:''}
    ${feedback}<div class="row">${last&&last.status!=='retry'?'<button id="next-step">Continuar</button>':''}
    ${last?.status==='retry'&&session.hints>=2?'<button id="next-step">Registrar e continuar</button>':''}
    ${last?.status==='unassessed'?'<button id="ask-ai">Avaliar com IA</button>':''}</div><p id="ai-state" role="status"></p></section>`);
  const input=view.querySelector('textarea');
  input.oninput=()=>{session.draft=input.value;save();};
  view.querySelectorAll('[data-option]').forEach(button=>button.onclick=()=>{
    const value=options[Number(button.dataset.option)];
    input.value=item.choices?value:[input.value.trim(),value].filter(Boolean).join(' ').slice(0,600);
    if(item.choices)view.querySelectorAll('[data-option]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
    input.oninput();input.focus();
  });
  function add(result,source,answer) {
    session.attempts.push({answer,status:result.status,source,detail:result.detail,hint:result.hint||item.hint,correction:result.correction||''});
    if(session.attempts.length>20)session.attempts.shift();
    save();drawGuided(kind);
  }
  bind('#practice-answer','submit',e=>{
    e.preventDefault();
    const answer=input.value.trim();if(answer)add(Correcao.assess(answer,item),'local',answer);
  });
  bind('#hint','click',()=>{session.hints=Math.min(2,session.hints+1);save();drawGuided(kind);});
  bind('#next-step','click',()=>{
    if(!last)return;
    if(last.answer!==input.value.trim()){message('Confira a resposta editada antes de continuar.');return;}
    const p=progress.personal??{tracks:{},session:null};
    Estudo.finishAttempt(session,item,last,last.status,session.hints>0||session.attempts.length>1||(kind==='lesson'&&item.phase<2)||!!item.blocks||!!item.choices,p.tracks);
    progress.personal=p;
    if(session.finishedOn)log(kind==='lesson'?'Aula guiada concluída':'Revisão guiada concluída');else save();
    drawGuided(kind);
  });
  bind('#ask-ai','click',async e=>{
    if(last.answer!==input.value.trim()){message('Confira a resposta editada primeiro.');return;}
    const button=e.currentTarget, status=view.querySelector('#ai-state');
    button.disabled=true;status.textContent='Avaliando sua frase…';
    try {
      const {feedback}=await LyraIA.request('assess',item.prompt,last.answer);
      if(button.isConnected)add(feedback,'ia',last.answer);
    } catch(error){status.textContent=error.message;}finally{button.disabled=false;}
  });
}
let flashIndex=0;
function drawFlashcards() {
  const [word,translation,kind,chunk,example]=content.vocab[flashIndex];
  heading('Flashcards',Editorial.art('flashcards','Cartões de estudo em papel com um ramo botânico')+card(example.replace(new RegExp(word.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&'),'i'),'_____'),
    `<p>Recupere o significado de <strong>${word}</strong> neste contexto.</p><details><summary>Revelar significado</summary><p>${translation} · ${kind} · ${chunk}</p></details><div class="row"><button id="hear-word">Ouvir exemplo</button><button id="next-card">Próximo</button></div>`));
  bind('#hear-word','click',()=>speak(example,0.85));
  bind('#next-card','click',()=>{flashIndex=(flashIndex+1)%content.vocab.length;drawFlashcards();});
}
function drawAI() {
  heading('Configurar IA','<p>O Worker recebe a atividade atual e a frase que você enviar. Seu histórico e backups ficam no dispositivo. O código de acesso vale nesta sessão do navegador.</p>'+
    '<form class="card" id="ai-form"><label>URL HTTPS do Worker<input type="url" name="url" required></label><label>Código pessoal<input name="token" type="password" required autocomplete="off"></label><button>Conectar e verificar limite</button></form>'+
    '<p id="connection" role="status">'+(LyraIA.config()?'Cloudflare Workers AI configurado nesta sessão.':'IA desconectada. A correção local está ativa.')+'</p><button id="disconnect">Desconectar IA</button>');
  bind('#disconnect','click',()=>{LyraIA.disconnect();drawAI();});
  bind('#ai-form','submit',async e=>{
    e.preventDefault();const form=e.target,status=view.querySelector('#connection'), button=form.querySelector('button');
    button.disabled=true;
    try {
      LyraIA.connect(form.elements.url.value,form.elements.token.value);
      const info=await LyraIA.request('status');
      form.reset();status.textContent=`Cloudflare Workers AI conectado. ${info.used}/${info.limit} solicitações iniciadas hoje (UTC).`;
    } catch(error){LyraIA.disconnect();status.textContent=error.message;}finally{button.disabled=false;}
  });
}
let conversation={context:'Travel',question:'Where are you going today?'};
function drawConversation() {
  heading('Conversar com Lyra','<div class="mentor editorial-mentor" id="mentor">'+Editorial.art('lyra','Retrato editorial da mentora Lyra')+'<p>Pratique um diálogo e revise a sua resposta.</p></div><label>Situação<select id="scene"><option>Travel</option><option>Work</option><option>Restaurant</option></select></label>'+
    `<form id="dialogue" class="card"><h2>${escape(conversation.question)}</h2>${field('Responda em inglês','response')}<div class="row"><button type="button" id="dialogue-audio">Ouvir pergunta</button><button>Enviar à Lyra</button></div><p id="chat-result" role="status"></p></form>`+
    jumpList([['Configurar IA','Configurar IA'],['Abrir roteiro de voz','Fala']]));
  wireJumps();
  const picker=view.querySelector('#scene');picker.value=conversation.context;
  picker.onchange=()=>{conversation={context:picker.value,question:{Travel:'Where are you going today?',Work:'What do you do at work?',Restaurant:'What would you like to order?'}[picker.value]};drawConversation();};
  bind('#dialogue-audio','click',()=>speak(conversation.question,0.85));
  bind('#dialogue','submit',async e=>{
    e.preventDefault();
    const form=e.target, answer=form.elements.response.value.trim(), button=form.querySelector('button'), status=view.querySelector('#chat-result');
    if(!answer||answer.length>600){status.textContent='Escreva de 1 a 600 caracteres.';return;}
    const mentor=view.querySelector('#mentor');mentor.setAttribute('aria-busy','true');button.disabled=true;status.textContent='Lyra está lendo sua resposta…';
    try {
      const {feedback}=await LyraIA.request('conversation',conversation.context+' | '+conversation.question,answer);
      if(!button.isConnected)return;
      status.textContent=[feedback.detail,feedback.correction].filter(Boolean).join(' ');
      if(feedback.next){
        conversation.question=feedback.next;
        form.querySelector('h2').textContent=feedback.next;
        form.elements.response.value='';
      }
    } catch(error){status.textContent=error.message;}finally{button.disabled=false;mentor.removeAttribute('aria-busy');}
  });
}

function drawBuilder() {
  heading('Construir e transformar',`<section class="card"><label>Sujeito<select id="person">${Aulas.subjects.map(([who],i)=>`<option value="${i}">${who}</option>`).join('')}</select></label>
    <label>Ação<select id="verb">${Aulas.verbs.map(([verb,,,rest],i)=>`<option value="${i}">${verb} · ${rest}</option>`).join('')}</select></label>
    <label>Tempo<select id="tense"><option value="simple">Presente simples</option><option value="continuous">Presente contínuo</option><option value="future">Plano com going to</option></select></label>
    <label>Forma<select id="form"><option value="positive">Afirmação</option><option value="negative">Negação</option><option value="question">Pergunta</option></select></label>
    <label>Modo<select id="mode"><option value="free">Explorar</option><option value="challenge">Desafio</option></select></label>
    <p id="assembled" class="row" aria-label="Frase"></p><p id="builder-guide"></p><div id="challenge"></div></section>`);
  const controls=[...view.querySelectorAll('select')];
  const blocks=tokens=>tokens.map(([w,c])=>`<span class="${c}">${escape(w)}</span>`).join('');
  function draw() {
    const [who,verb,tense,form,mode]=controls.map(x=>x.value);
    const tokens=Aulas.transform(Number(who),Number(verb),tense,form);
    const preview=view.querySelector('#assembled'), lab=view.querySelector('#challenge');
    preview.innerHTML=mode==='free'?blocks(tokens):'';
    view.querySelector('#builder-guide').textContent=tense==='simple'?'Nas perguntas e negativas, do ou does acompanha a forma-base do verbo.':'A forma de be concorda com o sujeito e pode mudar de posição na pergunta.';
    lab.innerHTML='';
    if(mode==='free')return;
    const slots=[...tokens].reverse(), picked=[];
    for(const [word] of slots) {
      const button=document.createElement('button');
      function add() {
        if(button.disabled)return;
        picked.push(slots.indexOf(slot));button.disabled=true;
        preview.textContent=picked.map(i=>slots[i][0]).join(' ');
      }
      const slot=slots.find(entry=>entry[0]===word);
      button.type='button';button.textContent=word;button.draggable=true;button.onclick=add;
      button.ondragstart=e=>e.dataTransfer.setData('text/plain',String(slots.indexOf(slot)));
      lab.append(button);
    }
    preview.ondragover=e=>e.preventDefault();
    preview.ondrop=e=>{
      e.preventDefault();
      const index=Number(e.dataTransfer.getData('text/plain'));
      if(Number.isInteger(index)&&index>=0&&index<slots.length)lab.children[index].click();
    };
    preview.textContent='Toque nos blocos ou arraste para cá.';
    const check=document.createElement('button'), reset=document.createElement('button'), result=document.createElement('p');
    check.textContent='Conferir montagem';reset.textContent='Limpar';
    result.setAttribute('role','status');
    check.onclick=()=>{
      const answer=picked.map(i=>slots[i][0]).join(' '), model=tokens.map(t=>t[0]).join(' ');
      result.textContent=picked.length!==slots.length?'Use todos os blocos.':answer===model?'Ordem correta.':'Revise a posição do sujeito e do auxiliar.';
    };
    reset.onclick=draw;lab.append(check,reset,result);
  }
  controls.forEach(select=>select.onchange=draw);draw();
}

const profileButton=document.querySelector('#profile');
if(profileButton)profileButton.onclick=()=>go('Meu progresso');
theme();render();
if(Progress.warning)message(Progress.warning);

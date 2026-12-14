const view = document.querySelector('#view');
const nav = document.querySelector('nav');
const notice = document.querySelector('#notice');
const state = () => Progress.state;
const sections = ['Início','Sessão diária','Diagnóstico','Aula A1','Frases','Gramática','Vocabulário','Escuta','Fala','Erros','Revisão','Progresso'];
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize = value => value.trim().toLowerCase().replace(/[’‘]/g,"'").normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.!?]+$/,'').replace(/\s+/g,' ');
const date = value => new Date(value).toLocaleDateString('pt-BR');
const dueErrors = () => Object.entries(state().errors).filter(([,x])=>new Date(x.due)<=new Date()).sort((a,b)=>b[1].count-a[1].count);
const count = () => Object.keys(state().attempts).length;
const exerciseTitle = x => x.type==='Reordenação' ? 'Reordene as palavras' : x.type;
let active = 'Início', exerciseType = '', timer;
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
  active=name; render(); window.scrollTo(0,0); view.querySelector('h1').tabIndex=-1; view.querySelector('h1').focus({preventScroll:true});
}
sections.forEach(name=>{
  const button=document.createElement('button');button.textContent=name;button.onclick=()=>go(name);nav.append(button);
});
function render() {
  for(const button of nav.children) {
    if(button.textContent===active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
  screens[active]();
}
function speak(text,speed) {
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)) { message('Síntese de voz indisponível neste navegador.'); return; }
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='en-US';utterance.rate=Number(speed)||1;
  const voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en'));
  const voice=voices.find(v=>v.localService&&v.lang==='en-US')||voices.find(v=>v.localService)||voices[0];
  if(voice)utterance.voice=voice;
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
  const errors=Object.values(state().errors).map(x=>`${x.original} → ${x.correct} | ${x.reason} | ${x.count} ocorrência(s) | revisão ${date(x.due)}`);
  const attempts=content.exercises.filter(x=>state().attempts[x.id]).map(x=>`#${x.id} ${x.skill} | ${state().attempts[x.id].status} | ${state().attempts[x.id].response}`);
  const diagnostics=content.diagnostic.flatMap(([skill],i)=>state().diagnostic[i]?[skill+' | '+state().diagnostic[i].status]:[]);
  return ['Lyra, relatório de estudo','Aula A1 consolidada: '+(state().lesson?'sim':'em andamento'),'Exercícios',...attempts,'Diagnóstico e evidências',...diagnostics,...Percurso.scores.map(([label,ok,total])=>label+': '+ok+'/'+total),...Object.entries(state().personal?.tracks||{}).map(([id,x])=>Percurso.targets.find(t=>t[0]===id)[2]+' | recuperações espaçadas consecutivas: '+x.streak+' | revisão: '+x.due),'Erros e próximas revisões',...errors,'Próxima conversa',speakingPrompt].join('\n');
}
const screens={
'Início'(){
  heading('Sua próxima sessão',card(state().lesson?'Retome a prática':'The Architecture of a Sentence',
    '<p>Monte frases sobre sua rotina, a loja e seus estudos.</p><div class="row"><button id="daily">Abrir sessão diária</button><button id="start">Abrir aula A1</button><button id="diagnose">Fazer diagnóstico</button></div>')+
    card('Seu percurso',`<p>A1 preliminar · ${count()} de ${content.exercises.length} atividades tentadas · ${dueErrors().length} revisões pendentes.</p><p>Competências em prática: ordem das palavras, ligação entre verbos, interpretação e produção.</p>`)+
    card('Histórico recente',state().history.length?'<ul>'+state().history.slice(0,5).map(x=>'<li>'+date(x.date)+' · '+escape(x.message)+'</li>').join('')+'</ul>':'<p>O histórico aparece depois da primeira atividade registrada.</p>'));
  bind('#daily','click',()=>go('Sessão diária'));
  bind('#start','click',()=>go('Aula A1'));bind('#diagnose','click',()=>go('Diagnóstico'));
},
'Sessão diária'(){ drawDaily(); },
'Diagnóstico'(){
  heading('Diagnóstico',card('Primeira sessão diagnóstica','<ul>'+Percurso.scores.map(([label,ok,total])=>`<li>${label} <strong>${ok}/${total}</strong></li>`).join('')+'</ul><p>O desempenho foi melhor em contexto e com transformação. A escolha entre DO e ARE teve 8/8, enquanto formular perguntas sem apoio teve 2/5. A sessão diária usa produção independente e retomadas em outras datas como evidência de retenção.</p><button id="daily">Ir para sessão diária</button>')+'<p>A1 é a hipótese inicial. Estes itens oferecem uma primeira amostra de cada competência.</p>'+content.diagnostic.map(([skill,prompt,answer,audio],i)=>`<form class="card" data-id="${i}"><h2>${skill}</h2><p>${prompt}</p>${audio?audioMarkup():''}${field('Sua resposta','response',state().diagnostic[i]?.response)}${action('Registrar resposta')}<p role="status">${escape(state().diagnostic[i]?.status)}</p></form>`).join(''));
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
    card('10 min · Construção',content.grammar.slice(0,4).map(([title,body])=>'<h3>'+title+'</h3><p>'+body+'</p>').join(''))+
    card('10 min · Produção','<p>Faça uma tradução, uma reordenação, uma correção e uma produção livre. Depois, diga em voz alta o que quer estudar hoje.</p><button id="practice">Praticar no laboratório</button>')+
    card('5 min · Consolidação','<p>Escreva três frases novas sem ler. Use <i>want to</i> ou <i>need to</i> em uma delas e acrescente lugar ou duração a outra. Confira se preservou o sentido e leia as frases em voz alta. Use a revisão amanhã para tentar novamente.</p><button id="done">'+(state().lesson?'Consolidação registrada':'Registrar consolidação')+'</button>'));
  bind('#practice','click',()=>go('Frases'));bind('#done','click',()=>{if(!state().lesson){state().lesson=true;log('Consolidação da aula A1');render();}});
},
'Frases'(){
  const types=[...new Set(content.exercises.map(x=>x.type))];
  heading('Sentence Lab',card('Monte e transforme','<label>Estrutura<select id="pattern"><option>Afirmação</option><option>Negação</option><option>Pergunta</option><option>Passado</option><option>Futuro</option></select></label><p id="tokens" class="row"></p><p id="pattern-note"></p>')+
    '<label>Tipo de atividade<select id="filter"><option value="">Todas</option>'+types.map(x=>`<option ${x===exerciseType?'selected':''}>${x}</option>`).join('')+'</select></label>'+
    content.exercises.filter(x=>!exerciseType||exerciseType===x.type).map(x=>`<form class="card" data-exercise="${x.id}"><h2>${x.id}. ${exerciseTitle(x)}</h2><small>${x.level} · ${x.skill}</small><p>${escape(x.prompt)}</p>${x.type==='Reordenação'?'<div class="row" data-words></div>':''}${field('Sua resposta','response',state().attempts[x.id]?.response)}${action(x.open?'Registrar e ver modelo':'Conferir')}<p role="status"></p></form>`).join(''));
  const patterns=[
   [['I','subject'],['study','verb'],['English','object']],
   [['I','subject'],["don't",'aux'],['study','verb'],['English','object']],
   [['Do','aux'],['you','subject'],['study','verb'],['English?','object']],
   [['I','subject'],['studied','verb'],['English','object']],
   [['I','subject'],['am going to','aux'],['study','verb'],['English','object']]
  ];
  const picker=view.querySelector('#pattern');
  const draw=()=>{view.querySelector('#tokens').innerHTML=patterns[picker.selectedIndex].map(([word,cls])=>`<span class="${cls}">${word}</span>`).join('');view.querySelector('#pattern-note').textContent=picker.selectedIndex===0?'Sujeito, verbo e complemento.':'Prévia de um conteúdo posterior. Na pergunta, you ajuda a praticar uma troca real.';};
  picker.onchange=draw;draw();bind('#filter','change',e=>{exerciseType=e.target.value;render()});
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
      log('Atividade '+item.id+' · '+item.type);form.querySelector('[role=status]').textContent=status+'. Modelo: '+item.answer+' '+item.reason;
    };
  });
},
'Gramática'(){heading('Grammar Lab',content.grammar.map(([title,body])=>card(title,'<p>'+body+'</p>')).join(''));},
'Vocabulário'(){
  heading('Vocabulary Lab',content.vocab.map(([word,translation,kind,chunk,example,ipa,context,frequency],i)=>card(word,`<p>${translation} · ${kind}${ipa?' · '+ipa:''}</p><p><strong>${chunk}</strong><br>${example}</p><small>${context} · Frequência indicativa: ${frequency}</small><label>Domínio declarado<select data-word="${i}">${['Em estudo','Reconheço','Uso sem modelo'].map(x=>`<option ${state().vocabulary[i]===x?'selected':''}>${x}</option>`).join('')}</select></label>`)).join(''));
  view.querySelectorAll('[data-word]').forEach(select=>select.onchange=()=>{state().vocabulary[select.dataset.word]=select.value;save()});
},
'Escuta'(){
  heading('Listening Lab','<p>A voz é sintetizada. As vozes disponíveis dependem do aparelho e algumas precisam de internet. Complete a prática com fala real nas aulas com Lyra.</p>'+
    content.listening.map(([text,prompt],i)=>`<form class="card"><h2>Escuta ${i+1}</h2>${audioMarkup()}<p>${prompt}</p>${field('Responda em português','response')}${action('Conferir')}<p role="status"></p><details><summary>Transcrição</summary><p lang="en">${text}</p></details></form>`).join(''));
  view.querySelectorAll('form').forEach((form,i)=>{
    const [text,,answer]=content.listening[i];setupAudio(form,text);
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
    card('Backup e continuidade','<p>Exporte antes de atualizar, apagar dados do site ou mudar de dispositivo. A importação substitui o progresso neste aparelho após confirmação.</p><div class="row"><button id="export">Exportar JSON</button><button id="import">Importar JSON</button><input hidden id="backup" type="file" accept=".json,application/json"><button id="report">Baixar relatório para Lyra</button></div>'));
  bind('#export','click',()=>download('lyra-progresso.json',JSON.stringify(state(),null,2),'application/json'));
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
theme();render();
if(Progress.warning)message(Progress.warning);

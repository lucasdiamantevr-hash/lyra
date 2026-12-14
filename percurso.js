const Percurso = (() => {
  const scores = [
    ['Afirmações curtas, estrutura gramatical',4,4], ['Reconhecimento de perguntas',3,5],
    ['Escolha entre DO e ARE',8,8], ['Produção independente de perguntas',2,5],
    ['Transformação de afirmações em perguntas',5,6], ['Produção de negativas',2,6],
    ['Reconhecimento de negativas',6,8], ['Classes isoladas em inglês',4,9],
    ['Classes em contexto, português',8,9], ['Classes em contexto, inglês',8,9]
  ];
  const targets = [
    ['am-work','I am work.','I work.','Para descrever uma rotina, use work como verbo principal. Para uma ação em andamento, use I am working.', 'I | work | at my store', 'Corrija a frase para descrever uma rotina.',[
      ['Diga que você estuda inglês em casa.','I study English at home.'],
      ['Diga que você vende carregadores.','I sell chargers.'],
      ['Diga que você trabalha com tecnologia.','I work with technology.'],
      ['Diga que você lê depois do trabalho.','I read after work.']]],
    ['are-need','Are you need to rest?','Do you need to rest?','No presente simples, do introduz uma pergunta com need. Are aparece, por exemplo, em Are you tired?', 'Do | you | need | to rest?', 'Transforme You need a break em pergunta.',[
      ['Pergunte se a pessoa trabalha com tecnologia.','Do you work with technology?'],
      ['Pergunte se a pessoa precisa estudar.','Do you need to study?'],
      ['Pergunte se a pessoa gosta de café.','Do you like coffee?'],
      ['Pergunte se a pessoa precisa de uma pausa.','Do you need a break?']]],
    ['are-want','What are you want to eat?','What do you want to eat?','Com want no presente simples, coloque do entre a palavra interrogativa e o sujeito. To eat completa want.', 'What | do | you | want | to eat?', 'Transforme You want to study English em uma pergunta sobre o que a pessoa quer estudar.',[
      ['Pergunte o que a pessoa quer aprender.','What do you want to learn?'],
      ['Pergunte o que a pessoa quer comprar.','What do you want to buy?'],
      ['Pergunte o que a pessoa quer ler.','What do you want to read?'],
      ['Pergunte o que a pessoa quer estudar.','What do you want to study?']]],
    ['why-do','Why you do work here?','Why do you work here?','Depois de why, a ordem é do + you + verbo principal numa pergunta deste tipo.', 'Why | do | you | work | here?', 'Transforme You work here em uma pergunta sobre o motivo.',[
      ['Pergunte por que a pessoa estuda inglês.','Why do you study English?'],
      ['Pergunte por que a pessoa trabalha em casa.','Why do you work at home?'],
      ['Pergunte por que a pessoa gosta de café.','Why do you like coffee?'],
      ['Pergunte por que a pessoa estuda acupuntura.','Why do you study acupuncture?']]],
    ['happy','I don’t happy.','I am not happy.','Happy é adjetivo. Use am para ligar o sujeito ao adjetivo e acrescente not depois de am.', 'I | am | not | happy', 'Transforme I am tired na negativa.',[
      ['Diga que você não está pronto. Use ready.','I am not ready.'],
      ['Diga que você não está cansado.','I am not tired.'],
      ['Diga que você não está feliz.','I am not happy.'],
      ['Diga que você não está ocupado. Use busy.','I am not busy.']]],
    ['going','I don’t going to sleep.','I am not going to sleep.','Em um plano com going to + verbo, coloque not depois de am. Compare com I do not sleep well, sobre um hábito.', 'I | am | not | going to | sleep', 'Transforme I am going to study na negativa.',[
      ['Diga que você não vai viajar hoje.','I am not going to travel today.'],
      ['Diga que você não vai trabalhar hoje.','I am not going to work today.'],
      ['Diga que você não vai estudar hoje.','I am not going to study today.'],
      ['Diga que você não vai ler hoje.','I am not going to read today.']]],
    ['studying','I am don’t studying English.','I am not studying English.','No presente contínuo, am é o auxiliar. Coloque not após am e mantenha studying.', 'I | am | not | studying | English', 'Transforme I am working na negativa.',[
      ['Diga que você não está lendo agora.','I am not reading now.'],
      ['Diga que você não está trabalhando agora.','I am not working now.'],
      ['Diga que você não está estudando inglês agora.','I am not studying English now.'],
      ['Diga que você não está dormindo agora.','I am not sleeping now.']]]
  ];
  const order = ['happy','going','are-need','studying','why-do','are-want','am-work'];
  const intervals = [1,3,7,15,30];
  const day = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  function after(today, days) {
    const [y,m,d]=today.split('-').map(Number);
    return day(new Date(y,m-1,d+days,12));
  }
  function plan(tracks,today) {
    const due=order.filter(id=>tracks[id] && tracks[id].due<=today && tracks[id].last!==today);
    const fresh=order.filter(id=>!tracks[id]);
    const upcoming=order.filter(id=>tracks[id]&&!due.includes(id)).sort((a,b)=>tracks[a].due.localeCompare(tracks[b].due));
    return [...due,...fresh,...upcoming].slice(0,2);
  }
  function prompt(id,attempts=0) {
    const variants=targets.find(t=>t[0]===id)[6];
    return variants[attempts%variants.length];
  }
  function matches(response,model) {
    const clean=text=>text.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\bi'm\b/g,'i am').replace(/\bdon't\b/g,'do not').replace(/\s+/g,' ').replace(/[.!?]+$/,'');
    return clean(response)===clean(model);
  }
  function result(prior,today,ok) {
    const spaced=prior && prior.due<=today && prior.last!==today;
    const streak=ok?(spaced?prior.streak+1:prior?.streak||0):0;
    return {last:today,due:ok&&prior&&!spaced?prior.due:after(today,intervals[Math.min(streak,4)]),
      streak,attempts:(prior?.attempts||0)+1,ok};
  }
  function valid(value) {
    if(!value || typeof value!=='object' || Array.isArray(value))return false;
    const isDay=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
    if(!value.tracks||typeof value.tracks!=='object'||Array.isArray(value.tracks))return false;
    if(!Object.entries(value.tracks).every(([id,x])=>order.includes(id)&&x&&isDay(x.due)&&isDay(x.last)&&
      Number.isSafeInteger(x.streak)&&x.streak>=0&&Number.isSafeInteger(x.attempts)&&x.attempts>0&&typeof x.ok==='boolean'))return false;
    if(value.session===null)return true;
    const s=value.session;
    return s&&isDay(s.day)&&Array.isArray(s.ids)&&s.ids.length===2&&new Set(s.ids).size===2&&s.ids.every(id=>order.includes(id))&&
      Array.isArray(s.variants)&&s.variants.length===2&&s.variants.every(n=>Number.isSafeInteger(n)&&n>=0)&&
      typeof s.finished==='boolean'&&Array.isArray(s.responses)&&s.responses.every(x=>typeof x==='string')&&
      Array.isArray(s.outcomes)&&s.outcomes.every(x=>typeof x==='boolean')&&
      s.responses.length===(s.finished?2:0)&&s.outcomes.length===s.responses.length;
  }
  return {scores,targets,day,plan,prompt,matches,result,valid};
})();

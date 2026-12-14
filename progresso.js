const Progress = (() => {
  const key = 'lyra-progress-v1';
  const empty = () => ({version:1, theme:'light', lesson:false, attempts:{}, diagnostic:{}, errors:{}, vocabulary:{}, history:[]});
  function record(value) { return value && typeof value === 'object' && !Array.isArray(value); }
  function validate(s) {
    if (!record(s) || s.version !== 1 || !['light','dark'].includes(s.theme) ||
      typeof s.lesson !== 'boolean' || !Array.isArray(s.history) ||
      !['attempts','diagnostic','errors','vocabulary'].every(k => record(s[k]))) throw Error('Arquivo de progresso inválido.');
    const check = (entries, test) => Object.values(entries).every(x => record(x) && test(x));
    const strings = (x, keys) => keys.every(k => typeof x[k] === 'string');
    if (!check(s.attempts,x=>strings(x,['response','status','date'])) ||
      !check(s.diagnostic,x=>strings(x,['response','status'])) ||
      !check(s.errors,x=>strings(x,['original','correct','reason','category','exercise','due']) &&
        Number.isInteger(x.count) && x.count>0 && Number.isInteger(x.stage) && x.stage>=0 && x.stage<=4 &&
        Array.isArray(x.evidence) && x.evidence.every(y=>typeof y==='string')) ||
      !Object.values(s.vocabulary).every(x=>['Em estudo','Reconheço','Uso sem modelo'].includes(x)) ||
      !s.history.every(x=>record(x)&&strings(x,['date','message']))) throw Error('Dados de progresso incompatíveis.');
    if (s.personal !== undefined && !Percurso.valid(s.personal)) throw Error("Percurso personalizado inválido.");
    if(s.guided!==undefined && (!s.guided || typeof s.guided!=='object' ||
      !['lesson','review'].every(k=>s.guided[k]===null||Estudo.valid(s.guided[k])))) throw Error('Sessão guiada inválida.');
    if(s.phonetics!==undefined&&!Fonetica.valid(s.phonetics))throw Error("Progresso de pronúncia inválido.");
    if(s.studyPlan!==undefined&&(!Array.isArray(s.studyPlan)||s.studyPlan.length!==3||
      new Set(s.studyPlan.map(x=>x?.id)).size!==3||!s.studyPlan.every(x=>x&&['en','ja','zh'].includes(x.id)&&
      typeof x.on==='boolean'&&Number.isInteger(x.minutes)&&x.minutes>=1&&x.minutes<=180&&Number.isInteger(x.rank)&&x.rank>=1&&x.rank<=3)))throw Error("Rotina inválida.");
    if(s.associations!==undefined&&(!s.associations||typeof s.associations!=='object'||Array.isArray(s.associations)||
      !Object.entries(s.associations).every(([id,text])=>[...FoneticaDados.zh,...FoneticaDados.ja].some(card=>card[0]===id)&&typeof text==='string'&&text.length<=280)))throw Error("Associações inválidas.");
    return s;
  }
  let state, warning='';
  try { state=validate(JSON.parse(localStorage.getItem(key) || JSON.stringify(empty()))); }
  catch { state=empty(); warning='Progresso anterior indisponível. Importe um backup se tiver um.'; }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(state)); return true; } catch { return false; }
  }
  function due(days) {
    const date=new Date(); date.setDate(date.getDate()+days); return date.toISOString();
  }
  function error(key, fields) {
    const previous=Object.hasOwn(state.errors,key)?state.errors[key]:null;
    state.errors[key]={...fields,count:(previous?.count||0)+1,stage:0,due:due(1),evidence:previous?.evidence||[]};
  }
  function review(item, recalled) {
    const intervals=[1,3,7,15,30];
    item.stage=recalled?Math.min(item.stage+1,4):0;
    item.due=due(intervals[item.stage]);
    if(recalled)item.evidence.push(new Date().toISOString());
    else item.count++;
  }
  return {get state(){return state},warning,save,error,review,import(json){state=validate(JSON.parse(json));return save()}};
})();

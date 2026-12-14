const Estudo = (() => {
  const ids=new Set(Aulas.tasks.map(x=>x.id));
  const reviewId=id=>typeof id==='string'&&id.startsWith('review-')&&Percurso.targets.some(t=>'review-'+t[0]===id);
  const valid=e=>e&&Array.isArray(e.ids)&&e.ids.length>0&&e.ids.length<=8&&new Set(e.ids).size===e.ids.length&&
    e.ids.every(id=>ids.has(id)||reviewId(id))&&e.ids.every(id=>reviewId(id)===e.ids.every(reviewId))&&
    Array.isArray(e.variants)&&e.variants.length===e.ids.length&&e.variants.every(x=>Number.isSafeInteger(x)&&x>=0)&&
    typeof e.draft==='string'&&e.draft.length<=600&&Number.isInteger(e.hints)&&e.hints>=0&&e.hints<=2&&
    Array.isArray(e.attempts)&&e.attempts.length<=20&&e.attempts.every(validAttempt)&&
    Array.isArray(e.done)&&e.done.length<=e.ids.length&&e.done.every(x=>validAttempt(x)&&typeof x.assisted==='boolean')&&
    (e.finishedOn===null||(typeof e.finishedOn==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.finishedOn)&&e.done.length===e.ids.length));
  function validAttempt(x) {
    return x&&typeof x.answer==='string'&&x.answer.length<=600&&['correct','retry','unassessed'].includes(x.status)&&
      ['local','ia'].includes(x.source)&&typeof x.detail==='string'&&x.detail.length<=550&&
      typeof x.hint==='string'&&x.hint.length<=550&&typeof x.correction==='string'&&x.correction.length<=550;
  }
  const newSession=(tasks=Aulas.tasks,variants=tasks.map(()=>0))=>({ids:tasks.map(t=>t.id),variants,draft:'',hints:0,attempts:[],done:[],finishedOn:null});
  function pending(tracks,today) {
    return Percurso.targets.filter(([id])=>tracks[id]?.due<=today&&tracks[id].last!==today)
      .sort(([a],[b])=>Number(tracks[a].ok)-Number(tracks[b].ok)||tracks[a].due.localeCompare(tracks[b].due)).slice(0,2);
  }
  function finishAttempt(session,item,response,status,assisted,tracks) {
    const evidence={...response,status,assisted};
    session.done.push(evidence);
    if(item.track&&status!=='unassessed') {
      const independent=status==='correct'&&!assisted&&evidence.source==='local';
      const today=Percurso.day();
      const prior=tracks[item.track];
      if(prior?.last!==today)tracks[item.track]=Percurso.result(prior,today,independent);
    }
    session.draft='';session.hints=0;session.attempts=[];
    if(session.done.length===session.ids.length)session.finishedOn=Percurso.day();
  }
  function task(session) {
    const index=session.done.length, id=session.ids[index];
    return reviewId(id)?Aulas.review(id.slice(7),session.variants[index]):Aulas.tasks.find(x=>x.id===id);
  }
  return {valid,newSession,pending,finishAttempt,task};
})();

const Fonetica = (() => {
  const modes=['hanzi','meaning','tone','pinyin','repeat','contrast'];
  const cards=[...FoneticaDados.zh,...FoneticaDados.ja];
  const days=[1,3,7,15,30];
  const toneMarks={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
  function toneNumbers(pinyin) {
    return pinyin.trim().split(/\s+/).map(syllable=>[...syllable.normalize('NFD')].find(mark=>toneMarks[mark])).map(mark=>toneMarks[mark]||0);
  }
  function localDay(key) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(key))return false;
    const d=new Date(key+'T12:00:00Z');
    return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===key;
  }
  function valid(x) {
    if(!x||typeof x!=='object'||!Array.isArray(x.saved)||x.saved.length>cards.length||
       new Set(x.saved).size!==x.saved.length||!x.saved.every(id=>cards.some(c=>c[0]===id))||
       !x.reviews||typeof x.reviews!=='object'||Array.isArray(x.reviews))return false;
    return Object.entries(x.reviews).every(([key,r])=>{
      const [id,mode,extra]=key.split(':');
      return extra===undefined&&cards.some(c=>c[0]===id)&&modes.includes(mode)&&r&&
        Number.isInteger(r.stage)&&r.stage>=0&&r.stage<days.length&&Number.isSafeInteger(r.correct)&&r.correct>=0&&
        Number.isSafeInteger(r.misses)&&r.misses>=0&&typeof r.due==='string'&&localDay(r.due)&&typeof r.last==='string'&&localDay(r.last);
    });
  }
  function schedule(previous,today,ok) {
    const qualifying=previous&&previous.due<=today&&previous.last<today;
    const stage=ok&&qualifying?Math.min(previous.stage+1,days.length-1):ok?(previous?.stage||0):0;
    const next=new Date(today+'T12:00:00Z');
    next.setUTCDate(next.getUTCDate()+days[stage]);
    const due=ok&&previous&&!qualifying?previous.due:next.toISOString().slice(0,10);
    return {stage,due,last:today,correct:(previous?.correct||0)+(ok&&(!previous||qualifying)?1:0),misses:(previous?.misses||0)+(ok?0:1)};
  }
  function rank(pool,mode,reviews,today) {
    return [...pool].sort((a,b)=>{
      const left=reviews[a[0]+':'+mode],right=reviews[b[0]+':'+mode];
      const priority=x=>!x?1:x.due<=today?0:2;
      return priority(left)-priority(right)||(right?.misses||0)-(left?.misses||0)||
        (left?.due||'').localeCompare(right?.due||'');
    });
  }
  function voices(list,lang) {
    return list.filter(voice=>{
      const code=voice.lang.toLowerCase().replace(/_/g,'-');
      return lang==='ja'?/^ja(?:-|$)/.test(code):/^(?:cmn(?:-|$)|zh(?:$|-(?:cn|tw|hans|hant)(?:-|$)))/.test(code);
    }).sort((a,b)=>Number(b.localService)-Number(a.localService));
  }
  return {toneNumbers,valid,schedule,rank,voices};
})();

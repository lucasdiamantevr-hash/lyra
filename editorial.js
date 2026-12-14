const Editorial = (() => {
  const phaseArt=['madeira','fogo','terra','metal','agua'];
  const art=(key,label='')=>`<svg class="editorial-art" viewBox="0 0 600 360" ${label?'role="img" aria-label="'+escape(label)+'"':'aria-hidden="true"'}><use href="atlas-ilustracoes.svg#${key}" width="600" height="360"/></svg>`;
  const termArt={yin:'yin-yang',yang:'yin-yang','wu-xing':'madeira','zang-fu':'zang-fu',acupuncture:'acupuntura',meridian:'mtc',qi:'mtc',blood:'mtc',essence:'mtc',shen:'mtc'};
  const section=(key,title,copy,dest)=>`<article class="editorial-item">${art(key)}<div><h2>${title}</h2><p>${copy}</p><button data-jump="${dest}" ${dest==='Pronúncia'?'data-pronuncia="'+(key==='japones'?'ja':'zh')+'"':''}>Explorar ${title}</button></div></article>`;
  function fields(entry,lang) {
    const [id,written,roman,pt,en,,,example,association]=entry;
    const key=termArt[id]||(lang==='ja'?'japones':'mandarim');
    return `<div class="recall-fields">
      <details><summary>Ilustração</summary>${art(key,pt)}</details>
      <details><summary>${lang==='ja'?'Kana':'Caracteres chineses'}</summary><p lang="${lang==='ja'?'ja':'zh-Hans'}">${written}</p></details>
      <details><summary>${lang==='ja'?'Rōmaji':'Pinyin'}</summary><p>${roman}</p></details>
      <details><summary>Português</summary><p>${pt}</p></details>
      <details><summary>Inglês</summary><p lang="en">${en}</p></details>
      <details><summary>Contexto e associação</summary><p>${example}</p><p>${association}</p><label>Minha associação<textarea data-association="${id}" maxlength="280">${escape(state().associations?.[id]||'')}</textarea></label></details>
    </div>`;
  }
  function wireAssociations() {
    view.querySelectorAll('[data-association]').forEach(input=>input.oninput=()=>{
      const data=state().associations??={};
      if(input.value.trim())data[input.dataset.association]=input.value;else delete data[input.dataset.association];
      save();
    });
  }
  function atlasLinks() {
    return section('mtc','Medicina Chinesa','Fundamentos, Cinco Movimentos e sistemas Zang Fu.','Biblioteca')+
      section('tecnologia','Tecnologia','Identifique componentes e pratique inglês em diagnósticos fictícios.','Tecnologia')+
      section('mandarim','Idiomas','Estude inglês, japonês e mandarim no seu ritmo.','Mapa do curso');
  }
  return {art,phaseArt,fields,wireAssociations,section,atlasLinks,termArt};
})();

const Conhecimento = (() => {
  const phases=[
    ['Madeira','木','mù','Wood','Primavera','Fígado e Vesícula Biliar'],
    ['Fogo','火','huǒ','Fire','Verão','Coração e Intestino Delgado'],
    ['Terra','土','tǔ','Earth','Fim do verão em algumas classificações','Baço e Estômago'],
    ['Metal','金','jīn','Metal','Outono','Pulmão e Intestino Grosso'],
    ['Água','水','shuǐ','Water','Inverno','Rim e Bexiga']
  ];
  const organs=[
    ['肝','gān','Fígado','Liver',0,'Livre curso do qi e armazenamento do Sangue.','胆 · dǎn · Vesícula Biliar'],
    ['心','xīn','Coração','Heart',1,'O Sangue e os vasos, e a morada do Shen.','小肠 · xiǎocháng · Intestino Delgado'],
    ['脾','pí','Baço','Spleen',2,'Transformação e transporte na teoria tradicional.','胃 · wèi · Estômago'],
    ['肺','fèi','Pulmão','Lung',3,'Qi, respiração, dispersão e descida na teoria tradicional.','大肠 · dàcháng · Intestino Grosso'],
    ['肾','shèn','Rim','Kidney',4,'Armazenamento da Essência e relação tradicional com água e desenvolvimento.','膀胱 · pángguāng · Bexiga']
  ];
  const basics=[
    ['道','dào','Dao','Way','Conceito filosófico traduzido com frequência como Caminho; seu significado depende da tradição e do texto.'],
    ['阴阳','yīnyáng','Yin e Yang','Yin and Yang','Par relacional usado para descrever qualidades complementares e mudanças. Uma mesma coisa pode ser yin em relação a uma referência e yang em relação a outra.'],
    ['五行','wǔxíng','Cinco Movimentos','Five Phases','Cinco categorias dinâmicas de correspondência. Explore as relações de geração e controle no mapa.'],
    ['气','qì','Qi','Qi','Termo tradicional polissêmico. Observe sua função em cada expressão em vez de fixar uma tradução física única.'],
    ['血','xuè','Sangue','Blood','Categoria tradicional relacionada a nutrição e umedecimento. A terminologia de MTC tem significado próprio.'],
    ['精','jīng','Essência','Essence','Categoria tradicional ligada a constituição e desenvolvimento.'],
    ['神','shén','Shen','Spirit','Termo tradicional ligado à atividade mental, emocional e à vitalidade observada no modelo.'],
    ['津液','jīnyè','Líquidos orgânicos','Body fluids','Categoria tradicional que reúne líquidos descritos no modelo de transformação e distribuição.'],
    ['经络','jīngluò','Canais e colaterais','Channels and collaterals','Rede conceitual de trajetos e relações na tradição, estudada separadamente da anatomia biomédica.'],
    ['脏腑','zàngfǔ','Zang Fu','Zang-Fu systems','Sistemas funcionais e pares da medicina chinesa. Os nomes se parecem com os dos órgãos anatômicos e têm escopo próprio neste modelo.']
  ];
  const hardware=[
    ['Processador','CPU','Executa instruções. Confira encaixe, geração suportada e versão de firmware antes de trocar.'],
    ['Memória RAM','Memory','Mantém dados em uso. Confira padrão, encaixe e capacidade compatível.'],
    ['SSD SATA','SATA SSD','Armazenamento conectado via SATA. Confirme se alimentação e cabo de dados estão presentes.'],
    ['SSD NVMe','NVMe SSD','Usa o protocolo NVMe sobre PCIe. M.2 descreve o formato; o slot precisa aceitar o protocolo.'],
    ['Fonte','Power supply','Converte energia para o computador. Verifique conectores externos e use uma unidade conhecida em bom estado quando aplicável.'],
    ['Placa-mãe','Motherboard','Interliga os componentes. Consulte o manual do modelo para conectores, slots e LEDs.'],
    ['Placa de vídeo','Graphics card','Processa a imagem. Confira a saída usada e a entrada selecionada no monitor.'],
    ['Firmware','Firmware','Software de baixo nível que inicializa a plataforma. Registre a versão antes de concluir sobre compatibilidade.'],
    ['POST','Power-on self-test','Verificação inicial da plataforma. Um LED aceso é uma pista para consultar no manual.'],
    ['Dissipador','Heatsink','Transfere calor da CPU. Instalação e fluxo de ar influenciam temperatura.'],
    ['Monitor','Display','Teste seleção de entrada, cabo e outra fonte de imagem para isolar o caminho de vídeo.'],
    ['Backup','Backup','Cópia independente dos dados, verificada antes de mudanças que possam afetar o armazenamento.'],
    ['Driver','Device driver','Software que permite ao sistema operar um dispositivo. Confira origem e versão.'],
    ['Sistema operacional','Operating system','Gerencia recursos e aplicativos. Identifique se o sintoma aparece antes ou depois da inicialização.'],
    ['Registro técnico','Service notes','Registre sintoma, condições, hipóteses, teste e resultado observado.']
  ];
  function home() {
    heading('Biblioteca','<section class="library-intro"><div><h2>Medicina Chinesa e tecnologia</h2><p>Explore conceitos e pratique vocabulário em três idiomas.</p></div>'+Editorial.art('mtc','Livro aberto com ramos de plantas')+'</section>'+
      jumpList([['Mapa dos Cinco Movimentos','Cinco Movimentos'],['Atlas Zang Fu','Atlas Zang Fu'],['Banco de tecnologia','Tecnologia'],['Simulações em inglês','Simuladores'],['Biblioteca de áudio','Biblioteca de áudio']])+
      '<h2>Fundamentos de Medicina Chinesa</h2>'+basics.map(([hz,py,pt,en,copy])=>`<details class="library-entry"><summary>${pt} · <span lang="zh-Hans">${hz}</span></summary><p>${py} · <span lang="en">${en}</span></p><p>${copy}</p>${AudioLyra.controls(hz,'zh','Ouvir em mandarim')}${Editorial.art(hz==='阴阳'?'yin-yang':hz==='经络'?'acupuntura':hz==='脏腑'?'zang-fu':'mtc')}</details>`).join(''));
    wireJumps();
  }
  function fases(){
    heading('Cinco Movimentos','<p>Veja como o modelo tradicional organiza os ciclos de geração e controle.</p><label>Ciclo<select id="cycle"><option value="1">Geração</option><option value="2">Controle</option></select></label><div id="phase-map"></div><div id="phase-detail"></div><details><summary>Desafio</summary><p>Qual Movimento a Madeira controla?</p><div id="phase-options" class="row"></div><p id="phase-answer" role="status"></p></details>');
    const coords=[[205,40],[346,141],[292,304],[118,304],[64,141]];
    let selected=0;
    function draw(){
      const step=Number(view.querySelector('#cycle').value);
      const path=coords.map((pt,i)=>{
        const q=coords[(i+step)%5], dx=q[0]-pt[0],dy=q[1]-pt[1], d=Math.hypot(dx,dy);
        return `<line opacity="${i===selected||((i+step)%5)===selected?1:.33}" x1="${pt[0]+dx*32/d}" y1="${pt[1]+dy*32/d}" x2="${q[0]-dx*35/d}" y2="${q[1]-dy*35/d}" marker-end="url(#lyra-arrow)"/>`;
      }).join('');
      view.querySelector('#phase-map').innerHTML=`<svg role="img" aria-label="Ciclo de ${step===1?'geração':'controle'}" viewBox="0 0 410 350" style="max-width:460px;width:100%"><defs><marker id="lyra-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10Z" fill="currentColor"/></marker></defs><g stroke="currentColor" stroke-width="2">${path}</g>${phases.map(([pt,hz],i)=>`<g data-phase="${i}" style="cursor:pointer"><circle cx="${coords[i][0]}" cy="${coords[i][1]}" r="30" fill="${selected===i?'#4b745b':'#334b40'}"/><text x="${coords[i][0]}" y="${coords[i][1]+7}" fill="#fff" text-anchor="middle" font-size="22">${hz}</text></g>`).join('')}</svg><div class="row">${phases.map(([pt],i)=>`<button data-phase="${i}" aria-pressed="${selected===i}">${pt}</button>`).join('')}</div>`;
      view.querySelectorAll('[data-phase]').forEach(x=>x.onclick=()=>{selected=Number(x.dataset.phase);draw();view.querySelector('button[data-phase="'+selected+'"]').focus();});
      const [pt,hz,py,en,season,system]=phases[selected];
      view.querySelector('#phase-detail').innerHTML=`<section class="library-entry atlas-feature">${Editorial.art(Editorial.phaseArt[selected],pt)}<div><h2>${pt} · ${hz}</h2><p>${py} · ${en}</p><p>${season} · ${system}</p><div class="row">${AudioLyra.controls(hz,'zh','Ouvir em mandarim')}${AudioLyra.controls(en,'en','Ouvir em inglês')}</div><p lang="en">${en} ${step===1?'generates':'controls'} ${phases[(selected+step)%5][3]} in this traditional model.</p></div></section>`; AudioLyra.bind();
    }
    bind('#cycle','change',draw);draw();
    const options=view.querySelector('#phase-options');
    phases.forEach(([pt],i)=>{const b=document.createElement('button');b.textContent=pt;b.onclick=()=>{view.querySelector('#phase-answer').textContent=i===2?'Correto. Madeira controla Terra.':'Compare no ciclo de controle e tente novamente.';};options.append(b);});
  }
  function atlas(){
    heading('Atlas Zang Fu','<p>Diagrama simbólico dos sistemas no modelo tradicional.</p><div id="organ-map"></div><div id="organ-detail"></div>'+jumpList([['Explorar as correspondências no mapa','Cinco Movimentos']]));
    let index=0;
    const coords=[[300,49],[489,129],[423,289],[177,289],[111,129]];
    function draw(){
      const [hz,py,pt,en,phase,theme,pair]=organs[index];
      const nodes=coords.map(([x,y],i)=>`<g data-node="${i}"><path d="M300 175 ${x} ${y}" stroke="${i===index?'#416c53':'#bac7b2'}" stroke-width="${i===index?4:1.5}"/><circle cx="${x}" cy="${y}" r="28" fill="${i===index?'#365843':'#77947c'}"/><text x="${x}" y="${y+8}" text-anchor="middle" font-size="23" fill="#fff">${organs[i][0]}</text></g>`).join('');
      view.querySelector('#organ-map').innerHTML=`<svg class="atlas-diagram" viewBox="0 0 600 335" role="img" aria-label="Relações de ${pt}"><rect width="600" height="335" rx="20" fill="#eff1e4"/>${nodes}<circle cx="300" cy="175" r="55" fill="#e2e8d6" stroke="#67846a" stroke-width="2"/><text x="300" y="182" font-size="24" text-anchor="middle" fill="#2e4c3c">脏腑</text></svg><div class="row atlas-controls">${organs.map((o,i)=>`<button data-node="${i}" aria-pressed="${index===i}">${o[2]}</button>`).join('')}</div>`;
      view.querySelector('#organ-detail').innerHTML=`<section class="atlas-feature">${Editorial.art(Editorial.phaseArt[phase],phases[phase][0])}<div><h2>${pt} · ${hz}</h2><div class="row"><span>${py}</span><span lang="en">${en}</span><span>${phases[phase][0]}</span></div><p>${theme}</p><p>Par tradicional: ${pair}</p><div class="row">${AudioLyra.controls(hz,'zh','Ouvir em mandarim')}${AudioLyra.controls(en,'en','Ouvir em inglês')}</div><details><summary>Mapa semântico multilíngue</summary><div class="row atlas-controls"><button data-meaning="0">Hanzi</button><button data-meaning="1">Pinyin</button><button data-meaning="2">Português</button><button data-meaning="3">Inglês</button><button data-meaning="4">Movimento</button></div><p id="semantic-node" role="status">Selecione uma relação.</p></details></div></section>`;
      AudioLyra.bind();
      const meanings=[`${hz} · caracter usado para ${pt} neste atlas.`,`${py} · leitura em mandarim.`,`${pt} · termo em português.`,`${en} · termo em inglês.`,`${phases[phase][0]} · correspondência tradicional do sistema.`];
      view.querySelectorAll('[data-meaning]').forEach(b=>b.onclick=()=>{view.querySelector('#semantic-node').textContent=meanings[Number(b.dataset.meaning)];});
      view.querySelectorAll('[data-node]').forEach(node=>node.onclick=()=>{index=Number(node.dataset.node);draw();view.querySelector('button[data-node="'+index+'"]').focus();});
    }
    draw();wireJumps();
  }
  function tech(){
    heading('Biblioteca de tecnologia',Editorial.art('tecnologia','Computador aberto com um traço de diagnóstico no monitor')+
      '<h2>Explore uma placa-mãe</h2><div id="hardware-map"></div><div id="hardware-detail" role="status"></div>'+
      hardware.map(([name,en,copy])=>`<details class="library-entry"><summary>${name} · <span lang="en">${en}</span></summary><p>${copy}</p>${AudioLyra.controls(en,'en','Ouvir em inglês')}</details>`).join('')+jumpList([['Treinar atendimento e diagnóstico inicial','Simuladores']]));
    const nodes=[['Processador',0,298,167,88,89],['Memória RAM',1,416,154,48,148],['Slot de expansão',5,290,266,203,25]];
    function draw(i){
      const [label,ref]=nodes[i], [,en,copy]=hardware[ref];
      view.querySelector('#hardware-map').innerHTML=`<svg class="atlas-diagram" viewBox="0 0 600 360" role="img" aria-label="Placa-mãe esquemática com ${label} destacado"><use href="atlas-ilustracoes.svg#componentes" width="600" height="360"/>${nodes.map(([name,,x,y,w,h],n)=>`<rect data-node="${n}" x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="6" fill="transparent" stroke="${n===i?'#9a4e28':'#f3ede0'}" stroke-width="${n===i?5:2}"><title>${name}</title></rect>`).join('')}</svg><div class="row atlas-controls">${nodes.map(([name],n)=>`<button data-node="${n}" aria-pressed="${n===i}">${name}</button>`).join('')}</div>`;
      view.querySelector('#hardware-detail').innerHTML=`<h3>${label}${i===2?' · Expansion slot':' · '+en}</h3><p>${i===2?'O slot representado conecta placas adicionais. Consulte o manual para confirmar o padrão e a compatibilidade.':copy}</p>`;
      view.querySelectorAll('[data-node]').forEach(n=>n.onclick=()=>{const next=Number(n.dataset.node);draw(next);view.querySelector('button[data-node="'+next+'"]').focus();});
    }
    draw(0);wireJumps();
  }
  let scenario=0, round=0;
  const cases=[
    ['Entrevista fictícia','I have neck pain. I am tired, and I don’t sleep well.',[
      ['Pergunte quando a dor começou.','When did the pain start?','It started three days ago.'],
      ['Pergunte se a paciente dorme bem.','Do you sleep well?','No, I wake up several times.'],
      ['Pergunte se a paciente está cansada hoje.','Are you tired today?','Yes, I am tired today.']]],
    ['Atendimento técnico','My computer turns on, but the screen is black.',[
      ['Pergunte se o monitor está ligado.','Is the monitor on?','Yes, its power light is on.'],
      ['Pergunte se o cliente testou outro cabo.','Did you try another cable?','No, I only tried this one.'],
      ['Pergunte qual entrada o monitor está usando.','Which input is the monitor using?','It is set to HDMI 2.']]]
  ];
  function sim(){
    const [title,opening,steps]=cases[scenario], [task,model,response]=steps[round]||[];
    heading('Simulações em inglês','<label>Cenário<select id="sim-type"><option value="0">Entrevista fictícia</option><option value="1">Atendimento técnico</option></select></label>'+
      card(title,`${Editorial.art(scenario===0?'acupuntura':'componentes')}<p lang="en">${opening}</p><button id="sim-speak">Ouvir relato</button>${task?`<p>${task}</p><form id="sim-form">${field('Sua pergunta','response')}<button>Conferir</button></form><p id="sim-result" role="status"></p><details><summary>Ver modelo</summary><p lang="en">${model}</p></details><button id="sim-next" disabled>Próxima pergunta</button>`:'<p>Entrevista concluída.</p><button id="sim-next">Recomeçar cenário</button>'}`));
    view.querySelector('#sim-type').value=String(scenario);
    bind('#sim-type','change',e=>{scenario=Number(e.target.value);round=0;sim();});
    bind('#sim-speak','click',()=>speak(opening,0.85));
    bind('#sim-next','click',()=>{round=task?round+1:0;sim();});
    bind('#sim-form','submit',e=>{
      e.preventDefault();const answer=e.target.elements.response.value.trim();
      if(!answer)return;
      const ok=Correcao.normalize(answer)===Correcao.normalize(model);
      view.querySelector('#sim-result').textContent=ok?response:'Compare com o modelo ou tente outra formulação. A comparação local cobre a pergunta proposta.';
      view.querySelector('#sim-next').disabled=!ok;
    });
  }
  return {home,fases,atlas,tech,sim};
})();

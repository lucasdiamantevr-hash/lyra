const treino = (() => {
 const dicas=[
 'Com ações habituais, use o verbo logo depois de I. Não acrescente am.',
 'Para perguntar sobre uma ação habitual, use do antes de you. Depois vem o verbo na forma básica.',
 'Para negar uma ação habitual, use don’t antes do verbo na forma básica.',
 'Para descrever um estado, use o verbo be. Com I, use am. Com you, use are.',
 'Para falar de uma ação em andamento, combine am ou are com o verbo terminado em ing.',
 'Depois de does, use o verbo sem s. O auxiliar já indica a terceira pessoa.'
 ];
 const banco=[
 [1,'Você precisa descansar?','Do you|need|to rest?','Are you|You do'],
 [3,'Eu não estou feliz.',"I|am not|happy.","don't|not am"],
 [0,'Trabalho com tecnologia.','I|work|with technology.','am work|working'],
 [1,'Por que você trabalha aqui?','Why|do you|work here?','you do|are you'],
 [4,'Não estou estudando inglês.',"I|am not|studying English.","don't|am don't"],
 [1,'O que você quer comer?','What|do you|want to eat?','are you|you do'],
 [4,'Não vou dormir agora.',"I|am not|going to sleep now.","don't|not"],
 [2,'Eu não gosto de café.',"I|don't like|coffee.","am not like|don't liking"],
 [3,'Você está cansado hoje?','Are you|tired|today?','Do you|Does you'],
 [1,'Você tem um carregador?','Do you|have|a charger?','Are you|Does you'],
 [5,'O teclado funciona?','Does|the keyboard|work?','Do|Are'],
 [2,'Hoje não tenho tempo.',"I|don't have|time today.","am not have|doesn't have"],
 [0,'Estudo inglês em casa.','I|study|English at home.','am study|studies'],
 [1,'Você dorme bem?','Do you|sleep|well?','Are you|Does you'],
 [4,'Você está trabalhando agora?','Are you|working|now?','Do you|You do'],
 [2,'Ainda não entendo.',"I|don't understand|yet.","am not understand|not understand"],
 [5,'Onde dói?','Where|does it|hurt?','do it|it does'],
 [0,'Vendo carregadores.','I|sell|chargers.','am sell|sells'],
 [4,'Estou estudando inglês.',"I|am studying|English.","am study|do studying"],
 [3,'Estou cansado hoje.','I|am|tired today.','do|are'],
 [1,'Você fala japonês?','Do you|speak|Japanese?','Are you|Does you'],
 [2,'Não trabalho aos domingos.',"I|don't work|on Sundays.","am not work|don't working"],
 [0,'Preciso descansar.','I|need|to rest.','am need|needs'],
 [5,'O computador liga?','Does|the computer|turn on?','Do|Is']
 ];
 function abrir(i=0){
  const [tipo,pt,modelo,erros]=banco[i], partes=modelo.split('|'), pos=/^(Do you|Are you|Does)$/.test(partes[0])?0:1;
  const alvo=partes[pos], frase=partes.join(' '), op=erros.split('|');
  op.splice(Math.floor(Math.random()*3),0,alvo);
  const molde=partes.map((v,j)=>j===pos?'<span id="lacuna">•••</span>':v).join(' ');
  heading('Construa a frase',`<section class="oficina">
  <div class="step"><b>INGLÊS · A1</b><span>${i+1} de ${banco.length}</span></div>
  <progress max="${banco.length}" value="${i}"></progress>
  <h2>${pt}</h2><p>Escolha o bloco que completa a frase.</p>
  <div class="molde" lang="en">${molde}</div>
  <div id="opcoes">${op.map((v,k)=>'<button lang="en"><b>'+('ABC'[k])+'</b>'+v+'</button>').join('')}</div>
  <div id="retorno" role="status"></div>
  <div class="row"><button id="ajuda">Pedir uma pista</button><button id="sair">Outros exercícios</button></div></section>`);
  const r=view.querySelector('#retorno'), gap=view.querySelector('#lacuna'), ajuda=view.querySelector('#ajuda');
  let tentativas=0;
  ajuda.onclick=()=>{r.className='';r.textContent=dicas[tipo];};
  view.querySelector('#sair').onclick=()=>go('Frases');
  const botoes=view.querySelectorAll('#opcoes button');
  botoes.forEach((b,k)=>b.onclick=()=>{
   const certo=op[k]===alvo;
   gap.textContent=op[k];gap.className=b.className=r.className=certo?'acerto':'rever';
   b.disabled=true;
   if(!certo){
    tentativas++;
    r.textContent='Tente novamente. '+dicas[tipo]+(tentativas===2?' Complete com “'+alvo+'”.':'');
    return;
   }
   botoes.forEach(x=>x.disabled=true);
   ajuda.hidden=true;view.querySelector('progress').value=i+1;
   r.innerHTML='<strong>Frase correta!</strong> '+dicas[tipo]+'<div class="row">'+AudioLyra.controls(frase,'en','Ouvir frase')+'<button id="avancar">'+(i===banco.length-1?'Concluir treino':'Próxima frase')+'</button></div>';
   r.scrollIntoView({block:'nearest'});
   AudioLyra.bind(r);
   view.querySelector('#avancar').onclick=()=>{AudioLyra.stop();if(i+1<banco.length)abrir(i+1);else go('Frases')};
   log('Escolha guiada '+(i+1)+' · '+tentativas+' erro(s) antes do acerto');
  });
  window.scrollTo(0,0);
 }
 return {abrir,banco};
})();

const Aulas = (() => {
  const outline=[
    ['Anatomy of Words and Sentences','Sujeito, ação, estado e complemento em contexto.'],
    ['Main Verbs and Auxiliary Verbs','Identificar a ação e o papel de cada auxiliar.'],
    ['AM, IS and ARE','Estados, identidade, lugar e ações em andamento.'],
    ['DO and DOES','Rotinas, perguntas, negativas e terceira pessoa.'],
    ['Sentence Transformation','Transformar e formular perguntas com what, where, why, when e how.'],
    ['Present Simple and Present Continuous','Comparar hábitos e ações atuais.'],
    ['Wants, Needs and Intentions','Expressar desejos, preferências e planos.'],
    ['Practical Conversation','Aplicar estruturas em trabalho, rotina e viagens.']
  ];
  const tasks=[
    {id:'rest-word',phase:0,prompt:'Compare “I need rest” e “I rest after work”. Na primeira frase, qual é a função de rest?',answers:['Substantivo'],choices:['Verbo','Substantivo','Adjetivo'],hint:'Veja se rest indica a ação de I ou aquilo de que preciso.',explain:'Need é a ação gramatical da primeira frase. Rest nomeia aquilo de que preciso. Na segunda, rest é o verbo.'},
    {id:'tired-word',phase:1,prompt:'Em “I am tired after a long hike”, qual é a função de tired?',answers:['Adjetivo'],choices:['Substantivo','Adjetivo','Verbo'],hint:'Tired descreve I. Am liga o sujeito a essa descrição.',explain:'Tired descreve o estado de quem caminhou. Am é o verbo desta frase.'},
    {id:'work-blocks',phase:2,prompt:'Monte em inglês uma frase que diga “Eu trabalho com tecnologia”.',answers:['I work with technology','I work in technology'],blocks:['technology','work','I','with'],hint:'Comece com quem trabalha. Depois coloque a ação.',explain:'I é o sujeito, work é o verbo e with technology acrescenta a área de trabalho.'},
    {id:'negative-guided',phase:2,prompt:'Você terminou uma trilha. Transforme “I am tired” para dizer que você não está cansado.',answers:['I am not tired'],hint:'O verbo am já está na frase. Onde entra not?',explain:'Em uma frase com am e um adjetivo, coloque not depois de am.'},
    {id:'question-guided',phase:2,prompt:'Você quer conversar sobre trabalho. Transforme “You work here” numa pergunta sobre o motivo.',answers:['Why do you work here'],hint:'Why abre a pergunta. O auxiliar vem antes do sujeito.',explain:'Why + do + you + work + here.'},
    {id:'negative-transfer',phase:3,track:'happy',prompt:'Você está no portão de embarque. Diga que você não está pronto. Use ready.',answers:['I am not ready',"I'm not ready"],hint:'Ready descreve um estado.',explain:'Ready é adjetivo. Am liga I ao adjetivo e not marca a negação.'},
    {id:'question-transfer',phase:3,track:'are-need',prompt:'Seu colega acabou de chegar de uma trilha. Pergunte se ele precisa de uma pausa.',answers:['Do you need a break','Do you need to take a break','Do you need a rest','Do you need to rest'],hint:'Need é o verbo principal. Pense no auxiliar do presente simples.',explain:'Use do antes de you, seguido do verbo principal need.'},
    {id:'intro',phase:3,prompt:'Diga em voz alta e depois escreva duas frases para se apresentar a alguém numa livraria. Mencione o que você faz e um interesse seu.',answers:[],rules:false,hint:'Uma frase pode dizer o que você faz. A outra pode começar com I like.',example:'I work with technology. I like reading philosophy.',explain:'Cada frase deve expressar uma ideia completa.'}
  ];
  const phases=['Recuperação · 5 min','Vocabulário em contexto · 5 min','Laboratório · 10 min','Produção ativa · 10 min'];
  const subjects=[['I','am','do'],['you','are','do'],['she','is','does'],['we','are','do']];
  const verbs=[['study','studies','studying','English'],['work','works','working','at home'],['read','reads','reading','a book'],['plan','plans','planning','a trip']];
  function transform(subject,verb,tense,form) {
    const [who,be,aux]=subjects[subject], [base,third,continuous,rest]=verbs[verb];
    const question=form==='question', negative=form==='negative';
    let tokens;
    if(tense==='simple')tokens=question?[[aux,'aux'],[who,'subject'],[base,'verb']]:
      negative?[[who,'subject'],[aux+' not','aux'],[base,'verb']]:[[who,'subject'],[subject===2?third:base,'verb']];
    else {
      const action=tense==='continuous'?[[continuous,'verb']]:[['going to','aux'],[base,'verb']];
      tokens=question?[[be,'aux'],[who,'subject'],...action]:[[who,'subject'],[be+(negative?' not':''),'aux'],...action];
    }
    tokens.push([rest+(question?'?':'.'),'object']);
    tokens[0][0]=tokens[0][0].charAt(0).toUpperCase()+tokens[0][0].slice(1);
    return tokens;
  }
  const reviewExtras={
    happy:[['Diga que não está cansado depois da caminhada.','I am not tired after the hike'],['Diga que não está disponível hoje. Use available.','I am not available today']],
    'are-need':[['Pergunte se a pessoa precisa de ajuda.','Do you need help'],['Pergunte se a pessoa precisa de um mapa.','Do you need a map']]
  };
  function review(id,attempts) {
    const target=Percurso.targets.find(x=>x[0]===id);
    const pool=[...target[6],...(reviewExtras[id]||[])];
    const [prompt,answer]=pool[(attempts-1+pool.length)%pool.length];
    return {id:'review-'+id,track:id,phase:0,prompt,answers:[answer],hint:target[5],explain:target[3]};
  }
  return {outline,tasks,phases,review,subjects,verbs,transform};
})();

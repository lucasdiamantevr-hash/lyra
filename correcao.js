const Correcao = (() => {
  const normalize = value => value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[.!?]+$/,'')
    .replace(/\bi'm\b/g,'i am').replace(/\b(?:do|does|is|are|can)n't\b/g,word=>word.slice(0,-3)+' not').replace(/\s+/g,' ');
  const rules = [
    [/^i am work(?: tecnology)?$/, 'auxiliar', 'Work é o verbo de uma rotina. Use I work. Para algo em andamento, use I am working.', 'Identifique o verbo que descreve a rotina.'],
    [/^i am work nex(?:t)? day$/, 'tempo e ortografia', 'Para um plano use I am going to work the next day. Next tem t. Se a referência for hoje, use tomorrow.', 'Qual expressão marca um plano?'],
    [/^i want sleep$/, 'ligação entre verbos', 'Quando sleep é a ação desejada, use want to sleep. Sleep também pode funcionar como substantivo.', 'Coloque to antes do segundo verbo.'],
    [/^what you study$/, 'pergunta', 'Para perguntar sobre rotina, use What do you study?', 'Entre what e you entra o auxiliar do.'],
    [/^what do you eating$/, 'aspecto', 'Para uma ação em andamento, use What are you eating? Para hábito, use What do you eat?', 'Escolha o auxiliar a partir de eating ou eat.'],
    [/^i am gonna to study$/, 'plano', 'Gonna representa going to na fala informal. Use I’m gonna study ou I’m going to study.', 'A palavra gonna já inclui a ideia de to.'],
    [/^i study at house$/, 'expressão de lugar', 'Para dizer em casa, use I study at home. Para uma casa específica, diga por exemplo at my house.', 'Use a expressão fixa para em casa.'],
    [/^i like to job$/, 'classe gramatical', 'Job é substantivo. Se você gosta do seu trabalho, diga I like my job. Para gostar de trabalhar, diga I like to work.', 'Job nomeia algo ou indica uma ação?'],
    [/^are you need to rest$/, 'auxiliar', 'Need, no presente simples, usa do na pergunta. Use Do you need to rest?', 'Compare com Are you tired?, que descreve um estado.'],
    [/^what are you want to eat$/, 'auxiliar', 'Want é verbo principal. Use What do you want to eat?', 'Qual auxiliar acompanha want no presente simples?'],
    [/^why you do work here$/, 'ordem', 'A palavra interrogativa vem primeiro. Depois vêm do, you e work: Why do you work here?', 'Coloque o auxiliar antes do sujeito.'],
    [/^where are you live$/, 'auxiliar', 'Para perguntar onde alguém mora, use Where do you live?', 'Live é o verbo principal.'],
    [/^are you going working$/, 'plano', 'Se perguntar sobre um plano, use Are you going to work? Se perguntar se a pessoa está trabalhando agora, use Are you working?', 'Decida se é plano ou ação em andamento.'],
    [/^i do not (happy|tired)$/, 'adjetivo e negação', 'Happy e tired descrevem estados. Ligue o sujeito ao adjetivo com am e coloque not depois de am.', 'Qual forma de be acompanha I?'],
    [/^i do not going to sleep$/, 'negação de plano', 'Em going to, a negação vem após am: I am not going to sleep.', 'Observe qual auxiliar já faz parte de I am going to sleep.'],
    [/^i am (?:do not|dont't) studying english$/, 'negação em andamento', 'Am é o auxiliar do contínuo. Use I am not studying English. A contração correta de do not é don’t, mas aqui ela não é necessária.', 'Coloque not depois de am.'],
    [/^(?:am|are) (?:not )?(?:happy|tired|ready)$/, 'sujeito', 'Uma afirmação desse tipo precisa de sujeito explícito. Para falar de você, comece com I.', 'Quem está nesse estado?']
  ];
  function assess(raw,task) {
    const value=normalize(raw);
    if(task.answers.some(answer=>normalize(answer)===value))return {status:'correct',detail:task.explain};
    const typo=value.replace(/\btecnology\b/g,'technology').replace(/\bnex\b/g,'next');
    if(typo!==value && task.answers.some(answer=>normalize(answer)===typo))return {status:'retry',category:'ortografia',detail:'A estrutura está correta. Revise a grafia da palavra destacada na dica.',hint:typo!==value&&value.includes('tecnology')?'Em technology, use ch.':'Next termina com t.'};
    const rule=task.rules===false?null:rules.find(([pattern])=>pattern.test(value));
    if(rule)return {status:'retry',category:rule[1],detail:rule[2],hint:rule[3]};
    if(task.choices)return {status:'retry',category:'função da palavra',detail:task.explain,hint:task.hint};
    return {status:'unassessed',detail:'Esta resposta precisa de avaliação em contexto. Você pode consultar a IA, tentar outra frase ou comparar com o modelo.',hint:task.hint};
  }
  return {assess,normalize};
})();

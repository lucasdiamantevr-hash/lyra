const FoneticaDados = (() => {
  // id, written form, romanization, Portuguese, English, articulation, audio example, translation, association
  const zh = [
    ['yin','阴','yīn','yin','yin','Em yin, faça um i claro e termine com a ponta da língua junto aos alvéolos para n. Mantenha o tom alto e nivelado.','阴阳','yin e yang','Use a imagem da sombra para lembrar yin.'],
    ['yang','阳','yáng','yang','yang','Abra a vogal e termine com ng, usando o dorso da língua junto ao véu palatino. Suba o tom.','阴阳','yin e yang','Use a imagem da luz para lembrar yang.'],
    ['wu-xing','五行','wǔ xíng','Cinco Movimentos','Five Phases','Arredonde os lábios em wǔ. Em xíng, mantenha a ponta da língua baixa e aproxime a parte anterior da língua do palato. Termine com ng.','五行包括木、火、土、金、水。','Os Cinco Movimentos incluem Madeira, Fogo, Terra, Metal e Água.','Associe cada movimento a uma cena familiar.'],
    ['zang-fu','脏腑','zàng fǔ','órgãos e vísceras, Zang Fu','Zang-Fu organ systems','Em zàng, faça uma breve oclusão seguida de fricção junto aos alvéolos, sem sopro forte. Em fǔ, encoste os dentes superiores no lábio inferior para f.','中医讲脏腑。','A medicina chinesa aborda os Zang Fu.','Associe o termo ao mapa teórico de órgãos e vísceras.'],
    ['qi','气','qì','qi','qi','Aproxime a frente da língua do palato duro, solte a oclusão com fricção e um sopro perceptível, depois diga i com tom descendente.','这是气。','Isto é qi.','Associe a escrita ao termo qi que você já usa nos estudos.'],
    ['blood','血','xuè','sangue','blood','Inicie com fricção palatal x. O u de xuè representa ü neste contexto: comece com a língua na posição de i, arredonde os lábios e deslize até e.','中医讲气血。','A medicina chinesa aborda qi e sangue.','Recorde o par conceitual qi e sangue. Aqui, use a leitura técnica xuè.'],
    ['essence','精','jīng','Essência','Essence','Em j, solte a oclusão palatal com fricção e sem jato forte. Termine com ng e mantenha a altura estável.','中医讲精、气、神。','A medicina chinesa aborda Essência, qi e Shen.','Associe o caractere ao trio Jing, Qi e Shen.'],
    ['shen','神','shén','Shen, espírito','Shen, spirit','Levante a ponta da língua em direção à região pós-alveolar para sh. Friccione, termine com n e suba a altura.','中医讲精、气、神。','A medicina chinesa aborda Essência, qi e Shen.','Associe o termo ao trio Jing, Qi e Shen.'],
    ['meridian','经络','jīng luò','meridianos e colaterais','channels and collaterals','Faça j palatal com pouco sopro. Em luò, toque os alvéolos para l e passe pelos lábios arredondados de u até o.','中医讲经络。','A medicina chinesa aborda os meridianos e colaterais.','Pense em trajetos num mapa corporal de estudo.'],
    ['acupuncture','针灸','zhēn jiǔ','acupuntura e moxabustão','acupuncture and moxibustion','Em zhēn, mantenha a ponta da língua elevada perto da região pós-alveolar. Em jiǔ, use a frente da língua para j e arredonde no fim de iou, escrito iu.','我学针灸。','Eu estudo acupuntura e moxabustão.','Lembre da agulha para 针 e da moxa para 灸.'],
    ['mother','妈','mā','mãe','mother','Una os lábios para m; abra para a e sustente a altura.','妈妈','mamãe','Primeiro tom: alto e nivelado.'],
    ['hemp','麻','má','cânhamo','hemp','Use a mesma sílaba ma e faça a altura subir.','麻布','tecido de cânhamo','Segundo tom: ascendente.'],
    ['horse','马','mǎ','cavalo','horse','Use ma com altura baixa; em isolamento pode haver descida e subida.','马','cavalo','Terceiro tom: baixo; contorno mais completo em isolamento.'],
    ['scold','骂','mà','repreender','to scold','Comece mais alto e desça com firmeza mantendo ma.','骂人','insultar alguém','Quarto tom: descendente.'],
    ['particle','吗','ma','partícula de pergunta','question particle','Diga ma brevemente e sem acento próprio. A altura depende do tom anterior.','你好吗？','Como vai você?','Use a frase inteira para ouvir o tom neutro.'],
    ['eight','八','bā','oito','eight','Feche ambos os lábios. Solte sem sopro forte, sem imitar o b sonoro do português.','八','oito','Compare o sopro de bā e pā.'],
    ['lie','趴','pā','deitar de bruços','to lie prone','Feche os lábios como em bā, mas solte com um jato de ar.','趴','deitar de bruços','Aproxime um papel da boca para comparar o sopro.'],
    ['chicken','鸡','jī','galinha','chicken','A ponta fica baixa. A frente da língua faz a oclusão palatal e a soltura com fricção, sem sopro forte.','鸡','galinha','Compare jī com qī.'],
    ['seven','七','qī','sete','seven','Use posição palatal semelhante à de jī, com soltura aspirada.','七','sete','A diferença principal em relação a jī é o sopro.'],
    ['you','你','nǐ','você','you','Alvéolos com ponta da língua para n, depois i.','你好','olá','Em nǐ hǎo, nǐ normalmente soa ní.'],
    ['well','好','hǎo','bem, bom','well, good','Faça h com fricção posterior e deslize de a para o com lábios arredondados.','你好','olá','Ouça nǐ hǎo como unidade.']
  ];
  const ja=[
    ['a','あ / ア','a','som a','a sound','Abra a boca naturalmente. Conte uma unidade de ritmo.','あ','a','Compare a forma do hiragana com a do katakana.'],
    ['i','い / イ','i','som i','i sound','Use uma vogal anterior, com lábios discretamente afastados.','い','i','Conte uma unidade.'],
    ['u','う / ウ','u','som u','u sound','Mantenha os lábios discretamente comprimidos, sem o arredondamento forte do u português.','う','u','Compare em voz alta com o u do português.'],
    ['e','え / エ','e','som e','e sound','Mantenha a vogal estável, sem acrescentar i no final.','え','e','Conte uma unidade.'],
    ['o','お / オ','o','som o','o sound','Arredonde levemente, sem deslizar para u.','お','o','Use uma batida.'],
    ['obasan','おばさん','obasan','tia','aunt','Conte o · ba · sa · n. O ん ocupa uma mora.','おばさん','tia','Compare com a palavra para avó.'],
    ['obaasan','おばあさん','obāsan','avó','grandmother','Conte o · ba · a · sa · n. Prolongue a vogal a por duas moras, sem inserir pausa.','おばあさん','avó','A duração muda a palavra.'],
    ['kite','きて','kite','venha','come','Conte ki · te. O t começa logo depois de ki.','きて','venha','Compare com kitte.'],
    ['kitte','きって','kitte','selo postal','postage stamp','Conte ki · pausa de fechamento · te. O pequeno っ ocupa uma mora antes de t.','きって','selo postal','Segure brevemente a oclusão antes de te.'],
    ['coffee','コーヒー','kōhī','café','coffee','Conte ko · o · hi · i. O traço ー alonga a vogal anterior em katakana.','コーヒーをください。','Um café, por favor.','Marque quatro batidas para コーヒー.'],
    ['hello','こんにちは','konnichiwa','olá','hello','Conte ko · n · ni · chi · wa. Neste cumprimento, は é pronunciado wa.','こんにちは。','Olá.','Associe a escrita histórica à expressão completa.']
  ];
  const initials=[
    ['b / p','lábios','Mesmo fechamento dos lábios; só p tem jato forte.','八','趴'],
    ['d / t','alvéolos','Ponta da língua atrás dos dentes superiores; t tem jato mais forte.','搭','他'],
    ['g / k','véu palatino','Dorso da língua fecha atrás; k tem jato mais forte.','哥','科'],
    ['j / q / x','palato duro','Ponta baixa, frente da língua elevada. j e q começam com fechamento; q é aspirado. x é fricção contínua.','鸡','七'],
    ['zh / ch / sh','pós-alveolar','Ponta da língua elevada. zh e ch começam com fechamento; ch é aspirado. sh é fricção contínua.','知','吃'],
    ['z / c / s','alvéolos','Ponta anterior próxima aos alvéolos. z e c começam com fechamento; c é aspirado. s é fricção contínua.','资','疵'],
    ['m / n / l','lábios ou alvéolos','m fecha os lábios; n e l usam a ponta da língua. Em l o ar passa pelas laterais.','妈','拉'],
    ['f / h / r','lábios ou língua','f usa lábio inferior e dentes; h usa fricção posterior; r usa a região pós-alveolar com voz.','发','哈']
  ];
  const finals=[
    ['a · o · e','a aberto; o arredondado; e isolado é posterior e sem arredondamento. Exemplos de sílabas: mā, bō, gē.','妈 波 歌'],
    ['i · u · ü','i anterior, u posterior arredondado e ü anterior arredondado. Após j, q, x ou y, ü pode ser escrito u.','衣 乌 鱼'],
    ['ai · ei · ao · ou','Deslize entre as vogais mantendo uma sílaba.','爱 杯 好 口'],
    ['an · en · ang · eng · ong','Compare a ponta da língua para n com o dorso da língua para ng.','安 恩 昂 风 东'],
    ['ia · ie · iao · iu · ian · in · iang · ing · iong','O grupo começa com i; iu abrevia iou quando vem depois de uma inicial.','家 写 鸟 六 天 新 亮 星 熊'],
    ['ua · uo · uai · ui · uan · un · uang · ueng','O grupo começa com u; ui abrevia uei e un abrevia uen após inicial não palatal.','瓜 国 快 水 关 春 光 翁'],
    ['üe · üan · ün · er','Mantenha a frente da língua alta e arredonde em ü. Em er, levante a ponta da língua sem encostar no palato.','月 元 云 儿']
  ];
  const tones=[
    ['1','Alto e nivelado','mā',[[0,1],[1,1]]],
    ['2','Ascendente','má',[[0,3],[1,1]]],
    ['3','Baixo, com subida possível em isolamento','mǎ',[[0,3],[.45,5],[1,2]]],
    ['4','Descendente','mà',[[0,1],[1,5]]],
    ['0','Neutro, curto e dependente do contexto','ma',null]
  ];
  return {zh,ja,initials,finals,tones};
})();

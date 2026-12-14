const PronunciaVisual = (() => {
  function chart(canvas,points) {
    const ctx=canvas.getContext('2d');
    function draw(part) {
      ctx.clearRect(0,0,400,180);
      ctx.font='13px system-ui';ctx.fillStyle='#45415e';
      ctx.fillText('altura',16,22);ctx.fillText('tempo',344,159);
      ctx.strokeStyle='#c6c2d3';ctx.lineWidth=1;
      for(const y of [40,62,84,106,128]){
        ctx.beginPath();ctx.moveTo(55,y);ctx.lineTo(350,y);ctx.stroke();
      }
      if(!points){
        ctx.fillText('Curto. A altura varia com a sílaba anterior.',65,88);
        return;
      }
      ctx.lineWidth=5;ctx.lineCap='round';ctx.strokeStyle='#5947a2';ctx.beginPath();
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i],from=points[Math.max(0,i-1)];
        if(i===0){ctx.moveTo(55,18+y*22);continue;}
        const fraction=Math.max(0,Math.min(1,(part-from[0])/(x-from[0])));
        ctx.lineTo(55+(from[0]+(x-from[0])*fraction)*295,18+(from[1]+(y-from[1])*fraction)*22);
        if(fraction<1)break;
      }
      ctx.stroke();
    }
    draw(1);
    return ()=>{
      if(!points||matchMedia('(prefers-reduced-motion: reduce)').matches){draw(1);return;}
      const start=performance.now();
      function frame(now){if(!canvas.isConnected)return;const p=Math.min(1,(now-start)/850);draw(p);if(p<1)requestAnimationFrame(frame);}
      requestAnimationFrame(frame);
    };
  }
  const mouthData={
    palatal:['Palato duro','Em j/q/x, mantenha a ponta baixa. A frente da língua se aproxima do palato duro. Em q, solte com mais ar.',213,69],
    retroflex:['Região pós-alveolar','Em zh/ch/sh, eleve a ponta da língua perto da região indicada. Em ch, solte com mais ar.',285,83],
    nasal:['Véu palatino','Para ng, faça o contato atrás, com o dorso da língua. Para n, o contato é anterior, perto dos dentes.',128,88],
    open:['Vogal aberta','Para a, abaixe a mandíbula, deixe a língua baixa e mantenha os lábios sem arredondamento.',344,120],
    rounded:['Lábios','Em ü, mantenha a língua na posição de i e arredonde os lábios. A vogal japonesa う usa uma compressão mais discreta.',344,105]
  };
  function mouth(canvas,key) {
    const [label,description,x,y]=mouthData[key];
    const c=canvas.getContext('2d');
    c.clearRect(0,0,400,195);
    c.fillStyle='#fff4eb';c.fillRect(0,0,400,195);
    c.lineWidth=3;c.strokeStyle='#765969';
    c.beginPath();
    c.moveTo(85,157);c.bezierCurveTo(80,125,89,92,125,83);
    c.bezierCurveTo(183,48,270,55,315,85);
    c.bezierCurveTo(328,89,335,94,347,101);
    c.moveTo(347,key==='open'?131:117);c.bezierCurveTo(329,139,306,149,265,151);
    c.bezierCurveTo(215,163,138,166,85,157);c.stroke();
    c.fillStyle='#e6a0a8';c.beginPath();
    c.moveTo(91,152);
    if(key==='palatal')c.bezierCurveTo(149,143,182,87,228,94);
    else if(key==='nasal')c.bezierCurveTo(112,111,137,93,174,106);
    else if(key==='open')c.bezierCurveTo(140,151,194,146,235,145);
    else c.bezierCurveTo(140,140,185,116,222,119);
    if(key==='retroflex')c.quadraticCurveTo(263,120,281,91);
    else c.quadraticCurveTo(267,key==='open'?148:120,296,key==='open'?145:130);
    c.quadraticCurveTo(190,169,91,152);c.fill();
    if(key==='rounded'){c.strokeStyle='#9c4b64';c.beginPath();c.ellipse(345,108,13,19,0,-1,1);c.stroke();}
    c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fillStyle='#5947a2';c.fill();
    c.font='15px system-ui';c.fillStyle='#45415e';c.fillText(label,16,27);
    return description;
  }
  function concept(canvas,id) {
    const c=canvas.getContext('2d');
    c.clearRect(0,0,400,120);
    const labels={
      yin:['Sombra','#605278'],yang:['Luz','#bd7b39'],'wu-xing':['Cinco Movimentos','#6e7951'],
      'zang-fu':['Zang Fu','#7d5275'],qi:['Qi','#59718d'],blood:['Sangue','#a55063'],
      essence:['Essência','#6d5d8a'],shen:['Shen','#88703e'],meridian:['Trajetos','#4d7770'],acupuncture:['Agulha e moxa','#735f5a']
    };
    const [label,color]=labels[id];
    c.fillStyle='#fff4eb';c.fillRect(0,0,400,120);
    c.fillStyle=color;c.strokeStyle=color;c.lineWidth=3;
    if(id==='wu-xing'){
      const colors=['#5b7453','#a44548','#96753e','#756e7d','#466d91'];
      ['Madeira','Fogo','Terra','Metal','Água'].forEach((name,i)=>{
        const x=45+i*77;
        c.fillStyle=colors[i];c.beginPath();c.arc(x,44,15,0,Math.PI*2);c.fill();
        c.font='12px system-ui';c.textAlign='center';c.fillText(name,x,83);
      });
      return;
    }
    if(id==='yin'||id==='yang'){
      c.beginPath();c.arc(62,57,26,0,Math.PI*2);c.fill();
      if(id==='yin'){c.fillStyle='#fff4eb';c.beginPath();c.arc(74,47,22,0,Math.PI*2);c.fill();}
      else for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(62+33*Math.cos(a),57+33*Math.sin(a));c.lineTo(62+39*Math.cos(a),57+39*Math.sin(a));c.stroke();}
    } else if(id==='meridian'||id==='qi'){
      c.beginPath();c.moveTo(32,68);c.bezierCurveTo(42,25,63,94,93,44);c.stroke();
      for(const [x,y] of [[32,68],[61,59],[93,44]]){c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();}
    } else if(id==='acupuncture'){
      c.beginPath();c.moveTo(42,83);c.lineTo(78,31);c.moveTo(66,43);c.lineTo(82,23);c.stroke();
      c.fillRect(78,75,18,12);c.beginPath();c.moveTo(87,69);c.quadraticCurveTo(95,62,85,57);c.stroke();
    } else if(id==='zang-fu'){
      for(let i=0;i<2;i++){c.beginPath();c.ellipse(48+i*30,57,21,26,0,0,Math.PI*2);i?c.stroke():c.fill();}
    } else {
      c.beginPath();c.moveTo(62,26);c.bezierCurveTo(42,53,36,60,44,73);c.bezierCurveTo(54,92,85,84,84,64);c.bezierCurveTo(83,55,71,40,62,26);c.fill();
      if(id==='shen'){c.fillStyle='#fff4eb';c.beginPath();c.arc(62,60,8,0,Math.PI*2);c.fill();}
    }
    c.fillStyle='#45415e';c.font='20px system-ui';c.fillText(label,124,67);
  }
  return {chart,mouth,concept};
})();

const LyraIA = (() => {
  const key='lyra-ai-session';
  const valid=x=>x && ['correct','retry','unassessed'].includes(x.status) &&
    ['detail','hint','category','correction','next'].every(k=>typeof x[k]==='string'&&x[k].length<=550);
  function config() {
    try {return JSON.parse(sessionStorage.getItem(key)||'null');} catch {return null;}
  }
  function connect(url,token) {
    const endpoint=new URL(url);
    if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.search||endpoint.hash||token.trim().length<32)throw Error('Informe um endereço HTTPS e o código pessoal de acesso.');
    sessionStorage.setItem(key,JSON.stringify({url:endpoint.href,token:token.trim()}));
  }
  async function request(mode,prompt='',response='') {
    const c=config();if(!c)throw Error('Configure o Worker em Perfil para usar IA.');
    if(navigator.onLine===false)throw Error('A IA precisa de conexão. A prática local continua disponível.');
    const abort=new AbortController(), timer=setTimeout(()=>abort.abort(),15000);
    try {
      const result=await fetch(c.url,{method:'POST',signal:abort.signal,cache:'no-store',credentials:'omit',redirect:'error',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.token},
        body:JSON.stringify({mode,prompt,response})});
      if(!result.ok)throw Error(({401:'Código de acesso inválido.',429:'Limite atingido. Continue com os exercícios locais.'})[result.status]||'IA indisponível no momento.');
      const data=await result.json();
      if(mode==='status'&&Number.isInteger(data.used)&&data.limit===20)return data;
      if(!valid(data.feedback))throw Error('O retorno da IA não pôde ser validado.');
      return data;
    } catch(error) {
      if(error.name==='AbortError'||error instanceof TypeError)throw Error('Não foi possível conectar à IA. Você pode continuar localmente.');
      throw error;
    } finally {clearTimeout(timer);}
  }
  return {config,connect,request,disconnect:()=>sessionStorage.removeItem(key)};
})();

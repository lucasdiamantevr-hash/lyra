const PronunciaAudio = (() => {
  let recorder, stream, url, timer, pending=false, generation=0, lastSpeech;
  const synthesis=()=>window.speechSynthesis;
  const available=(lang)=>Fonetica.voices(synthesis()?.getVoices()||[],lang);
  function speak(text,lang,slow,onStatus) {
    if(recorder?.state==='recording'){onStatus('Pare a gravação antes de ouvir o modelo.');return false;}
    const entry=AudioLyra.find(text,lang);
    if(entry){void AudioLyra.playEntry(entry,slow ? 0.72 : 1,onStatus,false,()=>speakBrowser(text,lang,slow,onStatus));return true;}
    return speakBrowser(text,lang,slow,onStatus);
  }
  function speakBrowser(text,lang,slow,onStatus){
    const voice=available(lang)[0];
    if(!voice||typeof SpeechSynthesisUtterance==='undefined'){
      onStatus('Nenhuma voz compatível encontrada. Use Verificar vozes depois de instalar uma voz de mandarim ou japonês no dispositivo.');
      return false;
    }
    synthesis().cancel();
    const speech=new SpeechSynthesisUtterance(text);
    lastSpeech=speech;
    speech.lang=voice.lang;speech.voice=voice;speech.rate=slow ? 0.72 : 1;
    speech.onstart=()=>{if(lastSpeech===speech)onStatus('Áudio em reprodução.');};
    speech.onend=()=>{if(lastSpeech===speech)onStatus('Áudio concluído.');};
    speech.onerror=e=>{if(lastSpeech===speech&&!['interrupted','canceled'].includes(e.error))onStatus('Esta voz não pôde reproduzir o áudio. Tente com internet ou outra voz do sistema.');};
    synthesis().speak(speech);
    return true;
  }
  function endTracks() {
    stream?.getTracks().forEach(t=>t.stop());stream=undefined;
  }
  function clearClip() {
    if(url)URL.revokeObjectURL(url);
    url=undefined;
  }
  function cleanup() {
    AudioLyra.stop();
    generation++;pending=false;clearTimeout(timer);
    if(recorder?.state==='recording')recorder.stop();
    recorder=undefined;endTracks();clearClip();
    if(lastSpeech)synthesis()?.cancel();lastSpeech=undefined;
  }
  function recordingAvailable() {
    return !!navigator.mediaDevices?.getUserMedia&&typeof MediaRecorder==='function';
  }
  async function record(onStatus,onClip) {
    if(!recordingAvailable()||recorder||pending)return;
    const run=++generation;pending=true;
    AudioLyra.stop();

    try {
      const input=await navigator.mediaDevices.getUserMedia({audio:true});
      if(run!==generation){input.getTracks().forEach(t=>t.stop());return;}
      stream=input;
      clearClip();synthesis()?.cancel();
      const capture=new MediaRecorder(input), chunks=[];
      recorder=capture;
      capture.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      capture.onerror=()=>{if(run!==generation)return;cleanup();onStatus('A gravação falhou neste dispositivo.');};
      capture.onstop=()=>{
        if(run!==generation)return;
        clearTimeout(timer);endTracks();recorder=undefined;
        if(!chunks.length){onStatus('Nenhum áudio foi capturado.');return;}
        url=URL.createObjectURL(new Blob(chunks,{type:capture.mimeType||chunks[0].type}));
        onClip(url);onStatus('Gravação pronta para comparação.');
      };
      capture.start();timer=setTimeout(stop,12000);
      onStatus('Gravando. Limite de 12 segundos.');
    } catch {
      if(run===generation){cleanup();onStatus('Microfone indisponível. Confira a permissão no Safari.');}
    } finally {if(run===generation)pending=false;}
  }
  function stop(){if(recorder?.state==='recording')recorder.stop();}
  return {available,speak,recordingAvailable,record,stop,cleanup};
})();

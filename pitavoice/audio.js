import {detectPitch,frequency} from './core.js';
import {iphoneBrowser} from './device.js';

function setSession(type){
  // WebKit can change routes when the microphone is acquired or released.
  try{if(globalThis.navigator?.audioSession)navigator.audioSession.type=type;}catch{}
}
async function resume(context){
  if(context.state==='running')return;
  let timeout;
  try{
    await Promise.race([context.resume(),new Promise((_,reject)=>{
      timeout=setTimeout(()=>reject(new Error('音声を再開できません。通話やほかの再生を止め、もう一度お試しください。')),4000);
    })]);
    if(context.state!=='running')throw new Error('音声が中断されています。もう一度お試しください。');
  }finally{clearTimeout(timeout);}
}

export class VoiceAudio{
  constructor(){this.context=null;this.stream=null;this.source=null;this.analyser=null;this.nodes=[];this.timer=null;this.token=0;}
  async unlock(){
    const AudioCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtor)throw new Error('このブラウザでは音声機能が使えません。Safari または Chrome で開いてください。');
    if(!this.context||this.context.state==='closed')this.context=new AudioCtor();
    await resume(this.context);
    return this.context;
  }
  stopTones(){for(const n of this.nodes){try{n.stop();}catch{}try{n.disconnect();}catch{}}this.nodes=[];}
  tone(midi,when,duration,volume=0.15){
    const c=this.context,osc=c.createOscillator(),gain=c.createGain();osc.type='sine';osc.frequency.value=frequency(midi);
    gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(volume,when+0.025);gain.gain.setValueAtTime(volume,when+Math.max(0.03,duration-0.08));gain.gain.linearRampToValueAtTime(0,when+duration);
    osc.connect(gain);gain.connect(c.destination);osc.start(when);osc.stop(when+duration+0.01);this.nodes.push(osc);
    osc.onended=()=>{osc.disconnect();gain.disconnect();this.nodes=this.nodes.filter(n=>n!==osc);};
  }
  async melody(notes,duration=0.65){
    const ticket=++this.token;
    setSession('playback');
    const c=await this.unlock();
    if(ticket!==this.token)return null;
    this.stopTones();const start=c.currentTime+0.08;
    notes.forEach((n,i)=>this.tone(n,start+i*duration,duration*0.82));
    return {start,duration:notes.length*duration};
  }
  async openMic(){
    const ticket=++this.token;
    setSession('play-and-record');
    await this.unlock();
    if(ticket!==this.token)throw new Error('マイクの開始をキャンセルしました。');
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('マイクを使えません。HTTPS のページを Safari または Chrome で開いてください。');
    if(this.stream?.getTracks().some(t=>t.readyState==='live'))return;
    let stream;
    try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1},video:false});}
    catch(e){
      const messages={NotAllowedError:'マイクが許可されていません。ブラウザのサイト設定でマイクを許可して、もう一度お試しください。',NotFoundError:'マイクが見つかりません。端末のマイクや接続を確認してください。',NotReadableError:'マイクを開始できません。他の通話や録音アプリを閉じてお試しください。'};
      if(iphoneBrowser()&&e.name==='NotAllowedError')throw new Error('マイクがオフです。Safariのページメニューで「Webサイトの設定」を開き、マイクを許可してください。ホーム画面から開いた場合は、iPhoneの「設定」でマイクへのアクセスも確認してください。');
      throw new Error(messages[e.name]||'マイクに接続できませんでした。ブラウザを開き直してお試しください。');
    }
    if(ticket!==this.token){stream.getTracks().forEach(t=>t.stop());throw new Error('マイクの開始をキャンセルしました。');}
    try{
      // Permission dialogs and audio-route changes can suspend a mobile context.
      this.opening=stream;
      await resume(this.context);
      if(ticket!==this.token)throw new Error('マイクの開始をキャンセルしました。');
      const source=this.context.createMediaStreamSource(stream),analyser=this.context.createAnalyser();
      analyser.fftSize=4096;analyser.smoothingTimeConstant=0;source.connect(analyser);
      this.opening=null;this.stream=stream;this.source=source;this.analyser=analyser;
    }catch(e){if(this.opening===stream)this.opening=null;stream.getTracks().forEach(t=>{if(t.readyState!=='ended')t.stop();});throw e;}
    // Do not connect the microphone to the destination: avoids feedback and echo.
  }
  monitor(callback){
    clearInterval(this.timer);const data=new Float32Array(this.analyser.fftSize);let last=performance.now();
    this.timer=setInterval(()=>{
      if(!this.analyser)return;
      const track=this.stream?.getAudioTracks()[0];
      if(!track||track.muted||track.readyState!=='live'||this.context.state!=='running'||performance.now()-last>900){
        callback({interrupted:true});return;
      }
      last=performance.now();this.analyser.getFloatTimeDomainData(data);callback({...detectPitch(data,this.context.sampleRate),time:performance.now()});
    },65);
  }
  closeMic(){
    this.token++;clearInterval(this.timer);this.timer=null;
    this.opening?.getTracks().forEach(t=>t.stop());this.opening=null;
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;
    try{this.source?.disconnect();}catch{}this.source=null;this.analyser=null;
    setSession('auto');
  }
  stop(){this.closeMic();this.stopTones();}
  release(){
    this.stop();
    const context=this.context;this.context=null;
    if(context&&context.state!=='closed')context.close?.().catch(()=>{});
  }
}

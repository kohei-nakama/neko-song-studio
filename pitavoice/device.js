// The optional iPhone host is packaged with the game and exposes only this local bridge.
const bridge=globalThis.webkit?.messageHandlers?.pita;
export const nativeApp=Boolean(bridge && globalThis.__pitaStore);
export const installed=()=>nativeApp||globalThis.navigator?.standalone===true||Boolean(globalThis.matchMedia?.('(display-mode: standalone)').matches);
export const deviceCommand=(action,args={})=>bridge.postMessage({action,...args});
export function storedValue(key){
  return nativeApp ? globalThis.__pitaStore[key]??null : localStorage.getItem(key);
}
export function storeValue(key,value,onFailure){
  if(!nativeApp){localStorage.setItem(key,value);return;}
  globalThis.__pitaStore[key]=value;
  deviceCommand('save',{key,value}).catch(onFailure);
}
export const iphoneBrowser=()=>/iPhone|iPod|iPad/.test(globalThis.navigator?.userAgent??'')||
  (globalThis.navigator?.platform==='MacIntel'&&globalThis.navigator?.maxTouchPoints>1);

export class IPhoneAudio{
  constructor(){
    this.stream=null;
    this.token=0;
    this.playing=false;
    this.timer=null;
    this.context={state:'running',get currentTime(){return performance.now()/1000;}};
  }
  async melody(notes,duration){
    const ticket=++this.token;
    this.playing=true;
    await deviceCommand('play',{notes,duration});
    if(ticket!==this.token)return null;
    return {start:this.context.currentTime,duration:notes.length*duration};
  }
  async openMic(){
    this.stopTones();
    const ticket=++this.token;
    try{await deviceCommand('listen');}
    catch(e){throw new Error(e?.message||'マイクに接続できませんでした。もう一度お試しください。');}
    if(ticket!==this.token)throw new Error('マイクの開始をキャンセルしました。');
    this.stream=true;
  }
  monitor(callback){
    clearInterval(this.timer);
    const ticket=this.token;
    let pending=false,prior=-1,staleSince=performance.now();
    this.timer=setInterval(async()=>{
      if(pending||ticket!==this.token)return;
      pending=true;
      let sample;
      try{sample=await deviceCommand('sample');}
      catch{sample={interrupted:true};}
      pending=false;
      if(ticket!==this.token)return;
      const time=performance.now();
      if(!sample||sample.interrupted||time-staleSince>1050){callback({interrupted:true});return;}
      if(sample.index===prior)return;
      prior=sample.index;
      staleSince=time;
      callback({...sample,time});
    },55);
  }
  stopTones(){
    if(this.playing)deviceCommand('silence').catch(()=>{});
    this.playing=false;
  }
  closeMic(){
    this.token++;
    clearInterval(this.timer);
    this.timer=null;this.stream=null;
    deviceCommand('stop').catch(()=>{});
  }
  stop(){this.closeMic();this.playing=false;}
}

export function enableConnectionScreen(){
  // Only show recovery instructions when offline. Never cache an authenticated page.
  if(nativeApp||!installed()||!('serviceWorker' in navigator)||!window.isSecureContext)return;
  // Online static edition. No Service Worker is needed.
}


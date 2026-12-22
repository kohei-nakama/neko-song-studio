export const NOTE_NAMES = ['ド','ド♯','レ','レ♯','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ'];
export const LETTER_NAMES = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
export const DIFFICULTIES = {
  easy: {label:'やさしい', duration:2, tolerance:160},
  normal: {label:'ふつう', duration:1.6, tolerance:100},
  hard: {label:'むずかしい', duration:1.3, tolerance:60}
};
export function frequency(midi){return 440 * 2 ** ((midi-69)/12);}
export function midiFromHz(hz){return 69+12*Math.log2(hz/440);}
export function noteName(midi){return NOTE_NAMES[((Math.round(midi)%12)+12)%12];}
export function noteLetter(midi){return LETTER_NAMES[((Math.round(midi)%12)+12)%12]+(Math.floor(Math.round(midi)/12)-1);}
export function centsFrom(hz,midi,octaveFree=true){
  let cents = 1200*Math.log2(hz/frequency(midi));
  if(octaveFree)cents=((cents+600)%1200+1200)%1200-600;
  return cents;
}
export function pitchCredit(cents,tolerance){return Math.exp(-0.5*(cents/tolerance)**2);}
// Each chunk needs sustained voice. Brief sounds and silent chunks cannot earn full marks.
export function scorePerformance(samples,notes,{duration,tolerance,octaveFree=true}){
  const chunks=notes.map((note,i)=>{
    const valid=samples.filter(s=>s.segment===i&&Number.isFinite(s.hz)&&s.hz>0&&s.confidence>=0.80&&Number.isFinite(s.dt)&&s.dt>0&&s.dt<=.12);
    const voiced=valid.reduce((a,s)=>a+s.dt,0);
    const coverage=Math.min(1,voiced/(duration*0.45));
    const accuracy=voiced?valid.reduce((a,s)=>a+pitchCredit(centsFrom(s.hz,note,octaveFree),tolerance)*s.dt,0)/voiced:0;
    const offset=voiced?valid.reduce((a,s)=>a+centsFrom(s.hz,note,octaveFree)*s.dt,0)/voiced:null;
    return {score:Math.round(100*accuracy*coverage),coverage,voiced,offset};
  });
  const voicedTotal=chunks.reduce((a,c)=>a+c.voiced,0);
  return {score:Math.round(chunks.reduce((a,c)=>a+c.score,0)/notes.length),chunks,voicedTotal,valid:voicedTotal>=0.30};
}
// YIN difference function with cumulative-mean normalization. Average downsampling
// keeps the work bounded on mobile; quadratic interpolation gives sub-semitone precision.
export function detectPitch(input,sampleRate){
  const factor=Math.max(1,Math.floor(sampleRate/12000));
  const size=Math.floor(input.length/factor);
  const x=new Float32Array(size);
  let mean=0;
  for(let i=0;i<size;i++){let sum=0;for(let k=0;k<factor;k++)sum+=input[i*factor+k];x[i]=sum/factor;mean+=x[i];}
  mean/=size;
  let power=0;for(let i=0;i<size;i++){x[i]-=mean;power+=x[i]*x[i];}
  const rms=Math.sqrt(power/size);
  if(rms<0.009)return {hz:null,confidence:0,rms};
  const rate=sampleRate/factor;
  const maxTau=Math.min(Math.floor(rate/65),Math.floor(size/2)-1);
  const minTau=Math.max(2,Math.floor(rate/850));
  const window=size-maxTau;
  const d=new Float32Array(maxTau+1);
  let running=0;d[0]=1;
  for(let tau=1;tau<=maxTau;tau++){
    let diff=0;
    for(let j=0;j<window;j++){const delta=x[j]-x[j+tau];diff+=delta*delta;}
    running+=diff;d[tau]=running?diff*tau/running:1;
  }
  let tau=-1;
  for(let t=minTau;t<maxTau;t++){
    if(d[t]<0.17){while(t+1<=maxTau&&d[t+1]<d[t])t++;tau=t;break;}
  }
  if(tau<0)return {hz:null,confidence:0,rms};
  const left=d[Math.max(1,tau-1)],middle=d[tau],right=d[Math.min(maxTau,tau+1)];
  const divisor=2*(2*middle-right-left);
  const offset=divisor?(right-left)/divisor:0;
  const hz=rate/(tau+Math.max(-1,Math.min(1,offset)));
  return {hz:hz>=65&&hz<=850?hz:null,confidence:1-middle,rms};
}
export function shuffled(items,random=Math.random){
  const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function makeMelody(kind='melody',range='mid',random=Math.random){
  const base={low:48,mid:55,high:60}[range]??55;
  const sets=[[0,2,4,2],[0,4,2,0],[4,2,0,2],[0,2,4,7],[7,4,2,0],[0,4,7,4]];
  if(kind==='flat'){const n=base+[0,2,4,5,7][Math.floor(random()*5)];return [n,n,n,n];}
  return sets[Math.floor(random()*sets.length)].map(n=>n+base);
}
export function average(scores){return scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:0;}
export function ranking(players,mode='ranking'){
  const sorted=[...players].sort((a,b)=>mode==='knockout'
    ? (a.clearedAt??Infinity)-(b.clearedAt??Infinity)||Math.max(0,...b.scores)-Math.max(0,...a.scores)||a.id-b.id
    : average(b.scores)-average(a.scores)||Math.max(0,...b.scores)-Math.max(0,...a.scores)||a.id-b.id);
  let priorKey=null,rank=0;
  return sorted.map((p,i)=>{
    const key=mode==='knockout'?(p.clearedAt!=null?'clear-'+p.clearedAt:'open-'+Math.max(0,...p.scores)):(average(p.scores).toFixed(6)+'-'+Math.max(0,...p.scores));
    if(key!==priorKey)rank=i+1;priorKey=key;return {...p,rank};
  });
}
export class GameSession{
  constructor(config,random=Math.random){
    this.config={...config};this.random=random;
    this.players=config.names.map((name,id)=>({id,name,scores:[],clearedAt:null}));
    this.round=1;this.cursor=0;this.clearCount=0;this.done=false;this.accepted=false;
    this.order=config.order==='shuffle'?shuffled(this.players.map(p=>p.id),random):this.players.map(p=>p.id);
  }
  get current(){return this.players[this.order[this.cursor]];}
  submit(score){
    if(this.done||this.accepted||!Number.isFinite(score))return false;
    const p=this.current;p.scores.push(Math.max(0,Math.min(100,Math.round(score))));
    if(this.config.mode==='knockout'&&score>=this.config.threshold)p.clearedAt=++this.clearCount;
    this.accepted=true;return true;
  }
  advance(){
    if(!this.accepted||this.done)return {done:this.done,newRound:false};
    this.accepted=false;this.cursor++;
    if(this.config.mode==='knockout'&&this.players.every(p=>p.clearedAt!=null))this.done=true;
    let newRound=false;
    if(!this.done&&this.cursor>=this.order.length){
      if(this.round>=this.config.rounds)this.done=true;
      else{
        this.round++;this.cursor=0;newRound=true;
        const active=this.players.filter(p=>p.clearedAt==null);
        const order=this.config.order;
        if(order==='high'||order==='low')active.sort((a,b)=>(order==='high'?-1:1)*(average(a.scores)-average(b.scores))||a.id-b.id);
        this.order=order==='shuffle'?shuffled(active.map(p=>p.id),this.random):active.map(p=>p.id);
      }
    }
    return {done:this.done,newRound};
  }
}

import {GameSession,DIFFICULTIES} from './core.js';
import {promptAt,THEMES,PROMPT_COUNT} from './content.js';

const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const clone=x=>JSON.parse(JSON.stringify(x));

export function makeCheckpoint({session,config,prompt,notes,result,used,trace}){
  if(!session||session.done||config.mode==='practice')return null;
  return clone({version:1,config,promptId:prompt.id,notes,result:session.accepted?result:null,used,
    trace:session.accepted?trace.slice(-300):[],
    game:{players:session.players,order:session.order,round:session.round,cursor:session.cursor,clearCount:session.clearCount,accepted:session.accepted}});
}

// Treat browser storage as fallible. Reject incomplete/corrupt games rather than
// advancing an unknown turn or counting an already-submitted result twice.
export function restoreCheckpoint(raw){
  try{
    if(!raw||raw.version!==1)return null;
    const c=raw.config,g=raw.game;
    if(!c||!g||!['ranking','knockout'].includes(c.mode)||![1,3,5].includes(c.rounds)||![70,80,90].includes(c.threshold))return null;
    if(!Object.hasOwn(DIFFICULTIES,c.difficulty)||!['all',...THEMES.map(t=>t.id)].includes(c.theme)||!['low','mid','high'].includes(c.range)||!['flat','melody'].includes(c.melody)||!['fixed','shuffle','high','low'].includes(c.order))return null;
    if(typeof c.octaveFree!=='boolean'||typeof c.reference!=='boolean'||!integer(c.count,2,12))return null;
    if(!Array.isArray(g.players)||g.players.length!==c.count||!integer(g.round,1,c.rounds)||typeof g.accepted!=='boolean')return null;
    if(!g.players.every((p,i)=>p&&p.id===i&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=14&&Array.isArray(p.scores)&&p.scores.length<=g.round&&p.scores.every(s=>integer(s,0,100))&&(p.clearedAt===null||integer(p.clearedAt,1,c.count))))return null;
    const cleared=g.players.filter(p=>p.clearedAt!==null).map(p=>p.clearedAt).sort((a,b)=>a-b);
    if(cleared.length!==g.clearCount||cleared.some((n,i)=>n!==i+1)||c.mode==='ranking'&&cleared.length)return null;
    if(!Array.isArray(g.order)||!g.order.length||g.order.length>c.count||new Set(g.order).size!==g.order.length||!g.order.every(id=>integer(id,0,c.count-1))||!integer(g.cursor,0,g.order.length-1))return null;
    const current=g.players[g.order[g.cursor]];
    if(current.scores.length!==g.round-(g.accepted?0:1)||!g.accepted&&current.clearedAt!==null)return null;
    if(!integer(raw.promptId,0,PROMPT_COUNT-1)||!Array.isArray(raw.notes)||raw.notes.length!==4||!raw.notes.every(n=>integer(n,36,84)))return null;
    if(!Array.isArray(raw.used)||raw.used.length>c.rounds||!raw.used.includes(raw.promptId)||!raw.used.every(id=>integer(id,0,PROMPT_COUNT-1)))return null;
    const prompt=promptAt(raw.promptId);if(c.theme!=='all'&&prompt.theme!==c.theme)return null;
    if(g.accepted){
      const r=raw.result;
      if(!r||!r.valid||r.score!==current.scores.at(-1)||!finite(r.voicedTotal,.3,100)||!Array.isArray(r.chunks)||r.chunks.length!==4)return null;
      if(!r.chunks.every(x=>x&&integer(x.score,0,100)&&finite(x.coverage,0,1)&&finite(x.voiced,0,100)&&(x.offset===null||finite(x.offset,-10000,10000))))return null;
    }
    const config={...c,names:Array.from({length:12},(_,i)=>g.players[i]?.name||`プレイヤー${i+1}`)};
    const session=new GameSession({...config,names:g.players.map(p=>p.name)});
    Object.assign(session,clone(g),{done:false});
    const trace=Array.isArray(raw.trace)?raw.trace.slice(-300).filter(p=>p&&finite(p.x,0,1)&&(p.midi===null||finite(p.midi,0,128))):[];
    return {session,config,prompt,notes:[...raw.notes],result:g.accepted?clone(raw.result):null,used:[...new Set(raw.used)],trace};
  }catch{return null;}
}

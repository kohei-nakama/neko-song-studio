import test from 'node:test';
import assert from 'node:assert/strict';
import {detectPitch,frequency,centsFrom,scorePerformance,makeMelody,GameSession,ranking,DIFFICULTIES} from '../../pitavoice/core.js';
import {PROMPT_COUNT,promptAt,PromptDeck,THEMES} from '../../pitavoice/content.js';

function sine(hz,rate=48000,harmonics=false){return Float32Array.from({length:4096},(_,i)=>.2*Math.sin(2*Math.PI*hz*i/rate)+(harmonics?.13*Math.sin(4*Math.PI*hz*i/rate)+.06*Math.sin(6*Math.PI*hz*i/rate):0));}
test('YIN detects a voice-range fundamental at both common sample rates',()=>{
  for(const rate of [44100,48000])for(const hz of [70,82.41,98,130.81,196,261.63,440,698.46])for(const harmonic of [false,true]){
    const found=detectPitch(sine(hz,rate,harmonic),rate);
    assert.ok(found.hz,`missing ${hz} Hz at ${rate}`);
    assert.ok(Math.abs(1200*Math.log2(found.hz/hz))<8,`${hz} detected as ${found.hz}`);
    assert.ok(found.confidence>.8);
  }
});
test('silence, quiet input and deterministic noise do not produce a pitch',()=>{
  assert.equal(detectPitch(new Float32Array(4096),48000).hz,null);
  assert.equal(detectPitch(sine(220).map(v=>v*.01),48000).hz,null);
  let seed=9187;const noise=Float32Array.from({length:4096},()=>{seed=(seed*16807)%2147483647;return (seed/2147483647-.5)*.4;});
  assert.equal(detectPitch(noise,48000).hz,null);
});
test('octave freedom only accepts octave differences, not another note',()=>{
  assert.ok(Math.abs(centsFrom(frequency(60),48,true))<.001);
  assert.equal(Math.round(centsFrom(frequency(60),48,false)),1200);
  assert.equal(Math.round(centsFrom(frequency(49),48,true)),100);
});
function voiceSamples(notes,offset=0,amount=15){return notes.flatMap((n,segment)=>Array.from({length:amount},()=>({hz:frequency(n+offset),confidence:.99,segment,dt:.065})));}
test('scoring rewards pitch, penalizes silence and brief bursts, and honors difficulty',()=>{
  const notes=[55,57,59,57],opts={...DIFFICULTIES.easy,octaveFree:true};
  const perfect=scorePerformance(voiceSamples(notes),notes,opts);assert.equal(perfect.score,100);assert.equal(perfect.valid,true);
  const silent=scorePerformance([],notes,opts);assert.equal(silent.score,0);assert.equal(silent.valid,false);
  assert.ok(scorePerformance(voiceSamples(notes,0,1),notes,opts).score<10);
  const oneMissing=scorePerformance(voiceSamples(notes).filter(s=>s.segment!==2),notes,opts);assert.equal(oneMissing.score,75);
  const off=voiceSamples(notes,1);const easy=scorePerformance(off,notes,opts).score;
  const hard=scorePerformance(off,notes,{...DIFFICULTIES.hard,octaveFree:true}).score;assert.ok(easy>hard);assert.ok(easy<100);
  assert.equal(scorePerformance(voiceSamples(notes,12),notes,opts).score,100);
  assert.equal(scorePerformance(voiceSamples(notes,12),notes,{...opts,octaveFree:false}).score,0);
});
test('6,000 unique, four-chunk prompts, with 1,500 per theme',()=>{
  assert.equal(PROMPT_COUNT,6000);const texts=new Set();const themes={};
  for(let i=0;i<PROMPT_COUNT;i++){const p=promptAt(i);assert.equal(p.parts.length,4);texts.add(p.text);themes[p.theme]=(themes[p.theme]||0)+1;}
  assert.equal(texts.size,6000);for(const t of THEMES)assert.equal(themes[t.id],1500);
  const deck=new PromptDeck('cat');const dealt=Array.from({length:1500},()=>deck.next());assert.equal(new Set(dealt.map(p=>p.id)).size,1500);assert.ok(dealt.every(p=>p.theme==='cat'));assert.equal(deck.next().theme,'cat');
});
test('all melodies remain in the selected vocal range',()=>{
  for(const [range,base] of [['low',48],['mid',55],['high',60]])for(const kind of ['flat','melody'])for(let i=0;i<100;i++){
    const notes=makeMelody(kind,range);assert.equal(notes.length,4);assert.ok(notes.every(n=>n>=base&&n<=base+7));if(kind==='flat')assert.equal(new Set(notes).size,1);
  }
});
test('six-player ranking changes turn order and completes exactly eighteen turns',()=>{
  const game=new GameSession({mode:'ranking',names:['A','B','C','D','E','F'],rounds:3,order:'high',threshold:80});
  for(let i=0;i<6;i++){assert.equal(game.current.id,i);assert.ok(game.submit(40+i*10));assert.equal(game.submit(100),false);game.advance();}
  assert.equal(game.round,2);assert.deepEqual(game.order,[5,4,3,2,1,0]);
  for(let i=0;i<12;i++){game.submit(80);game.advance();}
  assert.equal(game.done,true);assert.ok(game.players.every(p=>p.scores.length===3));assert.equal(ranking(game.players)[0].name,'F');
});
test('knockout removes cleared players and preserves first-clear order',()=>{
  const game=new GameSession({mode:'knockout',names:['A','B','C','D','E','F'],rounds:3,order:'fixed',threshold:80});
  for(const s of [81,50,90,60,70,100]){game.submit(s);game.advance();}
  assert.deepEqual(game.order,[1,3,4]);assert.equal(game.round,2);
  for(const s of [82,85,95]){game.submit(s);game.advance();}
  assert.equal(game.done,true);assert.equal(game.clearCount,6);
  assert.deepEqual(ranking(game.players,'knockout').map(p=>p.name),['A','C','F','B','D','E']);
});
test('knockout caps rounds, marks non-clearers, and ties are stable',()=>{
  const game=new GameSession({mode:'knockout',names:['A','B'],rounds:1,order:'fixed',threshold:90});
  game.submit(60);game.advance();game.submit(50);game.advance();assert.equal(game.done,true);assert.ok(game.players.every(p=>p.clearedAt===null));
  const ties=ranking([{id:0,name:'A',scores:[80,90]},{id:1,name:'B',scores:[90,80]},{id:2,name:'C',scores:[70,80]}]);assert.deepEqual(ties.map(p=>p.rank),[1,1,3]);
});

test('non-finite game scores and malformed audio durations do not corrupt scores',()=>{
  const game=new GameSession({mode:'ranking',names:['A','B'],rounds:1,order:'fixed'});
  assert.equal(game.submit(NaN),false);assert.equal(game.submit(Infinity),false);assert.deepEqual(game.current.scores,[]);
  const notes=[55,55,55,55];const result=scorePerformance([{hz:196,confidence:1,segment:0,dt:NaN},{hz:196,confidence:1,segment:0,dt:-1},{hz:196,confidence:1,segment:0,dt:100}],notes,{...DIFFICULTIES.easy});assert.equal(result.score,0);assert.equal(result.valid,false);
});

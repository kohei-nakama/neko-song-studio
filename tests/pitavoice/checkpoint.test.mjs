import test from 'node:test';
import assert from 'node:assert/strict';
import {GameSession,scorePerformance,frequency,DIFFICULTIES} from '../../pitavoice/core.js';
import {makeCheckpoint,restoreCheckpoint} from '../../pitavoice/checkpoint.js';
import {promptAt,PromptDeck} from '../../pitavoice/content.js';
const config={mode:'ranking',count:6,names:['A','B','C','D','E','F'],rounds:3,threshold:80,difficulty:'easy',theme:'all',range:'mid',melody:'melody',order:'high',octaveFree:true,reference:true};
const notes=[55,57,59,57];
const result=scorePerformance(notes.flatMap((n,segment)=>Array.from({length:16},()=>({hz:frequency(n),confidence:.99,segment,dt:.065}))),notes,{...DIFFICULTIES.easy,octaveFree:true});
function snapshot(session,c=config,r=null){return makeCheckpoint({session,config:c,prompt:promptAt(123),notes,result:r,used:[123],trace:[{x:.5,midi:57}]});}

test('a saved turn resumes at the same player, prompt and notes without opening audio',()=>{
  const game=new GameSession(config);game.submit(77);game.advance();
  const saved=restoreCheckpoint(snapshot(game));assert.ok(saved);assert.equal(saved.session.current.name,'B');assert.deepEqual(saved.notes,notes);assert.equal(saved.prompt.id,123);assert.equal(saved.session.players[0].scores[0],77);assert.equal(saved.session.accepted,false);
  const deck=new PromptDeck(saved.config.theme);deck.pool=deck.pool.filter(id=>!saved.used.includes(id));assert.equal(deck.pool.includes(123),false);
});
test('a saved result cannot be scored twice after reopening',()=>{
  const game=new GameSession(config);game.submit(result.score);
  const saved=restoreCheckpoint(snapshot(game,config,result));assert.ok(saved);assert.equal(saved.session.accepted,true);assert.equal(saved.result.score,100);
  assert.equal(saved.session.submit(2),false);saved.session.advance();assert.equal(saved.session.current.id,1);assert.deepEqual(saved.session.players[0].scores,[100]);
});
test('knockout restore retains cleared players and first-clear order',()=>{
  const c={...config,mode:'knockout',order:'fixed'},game=new GameSession(c);
  for(const n of [90,60,82,70,80,50]){game.submit(n);game.advance();}
  const saved=restoreCheckpoint(snapshot(game,c));assert.ok(saved);assert.equal(saved.session.round,2);assert.deepEqual(saved.session.order,[1,3,5]);assert.equal(saved.session.clearCount,3);
  assert.deepEqual(saved.session.players.map(p=>p.clearedAt),[1,null,2,null,3,null]);
});
test('corrupt or incomplete browser state is rejected safely',()=>{
  const base=snapshot(new GameSession(config));
  for(const change of [s=>s.game.cursor=99,s=>s.notes=[],s=>s.config.mode='other',s=>s.config.difficulty='other',s=>s.game.order=[0,0],s=>s.game.players[0].scores=[NaN],s=>s.game.accepted=true,s=>s.used=[],s=>s.game.clearCount=2]){
    const data=structuredClone(base);change(data);assert.equal(restoreCheckpoint(data),null);
  }
  assert.equal(restoreCheckpoint(null),null);assert.equal(restoreCheckpoint({version:77}),null);
});
test('finished games are not offered for resume',()=>{
  const c={...config,count:2,names:['A','B'],rounds:1},game=new GameSession(c);
  game.submit(80);game.advance();game.submit(90);game.advance();assert.equal(makeCheckpoint({session:game,config:c}),null);
});

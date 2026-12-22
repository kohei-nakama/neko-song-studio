import test from 'node:test';
import assert from 'node:assert/strict';
import {VoiceAudio} from '../../pitavoice/audio.js';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function stream(){const track={readyState:'live',stopped:0,stop(){this.readyState='ended';this.stopped++;}};return {track,getTracks(){return [track];},getAudioTracks(){return [track];}};}
function context(){return {state:'running',sampleRate:48000,resumes:0,async resume(){this.resumes++;this.state='running';},createMediaStreamSource(){return {connect(){},disconnect(){}};},createAnalyser(){return {fftSize:4096,getFloatTimeDomainData(a){a.fill(0);}};}};}
function mock(t,getUserMedia){const old=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia}}});t.after(()=>{if(old)Object.defineProperty(globalThis,'navigator',old);else delete globalThis.navigator;});const audio=new VoiceAudio();audio.context=context();audio.unlock=async()=>audio.context;t.after(()=>audio.stop());return audio;}

test('cancel during audio unlock does not request microphone permission',async t=>{
  let requests=0;const gate=deferred(),audio=mock(t,async()=>{requests++;return stream();});audio.unlock=()=>gate.promise;
  const opening=audio.openMic();audio.closeMic();gate.resolve(audio.context);await assert.rejects(opening,/キャンセル/);assert.equal(requests,0);
});
test('a late microphone grant is stopped when its attempt was cancelled',async t=>{
  const asked=deferred(),grant=deferred(),audio=mock(t,()=>{asked.resolve();return grant.promise;});
  const opening=audio.openMic();await asked.promise;audio.closeMic();const late=stream();grant.resolve(late);await assert.rejects(opening,/キャンセル/);assert.equal(late.track.stopped,1);assert.equal(audio.stream,null);
});
test('a superseded request cannot stop a newer microphone stream',async t=>{
  const asked=[deferred(),deferred()],grants=[deferred(),deferred()];let i=0;
  const audio=mock(t,()=>{const n=i++;asked[n].resolve();return grants[n].promise;});
  const first=audio.openMic();await asked[0].promise;audio.closeMic();const second=audio.openMic();await asked[1].promise;
  const newer=stream();grants[1].resolve(newer);await second;const old=stream();grants[0].resolve(old);await assert.rejects(first,/キャンセル/);
  assert.equal(audio.stream,newer);assert.equal(newer.track.stopped,0);assert.equal(old.track.stopped,1);
});
test('the audio context resumes after permission changes the audio route',async t=>{
  let audio;const input=stream();audio=mock(t,async()=>{audio.context.state='suspended';return input;});await audio.openMic();assert.equal(audio.context.resumes,1);assert.equal(audio.context.state,'running');assert.equal(audio.stream,input);
});
test('connection errors release the granted microphone',async t=>{
  const input=stream(),audio=mock(t,async()=>input);audio.context.createAnalyser=()=>{throw Error('unavailable');};await assert.rejects(audio.openMic(),/unavailable/);assert.equal(input.track.stopped,1);assert.equal(audio.stream,null);
});
test('cancelled reference playback cannot start after unlock resolves',async t=>{
  const audio=mock(t,async()=>stream()),gate=deferred();let tones=0;audio.unlock=()=>gate.promise;audio.tone=()=>tones++;
  const playback=audio.melody([60,62,64,62]);audio.stop();gate.resolve(audio.context);assert.equal(await playback,null);assert.equal(tones,0);
});
test('an interrupted audio context is reported rather than scored as silence',async t=>{
  const audio=mock(t,async()=>stream());await audio.openMic();audio.context.state='interrupted';
  const got=await new Promise(resolve=>audio.monitor(resolve));assert.equal(got.interrupted,true);audio.closeMic();
});
test('switching away while the OS is resuming releases the granted track immediately',async t=>{
  const mic=stream(), paused=deferred(), restore=deferred();
  const audio=mock(t,async()=>{audio.context.state='suspended';return mic;});
  audio.context.resume=()=>{paused.resolve();return restore.promise;};
  const start=audio.openMic();
  await paused.promise;audio.closeMic();
  assert.equal(mic.track.stopped,1);
  audio.context.state='running';restore.resolve();
  await assert.rejects(start,/キャンセル/);
  assert.equal(mic.track.stopped,1);
});

test('a temporarily muted input is treated as an interruption, not a silent performance',async t=>{
  const mic=stream(), audio=mock(t,async()=>mic);await audio.openMic();
  mic.track.muted=true;
  const event=await new Promise(resolve=>audio.monitor(resolve));
  audio.stop();
  assert.equal(event.interrupted,true);assert.equal(mic.track.stopped,1);
});

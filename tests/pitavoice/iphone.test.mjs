import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('the home screen entry boots at the protected origin with real, opaque PNG icons',async()=>{
  const load=path=>readFile(new URL('../../pitavoice/'+path,import.meta.url));
  const manifest=JSON.parse((await load('manifest.webmanifest')).toString());
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.start_url,'./');
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.short_name,'ぴたボイス');
  for(const icon of manifest.icons){
    const png=await load(icon.src);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
    assert.equal(png[25],2);
  }
});

async function bridge(t,handler){
  const prior=globalThis.webkit,store=globalThis.__pitaStore;
  globalThis.webkit={messageHandlers:{pita:{postMessage:handler}}};
  globalThis.__pitaStore={};
  t.after(()=>{globalThis.webkit=prior;globalThis.__pitaStore=store;});
  return import('../../pitavoice/device.js?case='+encodeURIComponent(t.name));
}
test('iPhone ignores a late permission result after cancelling the attempt',async t=>{
  let accept;
  const requests=[];
  const device=await bridge(t,async payload=>{
    requests.push(payload.action);
    if(payload.action==='listen')await new Promise(resolve=>{accept=resolve;});
    return true;
  });
  const voice=new device.IPhoneAudio();
  const opening=voice.openMic();voice.stop();accept();
  await assert.rejects(opening,/キャンセル/);
  assert.deepEqual(requests,['listen','stop']);assert.equal(voice.stream,null);
});

test('a delayed native sample cannot leak into the next turn',async t=>{
  let send,polled;
  const pending=new Promise(r=>{polled=r;});
  let first=true;
  const device=await bridge(t,async({action})=>{
    if(action!=='sample')return true;
    if(first){first=false;polled();return new Promise(r=>{send=r;});}
    return {hz:330,confidence:1,rms:.2,index:1};
  });
  const voice=new device.IPhoneAudio();t.after(()=>voice.stop());
  const delivered=[];await voice.openMic();
  voice.monitor(sample=>delivered.push(sample.hz));
  await pending;voice.stop();await voice.openMic();
  const second=new Promise(resolve=>voice.monitor(resolve));
  send({hz:220,confidence:1,rms:.2,index:33});
  assert.equal((await second).hz,330);
  assert.deepEqual(delivered,[]);
});

test('hosted and bundled records stay separate; write failures surface to the game',async t=>{
  const device=await bridge(t,async()=>{throw Error('full');});
  assert.ok(device.nativeApp&&device.installed());
  const failed=new Promise(resolve=>device.storeValue('pitavoice-match-v1','{"round":2}',resolve));
  assert.equal(device.storedValue('pitavoice-match-v1'),'{"round":2}');
  assert.equal((await failed).message,'full');
});

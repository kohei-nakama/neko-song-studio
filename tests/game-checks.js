// Injected only into the generated local QA page, never the published game.
window.NekoAnalytics={track(name,params={}){if(typeof window.gtag==='function')window.gtag('event',name,params)}};
const checks=[],events=[];
window.gtag=undefined;
function assert(ok,message){if(!ok)throw new Error(message)}
function test(name,fn){try{fn();checks.push({name,pass:true})}catch(error){checks.push({name,pass:false,error:error.message})}}
test('Starts ready, Easy selected, share disabled, GA absent is safe',()=>{
  assert(state.phase==='ready'&&mode==='easy','initial state');
  assert(share.getAttribute('aria-disabled')==='true','share must be disabled');
  trackEvent('test_no_gtag');
});
window.gtag=(...args)=>events.push(args);
test('Ready and paused frames cannot collect or damage',()=>{
  state.fish[0].x=state.cat.x;state.fish[0].y=state.cat.y;
  const before=state.score;loop(performance.now());assert(state.score===before,'ready frame scored');
  startRun();state.cat.inv=0;state.fish[0].x=state.cat.x;state.fish[0].y=state.cat.y;
  state.haz[0].x=state.cat.x;state.haz[0].y=state.cat.y;
  state.item={kind:'clock',x:state.cat.x,y:state.cat.y,r:24,w:0,life:8};
  pauseGame();const snapshot=JSON.stringify(state);loop(performance.now()+30);
  assert(JSON.stringify(state)===snapshot,'paused state changed');resume();assert(state.phase==='playing','resume failed');
});
test('Every difficulty starts correctly and cannot change during play',()=>{
  for(const name of Object.keys(modes)){
    reset(false);modeBtns.find(b=>b.dataset.mode===name).click();start.click();
    assert(state.phase==='playing'&&state.time===modes[name].time&&state.lives===modes[name].lives,'mode '+name);
    modeBtns.find(b=>b.dataset.mode!==name).click();assert(mode===name,'mode changed during play');
  }
});
test('Healing, time extension, evolution, scoring and invulnerability',()=>{
  reset(false);selectMode('easy');startRun();state.lives=2;
  collectItem({kind:'heart',x:400,y:300});assert(state.lives===3,'heart');
  const seconds=state.time;collectItem({kind:'clock',x:400,y:300});assert(state.time===seconds+6,'clock');
  collectItem({kind:'evolve',x:400,y:300});assert(state.cat.evolve===8&&state.run.evolutions===1,'evolution');
  state.combo=1;const before=state.score;state.fish[0].kind='fish';collect(0);assert(state.score-before===12,'evolved points');
  state.haz=[{x:state.cat.x,y:state.cat.y,r:24,vx:0,vy:0,spin:0,ss:0}];state.cat.inv=0;
  const lives=state.lives;updateHaz(.01);assert(state.lives===lives,'evolved damage');
  state.itemSpawns=1;spawnItem();assert(state.item.kind==='evolve','guaranteed evolution item');
});
test('Fatal collision freezes the result before a nearby heart can heal',()=>{
  startRun();state.lives=1;state.cat.inv=0;
  state.haz=[{x:state.cat.x,y:state.cat.y,r:24,vx:0,vy:0,spin:0,ss:0}];
  state.item={kind:'heart',x:state.cat.x,y:state.cat.y,r:24,w:0,life:8};
  update(.001);assert(state.phase==='ended'&&state.lives===0,'fatal result changed');
  const ending=events.filter(e=>e[1]==='cat_game_end').at(-1);assert(ending[2].result==='game_over','end reason');
  const snapshot=JSON.stringify(state);loop(performance.now()+33);assert(JSON.stringify(state)===snapshot,'ended frame changed');
  pads[0].onpointerdown({preventDefault(){}});assert(state.phase==='ended','pad silently restarted');
});
test('Mission rewards are saved once and cats remain selectable on retry',()=>{
  profile.daily=blankDaily();profile.plays=0;profile.unlocked=['mike'];profile.selected='mike';
  profile.records={easy:0,normal:0,hard:0};startRun();
  state.score=150;state.run.fish=20;state.run.maxCombo=8;state.time=0;end();
  assert(profile.daily.claimed.length===3,'daily goals');assert(profile.unlocked.length===4,'cat rewards');
  assert(!resultLead.hidden&&retryCta.getBoundingClientRect().height>=54,'retry visibility');
  const n=profile.plays,endEvents=events.filter(e=>e[1]==='cat_game_end').length;end();
  assert(profile.plays===n&&events.filter(e=>e[1]==='cat_game_end').length===endEvents,'duplicate completion');
  $('skins').querySelector('[data-skin=mint]').click();assert(readProgress().selected==='mint','selection persistence');
  const retries=events.filter(e=>e[1]==='cat_game_retry').length;retryCta.click();
  assert(state.phase==='playing'&&state.cat.skin==='mint','retry cat');
  assert(events.filter(e=>e[1]==='cat_game_retry').length===retries+1,'retry analytics');
});
test('Time-up has the correct event and X / YouTube links',()=>{
  state.time=.001;state.haz=[];update(.01);
  assert(events.filter(e=>e[1]==='cat_game_end').at(-1)[2].result==='time_up','time-up reason');
  assert(share.getAttribute('aria-disabled')==='false','share disabled after result');
  assert(new URL(share.href).searchParams.get('text').includes(state.score+'点'),'share score');
  assert(new URL(share.href).searchParams.has('url'),'share URL');
  assert(new URL(youtubeLink.href).searchParams.get('utm_source')==='cat_game','YouTube UTM');
  assert(new URL(subscribeLink.href).searchParams.get('utm_medium')==='game_result','subscription UTM');
  const url=new URL(withUtm('https://www.youtube.com/watch?v=abc'));assert(url.searchParams.get('v')==='abc','video ID lost');
});
test('Daily rollover resets only daily goals and excludes runs started yesterday',()=>{
  profile.daily.date='2000-01-01';ensureToday();
  assert(profile.daily.plays===0&&profile.unlocked.includes('mint'),'rollover reset');
  startRun();state.run.day='2000-01-01';state.score=200;state.run.fish=30;state.time=0;end();
  assert(profile.daily.plays===0&&profile.daily.fish===0,'cross-day progress credited');
});
test('Song boundaries, legacy top-five storage and malformed progress',()=>{
  for(const [value,title] of [[0,'猫は知っている'],[49,'猫は知っている'],[50,'channel'],[99,'channel'],[100,'channel'],[149,'channel'],[150,'君はできる、必ずできる']])assert(getRecommendation(value).songTitle===title,'song '+value);
  localStorage.setItem(KS,JSON.stringify([20,100,40,80,60]));assert(saveScore(90).join(',')==='100,90,80,60,40','top five');
  for(const bad of ['null','[]','broken','{"unlocked":1,"records":{"easy":-3}}']){
    localStorage.setItem(PROGRESS_KEY,bad);const restored=readProgress();assert(restored.selected==='mike'&&restored.records.easy===0,'malformed progress');
  }
});
test('Unavailable storage and a throwing analytics tag cannot break gameplay',()=>{
  fixtureStorage.blocked=true;window.gtag=()=>{throw new Error('blocked analytics')};
  startRun();state.time=0;end();assert(state.phase==='ended','end with blocked storage');
  assert(!storageAvailable&&$('storageNote').textContent.includes('保存できません'),'storage notice');
  fixtureStorage.blocked=false;window.gtag=(...args)=>events.push(args);
});
test('Canvas contains the rendered cat and scene',()=>{
  reset(false);startRun();draw();const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let changed=0;for(let i=0;i<pixels.length;i+=16)if(pixels[i]!==pixels[0]||pixels[i+1]!==pixels[1])changed++;
  assert(changed>100,'blank canvas');
});
test('Movement, song labels and product destination',()=>{
  startRun();const x=state.cat.x;input.keys.add('arrowright');moveCat(.1);input.keys.clear();assert(state.cat.x>x,'movement');
  for(const points of [0,50,100,150]){const r=getRecommendation(points);updateResultLinks(r);assert(youtubeLink.textContent.includes(r.available?r.songTitle:'チャンネル'),'link label')}
  state.score=50;state.time=0;end();assert(!productLink.hidden&&productLink.href.endsWith('index.html#song-examples'),'product destination');
});
// Leave a useful result fixture available for mobile and desktop layout inspection.
fixtureStorage.blocked=false;profile.daily=blankDaily();profile.unlocked=['mike'];profile.selected='mike';profile.plays=0;profile.records={easy:0,normal:0,hard:0};
startRun();state.score=150;state.run.fish=20;state.time=0;end();
const report=document.createElement('pre');report.id='qa-report';report.style='white-space:pre-wrap;font:13px monospace;padding:16px;background:white;color:#123;';
report.textContent=JSON.stringify({passed:checks.filter(c=>c.pass).length,total:checks.length,checks},null,2);document.body.append(report);

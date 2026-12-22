import {nativeApp,installed,IPhoneAudio,deviceCommand,storedValue,storeValue,enableConnectionScreen} from './device.js';
import {DIFFICULTIES,frequency,midiFromHz,noteName,noteLetter,centsFrom,scorePerformance,makeMelody,GameSession,ranking,average} from './core.js';
import {THEMES,PROMPT_COUNT,PromptDeck} from './content.js';
import {VoiceAudio} from './audio.js';
import {makeCheckpoint,restoreCheckpoint} from './checkpoint.js';

const paths={
  share:'<path d="M12 15V3m-4 4 4-4 4 4M7 10H4v11h16V10h-3"/>',
  install:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8m-4-4h8"/>',
  wave:'<path d="M4 10v4m4-9v14m4-11v8m4-13v18m4-12v6"/>',
  play:'<path d="m9 5 11 7-11 7Z"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M15 3a4 4 0 0 1 0 8"/><circle cx="9" cy="7" r="4"/>',
  trophy:'<path d="M8 21h8m-4-5v5M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4"/>',
  flag:'<path d="M4 22V3m0 0c5-5 11 5 16 0v11c-5 5-11-5-16 0"/>',
  mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
  headphones:'<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="4" height="9" rx="2"/><rect x="17" y="12" width="4" height="9" rx="2"/>',
  chart:'<path d="M4 3v17h17M8 15v-4m5 4V7m5 8v-7"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4m.1 3h.01"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
  shuffle:'<path d="m18 3 3 3-3 3m0 6 3 3-3 3M3 6h3c5 0 7 12 12 12h3M3 18h3c2 0 3-2 5-5m3-4c1-2 2-3 4-3h3"/>',
  sparkles:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  cat:'<path d="M4 10V3l6 4h4l6-4v7c5 12-21 12-16 0Z"/><path d="M8 11h.01M16 11h.01m-6 4 2 1 2-1M2 13l4 1m-4 3 4-1m12-2 4-1m-4 3 4 1"/>',
  party:'<path d="m3 21 5-16 11 11ZM7 8l8 8m-9-3 5 5m5-15v4m4 1h3m-4 4 2 2M12 2v2"/>',
  repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6"/>'
};
function icon(name,cls=''){return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.wave}</svg>`;}
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{return JSON.parse(storedValue(key))??fallback;}catch{return fallback;}};
const write=(key,value)=>{try{storeValue(key,JSON.stringify(value),()=>toast('記録を保存できませんでした。空き容量をご確認ください。'));return true;}catch{return false;}};
const defaultConfig={mode:'ranking',count:6,names:Array.from({length:12},(_,i)=>`プレイヤー${i+1}`),rounds:3,threshold:80,difficulty:'easy',theme:'all',range:'mid',melody:'melody',order:'high',octaveFree:true,reference:true};
const loaded=read('pitavoice-config-v1',{});
const config={...defaultConfig,...(loaded&&typeof loaded==='object'?loaded:{})};
for(const [key,choices] of Object.entries({mode:['ranking','knockout','practice'],difficulty:Object.keys(DIFFICULTIES),theme:['all',...THEMES.map(t=>t.id)],range:['low','mid','high'],melody:['flat','melody'],order:['fixed','shuffle','high','low']}))if(!choices.includes(config[key]))config[key]=defaultConfig[key];
config.count=Math.max(2,Math.min(12,Math.round(Number(config.count)||6)));config.rounds=[1,3,5].includes(config.rounds)?config.rounds:3;config.threshold=[70,80,90].includes(config.threshold)?config.threshold:80;
config.names=Array.from({length:12},(_,i)=>typeof config.names?.[i]==='string'?config.names[i].slice(0,14):defaultConfig.names[i]);
config.octaveFree=config.octaveFree!==false;config.reference=config.reference!==false;
let history=read('pitavoice-history-v1',[]);if(!Array.isArray(history))history=[];history=history.filter(h=>h&&typeof h.mode==='string'&&Number.isFinite(h.score)&&typeof h.date==='string').slice(0,100);
const audio=nativeApp?new IPhoneAudio():new VoiceAudio();
const compact=window.matchMedia('(max-width: 650px), (max-width: 980px) and (max-height: 540px)');
let namesOpen=false,rulesOpen=false;
compact.addEventListener('change',()=>{if(!busy()&&!modalKind)render();});
const installControl=()=>installed()?'':`<button class="install-link" data-action="install">${icon('install')}<span>ホーム画面に追加</span></button>`;
const CHECKPOINT_KEY='pitavoice-match-v1';
let pendingGame=restoreCheckpoint(read(CHECKPOINT_KEY,null)),usedPrompts=[],historySaved=true,checkpointWarningShown=false,modalSequence=0;
let view='home',advancedOpen=false,phase='ready',session=null,deck=null,prompt=null,notes=[],result=null,error='',runId=0,timer=null,raf=null,trace=[],samples=[],recordStart=0,lastSample=0,modalKind=null,lastFocus=null,toastTimer=null,practiceCount=0;
const app=document.querySelector('#app'),overlay=document.querySelector('#overlay');
const modes=[{id:'ranking',label:'ランキング対戦',en:'01 / PARTY',icon:'trophy',text:'順番にチャレンジ。<br>みんなで高得点を競おう。'},{id:'knockout',label:'勝ち抜けバトル',en:'02 / SURVIVAL',icon:'flag',text:'目標点を超えたらクリア。<br>一番乗りは、だれ？'},{id:'practice',label:'ひとりで練習',en:'03 / SOLO',icon:'headphones',text:'何度でも、自分のペースで。<br>音程の感覚をつかもう。'}];
const modeLabel=mode=>modes.find(m=>m.id===mode)?.label||'音程チャレンジ';
const busy=()=>['pending','countdown','recording','reference'].includes(phase);
function saveConfig(){write('pitavoice-config-v1',config);}
function avatar(id,extra=''){return `<span class="avatar" data-color="${id%6}">${extra||String(id+1).padStart(2,'0')}</span>`;}
function brand(){return `<button class="brand" data-action="home" aria-label="ぴたボイス ホーム"><img class="brand-mark" src="./apple-touch-icon.png" alt="" width="40" height="40"><span class="brand-text"><span class="brand-name">ぴたボイス</span><span class="brand-en" style="display:block">PITA VOICE</span></span></button>`;}
function render(){
  const navPlay=(view==='game'||view==='home')&&config.mode!=='practice';
  app.dataset.view=view;app.dataset.phase=phase;
  app.innerHTML=`<div class="shell"><aside class="sidebar">${brand()}<div class="nav-label">LET'S MAKE SOME NOISE</div><nav class="nav" aria-label="メインメニュー"><button data-action="home" class="${navPlay?'active':''}">${icon('play')}<span>みんなであそぶ</span></button><button data-action="practice" class="${(view==='home'||view==='game')&&config.mode==='practice'?'active':''}">${icon('headphones')}<span>ひとりで練習</span></button><button data-action="history" class="${view==='history'?'active':''}">${icon('chart')}<span>あそんだ記録</span></button><button data-action="help">${icon('help')}<span>あそびかた</span></button></nav><div class="nav-bottom">${installControl()}<div class="side-note">${icon('mic')}<b>声ひとつで、盛り上がろう。</b>うまくても、はずしても。<br>きっと、笑顔になる。</div><div class="version">PITA VOICE / VER. 1.2</div></div></aside><main class="main"><header class="topbar"><div class="breadcrumb"><span>${view==='history'?'MY RECORDS':view==='game'?'LIVE SESSION':'PLAY ROOM'}</span><span>/</span><strong>${view==='history'?'あそんだ記録':view==='game'?modeLabel(config.mode):'あそぶ'}</strong></div><div class="mobile-brand">${brand()}</div><div class="top-actions"><div class="mic-status ${audio.stream?'on':''}" id="mic-status"><span class="status-dot"></span>${audio.stream?'MIC ON':'MIC OFF'}</div><button class="small-button" data-action="mic" ${busy()?'disabled':''}>${icon('mic')}マイクを確認</button><button class="icon-button mobile-help" data-action="help" aria-label="あそびかた">${icon('help')}</button></div></header><nav class="mobile-nav" aria-label="モバイルメニュー"><button data-action="home" class="${navPlay?'active':''}">${icon('play')}あそぶ</button><button data-action="practice" class="${config.mode==='practice'&&view!=='history'?'active':''}">${icon('headphones')}練習</button><button data-action="history" class="${view==='history'?'active':''}">${icon('chart')}記録</button></nav><div class="content">${view==='home'?homeView():view==='history'?historyView():gameView()}</div><footer class="footer"><span>© 2026 PITA VOICE <span style="margin-left:9px">声であそぶ、音をつかむ。</span></span><button data-action="help">あそびかた・採点について</button></footer></main></div>`;
  if(view==='game'&&phase!=='finished')requestAnimationFrame(()=>{
    drawTrace();
    const chip=app.querySelector('.turn-chip.current');
    if(chip)chip.parentElement.scrollLeft=chip.offsetLeft-chip.parentElement.offsetLeft-6;
  });
}
function selected(k,v){return config[k]===v?'selected':'';}
function options(items,key){return items.map(([v,l])=>`<option value="${v}" ${selected(key,v)}>${l}</option>`).join('');}
function segmented(key,items){return `<div class="segmented" role="group">${items.map(([v,l])=>`<button data-setting="${key}" data-value="${v}" class="${config[key]===v?'active':''}" aria-pressed="${config[key]===v}">${l}</button>`).join('')}</div>`;}
function earLink(){return '<a class="ear-entry" href="./ear.html"><b>♪ 音を聴いて当てる</b><span>ド・レ・ミを選ぶ、10問の音あて</span></a>';}
function homeView(){if(compact.matches)return phoneHome();return `<a class="studio-return" href="../#music-games">猫ソングスタジオへ戻る</a>${earLink()}
  ${resumeBanner()}<section class="hero"><div><div class="eyebrow">声が主役の、音程チャレンジゲーム</div><h1>そのひと言、<br><em>音程ぴったり？</em></h1><p>お題の文章を、お手本の音程で言ってみよう。<br>いつものひと言が、みんなで笑えるゲームになる。</p><div class="hero-tags"><span class="tag">${icon('mic')}マイクで採点</span><span class="tag">${icon('sparkles')}${PROMPT_COUNT.toLocaleString()}のお題</span><span class="tag">${icon('users')}1〜12人であそべる</span></div></div><div class="hero-art" aria-hidden="true"><div class="art-grid"></div><div class="art-disc"></div><svg class="big-mic" viewBox="0 0 100 154"><rect x="29" y="7" width="44" height="91" rx="22" fill="#7252d4"/><rect x="33" y="7" width="36" height="78" rx="18" fill="#8b6ae7"/><path d="M38 22h26M37 32h27M37 42h27M37 52h27M39 62h23" stroke="#5b3bb5" stroke-width="4" stroke-linecap="round"/><path d="M17 69v10c0 44 67 44 67 0V69" fill="none" stroke="#5736b7" stroke-width="9" stroke-linecap="round"/><path d="M51 114v29m-21 0h42" stroke="#5736b7" stroke-width="9" stroke-linecap="round"/><path d="M17 68v13" stroke="#9a7be7" stroke-width="4" stroke-linecap="round"/></svg><span class="art-float one">今日の主役は、あなた。</span><span class="art-float two">ぴたっ！ ♪</span><span class="art-float three">ド → ミ → ソ → ミ</span><span class="art-float four">JUST SAY IT. ♪</span><span class="spark">✦</span><span class="spark small">✧</span></div></section>
  <section aria-labelledby="mode-heading"><div class="section-head"><h2 id="mode-heading">まずは、遊び方を選ぼう <small>SELECT MODE</small></h2><p>ひとりでも、みんなでも。</p></div><div class="mode-grid">${modes.map(m=>`<button class="mode-card ${config.mode===m.id?'selected':''}" data-mode="${m.id}" aria-pressed="${config.mode===m.id}"><div class="mode-meta">${m.en}<span class="mode-check">${icon('check')}</span></div><span class="mode-icon">${icon(m.icon)}</span><h3>${m.label}</h3><p>${m.text}</p></button>`).join('')}</div></section>
  <section aria-labelledby="setup-heading"><div class="section-head setup-heading"><h2 id="setup-heading">${config.mode==='practice'?'自分に合う設定で':'メンバーとルールを決めよう'} <small>GET READY</small></h2></div><div class="setup-grid"><div class="panel">${config.mode==='practice'?`<div class="practice-intro">${icon('headphones')}<div><h3>今日の一声、ここから。</h3><p>同じお題をくり返しても、新しいお題に進んでも。<br>音程のずれを見ながら、気楽に練習しましょう。</p><div class="panel-tip">${icon('chart')}練習の得点は「あそんだ記録」に残ります</div></div></div>`:`<div class="panel-title"><h3>${icon('users')}参加するメンバー</h3>${memberStepper()}</div>${memberNames()}<p class="panel-tip">${icon('help')}名前をタップして変更。1台を順番に回して遊べます。</p>`}</div><div class="panel"><div class="panel-title"><h3>${icon('settings')}ゲームのルール</h3><span class="tiny muted">あとから変更できます</span></div>${basicRules()}<p class="panel-tip">${config.mode==='knockout'?`全員クリア、または${config.rounds}ラウンドで終了。`:config.mode==='practice'?'短く区切って、母音を少し伸ばすのがコツ。':'全員が同じお題に挑戦。平均点でランキング！'}</p></div></div>
  <details class="advanced" ${advancedOpen?'open':''}><summary><span>${icon('settings')}　お題・声の高さ・挑戦する順番</span>${icon('chevron')}</summary>${moreRules()}</details>
  <div class="start-bar"><span class="start-note">${icon('lock')}音声は端末内で処理。録音データは保存・送信しません。</span><button class="primary" data-action="start">${config.mode==='practice'?'ひとりで練習をはじめる':`${config.count}人でゲームをはじめる`}</button></div></section>`;}

function newQuestion(){prompt=deck.next();usedPrompts.push(prompt.id);notes=makeMelody(config.melody,config.range);result=null;trace=[];samples=[];error='';phase='ready';}
function startGame(){
  cancelAudio();saveConfig();view='game';practiceCount=0;usedPrompts=[];checkpointWarningShown=false;
  deck=new PromptDeck(config.theme);
  const names=config.mode==='practice'?['あなた']:config.names.slice(0,config.count).map((n,i)=>n.trim()||`プレイヤー${i+1}`);
  session=new GameSession({...config,names});newQuestion();if(config.mode!=='practice')phase='handoff';saveCheckpoint();render();window.scrollTo({top:0,behavior:'instant'});
}
function gameView(){
  if(phase==='finished')return finalView();
  const current=session.current;
  const chips=config.mode==='practice'?'':`<div class="turn-strip" aria-label="今の挑戦順">${session.order.map(id=>{const p=session.players[id];return `<div class="turn-chip ${p.id===current.id?'current':''} ${p.clearedAt!=null?'cleared':''}">${avatar(id)}<strong>${escape(p.name)}</strong><span>${p.clearedAt!=null?'✓ クリア':p.scores.length?`${Math.round(average(p.scores))}点`:'—'}</span></div>`;}).join('')}</div>`;
  return `<div class="game-wrap"><div class="game-top"><button class="back-button" data-action="exit">設定にもどる</button><div class="round-tag">${config.mode==='practice'?`SOLO PRACTICE <strong>${practiceCount+(phase==='result'?0:1)}</strong>`:`ROUND <strong>${session.round}</strong> / ${config.rounds}`}</div></div>${chips}<section class="stage"><div class="stage-head"><div class="player-label">${avatar(current.id,config.mode==='practice'?'♪':'')}<span><b>${escape(current.name)}</b> ${phase==='result'?'の結果':'の番です'}</span></div><span class="tag">${escape(prompt.label)}</span></div>${phase==='handoff'?handoffView():phase==='result'?resultView():challengeView()}</section><div class="game-bottom"><span>${DIFFICULTIES[config.difficulty].label} · ${config.octaveFree?'オクターブ違いOK':'高さもぴったり'} · ${config.mode==='knockout'?`${config.threshold}点で勝ち抜け`:config.reference?'お手本あり':'お手本なし'}</span><button data-action="help">${icon('help')} うまく採点されないとき</button></div></div>`;
}
function targetY(midi){const min=Math.min(...notes)-3,max=Math.max(...notes)+3;return 100-(midi-min)/(max-min)*100;}
function challengeView(){
  return `<p class="stage-instructions">4つの音に合わせて、文章をゆっくり読み上げよう</p><div class="take-progress"><span id="take-state">準備OK</span><b id="take-time">${(DIFFICULTIES[config.difficulty].duration*4).toFixed(1)}秒のチャレンジ</b></div><h1 class="prompt-text">${prompt.parts.map((p,i)=>`<span data-word="${i}">${escape(p)}</span>`).join('')}</h1><div class="pitch-stage"><div class="pitch-chart" id="pitch-chart"><div class="pitch-axis"><span>高い</span><span>音程</span><span>低い</span></div><div class="pitch-targets">${notes.map((n,i)=>`<div class="target-column" data-segment="${i}"><div class="target-note" style="top:calc(${targetY(n)}% - 14px)">${noteName(n)} <span style="font-size:8px;opacity:.75;margin-left:4px">${noteLetter(n)}</span></div></div>`).join('')}</div><canvas class="trace-canvas" id="trace-canvas" aria-label="お手本とあなたの音程を表示するグラフ"></canvas><div class="playhead" id="playhead"></div><div id="count-overlay" class="count-number hidden" aria-live="assertive"></div></div><div class="word-chunks">${prompt.parts.map((p,i)=>`<div class="word-chunk" data-word="${i}">${escape(p)}<small>${DIFFICULTIES[config.difficulty].duration.toFixed(1)}秒 / ${frequency(notes[i]).toFixed(1)} Hz</small></div>`).join('')}</div><div class="chart-legend"><span><i class="legend-line"></i>お手本の音程</span><span><i class="legend-line green"></i>あなたの声</span></div></div><div class="live-panel"><div class="volume-bars" id="volume-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="live-value" id="live-note">—</div><div class="live-help" id="live-help" role="status">${phase==='pending'?'マイクの許可を待っています…':phase==='reference'?'お手本の音を聴いてみよう':'準備ができたら、挑戦しよう'}</div></div><div class="stage-actions">${config.reference?`<button class="secondary" data-action="reference" ${busy()?'disabled':''}>${icon('headphones')}お手本を聴く</button>`:''}<button class="primary" data-action="${busy()?'cancel-recording':'record'}">${icon(busy()?'stop':'mic')}${phase==='pending'?'キャンセル':busy()?'ストップ':'声で挑戦'}</button></div>${error?`<div class="error-box" role="alert">${escape(error)}${settingsShortcut(error)}</div>`:''}<p class="stage-foot">${config.reference?'「声で挑戦」を押すと3秒後にスタート。':'挑戦ボタンを押すと、3秒後にスタート。音名を見て挑戦しよう。'}<br>採点するのは音程です。読み間違いや滑舌は判定しません。</p>`;
}
function resultView(){
  const score=result.score,cleared=config.mode==='knockout'&&score>=config.threshold;
  const title=score>=90?'ぴたっと、きまった！':score>=80?'いいね、その音程！':score>=60?'あと少しで、ぴたっ！':'次の一声に、期待！';
  const weak=result.chunks.reduce((a,c,i)=>c.score<result.chunks[a].score?i:a,0);
  const copy=score>=98?'4つの音が、きれいにそろいました！':result.chunks[weak].coverage<0.65?`「${prompt.parts[weak]}」は、母音を少し伸ばしてみよう。`:`「${prompt.parts[weak]}」は、${result.chunks[weak].offset>25?'もう少し低く':result.chunks[weak].offset< -25?'もう少し高く':'音を安定させて'}言ってみよう。`;
  return `<div class="result-view"><div class="result-kicker">YOUR PITCH SCORE</div><div class="score-big">${score}<small>/ 100</small></div><h2 class="result-title">${title}</h2>${cleared?`<div class="result-badge">${icon('flag')}${session.current.clearedAt}番目に勝ち抜け！</div>`:''}<p class="result-copy">${escape(copy)}</p><div class="result-breakdown">${result.chunks.map((c,i)=>`<div class="chunk-result">${noteName(notes[i])}<b>${c.score}<small style="font-size:9px;font-weight:400"> 点</small></b><span>${escape(prompt.parts[i])}</span></div>`).join('')}</div>${config.mode==='practice'?`<div class="practice-stat"><span>今回の練習 ${practiceCount}回目</span><span>自己ベスト ${Math.max(score,...history.filter(h=>h.mode==='practice'&&h.settings===practiceSettings()).map(h=>h.score))}点（同じ設定）</span></div>`:''}</div><div class="stage-actions">${config.mode==='practice'?`<button class="secondary" data-action="retry">${icon('repeat')}同じお題でもう一度</button><button class="primary" data-action="next">次のお題へ</button>`:`<button class="primary" data-action="next">${willFinish()?'最終ランキングを見る':session.cursor===session.order.length-1?'次のラウンドへ':'次の人へ進む'}</button>`}</div>${resultGraph()}<p class="stage-foot">${config.mode==='knockout'?`クリア基準は ${config.threshold}点。勝ち抜けた人は次のラウンドから応援！`:config.mode==='ranking'?'音程の近さと、各区間で声を出せた長さから採点しています。':'声を出しやすい場所で、無理のない高さで練習しよう。'}</p>`;
}
function willFinish(){return config.mode==='knockout'&&session.players.every(p=>p.clearedAt!=null)||session.round>=config.rounds&&session.cursor===session.order.length-1;}
function finalView(){
  const ranks=ranking(session.players,config.mode),winner=ranks[0];
  const hasClear=config.mode==='knockout'&&session.clearCount>0;
  const title=config.mode==='knockout'?(hasClear?`${winner.name}、一番乗り！`:'今回は全員、クリアに届かず'):ranks.filter(p=>p.rank===1).length>1?'同点のチャンピオン！':`${winner.name}、おめでとう！`;
  return `<div class="game-wrap"><div class="session-title">${icon('trophy')}<div class="eyebrow" style="justify-content:center">FINAL RESULTS</div><h1>${escape(title)}</h1><p>${config.mode==='knockout'?`勝ち抜け ${session.clearCount}人 / ${session.players.length}人 · クリア基準 ${config.threshold}点`:`${session.players.length}人で${session.round}ラウンド · 全ラウンドの平均点で集計`}</p></div><div class="rank-list">${ranks.map(p=>`<div class="rank-row ${p.rank===1&&(config.mode!=='knockout'||p.clearedAt!=null)?'is-winner':''}"><div class="rank-position">${config.mode==='knockout'&&p.clearedAt==null?'—':p.rank}</div>${avatar(p.id)}<div class="rank-name">${escape(p.name)}<small>各回：${p.scores.map(s=>s+'点').join(' / ')}</small></div><div class="rank-score">${config.mode==='knockout'?`${Math.max(0,...p.scores)}<small>点</small><span class="status-text">${p.clearedAt!=null?p.clearedAt+'番目にクリア':'未クリア'}</span>`:`${average(p.scores).toFixed(1)}<small>点</small>`}</div></div>`).join('')}</div><div class="end-actions">${(nativeApp||navigator.share)?`<button class="secondary" data-action="share-results">${icon('share')}結果を共有</button>`:''}<button class="secondary" data-action="copy-results">${icon('copy')}結果をコピー</button><button class="secondary" data-action="home">設定にもどる</button><button class="primary" data-action="start">${icon('repeat')}もう一度あそぶ</button></div><p class="stage-foot">${config.mode==='knockout'?'未クリアの人は最高点順で表示しています。':'平均点が同じ場合は最高点で比較。同じなら同順位です。'}<br>${historySaved?'結果はこの端末の「あそんだ記録」に保存しました。':'この端末では記録を保存できませんでした。「結果をコピー」で残せます。'}</p></div>`;
}
function historyView(){
  const practice=history.filter(h=>h.mode==='practice');
  return `<div class="history-wrap"><div class="page-heading"><div><h1>あそんだ記録</h1><p>最新100件を端末に保存します。</p></div><button class="small-button" data-action="clear-history" ${history.length?'':'disabled'}>記録を消す</button></div><div class="history-stats"><div class="stat-box"><span>プレイ回数</span><b>${history.length}<small>回</small></b></div><div class="stat-box"><span>練習ベスト</span><b>${practice.length?Math.max(...practice.map(h=>h.score)):'—'}<small>点</small></b></div><div class="stat-box"><span>練習の平均</span><b>${practice.length?Math.round(average(practice.map(h=>h.score))):'—'}<small>点</small></b></div></div>${history.length?history.map(h=>`<article class="history-row"><span class="mode-icon">${icon(modes.find(m=>m.id===h.mode)?.icon||'mic')}</span><div class="history-info"><h3>${escape(modeLabel(h.mode))}</h3><p>${escape(formatDate(h.date))} · ${escape(h.detail)}<br>${escape(h.label||'')}</p></div><div class="history-score">${h.score}<small>点</small></div></article>`).join(''):`<div class="empty-state">${icon('chart')}<h2>最初の「ぴたっ」を残そう。</h2><p>ひとり練習の得点や、みんなで遊んだ結果がここに並びます。</p><button class="primary" data-action="practice">練習してみる</button></div>`}<div class="end-actions"><button class="secondary" data-action="home">あそぶ画面にもどる</button></div></div>`;
}
function formatDate(date){try{return new Intl.DateTimeFormat('ja-JP',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(date));}catch{return '';}}
function saveHistory(entry){history.unshift({...entry,date:new Date().toISOString()});history=history.slice(0,100);historySaved=write('pitavoice-history-v1',history);if(!historySaved)toast('この端末では記録を保存できません。今回の結果は画面で確認できます。');}
function cancelAudio(){runId++;clearTimeout(timer);cancelAnimationFrame(raf);audio.stop();}
function markSegment(segment){document.querySelectorAll('[data-segment]').forEach(el=>el.classList.toggle('current',Number(el.dataset.segment)===segment));document.querySelectorAll('[data-word]').forEach(el=>el.classList.toggle('active',Number(el.dataset.word)===segment));}
function setMicStatus(on){const el=document.querySelector('#mic-status');if(el){el.classList.toggle('on',on);el.innerHTML=`<span class="status-dot"></span>${on?'MIC ON':'MIC OFF'}`;}}
function volumeDisplay(rms,id='volume-bars'){const bars=document.querySelectorAll(`#${id} i`);bars.forEach((el,i)=>{el.style.height=(4+Math.min(1,rms*12)*([12,20,26,18,10][i]))+'px';el.style.background=rms>.009?'#80bda2':'#d6cbed';});}
async function playReference(){
  if(busy())return;
  error='';trace=[];phase='reference';const token=++runId;render();
  try{
    const duration=DIFFICULTIES[config.difficulty].duration;
    const playback=await audio.melody(notes,duration);
    if(token!==runId||!playback)return;
    function frame(){if(token!==runId)return;if(audio.context.state!=='running'){interruptAttempt('音の再生が中断されました。もう一度お手本を再生してください。');return;}const elapsed=audio.context.currentTime-playback.start;
      updateProgress('お手本',elapsed,duration*4);
      markSegment(Math.floor(Math.max(0,elapsed)/duration));
      const cursor=document.querySelector('#playhead');if(cursor){cursor.style.display='block';cursor.style.left=Math.max(0,Math.min(100,elapsed/(duration*4)*100))+'%';}
      if(elapsed<duration*4)raf=requestAnimationFrame(frame);else{audio.stop();phase='ready';render();}
    }frame();
  }catch(e){if(token===runId){audio.stop();phase='ready';error=e.message;render();}}
}
async function record(){
  if(busy())return;
  error='';trace=[];phase='pending';const token=++runId;render();
  try{
    await audio.openMic();if(token!==runId)return;
    audio.stopTones();phase='countdown';render();setMicStatus(true);
    const countOverlay=document.querySelector('#count-overlay');countOverlay.classList.remove('hidden');let countdown=3;
    countOverlay.innerHTML=`<span>${countdown}</span>`;
    document.querySelector('#live-help').textContent='カウントのあとに、声を出そう';
    function tick(){if(token!==runId)return;countdown--;if(countdown>0){countOverlay.innerHTML=`<span>${countdown}</span>`;timer=setTimeout(tick,1000);}else{countOverlay.classList.add('hidden');beginCapture(token);}}
    timer=setTimeout(tick,1000);
  }catch(e){if(token===runId){audio.closeMic();phase='ready';error=e.message;render();}}
}
function beginCapture(token){
  phase='recording';app.dataset.phase=phase;trace=[];samples=[];recordStart=performance.now();lastSample=recordStart;
  const duration=DIFFICULTIES[config.difficulty].duration,total=duration*4;
  audio.monitor(data=>{
    if(token!==runId||phase!=='recording')return;
    if(data.interrupted){interruptAttempt('マイクの接続が中断されました。接続を確認して、もう一度挑戦してください。得点は変わりません。');return;}
    const elapsed=(data.time-recordStart)/1000,segment=Math.floor(elapsed/duration),dt=Math.min(.11,Math.max(0,(data.time-lastSample)/1000));lastSample=data.time;
    if(segment>=4){finishCapture();return;}
    volumeDisplay(data.rms);
    const noteEl=document.querySelector('#live-note'),help=document.querySelector('#live-help');
    if(data.hz&&data.confidence>=.80){
      const cents=centsFrom(data.hz,notes[segment],config.octaveFree);
      if(elapsed%duration>.13)samples.push({...data,dt,segment});
      const displayedMidi=notes[segment]+cents/100;
      trace.push({x:elapsed/total,midi:displayedMidi});
      noteEl.innerHTML=`${noteName(midiFromHz(data.hz))}<small>${Math.round(data.hz)} Hz</small>`;
      help.textContent=Math.abs(cents)<45?'ぴたっ！ その音程をキープ':cents>0?'↓ もう少し低く言ってみよう':'↑ もう少し高く言ってみよう';
      help.style.color=Math.abs(cents)<45?'#207253':'#655a71';
    }else{trace.push({x:elapsed/total,midi:null});noteEl.textContent='—';help.textContent=data.rms<.009?'声を出してみよう':'母音を少し伸ばしてみよう';help.style.color='#655a71';}
    drawTrace();
  });
  function frame(){if(token!==runId||phase!=='recording')return;
    const elapsed=(performance.now()-recordStart)/1000;
    if(performance.now()-lastSample>900){interruptAttempt('音声の取得が中断されました。得点は変わりません。もう一度挑戦できます。');return;}
    if(elapsed>=total){finishCapture();return;}
    updateProgress('発声中',elapsed,total);
    markSegment(Math.floor(elapsed/duration));
    const cursor=document.querySelector('#playhead');if(cursor){cursor.style.display='block';cursor.style.left=(elapsed/total*100)+'%';}
    raf=requestAnimationFrame(frame);
  }frame();
}
function drawTrace(){
  const canvas=document.querySelector('#trace-canvas');if(!canvas)return;
  const rect=canvas.getBoundingClientRect(),scale=Math.min(window.devicePixelRatio||1,2);
  if(!rect.width||!rect.height)return;
  canvas.width=rect.width*scale;canvas.height=rect.height*scale;const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.lineWidth=2.6;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#53a283';ctx.beginPath();let drawing=false;
  trace.forEach(point=>{if(point.midi==null){drawing=false;return;}const x=point.x*rect.width,y=Math.max(3,Math.min(rect.height-3,targetY(point.midi)/100*rect.height));if(!drawing){ctx.moveTo(x,y);drawing=true;}else ctx.lineTo(x,y);});ctx.stroke();
}
function finishCapture(){
  if(phase!=='recording')return;
  cancelAudio();result=scorePerformance(samples,notes,{...DIFFICULTIES[config.difficulty],octaveFree:config.octaveFree});
  if(!result.valid){phase='ready';error='声を十分に拾えませんでした。マイクに近づき、母音を伸ばしてみてください。順番と得点は変わりません。';render();return;}
  phase='result';window.scrollTo(0,0);
  if(config.mode==='practice'){practiceCount++;saveHistory({mode:'practice',settings:practiceSettings(),score:result.score,detail:prompt.text,label:`${DIFFICULTIES[config.difficulty].label} · ${config.octaveFree?'オクターブ違いOK':'高さもぴったり'} · ${config.reference?'お手本あり':'お手本なし'}`});}
  else session.submit(result.score);
  saveCheckpoint();render();
}
function nextTurn(){
  if(phase!=='result')return;
  if(config.mode==='practice'){newQuestion();render();window.scrollTo(0,0);return;}
  const next=session.advance();
  if(next.done){phase='finished';const ranks=ranking(session.players,config.mode),best=ranks[0];saveHistory({mode:config.mode,score:config.mode==='ranking'?Number(average(best.scores).toFixed(1)):Math.max(...best.scores),detail:config.mode==='knockout'?`${session.clearCount}/${session.players.length}人クリア`:`${best.name} · ${session.players.length}人対戦`,label:`${session.round}ラウンド · ${DIFFICULTIES[config.difficulty].label}`});}
  else if(next.newRound)newQuestion();
  else{result=null;trace=[];samples=[];error='';}
  if(next.done)clearCheckpoint();else{phase='handoff';saveCheckpoint();}
  render();window.scrollTo({top:0,behavior:'instant'});
}
function toast(message){const el=document.querySelector('#toast');clearTimeout(toastTimer);el.textContent=message;el.classList.add('show');toastTimer=setTimeout(()=>el.classList.remove('show'),4000);}
function openModal(kind,body,title){
  lastFocus=document.activeElement;modalSequence++;app.inert=true;modalKind=kind;overlay.innerHTML=`<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-header"><h2 id="dialog-title">${title}</h2><button class="icon-button" data-action="close-modal" aria-label="閉じる">${icon('close')}</button></div>${body}</section></div>`;
  document.body.style.overflow='hidden';overlay.querySelector('button')?.focus();
}
function closeModal(){modalSequence++;app.inert=false;if(modalKind==='mic'){audio.closeMic();setMicStatus(false);}modalKind=null;overlay.innerHTML='';document.body.style.overflow='';lastFocus?.focus();}
function help(){if(busy())interruptAttempt('音声を止めました。あそびかたを閉じて、もう一度挑戦できます。');openModal('help',`<div class="help-step"><span class="help-number">01</span><div><h3>遊び方とメンバーを決める</h3><p>1台の端末を順番に回します。ランキングは全ラウンドの平均点を競い、勝ち抜けは目標点に到達した順にクリアです。</p></div></div><div class="help-step"><span class="help-number">02</span><div><h3>お手本の音程を聴く</h3><p>文章は4つの区間に分かれています。音の高さと長さを聴いて、言い方をイメージしましょう。各区間で表示された音をキープします。</p></div></div><div class="help-step"><span class="help-number">03</span><div><h3>マイクをオンにして、声で挑戦</h3><p>「声で挑戦」ボタンを押すと、3秒のカウント後にスタート。紫の表示に合わせて読み上げ、母音を少し伸ばすと音程が伝わりやすくなります。</p></div></div><div class="help-detail"><b>採点について</b><br>音程の近さと、各区間で検出できた声の長さを合わせて100点満点で採点します。無音の区間は0点です。声がほとんど検出できない場合は、得点をつけずやり直せます。文章の正しさ・滑舌・発音の明瞭さは判定しません。<br><br><b>声域が違っても遊べる</b><br>「1オクターブ違いもOK」は最初からON。正確な高さに挑む場合はOFFに。「お手本」をOFFにすれば音名だけで挑戦できます。絶対音感の有無を診断する検査ではありません。<br><br><b>うまく採点されないとき</b><br>周囲の音楽や会話を小さくし、挑戦中は1人ずつ声を出してください。マイクに10〜20cmほど近づくのが目安です。${nativeApp?'iPhoneの「設定」で、ぴたボイスのマイクを許可してください。':'マイクを許可してください。内蔵ブラウザで使えない場合はSafariで開き直してください。'}<br><br><b>記録とプライバシー</b><br>音声は端末内で解析し、保存・送信しません。名前・設定・得点履歴・中断中の対戦（音程グラフを含む）は、この端末内に保存します。アプリやサイトのデータを消すと記録も消えます。</div><div class="modal-actions"><button class="primary" data-action="close-modal">わかった！${icon('check')}</button></div>`,'ぴたボイスのあそびかた');}
function micModal(){if(busy())return;openModal('mic',`<p>「マイクをテスト」を押してマイクを許可し、「あー」と声を出してください。音名とメーターが動けば準備OKです。声は保存・送信しません。</p><div class="mic-test"><div class="tiny muted">MICROPHONE CHECK</div><div class="live-value" id="test-note">—</div><div class="volume-bars" id="test-volume"><i></i><i></i><i></i><i></i><i></i></div><p id="test-help" role="status">まだマイクはオフです</p></div><div id="mic-error"></div><div class="modal-actions"><button class="secondary" data-action="close-modal">閉じる</button><button class="primary" data-action="test-mic">${icon('mic')}マイクをテスト</button></div>`,'声が届くか、確認しよう');}
async function testMic(button){
  const dialogId=modalSequence;
  document.querySelector('#mic-error').replaceChildren();button.disabled=true;button.textContent='接続しています…';
  try{
    await audio.openMic();if(modalKind!=='mic'||dialogId!==modalSequence)return;setMicStatus(true);button.textContent='マイク接続中';
    audio.monitor(data=>{if(modalKind!=='mic')return;if(data.interrupted){audio.closeMic();setMicStatus(false);document.querySelector('#test-help').textContent='マイクの接続が中断されました。もう一度お試しください。';button.disabled=false;button.textContent='もう一度試す';return;}volumeDisplay(data.rms,'test-volume');document.querySelector('#test-note').textContent=data.hz?`${noteName(midiFromHz(data.hz))} · ${Math.round(data.hz)} Hz`:'—';document.querySelector('#test-help').textContent=data.hz?'声が届いています！ このまま遊べます。':data.rms<.009?'「あー」と声を出してみよう':'母音を伸ばして音を安定させてみよう';});
  }catch(e){if(modalKind==='mic'&&dialogId===modalSequence){audio.closeMic();document.querySelector('#mic-error').innerHTML=`<div class="error-box" role="alert">${escape(e.message)}${settingsShortcut(e.message)}</div>`;button.disabled=false;button.innerHTML=icon('mic')+'もう一度試す';}}
}
function navigate(target){
  if(view==='game'&&phase!=='finished'){
    if(busy())interruptAttempt('音声を止めました。得点は変わりません。');
    openModal('exit',`<p>${config.mode==='practice'?'保存済みの練習記録は残ります。':'得点・順番・お題をこの端末に残します。ホームの「続きから」で再開できます。'}</p><div class="modal-actions"><button class="secondary" data-action="close-modal">続ける</button><button class="primary" data-action="confirm-nav" data-target="${target}">${config.mode==='practice'?'終了して移動':'一時保存して移動'}</button></div>`,config.mode==='practice'?'練習を終了しますか？':'対戦を一時中断しますか？');return;
  }
  go(target);
}
function go(target){cancelAudio();phase='ready';if(target==='practice'){config.mode='practice';view='home';}else if(target==='history')view='history';else{if(config.mode==='practice')config.mode='ranking';view='home';}render();window.scrollTo({top:0,behavior:'instant'});}
async function copyResults(share=false){
  const text=`ぴたボイス｜${modeLabel(config.mode)}\n${ranking(session.players,config.mode).map(p=>config.mode==='knockout'?`${p.clearedAt!=null?p.clearedAt+'番抜け':'未クリア'} ${p.name}：最高${Math.max(...p.scores)}点`:`${p.rank}位 ${p.name}：${average(p.scores).toFixed(1)}点`).join('\n')}\n#ぴたボイス`;
  if(share){
    try{
      if(nativeApp){await deviceCommand('share',{text});return;}
      if(navigator.share){await navigator.share({text});return;}
    }catch(e){if(e.name==='AbortError')return;}
  }
  try{
    if(nativeApp)await deviceCommand('copy',{text});
    else await navigator.clipboard.writeText(text);toast('結果をコピーしました。');}catch{openModal('copy',`<p>下の結果を長押ししてコピーしてください。</p><textarea readonly style="width:100%;height:210px;margin-top:15px;border:1px solid #ded8eb;border-radius:10px;padding:15px;font:inherit">${escape(text)}</textarea>`,'ゲームの結果');}
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button||button.disabled)return;
  if(button.dataset.mode){config.mode=button.dataset.mode;saveConfig();render();return;}
  if(button.dataset.count){config.count=Math.max(2,Math.min(12,config.count+Number(button.dataset.count)));saveConfig();render();return;}
  if(button.dataset.setting){const key=button.dataset.setting;config[key]=['rounds','threshold'].includes(key)?Number(button.dataset.value):button.dataset.value;saveConfig();render();return;}
  const action=button.dataset.action;
  if(nativeApp&&['start','ready','next','retry','resume'].includes(action))deviceCommand('tap').catch(()=>{});
  if(action==='home'||action==='practice'||action==='history')navigate(action);
  else if(action==='start'){if(pendingGame&&view==='home'&&config.mode!=='practice')openModal('new-game','<p>中断中の対戦を、新しい対戦に置き換えます。これまでの対戦を続ける場合は「続きから」を選んでください。</p><div class="modal-actions"><button class="secondary" data-action="resume">続きから</button><button class="primary" data-action="start-fresh">新しくはじめる</button></div>','新しい対戦をはじめますか？');else startGame();}
  else if(action==='start-fresh'){closeModal();clearCheckpoint();startGame();}
  else if(action==='resume'){closeModal();resumeGame();}
  else if(action==='ready'){phase='ready';saveCheckpoint();render();window.scrollTo({top:0,behavior:'instant'});}
  else if(action==='names'){
    namesOpen=!namesOpen;render();
    if(namesOpen)app.querySelector('.member-row')?.scrollIntoView({block:'center'});
  }
  else if(action==='rules'){
    rulesOpen=!rulesOpen;render();
    if(rulesOpen)app.querySelector('.option-summary')?.scrollIntoView({block:'start'});
    else app.querySelector('.quick-options')?.scrollIntoView({block:'nearest'});
  }
  else if(action==='install')installHelp();
  else if(action==='copy-link'){
    const address=new URL('./',location.href).href;
    navigator.clipboard?.writeText(address).then(()=>toast('URLをコピーしました。Safariに貼り付けて開いてください。')).catch(()=>promptLink(address))??promptLink(address);
  }
  else if(action==='share-results')copyResults(true);
  else if(action==='open-settings'&&nativeApp)deviceCommand('settings').catch(()=>toast('iPhoneの設定からマイクを許可してください。'));
  else if(action==='help')help();
  else if(action==='mic')micModal();
  else if(action==='test-mic')testMic(button);
  else if(action==='close-modal')closeModal();
  else if(action==='reference')playReference();
  else if(action==='record')record();
  else if(action==='cancel-recording'){cancelAudio();trace=[];samples=[];phase='ready';error='';render();}
  else if(action==='next')nextTurn();
  else if(action==='retry'){window.scrollTo(0,0);result=null;trace=[];samples=[];error='';phase='ready';render();}
  else if(action==='exit')navigate(config.mode==='practice'?'practice':'home');
  else if(action==='confirm-nav'){const target=button.dataset.target;saveCheckpoint();closeModal();go(target);}
  else if(action==='copy-results')copyResults();
  else if(action==='clear-history')openModal('clear',`<p>この端末に保存した${history.length}件の記録を消します。設定と参加者の名前は残ります。</p><div class="modal-actions"><button class="secondary" data-action="close-modal">キャンセル</button><button class="primary" data-action="confirm-clear">記録を消す</button></div>`,'あそんだ記録を消しますか？');
  else if(action==='confirm-clear'){history=[];write('pitavoice-history-v1',history);closeModal();render();toast('記録を消しました。');}
});
document.addEventListener('input',e=>{if(e.target.dataset.name!=null){config.names[Number(e.target.dataset.name)]=e.target.value;saveConfig();}});
document.addEventListener('change',e=>{const key=e.target.dataset.config;if(key){config[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;saveConfig();}});
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('advanced'))advancedOpen=e.target.open;},true);
document.addEventListener('keydown',e=>{
  if(e.target.dataset?.name!=null&&e.key==='Enter'&&!e.isComposing){
    e.preventDefault();const next=app.querySelector(`[data-name="${Number(e.target.dataset.name)+1}"]`);
    if(next){next.focus();next.select();}else e.target.blur();return;
  }
  if(!modalKind)return;
  if(e.key==='Escape'){closeModal();return;}
  if(e.key==='Tab'){const nodes=[...overlay.querySelectorAll('button:not(:disabled),a,input,select,textarea,[tabindex="0"]')];const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
});
function pauseForInterruption(){
  const interrupted=busy();
  cancelAudio();
  audio.release?.();
  if(modalKind==='mic')closeModal();
  if(view==='game'&&interrupted){
    trace=[];samples=[];phase='ready';error='音声が中断されました。得点と順番は変わりません。もう一度挑戦できます。';render();
  }
  saveCheckpoint();
}
function promptLink(address){
  openModal('link',`<p>下のURLを長押ししてコピーし、Safariで開いてください。</p><input class="link-input" readonly aria-label="URL" value="${escape(address)}">`,'Safariで開く');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseForInterruption();});
window.addEventListener('pagehide',pauseForInterruption);
window.addEventListener('pita-interruption',pauseForInterruption);
window.addEventListener('pageshow',e=>{if(e.persisted&&view==='home'){pendingGame=restoreCheckpoint(read(CHECKPOINT_KEY,null));render();}});
enableConnectionScreen();
window.addEventListener('resize',()=>{if(view==='game')drawTrace();});
render();

function practiceSettings(){return [config.difficulty,config.melody,config.range,config.octaveFree,config.reference].join('|');}
function resumeBanner(){
  if(!pendingGame)return '';
  const g=pendingGame.session;
  return `<section class="resume-banner" aria-label="中断中の対戦"><span class="resume-icon">${icon('repeat')}</span><div><b>中断中の対戦</b><p>${escape(modeLabel(pendingGame.config.mode))} · ${g.players.length}人 · ラウンド ${g.round} / ${pendingGame.config.rounds}</p></div><button class="small-button" data-action="resume">続きから</button></section>`;
}
function saveCheckpoint(){
  if(view!=='game'||!session||config.mode==='practice'||phase==='finished')return;
  const payload=makeCheckpoint({session,config,prompt,notes,result,used:usedPrompts,trace});
  pendingGame=restoreCheckpoint(payload);
  if(!write(CHECKPOINT_KEY,payload)&&!checkpointWarningShown){checkpointWarningShown=true;toast('この端末では一時保存できません。対戦中はページを閉じずに遊んでください。');}
}
function clearCheckpoint(){pendingGame=null;write(CHECKPOINT_KEY,null);}
function resumeGame(){
  if(!pendingGame){toast('再開できる対戦がありません。');return;}
  cancelAudio();const saved=pendingGame;Object.assign(config,saved.config);saveConfig();
  session=saved.session;prompt=saved.prompt;notes=saved.notes;result=saved.result;usedPrompts=saved.used;trace=saved.trace;samples=[];error='';
  deck=new PromptDeck(config.theme);deck.pool=deck.pool.filter(id=>!usedPrompts.includes(id));
  view='game';phase=session.accepted?'result':'handoff';render();window.scrollTo({top:0,behavior:'instant'});
}
function handoffView(){
  const p=session.current;
  return `<div class="handoff"><div class="handoff-eyebrow">PASS THE MIC</div><div class="handoff-avatar">${avatar(p.id)}</div><h1>${escape(p.name)}<small>にスマホを渡そう</small></h1><p>${config.mode==='knockout'?`${config.threshold}点以上で勝ち抜け。次のクリアを目指そう！`:`ラウンド ${session.round}。同じお題で勝負！`}</p><div class="handoff-rule">${icon('mic')}挑戦中は、まわりの人は静かに。</div><button class="primary" data-action="ready">準備OK、お題を見る</button><div class="handoff-note">まだマイクはオンになりません</div></div>`;
}
function resultGraph(){
  if(!trace.length)return '';
  return `<details class="pitch-review" open><summary>${icon('wave')} 音程をふり返る${icon('chevron')}</summary><div class="pitch-stage"><div class="pitch-chart" id="pitch-chart"><div class="pitch-axis"><span>高い</span><span>音程</span><span>低い</span></div><div class="pitch-targets">${notes.map(n=>`<div class="target-column"><div class="target-note" style="top:calc(${targetY(n)}% - 14px)">${noteName(n)}</div></div>`).join('')}</div><canvas class="trace-canvas" id="trace-canvas" aria-label="今回の声とお手本の音程の比較グラフ"></canvas></div><div class="word-chunks">${prompt.parts.map(p=>`<div class="word-chunk">${escape(p)}</div>`).join('')}</div><div class="chart-legend"><span><i class="legend-line"></i>お手本の音程</span><span><i class="legend-line green"></i>今回のあなたの声</span></div></div></details>`;
}
function updateProgress(label,elapsed,total){
  const state=document.querySelector('#take-state'),time=document.querySelector('#take-time');
  if(state)state.textContent=`${label} · ${Math.max(1,Math.min(4,Math.floor(Math.max(0,elapsed)/(total/4))+1))} / 4`;
  if(time)time.textContent=`あと ${Math.max(0,total-elapsed).toFixed(1)} 秒`;
}
function interruptAttempt(message){cancelAudio();samples=[];trace=[];phase='ready';error=message;saveCheckpoint();render();}

function memberStepper(){return `<div class="stepper"><button data-count="-1" aria-label="人数を減らす" ${config.count<=2?'disabled':''}>−</button><strong>${config.count}<small>人</small></strong><button data-count="1" aria-label="人数を増やす" ${config.count>=12?'disabled':''}>＋</button></div>`;}
function memberNames(){return `<div class="players-input">${config.names.slice(0,config.count).map((name,i)=>`<label class="name-entry">${avatar(i)}<input data-name="${i}" aria-label="プレイヤー${i+1}の名前" maxlength="14" enterkeyhint="${i+1===config.count?'done':'next'}" autocomplete="off" value="${escape(name)}" placeholder="プレイヤー${i+1}"></label>`).join('')}</div>`;}
function basicRules(){return `${config.mode!=='practice'?`<div class="settings-row"><label>${config.mode==='knockout'?'最大ラウンド数':'ラウンド数'}</label>${segmented('rounds',[[1,'1回'],[3,'3回'],[5,'5回']])}</div>`:''}<div class="settings-row"><label>むずかしさ</label>${segmented('difficulty',[['easy','やさしい'],['normal','ふつう'],['hard','むずかしい']])}</div>${config.mode==='knockout'?`<div class="settings-row"><label>クリアする得点</label>${segmented('threshold',[[70,'70点'],[80,'80点'],[90,'90点']])}</div>`:`<div class="settings-row"><label>お題の音程</label>${segmented('melody',[['flat','同じ音'],['melody','メロディー']])}</div>`}`;}
function moreRules(){return `<div class="advanced-content"><label class="field">お題のテーマ<select data-config="theme">${options([['all','すべてのお題（6,000種類）'],...THEMES.map(t=>[t.id,`${t.label}（1,500種類）`])],'theme')}</select><small>文章の組み合わせで出題。同じゲーム中は重複しません。</small></label><label class="field">お手本の声域<select data-config="range">${options([['low','低め（C3〜G3）'],['mid','中くらい（G3〜D4）'],['high','高め（C4〜G4）']],'range')}</select><small>出しやすい高さを選んでください。</small></label>${config.mode!=='practice'?`<label class="field">挑戦する順番<select data-config="order">${options([['high','2周目から得点の高い順'],['low','2周目から得点の低い順'],['shuffle','毎ラウンド、ランダム'],['fixed','登録した順番で固定']],'order')}</select><small>得点順は、それまでの平均点で決まります。</small></label>`:''}${config.mode==='knockout'?`<label class="field">お題の音程<select data-config="melody">${options([['flat','4つとも同じ音'],['melody','4つの音でメロディー']],'melody')}</select></label>`:''}<label class="check-field"><input type="checkbox" data-config="octaveFree" ${config.octaveFree?'checked':''}><span>1オクターブ違いもOK<br><small>声域が違う人同士でも遊びやすくなります。</small></span></label><label class="check-field"><input type="checkbox" data-config="reference" ${config.reference?'checked':''}><span>お手本の音を聴けるようにする<br><small>OFFにすると、音名だけで音程に挑戦。</small></span></label></div>`;}

function phoneHome(){
  const solo=config.mode==='practice',ko=config.mode==='knockout';
  const summary=[...(!solo?[(ko?'最大':'')+config.rounds+'回']:[]),DIFFICULTIES[config.difficulty].label,ko?config.threshold+'点でクリア':config.melody==='flat'?'同じ音':'メロディー'].join('・');
  const explain={ranking:'同じお題で平均点を競う',knockout:`${config.threshold}点以上で順番に勝ち抜け`,practice:'自分のペースで何度でも挑戦'};
  return `<div class="phone-home"><a class="studio-return" href="../#music-games">猫ソングスタジオへ戻る</a>${earLink()}
  ${resumeBanner()}
  <section class="phone-hero">
    <div><h1>そのひと言、<br><em>音程ぴったり？</em></h1><p>お手本の音に合わせて<br>お題を読んでみよう。</p></div>
    <svg viewBox="0 0 164 154" class="phone-mic" aria-hidden="true">
      <circle cx="84" cy="79" r="63" fill="#dcd2ff"/><circle cx="84" cy="79" r="53" fill="none" stroke="#bcaaf3" stroke-dasharray="3 4"/>
      <path d="M134 10q3 15 16 17-13 1-16 17-4-15-17-17 13-2 17-17" fill="#7653e1"/>
      <path d="M25 24v18M16 33h18m99 81v13m-7-6h14" stroke="#8460ed" stroke-width="4" stroke-linecap="round"/>
      <g transform="rotate(-19 80 79)">
        <path d="M50 66v8a31 31 0 0 0 62 0v-8M81 105v22m-18 0h36" stroke="#4523a6" stroke-width="9" stroke-linecap="round" fill="none"/>
        <rect x="60" y="21" width="42" height="72" rx="21" fill="#4c28b8"/>
        <rect x="60" y="17" width="42" height="70" rx="21" fill="#7c57ee"/>
        <path d="M66 38c1-9 5-13 13-15" stroke="#b7a4fc" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M77 35h15M75 45h18M75 55h18M77 65h15" stroke="#4523a6" stroke-width="4" stroke-linecap="round"/>
      </g>
      <g transform="rotate(10 129 76)"><rect x="108" y="56" width="43" height="37" rx="12" fill="#e3f58a" stroke="#c5da65"/>
      <path d="M118 72v5m6-10v14m6-11v8m6-13v18m6-11v4" stroke="#53369c" stroke-width="3" stroke-linecap="round"/></g>
      <path d="M35 109v-16l12-4v5l-9 3v13a6 5 0 1 1-3-1" fill="#8964f2"/>
    </svg>
  </section>
  <div class="phone-heading"><h2>遊び方を選ぶ</h2><span>1〜12人・お題6,000種類</span></div>
  <div class="mode-list" role="group" aria-label="ゲームモード">${modes.map(m=>`<button class="choice ${config.mode===m.id?'is-selected':''}" data-mode="${m.id}" aria-pressed="${config.mode===m.id}">
    <span class="mode-icon">${icon(m.icon)}</span><span class="choice-text"><b>${m.label}</b><span>${explain[m.id]}</span></span>
    <span class="mode-check">${icon('check')}</span></button>`).join('')}</div>
  <section class="quick-options" aria-label="ゲーム設定">
    ${solo?'':`<div class="member-row"><button data-action="names" aria-expanded="${namesOpen}" aria-controls="name-fields">${icon('users')}参加者<span>${namesOpen?'閉じる':'名前を編集'}</span></button>
      ${memberStepper()}</div>
    <div id="name-fields" class="${namesOpen?'':'hidden'}">${memberNames()}</div>`}
    <button class="option-summary" data-action="rules" aria-expanded="${rulesOpen}" aria-controls="rule-fields">${icon('settings')}ルール<span>${summary}</span>${icon('chevron')}</button>
    <div id="rule-fields" class="rule-fields ${rulesOpen?'':'hidden'}">
      ${basicRules()}${moreRules()}
      <button class="secondary" data-action="rules">設定を閉じる</button>
    </div></section>
    <div class="quick-links">${installControl()}<button data-action="help">${icon('help')}あそびかた</button></div>
    <div class="phone-dock"><div><button class="records-button" data-action="history">${icon('chart')}記録</button>
      <button class="primary" data-action="start">${icon('play')}${solo?'ひとりで練習をはじめる':config.count+'人でスタート'}</button></div></div>
  </div>`;
}

function installHelp(){
  openModal('install',`<div class="install-intro"><img src="./apple-touch-icon.png" width="58" height="58" alt=""><div><b>ぴたボイス</b><p>アイコンからゲームを起動できます。</p></div></div>
  <ol class="install-steps"><li>iPhoneの<b>Safari</b>でこのページを開き、ゲーム画面を表示します。</li>
  <li>ページメニューの<b>「共有」</b>${icon('share')}をタップし、<b>「ホーム画面に追加」</b>${icon('install')}を選びます。</li>
  <li><b>「ウェブアプリとして開く」</b>が表示されたらオンにし、<b>「追加」</b>をタップします。</li></ol>
  <p>追加後はアイコンから開き、「マイクを確認」で声を試してください。起動時は通信が必要です。Safariとホーム画面では、記録が別々になる場合があります。</p>
  <div class="modal-actions"><button class="secondary" data-action="copy-link">${icon('copy')}URLをコピー</button><button class="primary" data-action="close-modal">閉じる</button></div>`,'iPhoneに追加する');
}

function settingsShortcut(message){
  return nativeApp&&message?.includes('設定')?'<button class="small-button" data-action="open-settings">設定を開く</button>':'';
}

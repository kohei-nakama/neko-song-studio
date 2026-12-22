import {VoiceAudio} from './audio.js';
import {EarGame,LABELS} from './ear-core.js';
const root=document.querySelector('#quiz'),audio=new VoiceAudio();
let game=null,playing=false,error='',ticket=0,showResult=false,answer=null,chromatic=false,range=60;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
 root.innerHTML=`<header><a href="./">ぴたボイス</a><a class="studio-link" href="../#music-games">猫ソングスタジオ</a></header>${!game?setup():showResult?results():question()}${error?`<p role="alert" class="error">${escape(error)}</p>`:''}`;
}
function setup(){return `<section class="intro"><img src="./apple-touch-icon.png" alt="" width="64" height="64"><p class="eyebrow">耳で聴くチャレンジ</p><h1>この音、<em>なに？</em></h1><p>鳴った音を聴いて、音名を選ぼう。<br>マイクを使わず、耳だけで挑戦。</p></section><section class="panel"><h2>出題する音</h2><div class="choices"><button data-action="natural" aria-pressed="${!chromatic}">ドレミの7音</button><button data-action="chromatic" aria-pressed="${chromatic}">♯も含む12音</button></div><label>音の高さ<select id="range"><option value="48" ${range===48?'selected':''}>低め（C3〜B3）</option><option value="60" ${range===60?'selected':''}>中くらい（C4〜B4）</option><option value="72" ${range===72?'selected':''}>高め（C5〜B5）</option></select></label><p class="hint">10問・1問1点。正解後は音名を見ながら聴き直せます。</p></section><button class="primary wide" data-action="start">音あてをはじめる</button><p class="foot">音量を上げて遊んでください。音感練習用のゲームで、絶対音感の有無を診断する検査ではありません。</p>`;}
function question(){return `<div class="progress"><span>第${Math.min(game.answers.length+(game.answered?0:1),10)}問 / 10問</span><b>${game.score}点</b></div><div class="track"><i style="width:${game.answers.length*10}%"></i></div><section class="listen"><p class="eyebrow">${answer?'答え合わせ':'音名はまだ、ひみつ'}</p><h1>${answer?LABELS[answer.note]:'？'}</h1><p role="status">${answer?(answer.correct?'正解！ いい耳してる。':`惜しい！ 選んだのは「${LABELS[answer.chosen]}」`):playing?'音を再生しています…':game.heard?'何度聴いてもOK。音名を選ぼう。':'まずは音を聴いてみよう。'}</p><button class="primary" data-action="play" ${playing?'disabled':''}>${playing?'再生中…':game.heard?'もう一度聴く':'音を聴く'}</button></section><div class="notes" aria-label="音名の選択肢">${game.pool.map(n=>`<button data-note="${n}" ${!game.heard||game.answered||playing?'disabled':''} class="${answer?(n===answer.note?'correct':n===answer.chosen?'wrong':''):''}">${LABELS[n]}</button>`).join('')}</div>${answer?`<button class="primary wide" data-action="next">${game.done?'結果を見る':'次の問題へ'}</button>`:'<p class="hint center">音を聴いてから、答えをタップ。</p>'}<button class="quiet" data-action="leave">設定に戻る</button>`;}
function results(){return `<section class="intro"><p class="eyebrow">今回の音あて</p><h1 class="score">${game.score}<small> / 10点</small></h1><p>${game.score>=8?'音の違い、つかめてる！':'答えの音を聴いて、少しずつ覚えよう。'}</p></section><section class="panel review"><h2>10問をふり返る</h2>${game.answers.map((a,i)=>`<div><span>${i+1}問</span><b class="${a.correct?'yes':'no'}">${a.correct?'正解':'不正解'}</b><span>正解 ${LABELS[a.note]}${!a.correct?`<small>選択 ${LABELS[a.chosen]}</small>`:''}</span><button data-review="${i}" ${playing?'disabled':''} aria-label="第${i+1}問の正解の音を聴く">聴く</button></div>`).join('')}</section><button class="primary wide" data-action="again">同じ設定でもう一度</button><button class="quiet" data-action="leave">設定に戻る</button><a class="return listen-studio" href="https://youtube.com/@nekosongstudio" target="_blank" rel="noopener">猫ソングをYouTubeで聴く</a><a class="return" href="./">文章を声で読むゲームへ</a><a class="return" href="../#music-games">猫ソングスタジオへ戻る</a>`;}
async function sound(midi,onFinish){
 const own=++ticket;playing=true;error='';render();
 try{
  const playback=await audio.melody([midi],.9);if(own!==ticket||!playback)return;
  const step=()=>{if(own!==ticket)return;if(audio.context.state!=='running'){stop();error='再生が中断されました。もう一度「聴く」を押してください。';render();return;}if(audio.context.currentTime<playback.start+.9){requestAnimationFrame(step);return;}audio.stop();playing=false;onFinish?.();render();};step();
 }catch(e){if(own!==ticket)return;audio.stop();playing=false;error=e.message;render();}
}
function stop(){ticket++;audio.stop();playing=false;}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.note!=null){const r=game?.answer(Number(b.dataset.note));if(r){answer=r;render();}return;}
 if(b.dataset.review!=null){sound(range+game.answers[Number(b.dataset.review)].note);return;}
 const a=b.dataset.action;
 if(a==='natural'||a==='chromatic'){chromatic=a==='chromatic';render();}
 if(a==='start'||a==='again'){stop();game=new EarGame({chromatic});showResult=false;answer=null;error='';render();window.scrollTo(0,0);}
 if(a==='play')sound(range+game.note,()=>{game.heard=true;});
 if(a==='next'){stop();answer=null;if(game.done)showResult=true;else game.next();render();window.scrollTo(0,0);}
 if(a==='leave'){if(game&&!showResult&&!confirm('今回の音あてを終了しますか？'))return;stop();game=null;error='';render();window.scrollTo(0,0);}
});
root.addEventListener('change',e=>{if(e.target.id==='range')range=Number(e.target.value);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();error='音の再生を止めました。戻ったら、もう一度聴けます。';render();}});
window.addEventListener('pagehide',stop);
render();

// 4 themes × 10 subjects × 10 scenes × 15 predicates = 6,000 distinct prompts.
// Each prompt has exactly four timed chunks. No network or generation service is needed.
export const THEMES=[
  {id:'daily',label:'日常あるある',icon:'sun',subjects:['わたしは','となりの人は','うちの家族は','店長は','先輩は','友だちは','あの子は','うちの社長は','おばあちゃんは','おじいちゃんは'],scenes:['朝から','帰り道に','月曜日に','お昼休みに','寝る前に','休日に','玄関先で','駅の前で','雨の日に','目が覚めて'],phrases:[['なぜか','深呼吸する'],['こっそり','鼻歌をうたう'],['おもむろに','踊りだす'],['まじめな顔で','空を見上げる'],['何度も','時計を見る'],['うれしそうに','手を振っている'],['ゆっくりと','背伸びをする'],['小さな声で','ありがとうと言う'],['心の中で','ガッツポーズ'],['突然','くしゃみをする'],['少しだけ','考えこんでいる'],['ごきげんで','スキップする'],['おなかいっぱいで','動けなくなる'],['きらきらした目で','夢を語る'],['とびきりの笑顔で','ピースをする']]},
  {id:'funny',label:'ちょっとヘン',icon:'sparkles',subjects:['宇宙人が','忍者が','ペンギンが','王様が','ロボットが','魔法使いが','サンタさんが','透明人間が','ドラゴンが','しゃべる大根が'],scenes:['コンビニで','月の上で','満員電車で','お城の前で','会議の途中で','温泉の中で','雲の上で','公園のすみで','舞台の上で','秘密基地で'],phrases:[['真顔で','ラジオ体操'],['なぜか','アンコール待ち'],['こっそり','変顔の練習'],['全力で','自分をほめる'],['急に','自己紹介する'],['小声で','世界を救う'],['ゆっくり','ムーンウォーク'],['得意げに','九九を唱える'],['にこにこと','拍手を求める'],['照れながら','投げキッス'],['うっかり','名前を忘れる'],['大声で','休憩を宣言'],['まばたきせずに','にらめっこ'],['両手を広げて','風を感じる'],['片足立ちで','未来を語る']]},
  {id:'cat',label:'ねこ日和',icon:'cat',subjects:['うちの猫は','三毛猫は','白い猫は','黒い猫は','茶トラの猫は','ちいさな猫は','ふわふわ猫は','近所の猫は','おしゃれな猫は','気まぐれ猫は'],scenes:['窓のそばで','日だまりで','ソファの上で','箱の中で','玄関先で','カーテンの陰で','庭のすみで','クッションの上で','机の下で','毛布の上で'],phrases:[['のんびり','あくびをひとつ'],['こっそり','しっぽをふる'],['ごきげんで','ごろごろうたう'],['まんまるになって','夢を見ている'],['得意げに','ポーズをとる'],['眠そうな顔で','こちらを見る'],['気持ちよさそうに','のびをする'],['きょとんとして','首をかしげる'],['堂々と','場所をひとりじめ'],['小さな声で','おしゃべりする'],['一生懸命','毛づくろいする'],['なぜか','片耳だけ動かす'],['ちょこんと','おすわりする'],['うとうとしながら','夕日を待ってる'],['目を細めて','ありがとうと言う']]},
  {id:'party',label:'みんなでわいわい',icon:'party',subjects:['幹事さんは','主役の人は','わたしたちは','初参加の人は','となりの席の人は','久しぶりの友は','司会の人は','いつもの仲間は','聞き上手な人は','一番乗りの人は'],scenes:['乾杯のあとで','集合写真で','自己紹介で','お祝いの席で','おやつの時間に','ゲームの途中で','帰りぎわに','サプライズのあとで','待ち合わせで','じゃんけんのあとで'],phrases:[['笑いながら','拍手をする'],['得意げに','ポーズをきめる'],['小さな声で','もう一回と言う'],['全力で','みんなをほめる'],['満面の笑みで','ピースをする'],['うれしそうに','手を振っている'],['真剣な顔で','おかわりを頼む'],['声をそろえて','おめでとうと言う'],['ゆっくりと','思い出を語る'],['ノリノリで','リズムを刻む'],['少し照れて','ありがとうと言う'],['自信たっぷりに','挑戦を宣言'],['大きくうなずき','話を聞いている'],['自然と','鼻歌をうたう'],['もう一度','笑顔で乾杯']]}
];
export const PROMPT_COUNT=THEMES.reduce((n,t)=>n+t.subjects.length*t.scenes.length*t.phrases.length,0);
export function promptAt(index){
  const i=((index%PROMPT_COUNT)+PROMPT_COUNT)%PROMPT_COUNT;
  const theme=THEMES[Math.floor(i/1500)];const local=i%1500;
  const subject=Math.floor(local/150),scene=Math.floor(local/15)%10,phrase=local%15;
  const parts=[theme.subjects[subject],theme.scenes[scene],...theme.phrases[phrase]];
  return {id:i,theme:theme.id,label:theme.label,parts,text:parts.join('')};
}
export class PromptDeck{
  constructor(theme='all',random=Math.random){this.theme=theme;this.random=random;this.pool=[];this.reset();}
  reset(){
    const themeIndex=THEMES.findIndex(t=>t.id===this.theme);
    this.pool=Array.from({length:themeIndex<0?PROMPT_COUNT:1500},(_,i)=>i+(themeIndex<0?0:themeIndex*1500));
    for(let i=this.pool.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.pool[i],this.pool[j]]=[this.pool[j],this.pool[i]];}
  }
  next(){if(!this.pool.length)this.reset();return promptAt(this.pool.pop());}
}

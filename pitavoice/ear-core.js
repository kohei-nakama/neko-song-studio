export const NATURAL=[0,2,4,5,7,9,11];
export const LABELS=['ド','ド♯','レ','レ♯','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ'];
export class EarGame{
 constructor({chromatic=false,total=10}={},random=Math.random){this.pool=chromatic?Array.from({length:12},(_,i)=>i):NATURAL;this.total=total;this.random=random;this.answers=[];this.heard=false;this.answered=false;this.next();}
 next(){if(this.answers.length>=this.total)return false;this.note=this.pool[Math.floor(this.random()*this.pool.length)];this.heard=false;this.answered=false;return true;}
 answer(note){if(!this.heard||this.answered||!this.pool.includes(note)||this.answers.length>=this.total)return null;this.answered=true;const result={note:this.note,chosen:note,correct:note===this.note};this.answers.push(result);return result;}
 get score(){return this.answers.filter(a=>a.correct).length;}
 get done(){return this.answers.length>=this.total;}
}

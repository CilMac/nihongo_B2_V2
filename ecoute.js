// Règle commune à toute l'appli : un mot ou une phrase écrits en kana s'écoutent d'un clic, même au milieu d'une explication.
// Restent à part les textes qui servent déjà de bouton, de lien ou de titre à déplier : là, le clic garde son effet.
'use strict';
import {spoken} from './texte.js?v=56028099';
const KANA=/[\u3041-\u3096\u30a1-\u30fa]/,HAN=/\p{Script=Han}/u,JA='[\\u3005\\u3041-\\u3096\\u30a1-\\u30fa\\u30fc\\p{Script=Han}]';
const RUN=new RegExp(`${JA}(?:[^\\S\\n]?${JA})*[。？！]?`,'gu');
// Les passages en japonais d'un texte, s'ils contiennent au moins un kana, avec le rōmaji donné juste après entre parenthèses.
export const runs=text=>[...text.matchAll(RUN)].filter(m=>KANA.test(m[0])).map(m=>({start:m.index,end:m.index+m[0].length,text:m[0],romaji:text.slice(m.index+m[0].length).match(/^\s*\(([^)]*)\)/)?.[1]||''}));
const ROW={'':'あいうえお',k:'かきくけこ',g:'がぎぐげご',s:'さしすせそ',z:'ざじずぜぞ',t:'たちつてと',d:'だぢづでど',n:'なにぬねの',h:'はひふへほ',b:'ばびぶべぼ',p:'ぱぴぷぺぽ',m:'まみむめも',r:'らりるれろ',w:'わゐうゑを'},SY={ya:'や',yu:'ゆ',yo:'よ',shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ'};
for(const c in ROW)[...'aiueo'].forEach((v,i)=>SY[c+v]??=ROW[c][i]);
for(const [c,k] of Object.entries({ky:'き',gy:'ぎ',sh:'し',ch:'ち',j:'じ',ny:'に',hy:'ひ',by:'び',py:'ぴ',my:'み',ry:'り'}))for(const [v,y] of [['a','ゃ'],['u','ゅ'],['o','ょ']])SY[c+v]=k+y;
// Rōmaji vers hiragana ; rien si une syllabe n'est pas reconnue.
export function toKana(romaji){
  let s=romaji.toLowerCase().replace(/n\s+(?=[aiueoyāīūēō])/g,'n’').replace(/ā/g,'aa').replace(/ī/g,'ii').replace(/ū/g,'uu').replace(/ē/g,'ei').replace(/ō/g,'ou').replace(/[\s\-.,!?…～]/g,''),out='';
  while(s){
    if(/^([kstpgbdzjcrfhm])\1|^tch/.test(s)){out+='っ';s=s.slice(1);continue;}
    const y=[3,2,1].map(n=>s.slice(0,n)).find(x=>SY[x]);
    if(y){out+=SY[y];s=s.slice(y.length);}else if(s[0]==='n'){out+='ん';s=s.slice(1).replace(/^['’]/,'');}else return '';
  }
  return out;
}
const flat=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s。？！、]/g,'').replace(/は/g,'わ').replace(/へ/g,'え').replace(/を/g,'お').replace(/づ/g,'ず').replace(/ぢ/g,'じ').replace(/ー/g,'');
// Ce qu'il faut prononcer : les kana tels quels ; avec des kanji, la lecture du rōmaji si elle colle au texte.
export function reading(text,romaji=''){
  const t=text.replace(/［[^］]*］/g,'、').replace(/[…～〜・]/g,'').trim(),r=romaji.trim();
  if(HAN.test(t)){
    const k=r&&toKana(r);
    if(k&&new RegExp('^'+flat(t).replace(/[\p{Script=Han}\u3005]+/gu,'.+')+'$','u').test(flat(k)))return k;
    return t;
  }
  // Seuls, は et へ sont presque toujours des particules : « wa » et « e ».
  if(t==='は')return /^ha\b/.test(r)?'は':'わ';if(t==='へ')return /^he\b/.test(r)?'へ':'え';
  return r&&t.split(/\s+/).length===r.split(/\s+/).length?spoken(t,r):t;
}
const BUSY='button,a,summary,label,select,option,textarea,input,rt,[data-say],[data-dit]';
function mark(e,text,ref=''){e.dataset.dit=text;if(ref)e.dataset.ref=ref;}
// Un élément entier en japonais : il reprend la lecture de la ligne kana voisine, s'il y en a une.
function whole(e){
  const p=e.parentElement,twin=p.querySelectorAll(':scope>.jp').length<2&&(p.querySelector(':scope>[data-say]')||p.querySelector(':scope>.lines>[data-say]')),k=p.querySelectorAll(':scope>.k').length===1&&p.querySelector(':scope>.k'),r=p.querySelectorAll(':scope>.romaji,:scope>.r');
  if(twin){mark(e,twin.dataset.say,twin.dataset.ref);return;}
  const text=k?k.textContent:e.textContent,romaji=r.length===1?r[0].textContent:e.nextSibling?.textContent.match(/^\s*\(([^)]*)\)/)?.[1]||'';
  if(!KANA.test(text))return;
  mark(e,reading(text,romaji));e.tabIndex=0;e.setAttribute('role','button');
}
// Au milieu d'un texte : chaque passage japonais, kanji en rouge compris, devient écoutable.
function inside(parent){
  const groups=[];let g=null;
  for(const n of parent.childNodes){if(n.nodeType===3||n.nodeType===1&&n.matches('.kanji'))(g??=(groups.push(g=[]),g)).push(n);else g=null;}
  for(const nodes of groups){
    const text=nodes.map(n=>n.textContent).join('');
    for(const r of runs(text).reverse()){
      const range=document.createRange();let at=0;
      for(const n of nodes){
        const end=at+n.textContent.length,el=n.nodeType===1;
        if(r.start>=at&&r.start<end)el?range.setStartBefore(n):range.setStart(n,r.start-at);
        if(r.end>at&&r.end<=end)el?range.setEndAfter(n):range.setEnd(n,r.end-at);
        at=end;
      }
      const s=document.createElement('span');s.lang='ja';s.tabIndex=0;s.setAttribute('role','button');mark(s,reading(r.text,r.romaji));range.surroundContents(s);
    }
  }
}
export function prepare(root){
  for(const e of root.querySelectorAll('[lang="ja"]'))if(!e.closest(BUSY))whole(e);
  const parents=new Set(),walk=document.createTreeWalker(root,4);
  while(walk.nextNode()){const t=walk.currentNode;if(KANA.test(t.data)&&!t.parentElement.closest(BUSY))parents.add(t.parentElement.matches('.kanji')?t.parentElement.parentElement:t.parentElement);}
  parents.forEach(inside);
}
// Chaque affichage est préparé dès qu'il change, d'où qu'il vienne.
export function watch(...roots){for(const root of roots){const o=new MutationObserver(()=>{prepare(root);o.takeRecords();});o.observe(root,{childList:true,subtree:true});prepare(root);}}

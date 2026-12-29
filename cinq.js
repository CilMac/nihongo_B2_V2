// « Cinq à la fois » : les expressions cinq par cinq, sur le modèle du carnet d'anglais.
// Quotidien, pour les dire : revoir les ratées, découvrir cinq expressions, les retrouver d'après une situation, puis compléter le mot manquant
// (ou reconnaître le sens à l'oreille quand l'expression est d'un seul bloc). 
// Familier & dramas, pour les comprendre : le sens d'abord, puis la scène, à l'oreille seulement.
// Jamais de question sur une expression pas encore montrée.
'use strict';
import {esc,jp,tidy,lines,roma,spoken} from './texte.js?v=56028099';
import {settings,set} from './reglages.js?v=56028099';
import {star} from './lecons.js?v=56028099';
import * as audio from './audio.js?v=56028099';
import {settle} from './guide-exercices.js?v=56028099';
import {FICHES as QUOTIDIEN,EXTRA} from './cinq-fiches.js?v=56028099';
import {FAMILIER} from './cinq-familier.js?v=56028099';
// Chaque collection : ses fiches, sa place dans les réglages, ses deux sortes de questions, son vocabulaire.
const DECKS={
  quotidien:{fiches:QUOTIDIEN,store:'cinq',review:'retrouve',ask:['retrouve','complete'],done:'apprise',intro:'Découvre cinq expressions, puis retrouve-les tout de suite.'},
  familier:{fiches:FAMILIER,store:'cinqFamilier',review:'sens',ask:['sens','scene'],done:'reconnue',intro:'Découvre cinq réactions, puis reconnais-les à la lecture et à l’oreille. Rien à dire toi-même.'}};
const sessions={};
let group='quotidien',D=DECKS.quotidien,FICHES=D.fiches,from=null,byId=new Map(),main=null,S=null;
export const ready=(list,key='quotidien')=>{if(from!==list||key!==group){sessions[group]=S;group=key;D=DECKS[key];FICHES=D.fiches;S=sessions[key]||null;from=list;byId=new Map(list.filter(e=>FICHES[e.id]).map(e=>[e.id,e]));}return byId;};
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
const get=id=>byId.get(id),ids=()=>[...byId.keys()],say=e=>spoken(e.kana,e.romaji);
// appris : de la plus ancienne à la plus récente ; ratees : à revoir au début de la prochaine séance.
export function progress(){const l=v=>Array.isArray(v)?[...new Set(v)].filter(id=>byId.has(id)):[];return {appris:l(settings[D.store]?.appris),ratees:l(settings[D.store]?.ratees)};}
// Voisines, une nuance ou une traduction en commun : deux réponses pourraient convenir.
const senses=e=>e.fr.toLowerCase().split('/').map(x=>x.replace(/\([^)]*\)|[.!?…]/g,'').trim()).filter(Boolean);
const same=(a,b)=>senses(get(a)).some(x=>senses(get(b)).includes(x));
export const close=(a,b)=>FICHES[a].near.includes(b)||FICHES[b].near.includes(a)||[...FICHES[a].tags||''].some(t=>FICHES[b].tags.includes(t))||same(a,b);
// Cinq nouvelles, sans deux voisines dans la même séance tant que c'est possible.
function pick({appris,ratees}){
  const left=shuffle(ids().filter(id=>!appris.includes(id)&&!ratees.includes(id))),out=[];
  for(const id of left)if(out.length<5&&!out.some(x=>close(x,id)))out.push(id);
  for(const id of left)if(out.length<5&&!out.includes(id))out.push(id);
  return out;
}
export function question(type,id,near=[]){
  const f=FICHES[id],again=type==='revoir';if(again)type=D.review;
  if(type==='complete'&&!f.word)type='ecoute';
  const pool=[...shuffle(near),...shuffle(progress().appris),...shuffle(ids())].filter(x=>x!==id&&!close(x,id));
  let wrong;
  if(type==='complete'){
    const words=[...pool.filter(x=>FICHES[x].sort===f.sort&&FICHES[x].word).map(x=>FICHES[x].word),...shuffle(EXTRA[f.sort]||[])],seen=new Set([f.word.jp]);
    wrong=words.filter(w=>!seen.has(w.jp)&&seen.add(w.jp)).slice(0,2);
  }else{const out=[];for(const x of pool)if(out.length<2&&!out.includes(x)&&!out.some(y=>f.tags?same(x,y):close(x,y)))out.push(x);wrong=out.map(get);}
  return {type,id,again,opts:shuffle([[type==='complete'?f.word:get(id),1],...wrong.map(w=>[w,0])])};
}
export function start(){
  const p=progress(),review=shuffle(p.ratees).slice(0,5);let five=pick(p);const again=!five.length;
  if(again)five=p.appris.filter(id=>!review.includes(id)).slice(0,5);
  S={i:0,five,review,missed:new Set(),steps:[...review.map(id=>question('revoir',id,review)),...(again?[]:five.map(id=>({type:'voir',id}))),...shuffle(five).map(id=>question(D.ask[0],id,five)),...shuffle(five).map(id=>question(D.ask[1],id,five))]};
  return S;
}
const NAMES={voir:'Découvre',retrouve:'Retrouve',complete:'Complète',ecoute:'Complète',sens:'Comprends',scene:'Écoute'},nameOf=x=>x.again?'À revoir':NAMES[x.type];
const TITLES={ecoute:'Écoute : que veut dire cette expression ?',complete:'Quel mot manque ?',retrouve:'Que dis-tu ?',sens:'Que veut dire cette expression ?',scene:'Dans quelle scène l’entends-tu ?'};
const hear='<p><button type="button" class="play" data-cq="hear">▶ Écouter</button></p>';
const care=e=>e.attention?`<p class="care"><b>À savoir :</b> ${tidy(e.attention)}</p>`:'';
const four=e=>`<article class="ph">${lines(e,'',say(e))}</article>`;
const label=(o,x)=>x.type==='scene'?tidy(FICHES[o.id].cue):['ecoute','sens'].includes(x.type)?tidy(o.fr):`<span class="o-jp" lang="ja">${jp(o.jp)}</span><span class="o-k" lang="ja">${esc(o.kana)}</span><span class="o-r">${roma(o.romaji)}</span>`;
export const gap=(e,w,cls)=>['jp','kana','romaji'].map(k=>{
  const at=e[k].toLowerCase().indexOf(w[k]),hole='<b class="hole" aria-label="mot manquant">＿＿</b>';
  const [a,b]=[e[k].slice(0,at),e[k].slice(at+w[k].length)],f=k==='jp'?jp:k==='romaji'?roma:esc;return `<p class="${cls[k]}"${k==='romaji'?'':' lang="ja"'}>${f(a)}${hole}${f(b)}</p>`;}).join('');
const list=l=>`<div class="five">${l.map(id=>four(get(id))).join('')}</div>`;
const total=()=>byId.size;
const learnt=()=>{const n=progress().appris.length;return `${n} ${D.done}${n>1?'s':''}`;};
function screen(){
  const x=S.steps[S.i];let body;
  if(!x){
    const missed=[...S.missed],good=S.five.filter(id=>!S.missed.has(id)),n=progress().appris.length;
    body=`<h2 tabindex="-1">${missed.length?'Terminé':'Sans faute !'}</h2><p>${missed.length?'':'<span lang="ja">よくできました！</span> <em>Yoku dekimashita!</em> Très bien ! '}${n} expression${n>1?'s':''} ${D.done}${n>1?'s':''} sur ${total()}${n===total()?' : tu as fait le tour !':'.'}</p>${missed.length?`<h3>À revoir la prochaine fois</h3>${list(missed)}`:''}${good.length?`<h3>Bien retenues</h3>${list(good)}`:''}<div class="ex-foot"><button type="button" class="main" data-cq="new">Encore cinq →</button></div>`;
  }else{
    const e=get(x.id),same=S.steps.filter(y=>nameOf(y)===nameOf(x)),last=S.i+1===S.steps.length,turn=S.steps[S.i+1]?.type!=='voir';
    body=`<div class="count"><span>${nameOf(x)} · ${same.indexOf(x)+1} sur ${same.length}</span><span>${learnt()} sur ${total()}</span></div><div class="dots" aria-hidden="true">${S.steps.map((y,i)=>`<i class="${i===S.i&&!x.done?'now':i<S.i||x===y?y.type==='voir'||y.ok?'ok':'no':''}"></i>`).join('')}</div>`;
    if(x.type==='voir')body+=`<h2 tabindex="-1">Une nouvelle expression</h2><div class="new">${four(e)}${star(e.id)}</div><p class="when"><b>Quand ?</b> ${tidy(e.usage)}${group==='familier'?` <span class="pill">${esc(e.registre)}</span>`:''}</p><p class="when">${tidy(e.note)}</p>${care(e)}<div class="ex-foot"><button type="button" class="main" data-cq="next">${turn?'À toi de jouer →':'Suite →'}</button></div>`;
    else{
      const f=FICHES[x.id],cue=x.type==='ecoute'?hear:x.type==='scene'?x.done?'':hear+`<details class="peek"><summary>Voir le japonais</summary>${lines({jp:e.jp,kana:e.kana,romaji:e.romaji},'',say(e))}</details>`:x.type==='sens'?`<div class="cue">${lines({jp:e.jp,kana:e.kana,romaji:e.romaji},'',say(e))}</div>`:x.type==='complete'?`<div class="cue">${gap(e,f.word,{jp:'big',kana:'o-k',romaji:'o-r'})}<p>${tidy(e.fr)}</p></div>`:`<div class="cue"><p class="scene">${tidy(f.cue)}</p></div>`;
      body+=`<h2 tabindex="-1">${TITLES[x.type]}</h2>${cue}<div class="opts${x.type==='complete'?' short':''}">${x.opts.map(([o,g],i)=>`<button type="button" data-cq="opt" data-arg="${i}"${x.done?` disabled class="${g?'good':i===x.chosen?'bad':''}"`:''}>${label(o,x)}</button>`).join('')}</div>${x.done?`<p class="verdict ${x.ok?'y':'n'}" role="status">${x.ok?'✓ Juste.':'✗ C’était :'}</p>${four(e)}${x.type==='scene'?care(e):''}<div class="ex-foot"><button type="button" class="main" data-cq="next">${last?'Voir le résultat →':'Suite →'}</button></div>`:''}`;
    }
  }
  main.innerHTML=`<div class="gd cinq"><button type="button" class="up" data-go="expressions/${group}">← Retour aux expressions</button><div class="title"><h1>Cinq à la fois</h1></div><div class="ex">${body}</div></div>`;
  if(x?.done)settle(main);
}
// À l'arrivée sur une étape : la nouvelle expression, ou celle à reconnaître, est lue.
function speak(){
  const x=S.steps[S.i];if(!x||x.done||!['voir','ecoute','sens','scene'].includes(x.type)||globalThis.navigator?.userActivation?.hasBeenActive===false)return;
  audio.play([{text:say(get(x.id)),card:x.type==='voir'?main.querySelector('.ex .ph'):x.type==='sens'?main.querySelector('.cue .lines'):undefined}]);
}
export function render(el,data,back,key){main=el;ready(data,key);if(!S||!S.steps[S.i]&&!back)start();screen();speak();}
export function act(name,arg,byKeyboard){
  const x=S?.steps[S.i];
  if(name==='hear'){if(x)audio.play([{text:say(get(x.id))}]);return;}
  if(name==='new'||name==='next'){
    if(name==='next'&&(!x||x.type!=='voir'&&!x.done))return;
    audio.stop();if(name==='new')start();else S.i++;
    screen();const box=main.querySelector('.ex');if(box?.getBoundingClientRect().top<0)box.scrollIntoView();speak();
  }else if(name==='opt'&&x&&!x.done&&x.opts[arg]){
    const p=progress();x.chosen=+arg;x.ok=!!x.opts[arg][1];x.done=true;
    if(!x.ok)S.missed.add(x.id);
    if(x.again&&x.ok)p.ratees=p.ratees.filter(id=>id!==x.id);
    // Apprise à sa dernière question seulement : une séance abandonnée avant la remontrera comme nouvelle.
    if(!x.again&&['complete','ecoute','scene'].includes(x.type)){p.appris=[...p.appris.filter(id=>id!==x.id),x.id];if(S.missed.has(x.id))p.ratees=[...new Set([...p.ratees,x.id])];}
    set(D.store,p);screen();audio.result(x.ok,{text:say(get(x.id))});
  }
  if(byKeyboard)(main.querySelector('.ex-foot .main')||main.querySelector('.opts button:not(:disabled)'))?.focus({preventScroll:true});
}
export function banner(data,key){
  ready(data,key);const p=progress(),n=p.appris.length;
  return `<a class="cinq-banner" href="#expressions/${group}/cinq"><b>Cinq à la fois →</b><span>${n?`${n} sur ${total()} ${D.done}${n>1?'s':''}${p.ratees.length?`, ${p.ratees.length} à revoir`:''}. ${n===total()?'Revois-les cinq par cinq.':'Continue avec cinq autres.'}`:D.intro}</span></a>`;
}
export const _session=()=>S;

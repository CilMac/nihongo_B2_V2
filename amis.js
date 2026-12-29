// Rubrique Entre amis : quatre situations, trois niveaux, et une suite à choisir après le début commun.
'use strict';
import {esc,jp,tidy,roma,spoken} from './texte.js?v=64573d7a';
import {play,stop} from './audio.js?v=64573d7a';
import {BOOK} from './decorticage.js?v=64573d7a';
import {star} from './lecons.js?v=64573d7a';
import {settings,set} from './reglages.js?v=64573d7a';
export const WHO={cilmac:['🌐','CilMac'],plume:['👩‍🍳','Plume'],mayu:['⛩️','Mayu']};
let words={},view=null;
const open=new Map(),seen=new Set(); // volets ouverts (réplique → « aide » ou « question »), répliques aux lignes rouvertes
export const address=v=>`#amis/${v.s.id}/${v.level.id}${v.suite===v.level.suites[0]?'':'-'+v.suite.id}`;
export function find(data,id,detail=''){
  const s=data.situations.find(x=>x.id===id),[l,b]=detail.split('-');if(!s)return null;
  const level=s.levels.find(x=>x.id===l)||s.levels[0];
  return {s,level,suite:level.suites.find(x=>x.id===b)||level.suites[0]};
}
// Favoris : « am-ryokan-n1-o-01 ». L'adresse mène à la réplique, dans la première suite où elle se trouve.
const spots=(level,suite)=>[...level.debut,...suite.tours,...Object.values(suite.questions||{}).flatMap(q=>q.tours),...level.fin,...(level.aide||[])];
export function favorite(data,id){
  const [,sid,line]=/^am-([a-z]+)-(.+)$/.exec(id)||[],s=data.situations.find(x=>x.id===sid);if(!s||!Object.hasOwn(s.turns,line))return null;
  for(const level of s.levels)for(const suite of level.suites)if(spots(level,suite).includes(line))return {p:{...s.turns[line],say:voice(s.turns[line])},href:`${address({s,level,suite})}/${line}`,lieu:`${s.title} · ${WHO[s.turns[line].who][1]} : `};
  return null;
}
// Suites écoutées, gardées sur l'appareil. Une suite compte quand toutes ses répliques propres ont été lues jusqu'au bout,
// à la file ou une par une : le début et la fin sont communs à toutes les suites.
const lus=new Set(),done=(s,level)=>{const l=settings.amisEcoutes?.[s.id];return level.suites.filter(b=>Array.isArray(l)&&l.includes(level.id+'-'+b.id));};
export function heard({text,card}={}){
  const t=view?.s.turns[card?.id];if(!t||text!==voice(t))return;
  const {s,level,suite}=view;lus.add(s.id+' '+card.id);
  if(done(s,level).includes(suite)||!suite.tours.every(id=>lus.has(s.id+' '+id)))return;
  set('amisEcoutes',{...settings.amisEcoutes,[s.id]:[...(settings.amisEcoutes?.[s.id]||[]),level.id+'-'+suite.id]});
  const b=document.querySelector(`[data-am="suite"][data-arg="${suite.id}"]`);if(b)b.innerHTML=label(suite,true);
}
const label=(b,ok)=>tidy(b.title)+(ok?' <span class="done"><span aria-hidden="true">✓</span><span class="sr"> (écoutée)</span></span>':'');
const count=(s,l)=>{const n=done(s,l).length,all=l.suites.length;return n===all?'✓ tout écouté':n?`✓ ${n} sur ${all}`:`${all} suites`;};
export const path=v=>[...v.level.debut,...v.suite.tours,...v.level.fin];
export const title=v=>v?v.s.title:'Entre amis';
const voice=t=>t.say||t.jp;
// Passages expliqués : une couleur chacun, la même dans les trois lignes et en tête de l'explication.
export function mark(text,turn,field,render){
  const spots=(turn.notes||[]).flatMap(n=>n.focus).map((f,i)=>({at:text.indexOf(f[field]),n:f[field].length,i})).filter(x=>x.at>=0).sort((a,b)=>a.at-b.at);let out='',at=0;
  for(const x of spots){if(x.at<at)continue;out+=render(text.slice(at,x.at))+`<mark class="c${x.i%4}">${render(text.slice(x.at,x.at+x.n))}</mark>`;at=x.at+x.n;}
  return out+render(text.slice(at));
}
function four(t,marked){
  const f=(k,r)=>marked?mark(t[k],t,k,r):r(t[k]),say=esc(voice(t));
  return `<div class="lines"><p class="jp" lang="ja">${f('jp',jp)}</p><button type="button" class="kana" lang="ja" data-say="${say}" aria-label="Écouter : ${esc(t.kana)}">${f('kana',esc)}<span class="note" aria-hidden="true"> ♪</span></button><p class="romaji">${f('romaji',roma)}</p><p class="fr">${tidy(t.fr)}</p><button type="button" class="listen" data-say="${say}">▶ Écouter</button></div>`;
}
const rich=t=>tidy(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<em>$1</em>');
const sheet=w=>{const id=w.dico||w.base?.dico;return id?`<button type="button" class="dico" data-word="${id}" aria-label="Voir ${esc(w.jp)} dans le dictionnaire" title="Voir dans le dictionnaire">${BOOK}</button>`:'';};
function helps(t){
  let i=0;
  return (t.notes||[]).map(n=>`<section><p class="spots" lang="ja">${n.focus.map(f=>`<mark class="c${i++%4}">${jp(f.jp)}</mark>`).join(' ')}</p><h3>${rich(n.title)}</h3><p>${rich(n.text)}</p></section>`).join('')
    +(t.mots.length?`<ul class="am-words">${t.mots.map(id=>{const w=words[id];return `<li><div>${w.kana.replace(/\s/g,'')===w.jp?'':`<span class="w" lang="ja">${jp(w.jp)}</span> `}<button type="button" class="k" lang="ja" data-say="${esc(w.say||spoken(w.kana,w.romaji))}" aria-label="Écouter : ${esc(w.kana)}">${esc(w.kana)}<span class="note" aria-hidden="true"> ♪</span></button> <span class="romaji">${roma(w.romaji)}</span>${sheet(w)}</div><p>${tidy(w.fr)}</p>${w.base?`<p class="base">de <span lang="ja">${jp(w.base.jp)}</span>${w.base.kana.replace(/\s/g,'')===w.base.jp?'':` <span lang="ja">${esc(w.base.kana)}</span>`} (${roma(w.base.romaji)}), « ${tidy(w.base.fr)} »</p>`:''}</li>`;}).join('')}</ul>`:'');
}
const name=t=>`<p class="name ${t.who}"><span aria-hidden="true">${WHO[t.who][0]}</span> ${WHO[t.who][1]}${t.to?` <small>à ${t.to.map(x=>WHO[x][1]).join(' et ')}</small>`:''}</p>`;
// Une réplique hors du fil (question et réponse, « Si tu n'as pas compris ») a aussi son étoile.
const fav=id=>star(`am-${view.s.id}-${id}`),one=(id,who)=>{const t=view.s.turns[id];return `<div class="one${who?'':' bare'}" data-line="${id}">${who?name(t):''}${fav(id)}${four(t)}</div>`;};
export function bubble(id){
  const {s,suite}=view,t=s.turns[id],q=suite.questions?.[id],on=open.get(id),ask=q&&(q.sens?'？ Faire préciser':'↻ Faire répéter');
  const button=(k,text)=>`<button type="button" data-am="${k}" aria-expanded="${on===k}">${text}</button>`;
  return `<article class="say ${t.who}${seen.has(id)?' all':''}" id="${id}">${name(t)}${fav(id)}${four(t,on==='aide')}
<div class="under">${t.notes||t.mots.length?button('aide',`${t.notes?'<span aria-hidden="true">🌸</span> ':''}Comprendre ▾`):''}${q?button('question',ask):''}<button type="button" class="see" data-am="voir">Voir les aides</button></div>
${on==='aide'?`<div class="help-in">${helps(t)}</div>`:on==='question'?`<div class="again">${q.tours.map(x=>one(x,true)).join('')}</div>`:''}</article>`;
}
const chat=ids=>`<div class="chat">${ids.map(bubble).join('')}</div>`,next=()=>chat([...view.suite.tours,...view.level.fin]);
function home(main,data){
  main.innerHTML=`<div class="am"><div class="title"><h1>Entre amis</h1><button type="button" class="help" data-help="amis" aria-label="Entre amis : ce qu’on y fait" title="Ce qu’on y fait">i</button></div><p class="lead">CilMac, Plume et Mayu (<span lang="ja">まゆ</span>) discutent. À chaque dialogue, tu choisis la suite.</p>
<div class="talks">${data.situations.map(s=>`<section class="talk"><h2>${tidy(s.title)}</h2><p>${tidy(s.about)}</p><div class="levels">${s.levels.map(l=>`<button type="button" data-go="amis/${s.id}/${l.id}">${l.title}<small>${count(s,l)}</small></button>`).join('')}</div></section>`).join('')}</div></div>`;
}
export function render(main,data,r,back){
  words=data.mots;view=r.id?find(data,r.id,r.detail):null;if(!back){open.clear();seen.clear();}
  if(!view){home(main,data);return null;}
  const {s,level,suite}=view;
  // Un favori peut être la réponse d'un volet « Faire répéter » : il s'ouvre.
  const ask=!back&&Object.entries(suite.questions||{}).find(([,q])=>q.tours.includes(r.line));if(ask)open.set(ask[0],'question');
  main.innerHTML=`<div class="am"><button type="button" class="up" data-go="amis">← Les dialogues</button><div class="title"><h1>${tidy(s.title)}</h1></div>
<nav class="levels" aria-label="Niveau">${s.levels.map(l=>`<button type="button" data-go="amis/${s.id}/${l.id}"${l===level?' aria-current="page"':''}>${l.title}</button>`).join('')}</nav>
<div class="bar"><button type="button" class="play" data-am="tout">▶ Tout écouter</button></div>
${chat(level.debut)}
<div class="fork" id="fork"><h2>Et ensuite ?</h2><div>${level.suites.map(b=>`<button type="button" data-am="suite" data-arg="${b.id}" aria-pressed="${b===suite}">${label(b,done(s,level).includes(b))}</button>`).join('')}</div></div>
<div id="next">${next()}</div>
<div class="ends"><button type="button" data-am="choix">↑ Choisir une autre suite</button><button type="button" data-go="amis">Les dialogues</button></div>
${level.aide?`<aside class="fork rescue"><h2>Si tu n’as pas compris</h2>${level.aide.map(id=>one(id)).join('')}</aside>`:''}</div>`;
  return view;
}
export function act(what,button){
  if(!view)return;const {s}=view,box=button.closest('.say'),$=q=>document.querySelector(q);
  const item=(id,card=document.getElementById(id))=>({text:voice(s.turns[id]),card});
  if(what==='tout')play(path(view).map(id=>item(id)));
  else if(what==='choix')$('#fork').scrollIntoView();
  else if(what==='suite'){
    stop();view.suite=view.level.suites.find(b=>b.id===button.dataset.arg);history.replaceState(null,'',address(view));
    document.querySelectorAll('[data-am="suite"]').forEach(b=>b.setAttribute('aria-pressed',b===button));$('#next').innerHTML=next();
  }else if(what==='voir'){seen.add(box.id);box.classList.add('all');}
  else{
    // Un volet à la fois par réplique ; seule la bulle est redessinée.
    const id=box.id,on=open.get(id)!==what;stop();on?open.set(id,what):open.delete(id);
    box.outerHTML=bubble(id);const card=document.getElementById(id);card.querySelector(`[data-am="${what}"]`).focus({preventScroll:true});
    if(on&&what==='question'){const q=view.suite.questions[id];play([...q.tours.map(x=>item(x,card)),...(q.sens?[]:[{...item(id,card),slow:.72}])]);}
  }
}
// Une ligne masquée puis réaffichée partout : les bulles rouvertes une à une reprennent la règle générale.
export function resetLines(){seen.clear();document.querySelectorAll('.say.all').forEach(x=>x.classList.remove('all'));}
export const HELP=`<p>CilMac, Plume et leur amie Mayu se parlent à distance. Les conversations sont inventées.</p>
<h3>Trois niveaux</h3><p><b>Essentiel</b> : des phrases courtes. <b>Conversation</b> : on raconte, on relance. <b>Discussion</b> : on donne son avis, on nuance.</p>
<h3>Et ensuite ?</h3><p>Le début et la fin sont communs. Entre les deux, tu choisis la suite : chaque choix donne un autre dialogue.</p>
<h3>Comprendre</h3><p>Ouvre les mots de la réplique et, avec 🌸, une explication. Le passage expliqué prend la même couleur en japonais, en kana et en rōmaji. Chaque mot a ses kana, à toucher pour l’écouter, et le livre ouvre sa fiche du dictionnaire. Les quatre dialogues sont expliqués mot à mot.</p>
<h3>Garder une réplique</h3><p>L’étoile la range dans tes favoris, en haut de l’écran. De là, touche sa traduction pour la retrouver dans son dialogue.</p>
<h3>Suites écoutées</h3><p>Une suite est marquée ✓ quand tu as écouté toutes ses répliques, avec « Tout écouter » ou une par une. La liste des dialogues compte les suites écoutées, par exemple « ✓ 2 sur 3 ».</p>
<h3>Faire répéter, faire préciser</h3><p>La question que tu poserais en japonais, avec la réponse. Avec « Faire répéter », la réplique est ensuite redite plus lentement.</p>
<h3>Cacher des lignes</h3><p>L’œil, en haut de l’écran, masque kana, rōmaji ou français partout. « Voir les aides » les rouvre pour une seule réplique.</p>
<p>Dialogues et explications préparés et relus avec l’aide de l’IA, sans relecture par un Japonais.</p>`;

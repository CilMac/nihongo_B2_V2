// Rubrique Expressions : deux collections rangées par situation, recherche dans les deux à la fois.
'use strict';
import {esc,jp,kana,roma,tidy,spoken,lines,where} from './texte.js?v=79b83d4c';
import {isFavorite} from './reglages.js?v=79b83d4c';
import {star} from './lecons.js?v=79b83d4c';
import * as cinq from './cinq.js?v=79b83d4c';
export const GROUPS={
  quotidien:{title:'Quotidien',about:'La vie de tous les jours, surtout entre proches : à la maison, à table, en sortant, au téléphone.',cats:{matin:'Le matin',boisson:'Boire quelque chose',repas:'À table',sortie:'Sortir',retour:'Rentrer',courses:'Les courses',transport:'Le trajet',maison:'À la maison',météo:'Le temps qu’il fait',détente:'Se détendre',repos:'Se reposer',soir:'Le soir',interaction:'Se parler, se répondre',organisation:'S’organiser',téléphone:'Au téléphone',choix:'Choisir'}},
  familier:{title:'Familier & dramas',about:'Des réactions et des tournures familières, d’abord pour les comprendre. Le registre et le ton comptent. Aucune n’est une citation de série.',cats:{réaction:'Réagir',accord:'Être d’accord',compréhension:'Montrer qu’on a compris',hésitation:'Hésiter',choix:'Choisir',décision:'Décider',résignation:'Se résigner',réassurance:'Rassurer',taquinerie:'Taquiner',protestation:'Protester','ras-le-bol':'En avoir assez'}}};
const state={group:'quotidien',query:'',fav:false},open=new Set(['quotidien/matin','familier/réaction']);
// « docchi » et « dotchi » se valent ; les voyelles longues aussi (Romaji.searchKey).
const key=t=>globalThis.Romaji.searchKey(String(t??'')).replace(/’/g,"'").replace(/tch/g,'cch'),tight=t=>t.replace(/\s/g,'');
const keys=new Map();
function index(e){
  if(!keys.has(e))keys.set(e,{main:[e.jp,e.kana,e.romaji,e.fr].map(key).flatMap(t=>[t,tight(t)]),rest:key([GROUPS[e.groupe].cats[e.cat],e.registre,e.usage,e.note,e.attention||''].join('\n'))});
  return keys.get(e);
}
// Rang : tous les termes dans l'expression ou sa traduction (0), sinon dans les notes, en début de mot (1).
export function rank(e,query){
  const terms=key(query).trim().split(/\s+/).filter(Boolean),{main,rest}=index(e);
  const start=(s,t)=>{for(let i=s.indexOf(t);i>=0;i=s.indexOf(t,i+1))if(!/\p{L}$/u.test(s.slice(0,i))||!/^[a-z]/.test(t))return true;return false;};
  if(terms.every(t=>main.some(s=>/^[a-z]/.test(t)?start(s,t):s.includes(t))))return 0;
  return terms.every(t=>main.some(s=>s.includes(t))||start(rest,t))?1:-1;
}
export const search=(all,{query='',fav=false})=>all.filter(e=>!fav||isFavorite(e.id)).map(e=>[rank(e,query),e]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
let phrase=null;
export function card(e,{place=false,opened=false}={}){
  const say=spoken(e.kana,e.romaji);
  return `<article class="card entry xp" id="${e.id}"><div class="card-head">${star(e.id)}</div><div class="lines"><p class="jp" lang="ja">${jp(e.jp)}</p>${kana(e.kana,say)}<p class="romaji">${roma(e.romaji)}</p><p class="fr">${tidy(e.fr)}</p><button type="button" class="listen" data-say="${esc(say)}">▶ Écouter</button></div>
${place?`<p class="tags"><a href="#expressions/${e.groupe}/${e.id}">${esc(GROUPS[e.groupe].title)} · ${esc(GROUPS[e.groupe].cats[e.cat])}</a></p>`:''}${e.attention?`<p class="care"><b>À savoir :</b> ${tidy(e.attention)}</p>`:''}
<details class="ex"${opened?' open':''}><summary>Contexte et nuance <span class="pill">${esc(e.registre)}</span></summary><div class="small"><p>${tidy(e.usage)}</p><p>${tidy(e.note)}</p>${e.vu?`<div class="seen"><p class="source-line">Dans les leçons : ${where(e.vu)}</p>${lines(phrase(e.vu),e.vu)}</div>`:''}</div></details></article>`;
}
export function render(main,all,ctx,{id,detail}){
  phrase=ctx.phrase;
  if(Object.hasOwn(GROUPS,id)&&detail==='cinq'){state.group=id;cinq.render(main,all,ctx.back,id);return null;}
  const target=all.find(e=>e.id===detail&&e.groupe===id);
  if(Object.hasOwn(GROUPS,id))state.group=id;
  // Une adresse précise (favori, Atelier) montre l'expression à sa place ; un retour garde la recherche en cours.
  if(target&&!ctx.back){state.query='';state.fav=false;open.add(`${id}/${target.cat}`);}
  const g=GROUPS[state.group],own=all.filter(e=>e.groupe===state.group);
  main.innerHTML=`<div class="title"><h1>Expressions</h1><button type="button" class="help" data-help="expressions" aria-label="Expressions : ce qu’on y trouve" title="Ce qu’on trouve ici">i</button></div>
<div class="bar xp-bar"><input type="search" id="x-q" value="${esc(state.query)}" placeholder="Japonais, rōmaji, français ou situation…" aria-label="Chercher une expression" autocomplete="off" autocapitalize="off" spellcheck="false"><label class="check"><input type="checkbox" id="x-fav"${state.fav?' checked':''}> Mes favoris</label></div>
<div id="x-list"></div>`;
  const $=s=>main.querySelector(s),list=$('#x-list');
  function draw(){
    const cards=(items,o)=>`<div class="list"><div class="stack">${items.map(e=>card(e,typeof o==='function'?o(e):o)).join('')}</div></div>`;
    if(state.query.trim()||state.fav){
      const found=search(all,state);
      list.innerHTML=`<div class="found"><p class="muted" role="status">${found.length} expression${found.length>1?'s':''}, dans les deux collections</p><button type="button" class="link" data-clear>Effacer</button></div>${found.length?cards(found,e=>({place:true,opened:!!state.query.trim()&&rank(e,state.query)===1})):`<div class="card nothing"><p>${state.fav&&!state.query.trim()?'Aucune expression favorite. Touche l’étoile d’une expression pour la garder.':'Aucune expression trouvée.'}</p></div>`}`;
      return;
    }
    list.innerHTML=`<nav class="groups" aria-label="Collections">${Object.entries(GROUPS).map(([k,x])=>`<a href="#expressions/${k}"${k===state.group?' aria-current="page"':''}>${esc(x.title)} <span class="count">${all.filter(e=>e.groupe===k).length}</span></a>`).join('')}</nav>
<p class="about">${esc(g.about)}${state.group==='quotidien'?' <a href="#atelier/N1-N98/expressions">En situation dans l’Atelier →</a>':''}</p>${cinq.banner(all,state.group)}
<div class="families">${Object.entries(g.cats).map(([cat,name])=>{const items=own.filter(e=>e.cat===cat),k=`${state.group}/${cat}`;return `<details class="family" data-cat="${k}"${open.has(k)?' open':''}><summary><h2>${esc(name)}</h2><span class="pill">${items.length}</span><small class="ja" lang="ja">${items.slice(0,3).map(e=>esc(e.jp)).join('　')}</small></summary><div class="inside"><button type="button" class="play" data-xp="${k}">▶ Tout écouter</button>${cards(items,{})}</div></details>`;}).join('')}</div>`;
    list.querySelectorAll('.family').forEach(d=>d.addEventListener('toggle',()=>open[d.open?'add':'delete'](d.dataset.cat)));
  }
  $('#x-q').oninput=e=>{state.query=e.target.value;draw();};$('#x-fav').onchange=e=>{state.fav=e.target.checked;draw();};
  list.onclick=e=>{if(e.target.closest('[data-clear]')){state.query='';state.fav=false;$('#x-q').value='';$('#x-fav').checked=false;draw();}};
  draw();
  return target&&!ctx.back?document.getElementById(target.id):null;
}
export const HELP=`<p>237 expressions en plus des leçons, avec les mêmes quatre lignes.</p>
<h3>Quotidien</h3><p>125 petites phrases, rangées par moment de la journée ou par situation. La plupart se disent entre proches.</p>
<h3>Familier &amp; dramas</h3><p>112 réactions que tu entendras à l’oral ou dans une série. Commence par les reconnaître : selon le ton, certaines sont sèches ou blessantes.</p>
<h3>Cinq à la fois</h3><p>En haut de chaque collection. Au Quotidien, tu découvres cinq expressions, tu les retrouves d’après une situation, puis tu complètes le mot manquant. Une expression d’un seul bloc, comme <span lang="ja">ただいま</span> (tadaima), se reconnaît à l’oreille.</p><p>Dans Familier &amp; dramas, il s’agit seulement de comprendre : tu choisis le sens de l’expression, puis la scène où tu l’entends. « Voir le japonais » affiche le texte si l’oreille ne suffit pas.</p><p>Celles que tu rates reviennent au début de la séance suivante.</p>
<h3>Lire une expression</h3><p>L’étiquette donne le registre : <b>courant</b>, <b>familier</b> ou <b>très familier</b>. « À savoir » prévient d’un risque. « Contexte et nuance » dit quand l’employer et, parfois, dans quelle leçon tu l’as déjà rencontrée.</p>
<h3>Écouter</h3><p>Touche une ligne de kana (♪), ou « Tout écouter » pour enchaîner une situation. La pause entre deux phrases se règle en haut de l’écran.</p>
<h3>Chercher</h3><p>En japonais, en rōmaji, en français ou par idée : « relax », « refuser ». La recherche couvre les deux collections et les notes.</p>
<p>Ce recueil a été préparé et relu avec l’aide de l’IA, sans relecture par un Japonais.</p>`;

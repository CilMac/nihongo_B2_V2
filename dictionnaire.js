// Rubrique Dictionnaire : recherche, filtres, fiches des mots avec leurs exemples dans les leçons.
'use strict';
import {esc,jp,tidy,lines,roma,kana,spoken} from './texte.js?v=56028099';
import {settings,set,isFavorite} from './reglages.js?v=56028099';
import {number,label,star} from './lecons.js?v=56028099';
const PAGE=24,key=t=>globalThis.Romaji.searchKey(String(t??'')).replace(/’/g,"'"),tight=t=>t.replace(/\s/g,'');
const EMPTY={query:'',cat:'',fav:false,page:0};
export const state={...EMPTY};
export const reset=()=>Object.assign(state,EMPTY);
let byId=new Map(),keys=new Map();
const baseOf=w=>typeof w.base==='string'?byId.get(w.base):w.base;
export function index(words){
  if(byId.size)return;byId=new Map(words.map(w=>[w.id,w]));
  for(const w of words){const b=baseOf(w),forms=l=>[...new Set(l.filter(Boolean).map(key).flatMap(t=>[t,tight(t)]))];
    // Sens isolés : « manger (forme de dictionnaire) ; avaler » → manger, avaler.
    const senses=w.fr.replace(/\([^)]*\)/g,'').split(/[;,/]/).map(t=>key(t).trim()).filter(Boolean),own=[...forms([w.jp,w.kana,w.romaji]),...senses],base=forms([b?.jp,b?.kana,b?.romaji]);
    keys.set(w,{own,base,all:[...own,...base,key(w.fr)],form:!!b});}
}
export const word=id=>byId.get(id);
// Rang : le mot même (forme de dictionnaire d’abord), ses autres formes, un mot entier de la fiche, un morceau de mot.
function rank(w,q){
  const {own,base,all:fields,form}=keys.get(w);if(own.includes(q))return form?1:0;if(base.includes(q))return 2;
  if(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(q))return fields.some(t=>t.startsWith(q))?3:fields.some(t=>t.includes(q))?4:-1;
  const whole=fields.some(t=>{for(let i=t.indexOf(q);i>=0;i=t.indexOf(q,i+1))if(!/[\p{L}\p{N}]$/u.test(t.slice(0,i))&&!/^[\p{L}\p{N}]/u.test(t.slice(i+q.length)))return true;return false;});
  return whole?3:fields.some(t=>t.includes(q))?4:-1;
}
// « N12 » ou « plage/N3-N5 » → bornes, 0 à 0 pour tout le dictionnaire.
export function bounds(id,detail,last){
  const ok=n=>Number.isInteger(n)&&n>=1&&n<=last,num=t=>/^N\d+$/.test(t||'')?number(t):NaN;
  if(id==='plage'){const [a,b]=String(detail||'').split('-').map(num),from=ok(a)?a:1,to=ok(b)?b:last;return {range:true,low:Math.min(from,to),high:Math.max(from,to)};}
  const n=num(id);return ok(n)?{range:false,low:n,high:n}:{range:false,low:0,high:0};
}
export function search(words,{query='',cat='',fav=false}={},{low=0,high=0}={}){
  const q=key(query).trim().replace(/\s+/g,' ');
  const list=words.filter(w=>(!low||w.exemples.some(e=>{const n=number(e.split('-')[0]);return n>=low&&n<=high;}))&&(!cat||w.cat===cat)&&(!fav||isFavorite(w.id)));
  return q?list.map(w=>[rank(w,q),w]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]).map(x=>x[1]):list;
}
// phrase : « N12-S05 » → la phrase corrigée de la leçon.
export function card(w,phrase,{open=false}={}){
  const b=baseOf(w),linked=typeof w.base==='string';
  const base=b?`<p class="from">Forme de dictionnaire : ${linked?`<a href="#dictionnaire/${w.base}">`:''}<span class="jp" lang="ja">${jp(b.jp)}</span>${linked?'</a>':''} <span class="k" lang="ja">${esc(b.kana)}</span> <span class="romaji">${roma(b.romaji)}</span><span class="meaning"> — ${tidy(b.fr.replace(/ \(forme de dictionnaire\)/,''))}</span></p>`:'';
  const examples=w.exemples.map(e=>{const [l,s]=e.split('-');return `<div class="example-block">${lines(phrase(e),e)}<p class="source"><a href="#lecons/${l}/${s}">Leçon ${number(l)}, ${s==='S00'?'titre':'phrase '+Number(s.slice(1))} →</a></p></div>`;}).join('');
  return `<article class="card entry" id="${w.id}"><div class="card-head"><span class="cat">${esc(w.cat[0].toUpperCase()+w.cat.slice(1))}</span>${star(w.id)}</div><div class="lines"><p class="jp" lang="ja">${jp(w.jp)}</p>${kana(w.kana,spoken(w.kana,w.romaji))}<p class="romaji">${roma(w.romaji)}</p><p class="fr">${tidy(w.fr)}</p><button type="button" class="listen" data-say="${esc(spoken(w.kana,w.romaji))}">▶ Écouter</button></div>${base}${w.note?`<p class="role">${tidy(w.note)}</p>`:''}<details class="ex"${open?' open':''}><summary>${w.exemples.length>1?`${w.exemples.length} exemples dans les leçons`:'Exemple dans la leçon'}</summary><div class="small">${examples}</div></details></article>`;
}
export function render(main,words,lessons,phrase,{id,detail}){
  index(words);
  const one=byId.get(id),view=bounds(id,detail,lessons.length),{range,low,high}=view;
  const cats=[...new Set(words.map(w=>w.cat))].sort((a,b)=>a.localeCompare(b,'fr')),options=n=>lessons.map(l=>`<option value="${l.id}"${number(l.id)===n?' selected':''}>${esc(label(l))}</option>`).join('');
  main.innerHTML=`<div class="title"><h1>Dictionnaire</h1><button type="button" class="help" data-help="dictionnaire" aria-label="Dictionnaire : ce qu’on y fait" title="Ce qu’on fait ici">i</button></div>
<div class="bar dict"><input type="search" id="q" value="${esc(state.query)}" placeholder="Japonais, rōmaji ou français…" aria-label="Chercher un mot" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="filter-toggle" id="filter-toggle" aria-expanded="false" aria-controls="filters"></button>
<div class="filters" id="filters"><select id="d-lesson" aria-label="Leçon"><option value="">Toutes les leçons</option><option value="plage"${range?' selected':''}>Plusieurs leçons à la suite…</option>${options(range?0:low)}</select>
${range?`<div class="range"><label>De <select id="d-from">${options(low)}</select></label><label>à <select id="d-to">${options(high)}</select></label></div>`:''}
<select id="d-cat" aria-label="Catégorie"><option value="">Toutes les catégories</option>${cats.map(c=>`<option value="${esc(c)}"${state.cat===c?' selected':''}>${esc(c[0].toUpperCase()+c.slice(1))}</option>`).join('')}</select>
<select id="d-mode" aria-label="Affichage"><option value="list">Liste compressée</option><option value="">Fiches</option></select>
<label class="check"><input type="checkbox" id="d-fav"${state.fav?' checked':''}> Mes favoris</label></div></div>
<div class="found"><p class="muted" id="found" role="status"></p><button type="button" class="link" id="clear">Effacer les filtres</button><a class="link" id="all" href="#dictionnaire">← Tout le dictionnaire</a></div>
<div id="words"><div class="stack" id="results"></div></div><div class="pager" id="pager"></div>`;
  const $=s=>main.querySelector(s);let single=one;
  const filters=()=>(low?1:0)+(state.cat?1:0)+(state.fav?1:0);
  function results(){
    const list=single?[single]:search(words,state,view),pages=Math.max(1,Math.ceil(list.length/PAGE));state.page=Math.min(state.page,pages-1);
    $('#words').className=single?'':settings.dico;
    $('#found').hidden=!!single;$('#found').textContent=`${list.length.toLocaleString('fr-FR')} mot${list.length>1?'s':''}`;
    $('#all').hidden=!single;$('#clear').hidden=!!single||!filters();
    $('#filter-toggle').textContent=`Filtres${!single&&filters()?' · '+filters():''}`;
    $('#results').innerHTML=list.length?list.slice(state.page*PAGE,(state.page+1)*PAGE).map(w=>card(w,phrase,{open:!!single})).join(''):`<div class="card nothing"><p>${state.fav&&!state.query?'Aucun mot favori ici. Touche l’étoile d’un mot pour le garder.':'Aucun mot trouvé.'}</p>${state.query&&filters()?'<p><button type="button" class="play" data-everywhere>Chercher dans tout le dictionnaire</button></p>':''}</div>`;
    $('#pager').innerHTML=single||pages<2?'':`<button type="button" data-page="-1"${state.page?'':' disabled'}>← Précédent</button><span>${state.page+1} / ${pages}</span><button type="button" data-page="1"${state.page<pages-1?'':' disabled'}>Suivant →</button>`;
  }
  // Depuis une fiche seule, chercher ou filtrer rouvre la liste sans redessiner : le champ garde le clavier.
  const changed=()=>{state.page=0;if(single){single=null;history.replaceState(null,'','#dictionnaire');}results();};
  const clear=()=>{state.cat='';state.fav=false;state.page=0;if(low)location.hash='dictionnaire';else{$('#d-cat').value='';$('#d-fav').checked=false;results();}};
  $('#q').oninput=e=>{state.query=e.target.value;changed();};
  $('#d-cat').onchange=e=>{state.cat=e.target.value;changed();};$('#d-fav').onchange=e=>{state.fav=e.target.checked;changed();};
  $('#d-mode').value=settings.dico;$('#d-mode').onchange=e=>{set('dico',e.target.value);results();};
  $('#d-lesson').onchange=e=>{state.page=0;const v=e.target.value,n=low||1;location.hash=v==='plage'?`dictionnaire/plage/N${n}-N${Math.min(n+1,lessons.length)}`:`dictionnaire${v?'/'+v:''}`;};
  if(range)for(const [a,b] of [['#d-from','#d-to'],['#d-to','#d-from']])$(a).onchange=()=>{if(number($('#d-from').value)>number($('#d-to').value))$(b).value=$(a).value;state.page=0;location.hash=`dictionnaire/plage/${$('#d-from').value}-${$('#d-to').value}`;};
  $('#clear').onclick=clear;
  $('#filter-toggle').onclick=e=>{const open=$('#filters').classList.toggle('open');e.target.setAttribute('aria-expanded',open);};
  if(range){$('#filters').classList.add('open');$('#filter-toggle').setAttribute('aria-expanded','true');}
  $('#results').onclick=e=>{if(e.target.closest('[data-everywhere]'))clear();};
  $('#pager').onclick=e=>{const b=e.target.closest('[data-page]');if(!b)return;state.page+=+b.dataset.page;results();$('.found').scrollIntoView();};
  results();
}
export const HELP=`<p>Tous les mots des leçons, dans l’ordre des kana, chacun avec ses quatre lignes et la phrase où tu l’as rencontré.</p>
<h3>Chercher</h3><p>Tape en japonais, en rōmaji ou en français : « 食べる », « taberu » et « manger » mènent au même mot. Le mot exact vient d’abord.</p>
<h3>Filtrer</h3><p>Par leçon, par suite de leçons, par catégorie, ou seulement tes favoris (☆).</p>
<h3>Forme de dictionnaire</h3><p>Un verbe garde ici la forme vue dans la leçon ; la ligne « Forme de dictionnaire » donne celle que tu trouverais dans un dictionnaire papier.</p>
<h3>Aller voir la phrase</h3><p>Ouvre l’exemple, puis « Leçon… » : la phrase s’affiche dans sa leçon. « Retour au dictionnaire » te ramène où tu étais.</p>`;

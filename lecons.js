// Rubrique Leçons : lecture d'une leçon ou d'une plage de leçons.
'use strict';
import {esc,jp,lines} from './texte.js?v=56028099';
import {settings,set,isFavorite} from './reglages.js?v=56028099';
export const number=id=>+id.slice(1);
export const label=l=>`Leçon ${number(l.id)}${l.titre?' — '+l.titre.fr:''}`;
// « N12/S05 » ou « plage/N3-N5 » → leçons à montrer ; une adresse abîmée revient à la dernière leçon lue.
export function choose(all,id,detail,last){
  const find=x=>all.findIndex(l=>l.id===x);
  if(id==='plage'){
    const b=String(detail||'').split('-').map(find),from=b[0]>=0?b[0]:0,to=b[1]>=0?b[1]:from;
    const low=Math.min(from,to),high=Math.max(from,to);
    return {range:true,low,high,lessons:all.slice(low,high+1),line:''};
  }
  const i=Math.max(0,[find(id),find(last)].find(x=>x>=0)??0);
  return {range:false,low:i,high:i,lessons:[all[i]],line:find(id)>=0?detail||'':''};
}
export const star=id=>{const on=isFavorite(id),t=on?'Retirer des favoris':'Ajouter aux favoris';return `<button type="button" class="fav" data-fav="${id}" aria-pressed="${on}" aria-label="${t}" title="${t}">${on?'★':'☆'}</button>`;};
const card=(l,p)=>{const id=`${l.id}-${p.ligne}`;return `<article class="card" id="${id}"><div class="card-head"><span class="number">${l.id} · ${p.ligne}</span>${star(id)}</div>${lines(p,id)}${p.ligne==='S00'?'':`<details class="analysis" data-deco="${id}"><summary>Décortiquer cette phrase</summary><div class="analysis-body"></div></details>`}</article>`;};
const options=(all,value)=>all.map(l=>`<option value="${l.id}"${l.id===value?' selected':''}>${esc(label(l))}</option>`).join('');
const plural=(n,one)=>`${n} ${one}${n>1?'s':''}`;
function grammar(l){
  const item=g=>{const p=l.phrases.find(x=>x.ligne===g.ligne);return `<li><button type="button" class="sheet" data-sheet="${g.fiche}">${esc(g.titre)}</button>${p?`<p class="example"><button type="button" lang="ja" data-say="${esc(p.kana)}" data-ref="${l.id}-${p.ligne}" title="Écouter">${jp(p.jp)}</button> <a href="#lecons/${l.id}/${p.ligne}">Voir la phrase →</a></p>`:''}</li>`;};
  const rest=l.grammaire.slice(4);
  return `<ul class="gram">${l.grammaire.slice(0,4).map(item).join('')}</ul>${rest.length?`<details class="gram-more"><summary>${rest.length>1?`${rest.length} autres points`:'1 autre point'} de grammaire</summary><ul class="gram">${rest.map(item).join('')}</ul></details>`:''}`;
}
function aside(l){
  const go=(k,t,n,c)=>`<a class="practice is-${c}" href="#atelier/${l.id}/${k}"><span>${t}</span>${n?`<span class="pill">${n}</span>`:''}</a>`;
  return `<aside class="aside" id="aside" aria-label="Avec cette leçon"><h2>S’entraîner sur cette leçon</h2><div class="practices">${go('ecouter','Écouter',plural(l.phrases.length,'réplique'),'ecouter')}${go('mots','Mots',plural(l.mots,'mot'),'mots')}${l.exercices?go('traduire','Traduire',plural(l.exercices,'phrase'),'traduire'):''}${l.dictees?go('dictees','Dictées',plural(l.dictees,'dictée'),'ecouter'):''}${go('particules','Particules','','langue')}${go('formes','Formes des verbes','','langue')}${go('construire','Construire une phrase','','langue')}${go('hasard','Phrases au hasard','','langue')}</div>${number(l.id)>1?`<a class="until" href="#atelier/N1-${l.id}/reviser">Réviser les leçons 1 à ${number(l.id)}</a>`:''}<h2>Les mots</h2><a class="vocab" href="#dictionnaire/${l.id}">Vocabulaire<span class="pill">${plural(l.mots,'mot')}</span></a><h2>La grammaire de la leçon</h2>${grammar(l)}</aside>`;
}
export function render(main,all,view){
  const {range,low,high,lessons}=view,one=lessons[0],mode=settings.mode,count=lessons.reduce((n,l)=>n+l.phrases.length,0);
  const step=(i,arrow,name)=>`<button type="button" class="step" data-go="${all[i]?`lecons/${all[i].id}`:''}"${range||!all[i]?' disabled':''} aria-label="${name}" title="${name}">${arrow}</button>`;
  main.innerHTML=`<div class="title"><h1>Leçons</h1><button type="button" class="help" data-help aria-label="Leçons : ce qu’on y fait" title="Ce qu’on fait ici">i</button></div>
<div class="bar"><div>${step(low-1,'←','Leçon précédente')}<select class="pick" id="pick" aria-label="Leçon"><option value="plage"${range?' selected':''}>Plusieurs leçons à la suite…</option>${options(all,range?'':one.id)}</select>${step(high+1,'→','Leçon suivante')}</div>
${range?`<div class="range"><label>De <select id="from">${options(all,all[low].id)}</select></label><label>à <select id="to">${options(all,all[high].id)}</select></label></div>`:''}
<div><button type="button" class="play" id="play">▶ Écouter ${lessons.length>1?'ces leçons':'la leçon'}</button><span class="muted">${plural(count,'phrase')}</span></div>
<div><label for="mode">Affichage</label><select id="mode" class="mode"><option value="">Normal</option><option value="compact">Compact · sans décorticage</option><option value="list">Liste compressée</option></select></div>
${range?'':'<button type="button" class="to-aside">S’entraîner sur cette leçon ↓</button>'}</div>
<div class="layout ${mode}${range?' all':''}" id="layout"><div><div class="stack" id="lesson">${lessons.map(l=>`${range?`<h2 class="group-title"><a href="#lecons/${l.id}">${esc(label(l))}</a></h2>`:''}${[l.titre,...l.phrases].filter(Boolean).map(p=>card(l,p)).join('')}`).join('')}</div></div>${range?'':aside(one)}</div>`;
  const $=s=>main.querySelector(s);
  $('#mode').value=mode;
  $('#mode').onchange=e=>{set('mode',e.target.value);$('#layout').className=`layout ${e.target.value}${range?' all':''}`;};
  $('#pick').onchange=e=>{location.hash=e.target.value==='plage'?`lecons/plage/${one.id}-${(all[low+1]||one).id}`:`lecons/${e.target.value}`;};
  if(range)for(const [id,other] of [['#from','#to'],['#to','#from']])$(id).onchange=()=>{
    if(number($('#from').value)>number($('#to').value))$(other).value=$(id).value;
    location.hash=`lecons/plage/${$('#from').value}-${$('#to').value}`;
  };
}
export const HELP=`<p>Tu lis un dialogue, phrase après phrase. Chaque phrase garde ses quatre lignes : le japonais, les kana, le rōmaji et le français.</p>
<h3>Écouter</h3><p>Touche une ligne de kana (♪) pour entendre la phrase, ou « Écouter la leçon » pour tout enchaîner.</p>
<h3>Décortiquer</h3><p>« Décortiquer cette phrase » montre le mot à mot dans l’ordre japonais, puis chaque mot : sa lecture, son sens ici, son rôle. Entre [crochets] : les mots qui n’ont pas de traduction, comme les particules. « Fiche » ouvre le point de grammaire ; le petit livre montre la fiche du mot, sans quitter la leçon.</p>
<h3>Masquer des lignes</h3><p>L’œil, en haut, cache les kana, le rōmaji ou le français : pratique pour lire le japonais sans aide.</p>
<h3>Plusieurs leçons</h3><p>En tête de la liste des leçons, « Plusieurs leçons à la suite… » les affiche et les fait écouter l’une derrière l’autre.</p>`;

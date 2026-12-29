// Rubrique Grammaire : liste des fiches, fiche, tableau des particules, manuel. Les textes sont préparés par outils/grammaire.cjs.
'use strict';
import {esc,jp,lines,kana,roma,spoken,where} from './texte.js?v=df021123';
import {star} from './lecons.js?v=df021123';
import * as audio from './audio.js?v=df021123';
const PARTICLES='particules',MANUAL='fondements';
const FAMILIES={
  'Construire une phrase simple':'Dire ce que c’est, poser une question, désigner une chose ou un lieu.',
  'Particules':'は, が, を, に, で… : le petit mot qui donne son rôle à chaque groupe.',
  'Présence et lieux':'Dire ce qu’il y a, et où.',
  'Verbes':'Formes polies et ordinaires, forme en て, action en cours, proposition, capacité.',
  'Adjectifs':'En い et en な, impression, changement.',
  'Demandes':'Demander un objet ou une action.',
  'Envies et projets':'Ce que tu veux faire, ce que tu comptes faire.',
  'Relier les idées':'Donner une raison, dire ce que tu penses.',
  'Quantités':'Compter les personnes et les consommations.'};
// Texte français contenant du japonais : espaces insécables, police japonaise, renvois en liens. Reçoit du texte déjà échappé.
const link=(href,t)=>`<a href="#${href}">${t}</a>`;
const JA=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々〜、。・…？]*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}][\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々〜、。・…？]*/gu;
const polish=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1').replace(JA,'<span class="ja" lang="ja">$&</span>');
const sheetId=n=>'G'+String(n).padStart(2,'0');
export const prose=t=>polish(esc(t))
  .replace(/phrase (\d+) de la leçon (\d+)/g,(m,p,l)=>link(`lecons/N${l}/S${p.padStart(2,'0')}`,m))
  .replace(/fiches (\d+) et (\d+)/g,(m,a,b)=>`fiches ${link('grammaire/'+sheetId(a),a)} et ${link('grammaire/'+sheetId(b),b)}`)
  .replace(/fiche (\d+)/g,(m,n)=>link('grammaire/'+sheetId(n),m)).replace(/chapitre (\d+)/g,(m,n)=>link(`grammaire/${MANUAL}/chapitre-${n}`,m));
// Manuel : même traitement, entre les balises, sans toucher au texte des liens.
const manualText=html=>html.replace(/(<a [^>]*>)([^<]*)<\/a>|>([^<]+)/g,(m,a,t,s)=>a?`${a}${polish(t)}</a>`:'>'+polish(s).replace(/chapitre (\d+)/g,(x,n)=>link(`grammaire/${MANUAL}/chapitre-${n}`,x)));
// Une flèche se dit comme une pause ; は ou へ seuls se disent « wa » et « e ».
const say=p=>spoken(p.kana.replace(/\s*→\s*/g,'、'),p.romaji),four=(p,fr=true)=>lines(fr?p:{...p,fr:''},'',say(p));

let sheets=[],particles=null,manual=null,words=null,phrase=null,main=null,current='';
const answers=new Map(),turn=new Map(),folds=new Map(),scrolls=new Map();
export const title=r=>r.id===PARTICLES?'Les particules':r.id===MANUAL?manual?.find(p=>p.id===r.detail)?.titre||'Les fondements du japonais':sheets.find(f=>f.id===r.id)?.titre||'Grammaire';
// Rend la hauteur où se placer : les listes se retrouvent là où on les a quittées.
export async function render(target,context,r){
  const key=[r.id,r.detail].filter(Boolean).join('/'),inside=main&&main.querySelector('.gr');
  const [list,extra,index]=await Promise.all([context.data('grammaire.json'),r.id===PARTICLES?context.data('particules.json'):r.id===MANUAL?context.data('manuel.json'):null,context.data('dictionnaire.json')]);
  if(!context.current())return null;
  if(inside)scrolls.set(current,scrollY);
  main=target;sheets=list;phrase=context.phrase;words??=new Map(index.map(w=>[w.id,w]));
  if(r.id===PARTICLES)particles=extra;if(r.id===MANUAL)manual=extra;
  const f=sheets.find(x=>x.id===r.id),page=r.id===MANUAL&&manual.find(p=>p.id===r.detail);
  current=key;
  main.innerHTML=`<div class="gr is-grammaire">${f?sheet(f):r.id===PARTICLES?table():page?chapter(page):r.id===MANUAL?contents():home()}</div>`;
  // Les volets restent comme on les a laissés.
  const known=folds.get(key);main.querySelectorAll('details').forEach((d,i)=>{if(known?.has(i))d.open=known.get(i);d.addEventListener('toggle',()=>{if(!folds.has(key))folds.set(key,new Map());folds.get(key).set(i,d.open);});});
  return inside&&!f&&!page?scrolls.get(key)||0:0;
}
const fold=(t,h,open)=>`<details class="fold"${open?' open':''}><summary>${t}</summary><div class="in">${h}</div></details>`;
const up=(to,t)=>`<button type="button" class="up" data-go="${to}">← ${t}</button>`;
const refs=list=>`<div class="refs">${list.map(s=>`<p><a href="${esc(s.url)}" target="_blank" rel="noopener">${polish(esc(s.titre))}</a>${s.section?`<br><small>${polish(esc(s.section))}</small>`:''}</p>`).join('')}</div>`;

function home(){
  const item=f=>`<li><a href="#grammaire/${f.id}"><b>${f.numero}</b><span>${polish(esc(f.titre))}<small>${polish(esc(f.objectif))}</small></span></a>${star(f.id)}</li>`;
  return `<div class="title"><h1>Grammaire</h1><button type="button" class="help" data-help="grammaire" aria-label="Grammaire : ce qu’on y trouve" title="Ce qu’on trouve ici">i</button></div>
<div class="entries"><a href="#grammaire/${MANUAL}"><b>Les fondements du japonais\u00a0→</b><span>Un manuel à lire à ton rythme : dix chapitres pour comprendre comment fonctionne la langue.</span></a><a href="#grammaire/${PARTICLES}"><b>Les particules en un coup d’œil\u00a0→</b><span>Le tableau pour comparer leurs rôles et retrouver la bonne fiche.</span></a></div>
<div class="families">${Object.entries(FAMILIES).map(([name,about],i)=>{const own=sheets.filter(f=>f.famille===name);return `<details class="family"${i?'':' open'}><summary><h2>${name}</h2><span class="pill">${own.length} fiche${own.length>1?'s':''}</span><small>${polish(esc(about))}</small></summary><ul>${own.map(item).join('')}</ul></details>`;}).join('')}</div>`;
}
function sheet(f){
  const row=r=>`<tr><th scope="row">${prose(r.usage)}</th><td>${four(r)}</td></tr>`;
  const cell=c=>`<td><p class="jp" lang="ja">${jp(c.jp)}</p>${kana(c.kana,say(c))}<p class="romaji">${roma(c.romaji)}</p><p class="fr">${esc(c.fr)}</p></td>`;
  const matrix=t=>`<div class="wide" tabindex="0" role="region" aria-label="Tableau des démonstratifs"><table class="matrix"><thead><tr><th scope="col">Usage</th>${t.colonnes.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.lignes.map(r=>`<tr><th scope="row">${esc(r.titre)}</th>${r.cellules.map(cell).join('')}</tr>`).join('')}</tbody></table></div><p class="sub slide">Fais glisser le tableau pour voir toutes les colonnes.</p>`;
  const [before,after]=[sheets[f.numero-2],sheets[f.numero]],train=f.id==='G30'?['parcours','Parcours : commander et compter']:f.famille==='Particules'?['N1-N98/particules','S’entraîner sur les particules']:f.famille==='Verbes'?['N1-N98/formes','S’entraîner sur les formes des verbes']:null;
  const near=(x,t)=>x?`<a href="#grammaire/${x.id}"><small>${t}</small>${polish(esc(x.titre))}</a>`:'<span></span>';
  return `<div class="ups">${up('grammaire','Toutes les fiches')}${f.famille==='Particules'?up('grammaire/'+PARTICLES,'Tableau des particules'):''}</div>
<div class="title"><div><p class="sub">Fiche ${f.numero} · ${esc(f.famille)}</p><h1>${polish(esc(f.titre))}</h1></div>${star(f.id)}</div>
<p class="goal">${prose(f.objectif)}</p><div class="prose"><p>${prose(f.explication)}</p></div>
<section class="box"><h2>L’essentiel</h2>${f.tableau?matrix(f.tableau):`<table class="summary"><tbody>${f.synthese.map(row).join('')}</tbody></table>`}<div class="marks">${f.reperes.map(t=>`<p>${prose(t)}</p>`).join('')}</div></section>
<section class="box practice-box"><h2>À toi de jouer</h2><div id="practice">${practice(f)}</div>${train?`<p class="more"><a href="#atelier/${train[0]}">${train[1]} dans l’Atelier →</a></p>`:''}</section>
${fold('Comprendre et éviter les pièges',`<div class="group-lines">${f.constructions.map(c=>four(c)).join('')}</div>${f.formation.map(p=>`<h3>${prose(p.texte)}</h3><div class="group-lines">${p.formes.map(x=>four(x)).join('')}</div>`).join('')}<h3>À surveiller</h3><ul class="traps">${f.pieges.map(t=>`<li>${prose(t)}</li>`).join('')}</ul>${f.suite?`<h3>Pour aller plus loin</h3><p>${prose(f.suite)}</p>`:''}`)}
${fold(`Dans les leçons (${f.exemples.length} phrase${f.exemples.length>1?'s':''})`,f.exemples.map(e=>`<div class="found-in"><p class="source-line">${where(e.source)}</p>${lines(phrase(e.source),e.source)}<div class="spot"><p><span class="ja" lang="ja">${jp(e.cible.jp)}</span> <span class="romaji">${roma(e.cible.romaji)}</span> — ${esc(e.cible.fr)}</p><p>${prose(e.commentaire)}</p></div></div>`).join(''))}
${fold('Vocabulaire et références',`${f.prerequis.length?`<p>À voir avant : ${f.prerequis.map(id=>{const x=sheets.find(y=>y.id===id);return link('grammaire/'+id,`${x.numero}. ${polish(esc(x.titre))}`);}).join(' · ')}</p>`:''}<div class="chips">${f.vocabulaire.map(id=>{const w=words.get(id);return `<span class="pair"><button type="button" class="chip" data-word="${id}"><span class="ja" lang="ja">${jp(w.jp)}</span> <span class="romaji">${roma(w.romaji)}</span></button><button type="button" class="hear" data-say="${esc(spoken(w.kana,w.romaji))}" aria-label="Écouter ${esc(w.jp)}" title="Écouter">♪</button></span>`;}).join('')}</div>${refs(f.sources)}`)}
<nav class="near" aria-label="Fiches voisines">${near(before,'← Fiche précédente')}${near(after,'Fiche suivante →')}</nav>`;
}
// Exercices : la traduction des propositions n'apparaît qu'après la réponse. Les réponses durent le temps de la visite.
function practice(f){
  const n=f.exercices.length,i=turn.get(f.id)||0,q=f.exercices[i],mine=answers.get(f.id+i),done=mine!==undefined,good=mine===q.bonne;
  const option=(o,k)=>{const right=done&&o.id===q.bonne,wrong=done&&!right&&o.id===mine;return `<div class="choice block${right?' good':wrong?' bad':''}">${four(o,done)}${right?'<span class="mark">✓</span>':wrong?'<span class="mark">✗ ta réponse</span>':done?'':`<button type="button" class="btn" data-gr="pick" data-arg="${o.id}" aria-label="Choisir la réponse ${k+1}">Choisir</button>`}</div>`;};
  return `${n>1?`<p class="sub">Question ${i+1} sur ${n}</p>`:''}<p class="ask-line">${prose(q.consigne)}</p><div class="choices">${q.options.map(option).join('')}</div>
${done?`<div class="answer ${good?'ok':'ko'}" role="status"><p class="verdict">${good?'✓ Juste':'✗ Ce n’est pas ça'}</p><p class="expl">${prose(q.explication)}</p></div>`:''}
${n>1||done?`<div class="btns ex-foot">${i?'<button type="button" class="btn" data-gr="before">← Précédente</button>':''}${done?'<button type="button" class="btn" data-gr="redo">Refaire</button>':''}${i<n-1?`<button type="button" class="btn${done?' main':''}" data-gr="after">Suivante →</button>`:''}</div>`:''}`;
}
export function act(name,arg,byKeyboard){
  const f=sheets.find(x=>x.id===current),box=main?.querySelector('#practice');if(!f||!box)return;
  const i=turn.get(f.id)||0;
  if(name==='pick')answers.set(f.id+i,arg);else if(name==='redo')answers.delete(f.id+i);else turn.set(f.id,i+(name==='after'?1:-1));
  box.innerHTML=practice(f);
  if(name==='pick')box.querySelector('.answer').scrollIntoView({block:'nearest'});else if(name!=='redo')box.parentElement.scrollIntoView({block:'nearest'});
  if(name==='pick'){const q=f.exercices[i],o=q.options.find(x=>x.id===q.bonne);audio.result(arg===q.bonne,{text:say(o)});}else audio.stop();
  if(byKeyboard)(box.querySelector('.btn.main')||box.querySelector('button.btn'))?.focus({preventScroll:true});
}
function table(){
  const use=e=>`<div class="use"><div><b>${prose(e.role)}</b><a class="sheet-link" href="#grammaire/${e.fiche}">Fiche ${+e.fiche.slice(1)} →</a></div>${four(e)}</div>`;
  return `<div class="ups">${up('grammaire','Toutes les fiches')}</div><div class="title"><h1>Les particules en un coup d’œil</h1></div>
<div class="prose"><p><b>De petits mots essentiels pour comprendre les liens dans une phrase.</b> Une particule se place généralement après le mot ou le groupe qu’elle accompagne : elle indique de quoi l’on parle, ce que concerne l’action, où elle se déroule, vers où l’on va… D’autres, en fin de phrase, marquent une question ou une nuance.</p><p>Elles peuvent dérouter parce qu’elles n’ont pas de traduction française unique : <b>leur rôle dépend de la construction et du contexte.</b> Observe le groupe qu’elles suivent et la phrase entière, plutôt que de leur associer un seul mot français.</p></div>
<div class="particles">${particles.groupes.map(g=>`<section class="box particle"><div class="sign"><button type="button" class="big-sign" lang="ja" data-say="${esc(spoken(g.kana,g.romaji))}" aria-label="Écouter : ${esc(g.jp)}">${jp(g.jp)}<span class="note" aria-hidden="true"> ♪</span></button><span class="romaji">${roma(g.romaji)}</span></div><div>${g.emplois.map(use).join('')}</div></section>`).join('')}</div>`;
}
function contents(){
  return `<div class="ups">${up('grammaire','Toutes les fiches')}</div><div class="title"><h1>Les fondements du japonais</h1></div>
<div class="prose"><p>Une vue d’ensemble, indépendante de l’ordre des leçons ; les exemples, eux, viennent des leçons. Les premiers chapitres sont le socle. Le dernier, plus avancé, se lit quand tu en as envie.</p></div>
<ol class="chapters">${manual.map(p=>`<li><a href="#grammaire/${MANUAL}/${p.id}"><b>${p.numero||'·'}</b><span>${polish(esc(p.titre))}${p.description?`<small>${polish(esc(p.description))}</small>`:''}</span></a></li>`).join('')}</ol>`;
}
function chapter(p){
  const i=manual.indexOf(p),near=(x,t)=>x?`<a href="#grammaire/${MANUAL}/${x.id}"><small>${t}</small>${polish(esc(x.titre))}</a>`:'<span></span>';
  const html=manualText(p.html).replace(/<div data-phrase="([^"]+)"><\/div>/g,(_,id)=>`<div class="found-in">${lines(phrase(id),id)}<p class="source-line">${where(id)}</p></div>`);
  return `<div class="ups">${up('grammaire/'+MANUAL,'Sommaire du manuel')}</div><div class="title"><div>${p.numero?`<p class="sub">Chapitre ${p.numero} sur ${manual.length-1}</p>`:''}<h1>${polish(esc(p.titre))}</h1></div></div>
${p.description?`<p class="goal">${polish(esc(p.description))}</p>`:''}<article class="box prose manual">${html}</article><nav class="near" aria-label="Chapitres voisins">${near(manual[i-1],'← Précédent')}${near(manual[i+1],'Suivant →')}</nav>`;
}
export const HELP=`<p>Trente fiches, rangées par famille. Chacune tient en une page : l’essentiel, un exercice, puis des volets à ouvrir quand tu veux creuser.</p>
<h3>Une fiche</h3><p><b>L’essentiel</b> donne les formes à retenir. <b>À toi de jouer</b> propose une à quatre questions ; la traduction des propositions apparaît après ta réponse. <b>Dans les leçons</b> montre la construction dans des phrases que tu connais. Touche une ligne de kana (♪) pour l’écouter.</p>
<h3>Les particules</h3><p>Un tableau pour comparer leurs rôles, avec un lien vers la fiche de chacun.</p>
<h3>Les fondements du japonais</h3><p>Un manuel en dix chapitres, à lire dans l’ordre ou selon tes questions. Il va plus loin que les fiches : formes ordinaires, conditions, donner et recevoir, politesse.</p>
<h3>Depuis une leçon</h3><p>Les points de grammaire d’une leçon s’ouvrent en résumé, sans la quitter ; « Ouvrir la fiche complète » mène ici.</p>`;

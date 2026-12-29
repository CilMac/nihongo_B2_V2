// Rubrique Atelier : choisir, s'entraîner, faire le bilan. Les calculs sont dans seance.js, le parcours pratique dans parcours.js.
'use strict';
import {esc,jp,lines,kana,roma,tidy,where} from './texte.js?v=56028099';
import {settings,set,toReview,setReview} from './reglages.js?v=56028099';
import {star} from './lecons.js?v=56028099';
import * as audio from './audio.js?v=56028099';
import {ACTS,TYPES,ROLES,number,clean,fromAddress,bounds,scopeOf,kindOf,kindsOf,create,describe} from './seance.js?v=56028099';
import * as parcours from './parcours.js?v=56028099';
const many=(n,one,more=one+'s')=>`${n.toLocaleString('fr-FR')} ${n>1?more:one}`;
// Les moteurs se posent sur globalThis ; ils ne sont lus qu'à la première visite de l'Atelier.
const ENGINES=['explications-romaji','decorticage-auto','particules','constructions','atelier-engine','phrase-generator'];
let main,ctx,work=null,lessons,sheets,catalog=null,course=null,failed='',prefs=null,session=null,view='choix',step='',alone=null;
const $=s=>main.querySelector(s),explain=t=>tidy(globalThis.ExplanationReadings.explain(t));
let opening=null;
async function open(data,list){
  const [words,g,drills]=await Promise.all([data('dictionnaire.json'),data('grammaire.json'),data('exercices.json')]);
  for(const f of ENGINES)await import(`./moteurs/${f}.js?v=56028099`);
  lessons=list;sheets=g;work=create({lessons,words,drills},globalThis);
}
// Pour les Réglages : le contenu des listes « à revoir », avec un lien vers la leçon ou le mot.
export async function reviewEntries(data,list,kinds){
  if(!work)await (opening??=open(data,list).catch(e=>{opening=null;throw e;}));
  const place=id=>{const [l,s]=String(id).split('-');return {href:`#lecons/${l}${s&&s[0]!=='T'?'/'+s:''}`,ref:`Leçon ${l.slice(1)}${s&&s[0]!=='T'?' · '+s:''}`};};
  return kinds.map(k=>[k,work.find(k,toReview(k)).map(q=>
    k==='mots'?{href:'#dictionnaire/'+q.id,ref:'Dictionnaire',jp:q.word.mot,fr:q.word.fr}
    :k==='grammar'?{...place(q.source),jp:q.part.jp,fr:q.part.fr}
    :k==='construire'?{...place(q.sources[0]),jp:'',fr:`${q.title} : ${q.prompt}`}
    :{...place(q.source),jp:q.row.Japonais,fr:q.row.Français})]).filter(x=>x[1].length);
}
export async function render(target,context,route,fresh){
  main=target;ctx=context;
  if(!work){
    main.innerHTML='<p class="muted" style="padding:30px 0">Chargement de l’atelier…</p>';
    try{await (opening??=open(ctx.data,ctx.lessons));}
    catch(e){opening=null;console.error(e);main.innerHTML='<div class="soon"><p>L’atelier n’a pas pu être chargé.</p><p><button type="button" class="play" data-retry>Réessayer</button></p></div>';return false;}
    if(!ctx.current())return false;
  }
  prefs??=clean(settings.atelier,number(settings.lecon));
  // « #atelier/N2-T02 » : une phrase d'exercice seule, venue de la recherche ou des favoris. La séance en cours attend.
  alone=/^N\d+-T\d+$/.test(route.id)?['traduire','dictees'].flatMap(k=>work.find(k,[route.id]))[0]||null:null;
  if(alone){audio.stop();view='phrase';}
  else if(route.id==='parcours'){view='parcours';step=route.detail;}
  else{
    if(view==='parcours'||view==='phrase')view=session&&!session.over?'seance':'choix';
    const wanted=fresh&&fromAddress(route.id,route.detail);
    if(wanted){Object.assign(prefs,wanted);save();view='choix';}
  }
  failed='';draw();return true;
}
const save=()=>set('atelier',{...prefs});
// Fichiers lus seulement quand on en a besoin : générateur de phrases, parcours pratique.
async function need(file){
  try{const d=await ctx.data(file);if(file==='generateur.json'){const [base,free,expressions]=d.map(globalThis.PhraseGenerator.compile);catalog={...base,free,expressions};}else course=d;failed='';}
  catch(e){console.error(e);failed=file;}
  if(ctx.current())draw();
}

// ——— Choisir ———
const pills=(name,legend,items,tip='')=>`<fieldset class="field"><legend>${legend}</legend><div class="pills">${items.map(([v,t,n])=>`<label><input type="radio" name="${name}" value="${v}"${String(prefs[name])===String(v)?' checked':''}><span>${t}${n===undefined?'':`<small>${n.toLocaleString('fr-FR')}</small>`}</span></label>`).join('')}</div>${tip?`<p class="tip">${tip}</p>`:''}</fieldset>`;
const size=change=>work.pool({...prefs,...change},catalog).length;
function content(p){
  if(p.act==='ecouter')return pills('ecouter','Quoi écouter ?',[['repliques','Répliques des dialogues',size({ecouter:'repliques'})],['dictees','Dictées',size({ecouter:'dictees'})]],p.ecouter==='dictees'?'Écoute, écris sur papier, puis compare. Les dictées commencent à la leçon 57.':'Le texte reste caché. Tu le découvres ligne par ligne, quand tu veux.');
  if(p.act==='mots')return pills('mots','Quoi réviser ?',[['mots','Les mots'],['mixed','Mots et formes des verbes mélangés']])+(p.mots==='mots'?pills('sens','Dans quel sens ?',[['jp-fr','Japonais → français'],['fr-jp','Français → japonais']]):'');
  if(p.act==='traduire')return pills('traduire','Dans quel sens ?',[['fr-jp','Français → japonais'],['jp-fr','Japonais → français']],'De tête ou sur papier : une autre tournure que celle de la leçon peut être juste aussi.');
  if(p.act==='grammaire')return pills('grammaire','Quoi travailler ?',[['particles','Les particules'],['grammar','Les formes des verbes']])+(p.grammaire==='particles'?pills('role','Quel exercice ?',[['','Tous',size({role:''})],...Object.entries(ROLES).map(([k,t])=>[k,t,size({role:k})])]):'');
  if(p.act==='construire')return pills('type','Quel exercice ?',[['','Tous',size({type:''})],...Object.entries(TYPES).map(([k,t])=>[k,t,size({type:k})])])+pills('theme','Quelles situations ?',[['all','Toutes'],['repas-sortie','Repas et sortie',size({theme:'repas-sortie'})],['commander-compter','Commander et compter',size({theme:'commander-compter'})]]);
  return pills('hasard','Avec quels mots ?',[['through_lesson','Ceux de mes leçons'],['general','Explorer librement'],['expressions','Expressions du quotidien']],{through_lesson:'Le tirage mélange les mots et les constructions des leçons déjà vues.',general:'Un répertoire plus large, sans limite de leçon : 54 modèles de phrases.',expressions:'12 situations, entre proches ou avec du personnel. La situation est annoncée avant la phrase.'}[p.hasard])+(p.hasard==='through_lesson'?pills('level','Quelles phrases ?',[['1','Courtes',size({level:'1'})],['2','Enrichies',size({level:'2'})],['3','Toutes',size({level:'3'})]]):'');
}
const options=v=>lessons.map(l=>`<option value="${number(l.id)}"${number(l.id)===v?' selected':''}>Leçon ${number(l.id)}${l.titre?' — '+esc(l.titre.fr):''}</option>`).join('');
const pick=(name,v,label,before='')=>`<label>${before}<select data-pref="${name}" aria-label="${label}">${options(v)}</select></label>`;
function scopeField(p){
  if(p.act==='hasard')return p.hasard==='through_lesson'?`<fieldset class="field"><legend>Jusqu’à quelle leçon ?</legend><div class="picks">${pick('to',p.to,'Jusqu’à la leçon')}</div></fieldset>`:'';
  const selects={one:pick('from',p.from,'Leçon'),upto:pick('to',p.to,'Dernière leçon'),range:pick('from',p.from,'Première leçon','De ')+pick('to',p.to,'Dernière leçon','à ')}[p.scope];
  return pills('scope','Quelles leçons ?',[['one','Une seule'],['upto','De la 1re à…'],['range','Une plage']]).replace('</fieldset>',`<div class="picks">${selects}</div></fieldset>`);
}
const reviewCount=()=>kindsOf(prefs).reduce((n,k)=>n+toReview(k).length,0);
const reviewItems=()=>prefs.review?kindsOf(prefs).flatMap(k=>work.find(k,toReview(k))):[];
function choose(){
  const p=prefs,late=reviewCount();if(!late)p.review=false;
  const loading=p.act==='hasard'&&!catalog,again=reviewItems(),items=again.length?again:work.pool(p,catalog),n=items.length,unit=ACTS[p.act][2],wrong=p.act!=='hasard'&&bounds(p)[0]>bounds(p)[1],busy=session&&!session.over;
  const status=loading?failed?'Les phrases n’ont pas pu être chargées.':'Chargement des phrases…':wrong?'La première leçon doit précéder la dernière.':!n?p.act==='hasard'?'Aucune phrase à ce stade du cours : choisis une leçon plus avancée, ou « Explorer librement ».':'Rien avec ces choix. Change de leçons ou d’exercice.':p.act==='hasard'?`${many(n,...unit)}, sans score`:`${many(n,...unit)} ${again.length?'à revoir':'disponible'+(n>1?'s':'')}${n<p.count?` : la séance en comptera ${n}`:''}`;
  main.innerHTML=`<div class="title"><h1>Atelier</h1><button type="button" class="help" data-help="atelier" aria-label="Atelier : ce qu’on y fait" title="Ce qu’on fait ici">i</button></div><div class="page">
${busy?`<div class="resume is-${session.p.act}"><span><b>Séance en cours</b><br>${esc(session.label)}${session.gen?'':` · ${session.i+1} sur ${session.items.length}`}</span><button type="button" class="btn" data-do="resume">Continuer</button></div>`:''}
<section class="setup is-${p.act}"><h2>Que veux-tu travailler ?</h2><div class="acts" role="radiogroup" aria-label="Activité">${Object.entries(ACTS).map(([k,a])=>`<label class="act is-${k}"><input type="radio" name="act" value="${k}"${k===p.act?' checked':''}><b>${a[0]}</b><span>${a[1]}</span></label>`).join('')}</div>
${loading?'':content(p)}<div class="two">${scopeField(p)}${p.act==='hasard'?'':`<div>${pills('count','Combien ?',[[5,'5'],[10,'10'],[20,'20']])}</div>`}</div>
${p.act==='ecouter'?`<label class="check"><input type="checkbox" data-check="auto"${p.auto?' checked':''}> Lancer l’écoute à chaque nouvelle phrase</label>`:''}${late?`<label class="check"><input type="checkbox" data-check="review"${p.review?' checked':''}> Seulement ce que j’ai marqué « à revoir » (${late}), toutes leçons confondues</label>`:''}
<div class="launch"><p>${n?esc(describe(p,!!again.length)):''}<small role="status">${status}</small></p>${failed&&loading?'<button type="button" class="btn" data-do="reload">Réessayer</button>':`<button type="button" class="btn main" data-do="start"${n?'':' disabled'}>${busy?'Nouvelle séance':'Commencer'} →</button>`}</div>
${n&&p.act!=='hasard'?`<details class="content"><summary>Voir le contenu (${n.toLocaleString('fr-FR')})</summary><ul class="catalog"></ul></details>`:''}</section>
<section class="course"><div><h2>Parcours : commander et compter</h2><p>De l’arrivée au restaurant jusqu’au paiement : 6 situations expliquées, 40 phrases repères, 6 dialogues et 72 exercices. Aucune leçon à avoir vue avant.</p></div><button type="button" class="btn" data-go="atelier/parcours">Ouvrir le parcours →</button></section></div>`;
  $('.content')?.addEventListener('toggle',e=>{const ul=e.target.querySelector('ul');if(e.target.open&&!ul.children.length)ul.innerHTML=items.map(q=>`<li>${line(q)}</li>`).join('');});
  if(loading&&!failed)need('generateur.json');
}
// Un exercice en une ligne : liste du contenu, bilan.

const text=r=>({jp:r.Japonais,kana:r.Kana,romaji:r.Romaji,fr:r.Français}),wordText=w=>({jp:w.mot,kana:w.kana,romaji:w.romaji,fr:w.fr});
const line=q=>['particles','constructions'].includes(q.type)?`<p><b>${esc(TYPES[q.activity]||ROLES[q.activity])}</b> · ${tidy(q.title)}</p><p class="source-line">${q.sources.map(where).join(', ')}</p>`:`${q.type==='vocab'?lines(wordText(q.word)):q.type==='grammar'?lines({...q.part,fr:`${q.part.fr||''} (${q.part.form})`}):lines(text(q.row),q.id)}<p class="source-line">${where(q.source)}</p>`;

// ——— Séance ———
function start(items){
  audio.stop();const p={...prefs};
  if(p.act==='hasard'){const gen=globalThis.PhraseGenerator.create(catalog,p.level,undefined,scopeOf(p));session={p,label:describe(p),gen,items:[gen.draw()],i:0,seen:1,aids:{kana:true,romaji:false,fr:false,hint:false},state:[{}]};}
  else{const again=reviewItems();items??=work.draw(p,again.length?again:null);session={p,label:describe(p,!!again.length),items,i:0,state:items.map(()=>({}))};}
  view='seance';enter();
}
const current=()=>session.items[session.i],state=()=>session.state[session.i];
function mark(good){const q=current();state().good=good;setReview(kindOf(q),work.key(q),!good);}
const say=q=>({text:q.row.Kana,ref:q.id});
const sheetButtons=ids=>ids?.length?`<div class="sheets">${ids.map(id=>`<button type="button" class="g" data-sheet="${id}">Fiche : ${esc(sheets.find(f=>f.id===id)?.titre||id)}</button>`).join('')}</div>`:'';
const sources=(ids,label='Revoir dans la leçon')=>`<details class="fold"><summary>${label}</summary>${ids.filter(id=>work.byId.has(id)).map(id=>`<p class="source-line" style="margin-top:10px">${where(id)}</p>${lines(text(work.byId.get(id)),id)}`).join('')}</details>`;
const checks=notes=>notes?.length?`<details class="fold"><summary>À vérifier</summary>${notes.map(n=>`<p class="sub">${esc(n)}</p>`).join('')}</details>`:'';
const result=(good,body)=>`<div class="answer ${good?'ok':'ko'}" role="status"><p class="verdict">${good?'✓ Juste':'✗ À revoir'}</p>${body}</div>`;
const follow='<button type="button" class="btn main" data-do="next">Continuer →</button>',show=t=>`<button type="button" class="btn main" data-do="show">${t}</button>`;
const judge=t=>`<button type="button" class="btn" data-do="known" aria-pressed="${state().good===true}">${t}</button><button type="button" class="btn" data-do="again" aria-pressed="${state().good===false}">À revoir</button>`;
const frame=(name,body,go)=>{const s=session,n=s.items.length;return `<section class="work is-${s.p.act}"><div class="progress"><span>${name} ${s.i+1} sur ${n}</span><i><i style="width:${100*(s.i+(state().shown?1:0))/n}%"></i></i></div><p class="context">${esc(s.label)}</p>${body}<div class="foot">${go?`<div class="go">${go}</div>`:''}<div class="around"><button type="button" data-do="prev"${s.i?'':' disabled'}>← Précédente</button><button type="button" data-do="settings">Réglages</button><button type="button" data-do="next">${s.i===n-1?'Terminer':'Suivante →'}</button></div></div></section>`;};
const aid=(k,label,on)=>`<button type="button" data-do="aid" data-arg="${k}" aria-pressed="${!!on}">${label}</button>`;
function listening(q){
  const a=state().aids??={},t=text(q.row),dictee=q.type==='dictee',open=a.jp||a.kana||a.romaji||a.fr;
  return frame(dictee?'Dictée':'Réplique',`<div class="ask"><p class="eyebrow">${dictee?'Écoute, écris sur papier, puis compare':'Écoute, puis dis ce que ça veut dire'}</p><div class="btns"><button type="button" class="btn main" data-do="listen">▶ Écouter</button><button type="button" class="btn" data-do="slow">Plus lentement</button></div></div>
<p class="label">Découvre seulement ce dont tu as besoin :</p><div class="aids">${[['jp','Japonais'],['kana','Kana'],['romaji','Rōmaji'],['fr','Français']].map(([k,l])=>aid(k,l,a[k])).join('')}</div>
<div class="reveal">${a.jp?`<p class="jp" lang="ja">${jp(t.jp)}</p>`:''}${a.kana?kana(t.kana,t.kana,q.id):''}${a.romaji?`<p class="romaji">${roma(t.romaji)}</p>`:''}${a.fr?`<p class="fr">${esc(t.fr)}</p>`:''}</div>${open?`<p class="source-line" style="margin:10px 0 16px">${where(q.id)}</p>${checks(q.notes)}`:''}`,judge('J’ai compris'));
}
function word(q){
  const w=q.word,on=state().shown,toJp=session.p.mots==='mots'&&session.p.sens==='fr-jp',t={...wordText(w),fr:''},fr=`<p class="big">${esc(w.fr)}</p>`;
  return frame('Carte',`<div class="ask"><p class="eyebrow">${toJp?'Comment dit-on en japonais ?':'Que veut dire ce mot ?'}</p>${toJp?fr:lines(t)}</div>${on?`<div class="answer">${toJp?lines(t):fr}<p class="source-line">Exemple · ${where(q.source)}</p>${lines(text(q.row),q.source)}<div class="sheets"><button type="button" class="g" data-word="${q.id}">Fiche du mot</button></div></div>`:''}`,on?judge('Je savais'):show('Retourner la carte'));
}
function translate(q){
  const t=text(q.row),on=state().shown,toJp=session.p.traduire==='fr-jp',fr=`<p class="big">${esc(t.fr)}</p>`,ja=lines({...t,fr:''},q.id);
  return frame('Phrase',`<div class="ask"><p class="eyebrow">Traduis en ${toJp?'japonais':'français'}</p>${toJp?fr:ja}</div>${on?`<div class="answer">${toJp?ja:fr}<p class="source-line">Exercice de la leçon ${number(q.id.split('-')[0])}</p>${checks(q.notes)}</div>`:''}`,on?judge('Je savais'):show('Voir la réponse'));
}
const choice=(i,good,label)=>{const s=state(),mine=s.shown&&s.choice===i;return `<button type="button" class="choice${s.shown&&good?' good':mine?' bad':''}" data-do="pick" data-arg="${i}"${s.shown?' disabled':''}><span style="flex:1">${label}</span>${s.shown&&good?'<span class="mark">✓</span>':mine?'<span class="mark">✗ ta réponse</span>':''}</button>`;};
function form(q){
  const s=state(),list=s.options??=work.shuffle(q.options),p=q.part,b=p.baseWord,title=o=>esc(o[0].toUpperCase()+o.slice(1)),body=`<p class="expl"><b>${title(p.form)}</b>. Forme de base : <span lang="ja">${jp(b.mot)}</span> (${roma(b.romaji)}), « ${esc(b.fr)} ».</p>${sources([q.source])}`;
  s.right=i=>list[i]===p.form;
  // Une seule forme dans les leçons choisies : pas de choix possible, on répond de tête.
  const alone=list.length<2;
  return frame('Question',`<div class="ask"><p class="eyebrow">Quelle est la forme de ce verbe ?</p>${lines({jp:p.jp,kana:p.kana,romaji:p.romaji})}</div>${alone?s.shown?`<div class="answer">${body}</div>`:'':`<div class="choices">${list.map((o,i)=>choice(i,s.right(i),title(o))).join('')}</div>${s.shown?result(s.good,body):''}`}`,alone?s.shown?judge('Je savais'):show('Voir la réponse'):s.shown?follow:'');
}
function particle(q){
  const s=state(),list=s.options??=work.shuffle(q.options);s.right=i=>q.accepted.includes(list[i].value);
  const label=o=>o.text?`<span class="jp" lang="ja">${jp(o.text.jp)}</span> <span class="romaji">${roma(o.text.romaji)}</span>`:explain(o.label);
  return frame('Question',`<div class="ask"><p class="eyebrow">${esc(ROLES[q.activity])}</p><h2>${explain(q.prompt)}</h2>${q.texts.map((t,i)=>`${q.texts.length>1?`<h3>${i?'B':'A'}</h3>`:''}${lines(t,'',t.kana.replace('［…］','、'))}`).join('')}</div><div class="choices${list[0].text?' short':''}">${list.map((o,i)=>choice(i,s.right(i),label(o))).join('')}</div>${s.shown?result(s.good,`<p class="expl">${explain(q.explanation)}</p>${q.accepted.length>1?'<p class="sub">Les deux réponses marquées ✓ sont acceptées dans cette phrase.</p>':''}${sheetButtons(q.grammarCards)}${sources(q.sources)}<p class="source"><a href="${esc(q.reference)}" target="_blank" rel="noopener">Référence : Fondation du Japon</a></p>`):''}`,s.shown?follow:'');
}
const tile=(g,act,i,off=false,aids=null)=>`<button type="button" class="tile${aids?' reveal':''}" data-do="${act}" data-arg="${i}"${off?' disabled':''}><span class="jp" lang="ja">${jp(g.jp)}</span>${aids===false?'':`<span class="kana" lang="ja">${esc(g.kana)}</span><span class="romaji">${roma(g.romaji)}</span>`}</button>`;
function build(q){
  const C=globalThis.Constructions,s=state(),order=q.activity==='Ordonner',list=s.options??=work.shuffle(order?q.groups:q.options);s.order??=[];
  s.right=order?()=>C.isCorrect(q,s.order.map(i=>list[i].id)):i=>C.isCorrect(q,list[i].id);s.voice=()=>s.order.map(i=>list[i].kana).join('');
  const given=q.given?`<h3>${order?'Phrase':{Dialoguer:'La personne te dit',Transformer:'Phrase de départ'}[q.activity]||'Début de la phrase'}</h3>${lines(q.given)}`:'';
  const body=order?`<p class="label">Ta phrase${s.shown?'':' · touche un groupe pour le retirer'}</p><div class="tiles slot">${s.order.map((g,k)=>tile(list[g],'take',k,s.shown)).join('')||'<span class="sub">Touche les groupes dans l’ordre, avec le verbe à la fin.</span>'}</div>${s.shown?'':`<div class="tiles">${list.map((g,i)=>s.order.includes(i)?'':tile(g,'put',i)).join('')}</div>`}`
    :`<div class="choices">${list.map((o,i)=>{const good=s.shown&&s.right(i),mine=s.shown&&s.choice===i;return `<div class="choice block${good?' good':mine?' bad':''}">${lines(s.shown?o:{...o,fr:''})}${good?'<span class="mark">✓</span>':mine?'<span class="mark">✗ ta réponse</span>':s.shown?'':`<button type="button" class="btn" data-do="pick" data-arg="${i}" aria-label="Choisir la réponse ${i+1}">Choisir</button>`}</div>`;}).join('')}</div>`;
  const right=order?q.acceptedOrders.map(o=>C.sentence(q,o)):[];
  return frame('Exercice',`<div class="ask"><p class="eyebrow">${esc(TYPES[q.activity])}</p><h2>${explain(q.prompt)}</h2>${given}</div>${body}${s.shown?result(s.good,`${right.length?`<p class="sub">${right.length>1?'Les ordres acceptés':'L’ordre attendu'}</p>${right.map(t=>lines(t)).join('')}`:''}<p class="expl">${explain(q.explanation)}</p>${sheetButtons(q.grammarCards)}${sources(q.sources,'Retrouver la construction dans les leçons')}`):''}`,
    s.shown?follow:order?`<button type="button" class="btn" data-do="hear"${s.order.length?'':' disabled'}>▶ Écouter</button><button type="button" class="btn main" data-do="verify"${s.order.length===list.length?'':' disabled'}>Vérifier</button>`:'');
}
function random(q){
  const s=session,a=s.aids,scene=q.expressionRefs?.length,shown=h=>`<div class="reveal" style="white-space:pre-line">${h}</div>`;
  return `<section class="work is-hasard"><p class="context">${esc(s.label)} · ${many(s.seen,'phrase vue','phrases vues')}</p><div class="ask"><p class="eyebrow">Que veut dire ${q.dialogue?'cet échange':'cette phrase'} ?</p>${scene?`<p class="sub" style="margin-bottom:8px"><b>${esc(q.title)}</b> — ${esc(q.context)}</p>`:''}<p class="jp" lang="ja" style="white-space:pre-line">${jp(q.jp)}</p>${a.kana?shown(kana(q.kana,q.jp)):''}${a.romaji?shown(`<p class="romaji">${roma(q.romaji)}</p>`):''}${a.fr?shown(`<p class="fr">${esc(q.fr)}</p>`):''}</div>
<div class="aids"><button type="button" data-do="hear">▶ Écouter</button>${aid('kana','Kana',a.kana)}${aid('romaji','Rōmaji',a.romaji)}${scene?'':aid('hint','Un indice',a.hint)}${aid('fr','Français',a.fr)}</div>
${a.hint&&!scene?`<div class="answer"><p><b>${esc(q.title)}</b></p><p class="expl">${esc(q.context)}</p></div>`:''}
<details class="fold" style="margin-bottom:16px"><summary>Comprendre la construction</summary><div class="in">${q.segments.map(x=>`<div class="from"><span class="jp" lang="ja">${jp(x.jp)}</span> <span class="k" lang="ja">${esc(x.kana)}</span> — ${explain(x.role)}</div>`).join('')}${[...new Set(q.notes)].map(n=>`<p>${explain(n)}</p>`).join('')}${sheetButtons(q.grammarCards)}${scene?`<p class="sub">Expression d’origine : ${q.expressionRefs.map(r=>`<a href="#expressions/${r.collection}/${r.id}" lang="ja">${jp(r.japanese)}</a>${r.adapted?' (adaptée en version polie)':''}`).join(' · ')}</p>`:''}${q.sourceRefs.length?sources(q.sourceRefs,'Les phrases des leçons qui servent d’appui'):''}</div></details>
<p class="sub" role="status" style="margin-bottom:12px">${s.empty?'Toutes les variantes de cette construction viennent de passer. Prends une autre phrase.':''}</p>
<div class="foot"><div class="go"><button type="button" class="btn" data-do="same">Même construction</button><button type="button" class="btn main" data-do="new">Autre phrase</button></div><div class="around"><button type="button" data-do="settings">Réglages</button><button type="button" data-do="finish">Terminer</button></div></div></section>`;
}
function summary(){
  const s=session,good=s.state.filter(x=>x.good===true).length,bad=s.items.filter((q,i)=>s.state[i].good===false),none=s.items.length-good-bad.length,buttons=(first,rest)=>`<div class="btns">${first}<button type="button" class="btn${first?'':' main'}" data-do="start">${rest}</button><button type="button" class="btn" data-do="settings">Réglages</button></div>`;
  if(s.gen)return `<section class="work is-hasard"><h2>Exploration terminée</h2><p style="margin-bottom:16px">${many(s.seen,'phrase vue','phrases vues')}, sans score.</p>${buttons('','Recommencer')}</section>`;
  return `<section class="work is-${s.p.act}"><h2>Séance terminée</h2><p class="context">${esc(s.label)}</p><ul class="tally"><li><b>${good}</b>${good>1?'réussies':'réussie'}</li><li><b>${bad.length}</b>à revoir</li>${none?`<li><b>${none}</b>sans réponse</li>`:''}</ul>${bad.length?`<h2>À revoir</h2><ul class="again">${bad.map(q=>`<li>${line(q)}</li>`).join('')}</ul>`:''}${buttons(bad.length?'<button type="button" class="btn main" data-do="retry">Reprendre ce qui est à revoir</button>':'','Nouvelle séance')}</section>`;
}
// Une phrase d'exercice à part, entièrement découverte.
function single(q){
  const dictee=q.type==='dictee',lesson=q.id.split('-')[0];
  return `<section class="work is-${dictee?'ecouter':'traduire'}"><div class="card-head"><h2>${dictee?'Dictée':'Phrase à traduire'} · leçon ${number(lesson)}</h2>${star(q.id)}</div><div class="ask">${lines(text(q.row),q.id)}</div>${checks(q.notes)}<div class="btns"><a class="btn main" href="#atelier/${lesson}/${dictee?'dictees':'traduire'}">M’entraîner sur ${dictee?'les dictées':'les phrases'} de cette leçon →</a><a class="btn" href="#lecons/${lesson}">Ouvrir la leçon ${number(lesson)}</a></div></section>`;
}
const VIEWS={listening,dictee:listening,vocab:word,grammar:form,particles:particle,constructions:build,traduire:translate};

// ——— Affichage et gestes ———
function draw(){
  // Les replis ouverts le restent quand on redessine le même écran.
  const mine=`${view}/${alone?.id||step}/${session?.i}/${session?.seen}`,open=main.dataset.view===mine?[...main.querySelectorAll('details[open]>summary')].map(x=>x.textContent):[];
  if(view==='choix')choose();
  else if(view==='phrase')main.innerHTML=`<div class="page" style="padding-top:20px">${single(alone)}</div>`;
  else if(view==='seance')main.innerHTML=`<div class="page" style="padding-top:20px">${session.over?summary():session.gen?random(current()):VIEWS[current().type](current())}</div>`;
  else if(!course){main.innerHTML=failed?'<div class="soon"><p>Le parcours n’a pas pu être chargé.</p><p><button type="button" class="play" data-do="reload">Réessayer</button></p></div>':'<p class="muted" style="padding:30px 0">Chargement du parcours…</p>';if(!failed)need('parcours.json');return;}
  else main.innerHTML=`<div class="page">${parcours.view(course,step,{explain,sheets:sheetButtons,tile,shuffle:work.shuffle})}</div>`;
  main.dataset.view=mine;for(const d of main.querySelectorAll('details'))if(open.includes(d.querySelector('summary').textContent))d.open=true;
  if(view!=='parcours')ctx.back();
}
// Nouvel écran : on repart du haut, et l'écoute se lance si c'est demandé.
function enter(){draw();scrollTo(0,0);if(view==='seance'&&!session.over&&session.p.act==='ecouter'&&session.p.auto)audio.play([say(current())]);}
// Amène la correction au-dessus de la barre du bas.
function settle(){const a=$('.work>.answer'),f=$('.foot');if(!a||!f)return;const r=a.getBoundingClientRect(),over=r.bottom+14-(innerHeight-f.offsetHeight);if(over>0)scrollBy(0,Math.min(over,r.top-14));}
// Le japonais à lire quand la réponse est juste : la phrase entière, particule remise à sa place.
export function voiceOf(q,s){
  if(q.type==='particles'){
    if(q.activity==='Comparer')return q.texts[Math.max(0,q.options.findIndex(o=>q.accepted.includes(o.value)))].kana;
    const t=q.texts.at(-1).kana;return t.replace(/［[^］]*］/,s.options[s.choice].value);
  }
  return q.type==='grammar'?q.part.kana:q.activity==='Ordonner'?s.voice():s.options[s.choice].kana;
}
const heard=(good,text)=>audio.result(good,{text});
function answer(good){state().shown=true;mark(good);draw();settle();heard(good,good&&voiceOf(current(),state()));}
function roll(same){
  audio.stop();let q=session.gen.draw(same);session.empty=false;
  if(!q&&!same){session.gen.resetHistory();q=session.gen.draw(false);}
  if(!q){session.empty=true;draw();return;}
  session.items=[q];session.seen++;Object.assign(session.aids,{fr:false,hint:false});draw();scrollTo(0,0);
}
const begun=()=>session&&!session.over&&(session.i>0||session.seen>1||session.state.some(s=>s.shown||s.good!==undefined||s.order?.length));
const DO={
  start(){if(view==='choix'&&begun())ctx.dialog('Remplacer la séance en cours ?','<p>Ta progression dans cette séance sera perdue. Ce que tu as marqué « à revoir » est gardé.</p><div class="btns" style="margin-top:16px"><button type="button" class="btn main" data-do="replace">Nouvelle séance</button><button type="button" class="btn" data-close>Garder la séance en cours</button></div>');else start();},
  replace(){ctx.close();start();},resume(){view='seance';draw();scrollTo(0,0);},settings(){audio.stop();view='choix';draw();scrollTo(0,0);},reload(){failed='';draw();},
  retry(){start(session.items.filter((q,i)=>session.state[i].good===false));},
  next(){audio.stop();if(session.i<session.items.length-1)session.i++;else session.over=true;enter();},prev(){audio.stop();session.i--;enter();},
  show(){state().shown=true;draw();settle();},known(){mark(true);DO.next();},again(){mark(false);DO.next();},
  pick(i){const s=state();s.choice=+i;answer(s.right(+i));},put(i){state().order.push(+i);draw();},take(k){state().order.splice(+k,1);draw();},verify(){answer(state().right());},
  hear(){audio.play([{text:session.gen?current().jp:state().voice()}]);},listen(){audio.play([say(current())]);},
  // Le ralenti ne vaut que pour cette écoute : la vitesse est lue au lancement.
  slow(){const r=settings.rate;settings.rate=r*.7;try{audio.play([say(current())]);}finally{settings.rate=r;}},
  aid(k){const a=session.gen?session.aids:state().aids;a[k]=!a[k];draw();},
  new(){roll(false);},same(){roll(true);},finish(){audio.stop();session.over=true;enter();}};
export function act(name,arg,byKeyboard){
  if(name[0]==='p'&&/^p[A-Z]/.test(name)){
    if(name!=='pAids')audio.stop();const to=parcours.act(course,step,name,arg,work.shuffle);draw();
    if(to==='answer'){settle();if(name==='pCheck'){const r=parcours.outcome(course,step,work.shuffle);heard(r.good,r.text);}}else if(to==='exercise')$('#exercise').scrollIntoView();
  }else DO[name]?.(arg);
  // Au clavier, on garde un point de départ après le changement d'écran.
  if(byKeyboard&&!document.querySelector('dialog[open]'))($(`[data-do="${name}"][data-arg="${arg}"]:not(:disabled)`)||(name==='aid'||name==='pAids'?$(`[data-do="${name}"]`):null)||$('.work [data-do=put]:not(:disabled)')||$('.go .main:not(:disabled)')||$('.work button:not(:disabled)')||$('.setup input:checked'))?.focus({preventScroll:true});
}
export function changed(t){
  if(t.dataset.check)prefs[t.dataset.check]=t.checked;
  else if(t.dataset.pref)prefs[t.dataset.pref]=+t.value;
  else if(t.name&&t.closest('.setup'))prefs[t.name]=t.name==='count'?+t.value:t.value;
  else return;
  if(t.name==='act')prefs.review=false;
  save();const again=t.dataset.check?`[data-check="${t.dataset.check}"]`:t.dataset.pref?`[data-pref="${t.dataset.pref}"]`:`[name="${t.name}"]:checked`,y=scrollY;
  draw();$(again)?.focus({preventScroll:true});scrollTo(0,y);
}
export function typed(t){if(t.dataset.gap!==undefined&&view==='parcours'){const b=$('[data-do="pCheck"]');if(b)b.disabled=!parcours.type(course,step,+t.dataset.gap,t.value,work.shuffle);}}
export function submit(t){if(t.dataset.gap!==undefined&&view==='parcours'&&!$('[data-do="pCheck"]')?.disabled)$('[data-do="pCheck"]')?.click();}
export const HELP=`<p>Choisis une activité, les leçons à travailler, puis « Commencer ».</p>
<h3>Les six activités</h3><p><b>Écouter</b> : une phrase sans son texte, que tu découvres ligne par ligne. <b>Mots</b> : des cartes à retourner. <b>Traduire</b> : les phrases d’exercice des leçons. <b>Particules et formes</b> et <b>Construire</b> : le carnet corrige et explique. <b>Au hasard</b> : des phrases nouvelles, composées par tirage au sort dans des modèles vérifiés, sans score.</p>
<h3>Pendant la séance</h3><p>La barre du bas porte toujours le bouton utile. Tu peux revenir en arrière, ouvrir les réglages ou une leçon, puis reprendre où tu en étais. Recharger la page efface la séance.</p>
<h3>À revoir</h3><p>Une erreur, ou une carte marquée « À revoir », entre dans une liste gardée sur cet appareil. Une bonne réponse l’en retire. Dès que la liste contient quelque chose, une case permet de ne travailler que cela.</p>
<h3>Le parcours</h3><p>« Commander et compter » se suit à part : six situations au restaurant et en boutique, expliquées puis pratiquées.</p>`;

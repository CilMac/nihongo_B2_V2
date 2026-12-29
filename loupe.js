// La loupe : fenêtre de recherche dans tout le carnet. Un champ, un onglet par rubrique, des filtres là où ils servent.
// Les calculs sont dans recherche.js ; le modèle est la loupe du carnet d'anglais.
'use strict';
import {esc,jp,roma,tidy} from './texte.js?v=56028099';
import {settings,set,isFavorite} from './reglages.js?v=56028099';
import * as R from './recherche.js?v=56028099';
import * as dictee from './dictee.js?v=56028099';
const PAGE=40,NEAR=60,LAST=98,box=document.querySelector('#search'),$=id=>box.querySelector('#s-'+id);
const FILES={dictionnaire:'dictionnaire',exercices:'exercices',expressions:'expressions',grammaire:'grammaire',manuel:'manuel',particules:'particules',guide:'guide',reperes:'guide-reperes',amis:'amis'};
// Rubriques que la plage de leçons concerne.
const BY_LESSON=['lecons','exercices'];
const START={query:'',tab:'tout',browse:null,refine:{},from:1,to:LAST,place:'',fav:false,shown:PAGE,near:false};
let S={...START},ctx=null,result=null,timer=0,ready=null,loaded=false;
const n=x=>x.toLocaleString('fr-FR'),many=(k,one,more)=>`${n(k)} ${k>1?more:one}`;
const recent=()=>Array.isArray(settings.recherches)?settings.recherches.filter(x=>typeof x==='string'):[];
function remember(){const v=S.query.trim();if(v&&result?.query.terms.length)set('recherches',[v,...recent().filter(x=>x!==v)].slice(0,8));}
export const forget=()=>set('recherches',[]);

// Tous les contenus, lus une fois ; un échec n'est pas gardé.
export const prepare=()=>ready??=(async()=>{
  const d={lecons:ctx.lessons()};await Promise.all(Object.entries(FILES).map(async([k,f])=>{d[k]=await ctx.data(f+'.json');}));R.build(d);loaded=true;
})().catch(e=>{ready=null;throw e;});

// ——— Une ligne de résultat ———
const star=id=>{const on=isFavorite(id),t=on?'Retirer des favoris':'Ajouter aux favoris';return `<button type="button" class="fav" data-fav="${esc(id)}" aria-pressed="${on}" aria-label="${t}" title="${t}">${on?'★':'☆'}</button>`;};
export function phraseRow(d,q=null,soft=false){
  const p=d.p,h=(k,t)=>R.highlight(k,t,q,soft),ref=d.ref?` data-ref="${d.ref}"`:'';
  return `<article class="sr-row${soft?' sr-near':''}"><div class="sr-text"><a class="sr-link" data-panel lang="ja" href="${esc(d.href)}">${h('jp',p.jp)}</a><button type="button" class="sr-kana" lang="ja" data-say="${esc(d.say)}"${ref} aria-label="Écouter : ${esc(p.kana||p.jp)}">${h('kana',p.kana||p.jp).replace(/<span class="kanji">|<\/span>/g,'')}</button><p class="sr-romaji">${h('romaji',p.romaji)}</p><p class="sr-fr">${h('fr',p.fr)}</p><p class="sr-meta">${tidy(d.loc)}</p></div><div class="sr-actions"><button type="button" class="sr-say" data-say="${esc(d.say)}"${ref} aria-label="Écouter : ${esc(p.kana||p.jp)}" title="Écouter">♪</button>${d.id?star(d.id):''}</div></article>`;
}
function row({d,field},soft=false){
  const q=result?.query;if(d.p)return phraseRow(d,q,soft);
  // Fiche, chapitre ou tableau : son titre, et le passage qui répond quand ce n'est pas le titre.
  let extract='';const p=field?.i>0&&d.parts[field.i];
  if(typeof p==='string')extract=`<p class="sr-extract">${R.highlight('texte',R.excerpt(p,q),q,soft)}</p>`;
  else if(p)extract=`<p class="sr-extract"><span lang="ja">${R.highlight('jp',p.jp,q,soft)}</span> <i>${R.highlight('romaji',p.romaji,q,soft)}</i>${p.fr?` — ${R.highlight('fr',p.fr,q,soft)}`:''}</p>`;
  return `<article class="sr-row${soft?' sr-near':''}"><div class="sr-text"><a class="sr-link is-title" data-panel href="${esc(d.href)}">${R.highlight('texte',d.title,q,soft)}</a>${extract}<p class="sr-meta">${tidy(d.loc)}</p></div><div class="sr-actions">${d.id?star(d.id):''}</div></article>`;
}

// ——— Accueil de chaque onglet, sans recherche ———
const chips=l=>`<div class="sr-chips">${l.join('')}</div>`,tryChip=x=>`<button type="button" class="sr-chip"${/[ぁ-ヿ一-龯]/.test(x)?' lang="ja"':''} data-s="try" data-arg="${esc(x)}">${esc(x)}</button>`;
const home=(title,body,extra='')=>`<section class="sr-home"><h3>${title}${extra}</h3>${body}</section>`,count=k=>` <span class="count">${n(k)}</span>`;
const index=(l,cols)=>`<ul class="sr-index${cols?' sr-columns':''}">${l.map(([href,text,num])=>`<li><a data-panel href="${esc(href)}">${num?`<span class="sr-num">${num}</span>`:''}<span>${text}</span></a></li>`).join('')}</ul>`;
const HELP=`<details class="s-help"><summary>Comment fonctionne la recherche</summary><ul>
<li>Tape en <strong>japonais</strong> (kanji ou kana), en <strong>rōmaji</strong> ou en <strong>français</strong> : « 水 », « みず », « mizu » et « eau » mènent au même mot.</li>
<li>Les mots sont cherchés <strong>entiers</strong> : « ame » (la pluie) ne ramène pas « dame ». Un <strong>kanji</strong>, lui, est trouvé partout où il figure.</li>
<li>En rōmaji, écris « ō » ou « ou » ; « tokyo » trouve aussi Tōkyō. En français, les accents sont facultatifs.</li>
<li>Plusieurs mots doivent figurer dans la même phrase ; entre guillemets, la suite exacte : "desu ka".</li>
<li><strong>Toutes les formes</strong> (case cochée d’office) : « tabemashita » trouve aussi <span lang="ja">食べる</span> (taberu), <span lang="ja">食べたい</span> (tabetai)… Les formes sont calculées à partir des verbes et des adjectifs en い (i) du dictionnaire. Décoche la case, ou mets des guillemets, pour ne chercher que le mot exact.</li>
<li>Les mots qui <strong>commencent</strong> par ta recherche sont rangés à part, sous « Mots proches » ; leur compteur est précédé de « ~ ».</li>
<li>L’onglet <strong>Exercices</strong> réunit les phrases à traduire et les dictées de l’Atelier. Touche une phrase pour l’ouvrir dans l’Atelier.</li></ul></details>`;
function welcome(C){
  if(S.tab==='tout'){
    const r=recent(),cards=[['dictionnaire',many(C.dictionnaire.total,'mot','mots'),'Par kana ou par nature : noms, verbes, adjectifs…'],['lecons',`${C.lecons.length} leçons`,'Les titres des leçons ; recherche dans leurs phrases, sur une plage de leçons.'],['exercices',many(C.exercices.total,'phrase','phrases'),'Les phrases à traduire et les dictées de l’Atelier.'],['expressions',many(C.expressions.reduce((t,e)=>t+e.total,0),'expression','expressions'),'Quotidien, familier et dramas, par situation.'],['grammaire',many(C.grammaire.reduce((t,g)=>t+g.sheets.length,0),'page','pages'),'Les fiches, les fondements du japonais et le tableau des particules.'],['guide','12 situations','Phrases et mots, grammaire pour parler et tableaux.'],['amis',`${C.amis.length} situations`,'Les conversations de CilMac, Plume et Mayu.']];
    return (r.length?home('Recherches récentes ',chips(r.map(tryChip)),'<button type="button" class="sr-forget" data-s="forget">Effacer</button>'):'')
      +home('Pour essayer',chips(['水','ohayō','manger','tabemashita','il y a','すみません','restau'].map(tryChip)))
      +home('Parcourir une rubrique',`<div class="sr-cards">${cards.map(([s,k,t])=>`<button type="button" class="sr-card sr-src-${s}" data-s="tab" data-arg="${s}"><strong>${R.SOURCES[s]}</strong><span class="sr-card-count">${k}</span><span class="sr-card-text">${t}</span></button>`).join('')}</div>`)+HELP;
  }
  if(S.tab==='dictionnaire'){
    const {kana,cats}=C.dictionnaire,cell=k=>k===' '?'<span></span>':`<button type="button" lang="ja" data-s="browse" data-arg="kana|${k}"${kana.get(k)?'':' disabled'} aria-label="${k} : ${many(kana.get(k)||0,'mot','mots')}"><strong>${k}</strong><small>${kana.get(k)||0}</small></button>`;
    return home('Par kana',`<div class="sr-kanas">${R.KANA.map(l=>`<div>${[...l].map(cell).join('')}</div>`).join('')}<div>${cell('ん')}</div></div><p class="s-note">Dans l’ordre du syllabaire ; が (ga) est rangé avec か (ka), ぱ (pa) avec は (ha).</p>`)
      +home('Par nature',chips(cats.map(([c,k])=>`<button type="button" class="sr-chip" data-s="browse" data-arg="cat|${esc(c)}">${tidy(c[0].toUpperCase()+c.slice(1))}${count(k)}</button>`)));
  }
  if(S.tab==='lecons')return home(`Les ${C.lecons.length} leçons`,`<p class="s-note">Tape un mot pour chercher dans leurs phrases ; tu pourras alors limiter la recherche à une plage de leçons.</p><ol class="sr-index sr-columns">${C.lecons.map(l=>`<li><a data-panel href="#lecons/${l.id}"><span class="sr-num">${l.number}</span><span><span class="sr-ja" lang="ja">${jp(l.titre.jp)}</span><small>${roma(l.titre.romaji)} · ${esc(l.titre.fr)}</small></span></a></li>`).join('')}</ol>`);
  if(S.tab==='exercices')return home('Par exercice',chips(C.exercices.cats.map(([c,k])=>`<button type="button" class="sr-chip" data-s="browse" data-arg="cat|${esc(c)}">${tidy(c)}${count(k)}</button>`)))
    +home('Par leçon',`<p class="s-note">Le numéro de la leçon, puis son nombre de phrases. Les leçons absentes n’en ont pas.</p>`+chips(C.exercices.lecons.map(([l,k])=>`<button type="button" class="sr-chip" data-s="browse" data-arg="group|${l}" aria-label="Leçon ${l.slice(1)} : ${many(k,'phrase','phrases')}">${l.slice(1)}${count(k)}</button>`)));
  if(S.tab==='expressions')return C.expressions.map(e=>home(esc(e.label)+count(e.total),chips([`<button type="button" class="sr-chip sr-strong" data-s="browse" data-arg="group|${e.id}">Toutes</button>`,...e.cats.map(([c,t,k])=>`<button type="button" class="sr-chip" data-s="browse" data-arg="group|${e.id}|${esc(c)}">${tidy(t)}${count(k)}</button>`)]))).join('');
  if(S.tab==='grammaire')return C.grammaire.map(g=>home(tidy(g.label)+count(g.sheets.length),index(g.sheets.map(d=>[d.href,tidy(d.title),d.num])))).join('');
  if(S.tab==='guide'){
    const groups=[...new Set(C.guide.tableaux.map(d=>d.family))];
    return C.guide.familles.map(([t,l])=>home(tidy(t),index(l.map(s=>['#guide/'+s.id,`${s.icon} ${tidy(s.title)}`]),true))).join('')
      +home('Grammaire, mots et repères',index([['#guide/grammaire','Grammaire pour parler'],['#guide/mots','Vocabulaire par thème'],['#guide/lexique','Lexique'],['#guide/tableaux','Tous les tableaux']],true))
      +home('Les tableaux'+count(C.guide.tableaux.length),groups.map(g=>{const l=C.guide.tableaux.filter(d=>d.family===g);return `<details class="sr-fold"><summary>${tidy(g)}${count(l.length)}</summary>${index(l.map(d=>[d.href,tidy(d.title)]),true)}</details>`;}).join(''));
  }
  return C.amis.map(s=>home(tidy(s.title),index(s.levels.map(l=>[`#amis/${s.id}/${l.id}`,`${tidy(l.title)} <small>${l.suites.length} suites</small>`]),true))).join('');
}
const LABEL=b=>b.kana?`${b.kana} (${{あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n'}[b.kana]})`:b.source==='exercices'&&b.group?`Leçon ${b.group.slice(1)}`:b.group?R.catalog().expressions.filter(e=>e.id===b.group).map(e=>e.label+(b.cat?' · '+e.cats.find(c=>c[0]===b.cat)[1]:''))[0]:b.cat[0].toUpperCase()+b.cat.slice(1);
const more=(total)=>total>S.shown?`<button type="button" class="sr-more" data-s="more">Afficher ${Math.min(PAGE,total-S.shown)} de plus (${n(total-S.shown)} restants)</button>`:'';
function browsing(){
  const l=R.browse({...S.browse,favorites:S.fav});
  return `<div class="sr-browse"><button type="button" class="sr-back" data-s="unbrowse">← ${R.SOURCES[S.browse.source]}</button><h3>${tidy(LABEL(S.browse))}${count(l.length)}</h3></div>${l.slice(0,S.shown).map(d=>phraseRow(d)).join('')||'<p class="s-none">Aucune entrée ici avec ces filtres.</p>'}${more(l.length)}`;
}

// ——— Filtres et affinage ———
const kindOf=d=>S.tab==='dictionnaire'||S.tab==='exercices'?d.cat:S.tab==='expressions'?d.group:S.tab==='guide'?{mot:'Mots',phrase:'Phrases'}[d.kind]||'Repères':'';
const refined=m=>!S.refine[S.tab]||kindOf(m.d)===S.refine[S.tab];
function refineChips(g){
  const l=[...g.main,...g.near],m=new Map();for(const x of l){const k=kindOf(x.d);if(k)m.set(k,(m.get(k)||0)+1);}
  if(m.size<2)return '';const name=k=>S.tab==='expressions'?R.catalog().expressions.find(e=>e.id===k).label:k[0].toUpperCase()+k.slice(1);
  return `<div class="sr-chips sr-refine" role="group" aria-label="Affiner">${[['','Tout',l.length],...[...m].sort((a,b)=>b[1]-a[1]).map(([k,c])=>[k,name(k),c])].map(([k,t,c])=>`<button type="button" class="sr-chip" data-s="refine" data-arg="${esc(k)}" aria-pressed="${(S.refine[S.tab]||'')===k}">${tidy(t)}${count(c)}</button>`).join('')}</div>`;
}
function filters(has){
  if(!has&&!S.browse)return '';
  const options=v=>Array.from({length:LAST},(_,i)=>`<option${i+1===+v?' selected':''}>${i+1}</option>`).join(''),off=(what,t)=>`<button type="button" class="s-clear" data-s="clear" data-arg="${what}">${t} ×</button>`,ranged=+S.from!==1||+S.to!==LAST;
  const spots=R.catalog().guide.familles.flatMap(f=>f[1]).map(s=>[s.id,s.title]).concat([['reperes','Grammaire et tableaux']]);
  return (has&&BY_LESSON.includes(S.tab)?`<label>Leçons de <select id="s-from" aria-label="Première leçon">${options(S.from)}</select> à <select id="s-to" aria-label="Dernière leçon">${options(S.to)}</select></label>`:'')
    +(has&&S.tab==='guide'?`<label>Partie <select id="s-place"><option value="">Tout le Guide</option>${spots.map(([id,t])=>`<option value="${id}"${S.place===id?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`:'')
    +(has?`<label title="Une forme ramène aussi les autres formes du même mot"><input type="checkbox" id="s-forms"${settings.formes?' checked':''}> <span>Toutes les formes <small>(tabemashita → taberu)</small></span></label>`:'')
    +`<label><input type="checkbox" id="s-fav"${S.fav?' checked':''}> Seulement mes favoris</label>`
    +(has&&!BY_LESSON.includes(S.tab)&&ranged?off('range',`Leçons ${Math.min(S.from,S.to)} à ${Math.max(S.from,S.to)}`):'')+(has&&S.tab!=='guide'&&S.place?off('place','Guide : '+esc(spots.find(x=>x[0]===S.place)[1])):'');
}

// ——— Tout redessiner ———
function run(){
  if(!loaded)return;
  result=R.select({query:S.query,from:S.from,to:S.to,place:S.place,favorites:S.fav,forms:settings.formes});
  const q=result.query,G=result.groups,has=q.terms.length>0,word=esc(q.raw),C=R.catalog(),sum=(l,f)=>l.reduce((t,x)=>t+f(x),0);
  if(S.browse&&S.browse.source!==S.tab)S.browse=null;if(has)S.browse=null;
  const sizes={tout:0,dictionnaire:C.dictionnaire.total,lecons:C.lecons.length,exercices:C.exercices.total,expressions:sum(C.expressions,e=>e.total),grammaire:sum(C.grammaire,g=>g.sheets.length),guide:12,amis:C.amis.length};
  const badge=(k,m,c)=>!has?(sizes[k]?`<span class="count is-size">${n(sizes[k])}</span>`:''):m?`<span class="count">${n(m)}</span>`:c?`<span class="count is-near" title="mots proches">~${n(c)}</span>`:'<span class="count">0</span>';
  const tabs=[['tout','Tout',result.total,sum(Object.values(G),g=>g.near.length)],...Object.entries(R.SOURCES).map(([s,l])=>[s,l,G[s].main.length,G[s].near.length])];
  $('tabs').innerHTML=tabs.map(([k,l,m,c])=>`<button type="button" role="tab" id="s-tab-${k}" data-s="tab" data-arg="${k}" aria-selected="${S.tab===k}" tabindex="${S.tab===k?0:-1}" class="sr-src-${k}${has&&!m&&!c?' is-empty':''}">${l}${badge(k,m,c)}</button>`).join('');
  $('filters').innerHTML=filters(has);
  let html='',status='';
  if(!has)html=S.browse?browsing():welcome(C);
  else if(S.tab==='tout'){
    const parts=Object.entries(R.SOURCES).filter(([s])=>G[s].main.length||G[s].near.length).map(([s,label])=>{
      const g=G[s],soft=!g.main.length,l=soft?g.near:g.main,rest=g.near.length&&!soft?many(g.near.length,'mot proche','mots proches'):'';
      return `<section class="sr-group sr-src-${s}"><h3>${label} <span class="count${soft?' is-near':''}">${soft?'~':''}${n(l.length)}</span>${soft?` <small>${l.length>1?'mots proches seulement':'mot proche seulement'}</small>`:''}</h3>${l.slice(0,3).map(m=>row(m,soft)).join('')}${l.length>3||rest?`<button type="button" class="sr-more" data-s="tab" data-arg="${s}">Voir ${l.length>3?soft?many(l.length,'mot proche','mots proches'):many(l.length,'résultat','résultats'):'la rubrique'}${rest?' et '+rest:''} →</button>`:''}</section>`;
    });
    status=result.total?`${many(result.total,'résultat','résultats')} pour « ${word} »`:parts.length?`Aucun mot entier « ${word} ». Voici les mots proches.`:'';
    html=parts.join('')||`<p class="s-none">Aucun résultat pour « ${word} ». Vérifie l’orthographe, ou tape seulement le début du mot.</p>`;
  }else{
    const g=G[S.tab],main=g.main.filter(refined),close=g.near.filter(refined);
    status=main.length?`${many(main.length,'résultat','résultats')} dans « ${R.SOURCES[S.tab]} »`:`Aucun mot entier « ${word} » dans « ${R.SOURCES[S.tab]} ».`;
    html=refineChips(g)+main.slice(0,S.shown).map(m=>row(m)).join('')+more(main.length)
      +(close.length?`<details class="sr-nearby"${S.near||!main.length?' open':''}><summary>Mots proches : commencent par « ${word} » ou le contiennent · ${n(close.length)}</summary>${close.slice(0,NEAR).map(m=>row(m,true)).join('')}${close.length>NEAR?`<p class="s-note">Les ${NEAR} premiers seulement : précise ta recherche.</p>`:''}</details>`:'')
      +(main.length||close.length?'':'<p class="s-none">Rien dans cette rubrique. Essaie l’onglet « Tout », ou retire un filtre.</p>');
  }
  if(q.forms&&q.bases.length)status+=`<span class="s-forms">Avec toutes les formes de <span lang="ja">${q.bases.slice(0,4).map(b=>`<strong>${esc(b)}</strong>`).join(', ')}</span>${q.bases.length>4?'…':''}</span>`;
  box.dataset.tab=S.tab;$('status').innerHTML=tidy2(status);$('results').innerHTML=html;$('results').setAttribute('aria-labelledby','s-tab-'+S.tab);
}
// Espaces insécables des guillemets, dans un texte déjà échappé.
const tidy2=t=>t.replace(/« /g,'«\u00a0').replace(/ »/g,'\u00a0»');
const top=()=>{box.scrollTop=0;};

export async function open(query){
  if(query!==undefined)S={...START,query};
  $('q').value=S.query;if(!box.open)box.showModal();
  if(!loaded){$('results').innerHTML='<p class="s-none">Chargement du carnet…</p>';try{await prepare();}catch(e){console.error(e);$('results').innerHTML='<p class="s-none">La recherche n’a pas pu être chargée.<br><button type="button" class="play" data-s="retry">Réessayer</button></p>';return;}}
  run();$('q').focus();$('q').select();
}
export const isOpen=()=>box.open;
// Pour revenir à la recherche exactement où on l'a quittée.
export const snapshot=()=>({state:{...S,refine:{...S.refine}},y:box.scrollTop});
export async function restore(s){S={...START,...s.state};await open();box.scrollTop=s.y;$('q').blur();}
export function init(context){
  ctx=context;
  const changed=()=>{S.query=$('q').value;S.shown=PAGE;S.refine={};S.near=false;run();top();};
  $('q').oninput=()=>{clearTimeout(timer);timer=setTimeout(changed,120);};
  $('q').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();clearTimeout(timer);changed();remember();$('q').blur();}};
  box.addEventListener('change',e=>{
    const t=e.target,id=t.id.slice(2);
    if(id==='from'||id==='to')S[id]=+t.value;else if(id==='place')S.place=t.value;else if(id==='fav')S.fav=t.checked;else if(id==='forms')set('formes',t.checked);else return;
    S.shown=PAGE;run();$(id)?.focus({preventScroll:true});
  });
  box.addEventListener('toggle',e=>{if(e.target.matches('.sr-nearby'))S.near=e.target.open;},true);
  box.addEventListener('click',e=>{
    if(e.target===box){box.close();return;}
    if(e.target.closest('[data-panel]')){remember();return;}
    const b=e.target.closest('[data-s]');if(!b)return;const a=b.dataset.arg;
    ({tab(){remember();S.tab=a;S.browse=null;S.shown=PAGE;S.near=false;run();top();$('tab-'+a).focus({preventScroll:true});},
      try(){$('q').value=a;changed();},forget(){forget();run();},retry(){open();},
      browse(){const [k,v,c]=a.split('|');S.browse={source:S.tab,[k]:v,...c&&{cat:c}};S.shown=PAGE;run();top();box.querySelector('.sr-back').focus({preventScroll:true});},
      unbrowse(){S.browse=null;S.shown=PAGE;run();top();},refine(){S.refine[S.tab]=a;S.shown=PAGE;run();},
      more(){S.shown+=PAGE;run();},clear(){if(a==='range'){S.from=1;S.to=LAST;}else S.place='';run();}})[b.dataset.s]?.();
  });
  // Onglets au clavier : flèches, Début et Fin.
  $('tabs').addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const l=[...$('tabs').children],i=l.indexOf(e.target);if(i<0)return;e.preventDefault();
    l[e.key==='Home'?0:e.key==='End'?l.length-1:(i+(e.key==='ArrowRight'?1:-1)+l.length)%l.length].click();
  });
  box.addEventListener('close',()=>{clearTimeout(timer);dictee.close();});
  dictee.attach($('q'));
}

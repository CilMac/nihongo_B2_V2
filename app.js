// Carnet Nihongo, version 2 : en-tête, adresses, réglages, fenêtres, écoute.
'use strict';
import {esc,jp,lines,roma,spoken} from './texte.js?v=56028099';
import {settings,set,toggleFavorite,listFavorites,reviewKinds} from './reglages.js?v=56028099';
import * as audio from './audio.js?v=56028099';
import * as lecons from './lecons.js?v=56028099';
import * as dico from './dictionnaire.js?v=56028099';
import * as atelier from './atelier.js?v=56028099';
import * as grammaire from './grammaire.js?v=56028099';
import * as expressions from './expressions.js?v=56028099';
import * as cinq from './cinq.js?v=56028099';
import * as amis from './amis.js?v=56028099';
import * as guide from './guide.js?v=56028099';
import {analysis} from './decorticage.js?v=56028099';
import {watch} from './ecoute.js?v=56028099';
import * as loupe from './loupe.js?v=56028099';
import * as reglages from './reglages-fenetre.js?v=56028099';
import * as infos from './infos.js?v=56028099';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],main=$('#main');
const TABS={lecons:['Leçons',98],dictionnaire:['Dictionnaire',2543],grammaire:['Grammaire',30],atelier:['Atelier'],guide:['Guide de conversation'],expressions:['Expressions',237],amis:['Entre amis',4]};
let lessons=[],toastTimer=0;
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,3200);}
// Chaque fichier n'est lu qu'une fois ; un échec n'est pas gardé, on peut réessayer.
const cache=new Map();
function data(file){
  if(!cache.has(file))cache.set(file,fetch('data/'+file,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(file);return r.json();}).catch(e=>{cache.delete(file);throw e;}));
  return cache.get(file);
}
const route=()=>{const [tab,id='',detail='',line='']=location.hash.slice(1).split('/');return {tab:Object.hasOwn(TABS,tab)?tab:'lecons',id,detail,line};};

function nav(){
  const n=k=>TABS[k][1]?`<span class="count">${TABS[k][1].toLocaleString('fr-FR')}</span>`:'';
  const here=route().tab,button=k=>`<button type="button" data-go="${k}"${k===here?' aria-current="page"':''}>${TABS[k][0]}${n(k)}</button>`;
  $('#nav').innerHTML=Object.keys(TABS).map(button).join('');
  $('#rubrics').open=false;$('#rubrics').innerHTML=`<summary>≡ ${TABS[here][0]} ${n(here)}</summary><div>${Object.keys(TABS).filter(k=>k!==here).map(button).join('')}</div>`;
}
// Chemin de retour : d'où l'on vient quand un lien mène d'une rubrique à l'autre, avec la position et les replis ouverts.
const trail=[],AT={lecons:'à la leçon',dictionnaire:'au dictionnaire',grammaire:'à la grammaire',atelier:'à l’atelier',guide:'au guide',expressions:'aux expressions',amis:'aux dialogues',recherche:'à la recherche',favoris:'aux favoris',reglages:'aux réglages'};
const here=()=>location.hash||`#lecons/${settings.lecon}`,tabOf=hash=>hash.slice(1).split('/')[0];
// panel : le lien part de la recherche, des favoris ou des réglages ; le retour les rouvre tels qu'on les a quittés.
function remember(to,panel){
  const from=here(),tab=tabOf(from);if(!panel&&(to===from||tabOf(to)===tab&&tab!=='dictionnaire'))return;
  trail.push({from,to,panel,y:scrollY,state:{...dico.state},open:[...main.querySelectorAll('.card details[open]')].map(d=>d.closest('.card').id)});
  if(tabOf(to)==='dictionnaire')dico.reset();
}
function comeBack(){
  while(trail.length&&trail.at(-1).to!==here()){const t=trail.pop();if(t.from===here())return t;}
  return null;
}
async function restore(t){
  for(const id of t.open){const d=document.getElementById(id)?.querySelector('details');if(!d)continue;d.open=true;if(d.dataset.deco)await openAnalysis(d);}
  if(t.from!==here())return;scrollTo(0,t.y);
  const p=t.panel;if(!p)return;
  if(p.kind==='recherche')loupe.restore(p.snap);else if(p.kind==='reglages')reglages.show();else{await openSaved();saved.scrollTop=p.y;}
}
function backButton(target){
  if(!trail.length)return;const b=document.createElement('button');b.type='button';b.className='back';b.dataset.back='';b.textContent=`← Retour ${AT[trail.at(-1).panel?.kind||tabOf(trail.at(-1).from)]}`;(target||main).prepend(b);
}
const phrase=id=>{const [l,s]=id.split('-'),x=lessons.find(y=>y.id===l);return x&&[x.titre,...x.phrases].find(p=>p?.ligne===s);};
let shown='';
async function render(back=null){
  const r=route(),t=back||comeBack();nav();closePops();all('.back').forEach(b=>b.remove());
  if(t)Object.assign(dico.state,t.state);
  if(r.tab==='lecons')renderLessons(r,!t);
  else{
    audio.stop();shown='';document.title=`${TABS[r.tab][0]} · Nihongo`;
    if(r.tab==='dictionnaire'){
      const hash=location.hash;let words;
      try{words=await data('dictionnaire.json');}catch{main.innerHTML='<div class="soon"><p>Le dictionnaire n’a pas pu être chargé.</p><p><button type="button" class="play" data-retry>Réessayer</button></p></div>';return;}
      if(location.hash!==hash)return;
      dico.render(main,words,lessons,phrase,r);
    }else if(r.tab==='atelier'){
      // L'Atelier pose lui-même son bouton de retour : il redessine son écran à chaque geste.
      const ok=await atelier.render(main,{data,lessons,dialog,close:()=>$('#dialog').close(),back:()=>{all('.back').forEach(b=>b.remove());backButton();},current:()=>route().tab==='atelier'},r,!t);
      if(ok&&!t){if(r.id==='parcours'&&r.detail)main.querySelector('.steps-work')?.scrollIntoView();else scrollTo(0,0);}
      if(t)restore(t);return;
    }else if(r.tab==='grammaire'){
      const hash=location.hash;let y=0;
      try{y=await grammaire.render(main,{data,phrase,current:()=>location.hash===hash},r);}
      catch(e){console.error(e);if(location.hash===hash)main.innerHTML='<div class="soon"><p>La grammaire n’a pas pu être chargée.</p><p><button type="button" class="play" data-retry>Réessayer</button></p></div>';return;}
      if(y===null)return;
      document.title=`${grammaire.title(r)} · Nihongo`;backButton();scrollTo(0,y);if(t)restore(t);return;
    }else if(r.tab==='expressions'){
      const hash=location.hash;let list;
      try{list=await data('expressions.json');}catch{if(location.hash===hash)main.innerHTML='<div class="soon"><p>Les expressions n’ont pas pu être chargées.</p><p><button type="button" class="play" data-retry>Réessayer</button></p></div>';return;}
      if(location.hash!==hash)return;
      const card=expressions.render(main,list,{phrase,back:!!t},r);if(r.detail==='cinq')document.title='Cinq à la fois · Nihongo';scrollTo(0,0);backButton();
      if(card){card.classList.add('target');card.scrollIntoView({block:'center'});}
      if(t)restore(t);return;
    }else if(r.tab==='amis'){
      const hash=location.hash;let talks;
      try{talks=await data('amis.json');}catch{if(location.hash===hash)main.innerHTML='<div class="soon"><p>Les dialogues n’ont pas pu être chargés.</p><p><button type="button" class="play" data-retry>Réessayer</button></p></div>';return;}
      if(location.hash!==hash)return;
      document.title=`${amis.title(amis.render(main,talks,r,!!t))} · Nihongo`;
    }else if(r.tab==='guide'){
      const hash=location.hash;let spots,reperes;
      try{[spots,reperes]=await Promise.all([data('guide.json'),data('guide-reperes.json')]);}catch{if(location.hash===hash)main.innerHTML='<div class="soon"><p>Le guide n’a pas pu être chargé.</p><p><button type="button" class="play" data-retry>Réessayer</button></p></div>';return;}
      if(location.hash!==hash)return;
      const section=guide.render(main,spots,r,!!t,reperes);document.title=`${guide.title(spots,r.id)} · Nihongo`;scrollTo(0,0);backButton();
      section?.scrollIntoView({block:section.matches('details')?'start':'center'});if(t)restore(t);return;
    }
    scrollTo(0,0);backButton();
    if(r.tab==='amis'&&r.line&&!t){const card=main.querySelector(`.say[id="${CSS.escape(r.line)}"],.one[data-line="${CSS.escape(r.line)}"]`);if(card){card.classList.add('target');card.scrollIntoView({block:'center'});}}
  }
  if(t)restore(t);
}
function renderLessons(r,scroll){
  const view=lecons.choose(lessons,r.id,r.detail,settings.lecon),key=view.lessons[0].id+'-'+view.high;
  document.title=`${view.range?`Leçons ${view.low+1} à ${view.high+1}`:lecons.label(view.lessons[0])} · Nihongo`;
  // Aller à une phrase de la leçon affichée ne la redessine pas : les décorticages ouverts le restent.
  if(shown!==key+view.range){audio.stop();lecons.render(main,lessons,view);shown=key+view.range;set('lecon',view.lessons[0].id);if(!view.line)scrollTo(0,0);}
  all('.target').forEach(x=>x.classList.remove('target'));
  const card=view.line&&document.getElementById(`${view.lessons[0].id}-${view.line}`);
  backButton(card);
  if(card){card.classList.add('target');if(scroll)card.scrollIntoView({block:'center'});}
}

async function openAnalysis(details){
  const body=details.querySelector('.analysis-body');if(body.dataset.ready)return;
  const [lesson,line]=details.dataset.deco.split('-');body.innerHTML='<p class="muted">Chargement…</p>';
  try{const a=(await data(`../decorticage/${lesson}.json`))[line];if(!a)throw Error(line);body.innerHTML=analysis(a);body.dataset.ready='1';}
  catch{body.innerHTML='<p>Le décorticage n’a pas pu être chargé. Referme puis rouvre pour réessayer.</p>';}
}

let opener=null;
function dialog(title,html,from){
  const d=$('#dialog');if(!d.open)opener=from||null;
  d.querySelector('h2').innerHTML=title;d.querySelector('.dlg-body').innerHTML=html;if(!d.open)d.showModal();d.scrollTop=0;
}
$('#dialog').addEventListener('close',()=>{$('#dialog .dlg-body').innerHTML='';opener?.isConnected&&opener.focus({preventScroll:true});opener=null;});
$('#dialog').addEventListener('click',e=>{if(e.target===e.currentTarget)e.target.close();});
// Le dessin, ouvert par l'icône : un clic dessus ou à côté le referme, comme ✕ et Échap.
$('#clin-doeil').addEventListener('click',e=>{if(!e.target.closest('button'))e.currentTarget.close();});
async function showWord(id,from){
  try{
    dico.index(await data('dictionnaire.json'));const w=dico.word(id);if(!w)throw Error(id);
    dialog('Dictionnaire',`${dico.card(w,phrase,{open:true})}<p><a href="#dictionnaire/${id}">Ouvrir dans le dictionnaire →</a></p>`,from);
  }catch{toast('Ce mot n’a pas pu être chargé.');}
}
async function showSheet(id,from){
  try{
    const f=(await data('grammaire.json')).find(x=>x.id===id);if(!f)throw Error(id);
    dialog(esc(f.titre),`<p><b>${grammaire.prose(f.objectif)}</b></p><p>${grammaire.prose(f.explication)}</p><h3>Constructions</h3><div class="small">${f.constructions.map(c=>lines(c)).join('')}</div>${f.pieges?.length?`<h3>À surveiller</h3>${f.pieges.map(t=>`<p>${grammaire.prose(t)}</p>`).join('')}`:''}<p><a href="#grammaire/${id}">Ouvrir la fiche complète →</a></p>`,from);
  }catch{toast('Cette fiche n’a pas pu être chargée.');}
}
const HELPS={lecons:['Leçons : ce qu’on y fait',lecons.HELP],dictionnaire:['Dictionnaire : ce qu’on y fait',dico.HELP],grammaire:['Grammaire : ce qu’on y trouve',grammaire.HELP],atelier:['Atelier : ce qu’on y fait',atelier.HELP],guide:['Guide de conversation : ce qu’on y trouve',guide.HELP],expressions:['Expressions : ce qu’on y trouve',expressions.HELP],amis:['Entre amis : ce qu’on y fait',amis.HELP]};
// Favoris : un panneau à droite, que l'étoile ouvre et ferme. Les fichiers ne sont lus que s'ils servent.
const saved=$('#saved');
async function favoriteGroups(){
  const ids=listFavorites(),some=re=>ids.some(id=>re.test(id));
  const pick=async(re,what,load)=>{if(!some(re))return [];try{const get=await load();return ids.filter(id=>re.test(id)).map(id=>{const x=get(id);return x&&{id,...x};}).filter(Boolean);}catch(e){console.error(e);toast(`${what} n’ont pas pu être chargés.`);return [];}};
  const [words,sheets,sayings,talk,lines]=await Promise.all([
    pick(/^vocab-/,'Les mots favoris',async()=>{dico.index(await data('dictionnaire.json'));return id=>{const p=dico.word(id);return p&&{p,href:'#dictionnaire/'+id};};}),
    pick(/^G\d\d$/,'Les favoris de grammaire',async()=>{const l=await data('grammaire.json');return id=>{const f=l.find(x=>x.id===id);return f&&{title:f.titre,where:`Fiche ${f.numero}`,href:'#grammaire/'+id};};}),
    pick(/^[QF]\d{3}$/,'Les favoris des expressions',async()=>{const l=await data('expressions.json');return id=>{const p=l.find(x=>x.id===id);return p&&{p,href:`#expressions/${p.groupe}/${id}`};};}),
    pick(/^gd-/,'Les favoris du guide',async()=>{const [g,r]=await Promise.all([data('guide.json'),data('guide-reperes.json')]);return id=>{const x=guide.favorite(g,id,r);return x&&{p:x.p,href:x.href,where:x.lieu,mot:x.mot};};}),
    pick(/^am-/,'Les favoris des dialogues',async()=>{const d=await data('amis.json');return id=>{const x=amis.favorite(d,id);return x&&{p:x.p,href:x.href,where:x.lieu.replace(/ : $/,'')};};})]);
  const drills=await pick(/^N\d+-T\d+$/,'Les favoris des exercices',async()=>{const l=await data('exercices.json');return id=>{const p=l.find(x=>x.id===id);return p&&{p,href:'#atelier/'+id,where:`Leçon ${id.split('-')[0].slice(1)}`};};});
  const phrases=ids.map(id=>[id,phrase(id)]).filter(x=>x[1]).map(([id,p])=>({id,p,href:'#lecons/'+id.replace('-','/'),where:`Leçon ${id.split('-')[0].slice(1)}`}));
  return [['Phrases',phrases],['Exercices',drills],['Mots',words],['Expressions',sayings],['Guide : phrases',talk.filter(x=>!x.mot)],['Guide : mots',talk.filter(x=>x.mot)],['Entre amis',lines],['Grammaire',sheets]].filter(x=>x[1].length);
}
let drawing=0;
async function drawSaved(){
  const mine=++drawing,groups=await favoriteGroups();if(mine!==drawing)return;
  const row=({id,p,title,where,href})=>p?`<li><div><button type="button" class="jp" lang="ja"${/^N\d+-T/.test(id)?` data-ref="${id}"`:''} data-say="${esc(p.say||(p.kana?spoken(p.kana,p.romaji):p.jp))}" title="Écouter">${jp(p.jp)}</button><a href="${href}"><span class="romaji">${roma(p.romaji)}</span><br><small>${where?esc(where)+' · ':''}${esc(p.fr)} →</small></a></div>${lecons.star(esc(id))}</li>`:`<li><a href="${href}">${esc(title)}<br><small>${esc(where)}</small></a>${lecons.star(id)}</li>`;
  $('#saved-list').innerHTML=groups.map(([t,l])=>`<h3>${t} <span class="count">${l.length}</span></h3><ul class="saved small">${l.map(row).join('')}</ul>`).join('')||'<p class="saved-empty">Aucun favori pour l’instant. Touche l’étoile ☆ d’une phrase, d’une réplique, d’un mot, d’une expression ou d’une fiche pour les retrouver ici.</p>';
}
async function openSaved(){closePops();saved.hidden=false;$('#favorites').setAttribute('aria-expanded','true');await drawSaved();}
function closeSaved(){if(saved.hidden)return;saved.hidden=true;$('#favorites').setAttribute('aria-expanded','false');}
const closeAll=()=>{all('dialog[open]').forEach(d=>d.close());closeSaved();};

const closePops=()=>{all('.pop').forEach(p=>p.hidden=true);all('[data-pop]').forEach(b=>b.setAttribute('aria-expanded','false'));};
// Ce que le cadre jaune entoure : la fiche ou la ligne, à défaut les quatre lignes de la phrase, ou le mot cité dans un texte.
const spot=e=>e.closest('.card,.say,.ph,.vo li,.tb tr,.sr-row')||e.closest('.lines,.matrix td,[data-dit]');
document.addEventListener('click',e=>{
  const t=e.target,b=t.closest('button'),link=t.closest('a[href^="#"]');
  if(!t.closest('.tools'))closePops();
  if(!t.closest('#rubrics'))$('#rubrics').open=false;
  if(link){
    const from=t.closest('#search,#saved,#settings'),panel=from&&{kind:{search:'recherche',saved:'favoris',settings:'reglages'}[from.id],y:from.scrollTop,snap:from.id==='search'?loupe.snapshot():null};
    opener=null;closeAll();remember(link.hash,panel);
    // Même adresse : le navigateur ne prévient pas, on y retourne quand même.
    if(link.hash===location.hash){e.preventDefault();render();}
    return;
  }
  const said=t.closest('[data-dit]');
  // Un texte qu'on est en train de sélectionner ne se met pas à parler.
  if(said&&!b){if(getSelection().isCollapsed)audio.play([{text:said.dataset.dit,ref:said.dataset.ref,card:spot(said)}]);return;}
  if(!b)return;const d=b.dataset;
  if(d.go!==undefined){if(d.go)location.hash=d.go;}
  else if(d.pop)all('[data-pop]').forEach(x=>{const p=$('#'+x.dataset.pop),open=x===b&&p.hidden;p.hidden=!open;x.setAttribute('aria-expanded',open);});
  else if(d.say)audio.play([{text:d.say,ref:d.ref,card:spot(b)}]);
  else if(d.fav){const on=toggleFavorite(d.fav),title=on?'Retirer des favoris':'Ajouter aux favoris';all(`[data-fav="${CSS.escape(d.fav)}"]`).forEach(x=>{x.setAttribute('aria-pressed',on);x.textContent=on?'★':'☆';x.title=title;x.setAttribute('aria-label',title);});if(!saved.hidden)drawSaved();}
  else if(d.do)atelier.act(d.do,d.arg,e.detail===0);
  else if(d.xp)audio.play([...b.parentElement.querySelectorAll('.card')].map(card=>({card,text:card.querySelector('.kana').dataset.say})));
  else if(d.guideAll!==undefined)audio.play([...(b.closest('.fold,.family')||main).querySelectorAll('.kana[data-say],.vo [data-say],.tb .jp[data-say]')].map(x=>({text:x.dataset.say,card:x.closest('.ph,li,tr')})));
  else if(d.gd)guide.act(d.gd,d.arg,e.detail===0);
  else if(d.cq)cinq.act(d.cq,d.arg,e.detail===0);
  else if(d.am)amis.act(d.am,b);
  else if(d.gr)grammaire.act(d.gr,d.arg,e.detail===0);
  else if(d.word)showWord(d.word,b);
  else if(d.sheet)showSheet(d.sheet,b);
  else if(d.help!==undefined){const [title,text]=HELPS[d.help]||HELPS.lecons,key=HELPS[d.help]?d.help:'lecons';dialog(title,`${text}<p><button type="button" class="link" data-manual="${key}">Tout le mode d’emploi →</button></p>`,b);}
  else if(d.back!==undefined){const t=trail.at(-1);if(t&&t.from===here()){trail.pop();render(t);}else location.hash=t?.from||'#lecons';}
  else if(d.retry!==undefined)render();
  else if(d.unhide!==undefined)b.parentElement.classList.add('unveiled');
  else if(d.close!==undefined)b.closest('dialog').close();
  else if(d.open){closeSaved();({recherche:()=>loupe.open(''),reglages:reglages.show,infos:()=>infos.open(),image:()=>$('#clin-doeil').showModal()})[d.open]();}
  else if(d.manual){$('#dialog').close();infos.open('how','#rubrique-'+d.manual);}
  else if(b.id==='favorites')saved.hidden?openSaved():closeSaved();
  else if(b.id==='saved-close'){closeSaved();$('#favorites').focus();}
  else if(b.classList.contains('to-aside'))$('#aside').scrollIntoView({behavior:'smooth'});
  else if(b.id==='play')audio.play(all('#lesson .card').filter(c=>!c.id.endsWith('-S00')).map(card=>{const k=card.querySelector('.kana').dataset;return {card,text:k.say,ref:k.ref};}));
  else if(b.id==='pause')audio.togglePause();
  else if(b.id==='stop')audio.stop();
});
main.addEventListener('change',e=>{if(route().tab==='atelier')atelier.changed(e.target);});
main.addEventListener('input',e=>atelier.typed(e.target));
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-dit]')){e.preventDefault();e.target.click();return;}if(e.key==='Enter'&&main.contains(e.target)){atelier.submit(e.target);guide.submit(e.target);}if(e.key==='Escape'&&!$('dialog[open]')){if(!saved.hidden){closeSaved();$('#favorites').focus();return;}const open=all('[data-pop]').find(b=>b.getAttribute('aria-expanded')==='true');closePops();open?.focus();}});
document.addEventListener('toggle',e=>{if(e.target.matches?.('[data-deco]')&&e.target.open)openAnalysis(e.target);},true);

function apply(){
  for(const k of ['kana','romaji','fr'])document.body.classList.toggle('no-'+k,!settings[k]);
  document.body.classList.toggle('rounded',settings.font==='rounded');document.documentElement.style.setProperty('--jp-size',settings.size+'px');
}
all('[data-show]').forEach(c=>{c.checked=settings[c.dataset.show];c.onchange=()=>{set(c.dataset.show,c.checked);amis.resetLines();all('.unveiled').forEach(x=>x.classList.remove('unveiled'));apply();};});
audio.init({onHeard:amis.heard,onMessage:toast,onVoices:()=>{if($('#settings').open)reglages.voices();},onState({playing,paused,card,follow}){
  $('#player').hidden=!playing;reglages.playing(playing);$('#pause').textContent=paused?'▶ Reprendre':'Ⅱ Pause';
  if(card===undefined)return;
  all('.playing').forEach(x=>x.classList.remove('playing'));
  if(card){card.classList.add('playing');if(follow)card.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}
}});
apply();audio.findRecordings();
loupe.init({data,lessons:()=>lessons});infos.init();
reglages.init({apply,toast,review:()=>atelier.reviewEntries(data,lessons,reviewKinds()),favorites:async()=>(await favoriteGroups()).flatMap(([title,l])=>l.map(x=>({href:x.href,ref:x.where||title,jp:x.p?.jp,fr:x.p?.fr||x.title})))});
// Flèche de retour en haut : dès qu'on dépasse un écran, dans la page comme dans une fenêtre.
const smooth=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
const pageTop=$('#to-top'),scrollers=['#dialog','#search','#settings','#saved','#info .info-body'].map($).map(box=>{
  const b=pageTop.cloneNode(true);b.removeAttribute('id');b.onclick=()=>box.scrollTo({top:0,behavior:smooth()});box.append(b);box.addEventListener('scroll',()=>tops(),{passive:true});return [box,b];
});
const tops=()=>{pageTop.hidden=scrollY<=innerHeight;for(const [box,b] of scrollers)b.hidden=box.scrollTop<=box.clientHeight;};
pageTop.onclick=()=>scrollTo({top:0,behavior:smooth()});
addEventListener('scroll',tops,{passive:true});addEventListener('resize',tops);
addEventListener('hashchange',()=>{if(lessons.length)render();});
nav();
data('lecons.json').then(d=>{lessons=d;audio.learn(d);watch(main,$('#dialog'),$('#saved-list'),$('#s-results'));render();}).catch(()=>{main.innerHTML='<div class="soon"><h1>Le carnet n’a pas pu se charger</h1><p>Ouvre-le par son adresse http, avec le serveur local, puis recharge la page.</p></div>';});

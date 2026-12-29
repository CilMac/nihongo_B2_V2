// Fenêtre Réglages : texte, voix, données gardées sur l'appareil, nettoyage. Même organisation que dans le carnet d'anglais.
'use strict';
import {esc,jp} from './texte.js?v=56028099';
import {settings,set,KEYS,listFavorites,reviewKinds,toReview} from './reglages.js?v=56028099';
import * as audio from './audio.js?v=56028099';
import * as loupe from './loupe.js?v=56028099';
const FORMAT='nihongo-carnet',MESSAGE='nihongo2.message',FOLDS='nihongo2.reglages-ouverts',box=document.querySelector('#settings'),$=id=>box.querySelector('#set-'+id);
const RADIOS={size:Number,font:String,rate:Number,gap:Number,audio:String},open=new Set();let ctx=null,pending=null;
const KINDS={repliques:'Écouter · répliques',dictees:'Écouter · dictées',mots:'Mots',traduire:'Traduire',particles:'Particules',grammar:'Formes des verbes',construire:'Construire'};
const many=(k,one,more)=>`${k.toLocaleString('fr-FR')} ${k>1?more:one}`,array=x=>Array.isArray(x)?x:[];
const parse=(t,f)=>{try{return JSON.parse(t)??f;}catch{return f;}};
const read=()=>{const out={};try{for(const k of KEYS){const v=localStorage.getItem(k);if(v!==null)out[k]=v;}}catch{/* stockage refusé */}return out;};

// Ce que contient un jeu de données : celui de ce navigateur, ou celui d'un fichier.
export function describe(stored){
  const s=parse(stored[KEYS[0]],{}),review=parse(stored[KEYS[2]],{}),kinds=Object.keys(KINDS).map(k=>[k,array(review?.[k]).length]).filter(x=>x[1]);
  const suites=Object.values(s.amisEcoutes||{}).reduce((t,l)=>t+array(l).length,0),learnt=[['Quotidien',array(s.cinq?.appris).length],['Familier & dramas',array(s.cinqFamilier?.appris).length]];
  return {favorites:array(parse(stored[KEYS[1]],[])).length,review:kinds.reduce((t,x)=>t+x[1],0),kinds,recent:array(s.recherches).length,suites,learnt,progress:suites+learnt[0][1]+learnt[1][1]};
}
const summary=d=>[many(d.favorites,'favori','favoris'),`${d.review.toLocaleString('fr-FR')} à revoir`,d.progress?`${d.progress.toLocaleString('fr-FR')} acquis`:'',many(d.recent,'recherche récente','recherches récentes')].filter(Boolean).join(' · ');
const label=name=>box.querySelector(`input[name="${name}"]:checked`)?.closest('label').dataset.label||'';
function summaries(d=describe(read())){
  $('size-sum').textContent=[label('size')||settings.size+' px',label('font')].join(' · ');
  const v=$('voice');$('voice-sum').textContent=[v.value?v.selectedOptions[0].textContent:'Automatique',label('rate')||settings.rate.toLocaleString('fr-FR')+' ×',label('gap')||settings.gap.toLocaleString('fr-FR')+' s',$('sound').hidden?'':label('audio')].filter(Boolean).join(' · ');
  $('data-sum').textContent=summary(d);
}
const note=t=>`<p class="set-note">${t}</p>`,items=l=>`<ul class="set-items">${l.map(x=>`<li><a href="${esc(x.href)}"><small>${esc(x.ref)}</small>${x.jp?`<span lang="ja">${jp(x.jp)}</span>`:''}<em>${esc(x.fr)}</em></a></li>`).join('')}</ul>`;
const section=(id,title,count,body)=>`<details class="set-sec" data-sec="${id}"${open.has(id)?' open':''}><summary><span>${title}</span><span class="set-count">${count.toLocaleString('fr-FR')}</span></summary><div class="set-sec-body">${body}</div></details>`;
const LOADING='<p class="set-note">Chargement…</p>',FAILED=note('Cette liste n’a pas pu être chargée.');
// Le détail se remplit quand on ouvre la section : les textes ne sont lus qu'à ce moment.
const DETAIL={
  async favoris(){const l=await ctx.favorites();return l.length?items(l):note('Aucun favori : utilise les étoiles ☆ du carnet.');},
  async revoir(){
    if(!reviewKinds().length)return note('Rien à revoir : dans l’Atelier, une erreur ou « À revoir » ajoute un élément à cette liste.');
    const l=await ctx.review();return l.map(([k,x])=>`<p class="set-group">${KINDS[k]} <span>${x.length}</span></p>${items(x)}`).join('')+note('Pour les travailler : Atelier → l’activité → la case « à revoir ».');
  },
  async acquis(){const d=describe(read());return d.progress?`<ul class="set-items plain">${d.learnt.map(([t,k])=>`<li><span>Cinq à la fois · ${esc(t)}</span><em>${many(k,'expression apprise','expressions apprises')}</em></li>`).join('')}<li><span>Entre amis</span><em>${many(d.suites,'suite écoutée','suites écoutées')}</em></li></ul>`:note('Rien encore : ici se comptent les expressions apprises avec « Cinq à la fois » et les suites écoutées dans « Entre amis ».');},
  async recherches(){const l=array(settings.recherches);return l.length?`<div class="sr-chips">${l.map(x=>`<button type="button" class="sr-chip" data-set-search="${esc(x)}">${esc(x)}</button>`).join('')}</div>${note('Touche une recherche pour la relancer.')}`:note('Aucune recherche récente.');}
};
async function fill(sec){const body=sec.querySelector('.set-sec-body');try{body.innerHTML=await DETAIL[sec.dataset.sec]();}catch(e){console.error(e);body.innerHTML=FAILED;}}
export function refresh(){
  const d=describe(read());summaries(d);
  $('lists').innerHTML=section('favoris','☆ Favoris',d.favorites,LOADING)+section('revoir','↻ À revoir (Atelier)',d.review,LOADING)+section('acquis','✓ Appris et écouté',d.progress,LOADING)+section('recherches','🔍 Recherches récentes',d.recent,LOADING);
  box.querySelectorAll('.set-sec[open]').forEach(fill);$('clear-recent').disabled=!d.recent;
}

function confirm(message,yes,run){pending=run;$('confirm-text').textContent=message;$('yes').textContent=yes;$('confirm').hidden=false;$('confirm').scrollIntoView({block:'nearest'});$('yes').focus();}
function cancel(){pending=null;$('confirm').hidden=true;}
const say=t=>{$('status').textContent=t;};
// Sauvegarde : un fichier daté, qui reprend tel quel ce que le carnet garde dans ce navigateur.
function backup(){
  const now=new Date(),two=x=>String(x).padStart(2,'0'),file={format:FORMAT,version:1,date:now.toISOString(),donnees:read()};
  const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=`${FORMAT}-${now.getFullYear()}-${two(now.getMonth()+1)}-${two(now.getDate())}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  say(`Fichier « ${a.download} » créé : ${summary(describe(file.donnees))}.`);
}
// Restauration : le fichier est vérifié, son contenu annoncé ; rien n'est remplacé sans confirmation.
export function check(text){
  const file=parse(text,null);if(!file||file.format!==FORMAT||!file.donnees||typeof file.donnees!=='object')throw Error('Ce fichier n’est pas une sauvegarde du carnet Nihongo.');
  const stored={};for(const k of KEYS){const v=file.donnees[k];if(v===undefined)continue;if(typeof v!=='string')throw Error('Sauvegarde abîmée : contenu illisible.');stored[k]=v;}
  if(!Object.keys(stored).length)throw Error('Sauvegarde vide : ni réglages ni favoris.');
  const plain=x=>x&&typeof x==='object'&&!Array.isArray(x),fav=parse(stored[KEYS[1]]??'[]',null);
  if(!plain(parse(stored[KEYS[0]]??'{}',null))||!plain(parse(stored[KEYS[2]]??'{}',null)))throw Error('Sauvegarde abîmée : réglages illisibles.');
  if(!Array.isArray(fav)||fav.some(x=>typeof x!=='string'))throw Error('Sauvegarde abîmée : favoris illisibles.');
  return {stored,date:new Date(file.date)};
}
function replace(stored,message){
  const before=read(),put=o=>{KEYS.forEach(k=>localStorage.removeItem(k));Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));};
  audio.stop();
  try{put(stored);}catch{try{put(before);}catch{/* rien de plus à faire */}say('Impossible d’écrire dans ce navigateur : rien n’a été changé.');return;}
  sessionStorage.setItem(MESSAGE,message);location.reload();
}
export function show(){
  cancel();say('');for(const k in RADIOS)box.querySelectorAll(`input[name="${k}"]`).forEach(r=>{r.checked=RADIOS[k](r.value)===settings[k];});
  voices();$('sound').hidden=!audio.hasRecordings();refresh();box.showModal();
}
export function voices(){
  const l=audio.voices(),v=$('voice'),best=audio.preferred();
  v.innerHTML=`<option value="">${audio.mobile?'Voix de l’appareil':`Automatique${best?' · '+esc(best.name):''}`}</option>${l.map(x=>`<option value="${esc(x.voiceURI)}">${esc(x.name)}</option>`).join('')}`;
  v.value=l.some(x=>x.voiceURI===settings.voice)?settings.voice:'';
  $('voice-note').textContent=audio.mobile?'« Voix de l’appareil » : c’est la voix japonaise choisie dans ses réglages.':l.length?`${many(l.length,'voix japonaise','voix japonaises')} sur cet appareil.`:'Aucune voix japonaise sur cet appareil : ajoutes-en une dans les réglages du système.';
}
export const playing=on=>{if(!on)$('try').setAttribute('aria-pressed',false);};
export function init(context){
  ctx=context;
  try{const keep=JSON.parse(sessionStorage.getItem(FOLDS));if(Array.isArray(keep))box.querySelectorAll('.set-acc').forEach(d=>{d.open=keep.includes(d.dataset.acc);});}catch{/* premier passage */}
  box.addEventListener('toggle',e=>{
    if(e.target.matches('.set-acc'))sessionStorage.setItem(FOLDS,JSON.stringify([...box.querySelectorAll('.set-acc[open]')].map(d=>d.dataset.acc)));
    if(e.target.matches('.set-sec')){const id=e.target.dataset.sec;if(e.target.open&&!open.has(id)){open.add(id);fill(e.target);}else if(!e.target.open)open.delete(id);}
  },true);
  box.addEventListener('change',async e=>{
    const t=e.target;
    if(t.id==='set-file'){
      const f=t.files?.[0];t.value='';if(!f)return;
      try{const {stored,date}=check(await f.text()),when=isNaN(date)?'':` du ${date.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})} à ${date.getHours()} h ${String(date.getMinutes()).padStart(2,'0')}`;
        say('');confirm(`Sauvegarde${when} : ${summary(describe(stored))}. Elle remplacera tout le carnet de ce navigateur (${summary(describe(read()))}).`,'Remplacer mon carnet',()=>replace(stored,'Carnet restauré depuis la sauvegarde.'));
      }catch(err){cancel();say(err.message||'Fichier illisible.');}
      return;
    }
    if(t.id==='set-voice'){audio.stop();set('voice',t.value);}
    else if(RADIOS[t.name]){set(t.name,RADIOS[t.name](t.value));if(['size','font'].includes(t.name))ctx.apply();else audio.stop();}
    else return;
    summaries();
  });
  box.addEventListener('click',e=>{
    if(e.target===box){box.close();return;}
    const again=e.target.closest('[data-set-search]');if(again){box.close();loupe.open(again.dataset.setSearch);return;}
    ({'set-close':()=>box.close(),'set-backup':backup,'set-restore':()=>{cancel();$('file').click();},
      'set-try'(){if($('try').getAttribute('aria-pressed')==='true')audio.stop();else{audio.play([{text:'おはようございます。'},{text:'お茶を飲みませんか。'}]);$('try').setAttribute('aria-pressed',true);}},
      'set-clear-recent'(){loupe.forget();refresh();say('Recherches récentes effacées.');},
      'set-reset'(){confirm(`Tout effacer de ce navigateur : ${summary(describe(read()))}, ainsi que la leçon en cours et les réglages. Rien ne pourra être récupéré sans sauvegarde.`,'Tout effacer',()=>replace({},'Carnet remis à zéro.'));},
      'set-yes'(){const run=pending;pending=null;run?.();},'set-no'(){cancel();say('');}})[e.target.closest('button')?.id]?.();
  });
  box.addEventListener('close',()=>{cancel();if($('try').getAttribute('aria-pressed')==='true')audio.stop();});
  const after=sessionStorage.getItem(MESSAGE);if(after){sessionStorage.removeItem(MESSAGE);setTimeout(()=>ctx.toast(after),500);}
}

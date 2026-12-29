// Dicter une recherche, en japonais ou en français. Repris du carnet d'anglais, avec ce qu'il a appris sur iPhone et iPad :
// un appui, « Vas-y, parle », puis « Fin » ; rien ne s'écrit avant « Fin ». Depuis iOS 27, une écoute sur deux n'entend plus rien
// (bug WebKit 321436) : la voix de l'appareil, muette, sert juste avant chaque écoute, et l'écoute n'est jamais coupée.
'use strict';
import * as audio from './audio.js?v=56028099';
import {frenchWords,plainWord} from './recherche.js?v=56028099';
const Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition||null;
export const supported=!!Recognition;
const ICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const LANGS={ja:{code:'ja-JP',name:'japonais',short:'JA'},fr:{code:'fr-FR',name:'français',short:'FR'}};
const touch=audio.mobile;
const unavailable=()=>!touch?'Reconnaissance vocale indisponible. Dans Safari, active Siri ou la Dictée dans Réglages Système.'
  :(navigator.standalone?'Micro indisponible depuis l’icône de l’écran d’accueil : ouvre le carnet dans Safari.':'Micro indisponible. Dans Réglages → Général → Clavier, active la Dictée ; active aussi Siri si cela ne suffit pas, puis recharge la page.')+' Sinon, touche le champ et dicte avec le micro du clavier de l’appareil.';
const MESSAGES={'not-allowed':'Micro refusé : autorise le micro pour ce site dans les réglages du navigateur, puis réessaie.','no-speech':'Je n’ai rien entendu. Réessaie en parlant près du micro.','audio-capture':'Aucun micro n’a été trouvé.',network:'La reconnaissance vocale n’a pas pu joindre son service : vérifie la connexion.','language-not-supported':'Cette langue n’est pas disponible pour la reconnaissance dans ce navigateur.',aborted:''};
export const message=code=>code==='service-not-allowed'?unavailable():Object.hasOwn(MESSAGES,code)?MESSAGES[code]:`La reconnaissance vocale s’est arrêtée (${code||'erreur inconnue'}).`;
// « médicament » et « médicaments » se prononcent pareil : un pluriel inconnu du carnet revient au singulier, s'il y figure.
export function singular(text){
  const known=frenchWords();if(!known.size)return text;
  return text.replace(/\p{L}+/gu,w=>{
    const k=plainWord(w);if(k.length<4||known.has(k))return w;
    return (/aux$/.test(k)?[w.slice(0,-3)+'al',w.slice(0,-1)]:/[sx]$/.test(k)?[w.slice(0,-1)]:[]).find(o=>known.has(plainWord(o)))||w;
  });
}
// La reconnaissance ajoute souvent un point final : une recherche ne trouverait plus rien.
export function clean(text,lang){
  const t=text.replace(/\s+/g,' ').replace(/^[\s.,;:!?…«»"“”。、！？「」]+|[\s.,;:!?…«»"“”。、！？「」]+$/gu,'');
  return lang==='fr'?singular(t):t.replace(/\s/g,'');
}
const heard=(e,L)=>clean(Array.from(e.results).map(r=>r[0]?.transcript||'').join(' '),L.code.slice(0,2));
const write=(input,text)=>{input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));};

let bar=null,input=null,active=null;
const status=t=>{bar.querySelector('.voice-status').textContent=t;};
function paint(button){for(const b of bar.querySelectorAll('button')){const on=b===button;b.setAttribute('aria-pressed',on);b.innerHTML=`${ICON}<span>${on?'Stop':LANGS[b.dataset.lang].short}</span>`;}}
export function attach(field){
  if(!Recognition)return;input=field;bar=document.createElement('div');bar.className='voice-bar';
  bar.innerHTML=Object.entries(LANGS).map(([k,L])=>`<button type="button" data-lang="${k}" aria-label="Dicter en ${L.name}" title="Dicter en ${L.name}"></button>`).join('')+'<span class="voice-status" role="status"></span>';
  paint(null);field.after(bar);bar.onclick=e=>{const b=e.target.closest('button');if(b)touch?ask(LANGS[b.dataset.lang]):listen(b);};
}
// ——— Ordinateur : un clic lance l'écoute, un second l'arrête. ———
function stop(abort){if(!active)return;const a=active;active=null;try{abort?a.rec.abort():a.rec.stop();}catch{/* déjà finie */}paint(null);}
function listen(button){
  if(active){const same=active.button===button;active.replaced=!same;stop(false);if(same)return;status('');}
  audio.stop();const L=LANGS[button.dataset.lang],rec=new Recognition(),me=active={rec,button};let done=false;
  rec.lang=L.code;rec.interimResults=false;rec.continuous=false;rec.maxAlternatives=1;
  const end=t=>{if(active===me)active=null;paint(null);status(t);};
  rec.onresult=e=>{if(me.replaced)return;const text=heard(e,L);if(!text)return;done=true;end('');write(input,text);};
  rec.onerror=e=>{if(me.replaced)return;done=true;end(message(e.error));};
  rec.onend=()=>{if(me.replaced)return;if(done){paint(null);if(active===me)active=null;}else end('Je n’ai rien entendu. Réessaie.');};
  paint(button);status(`Parle en ${L.name}… (clique de nouveau pour arrêter)`);
  try{rec.start();}catch(err){end(message(err?.name));}
}
// ——— iPhone et iPad. mic : l'écoute en cours, qu'on ne coupe pas ; wanted : la demande affichée, vide une fois finie. ———
let mic=null,wanted=null,panel=null,spoken=null;
const DEAF='Je n’ai rien entendu. Réessaie. Si cela se répète, ferme complètement Safari et rouvre-le.';
function show(phase,text=''){
  if(!panel){
    panel=document.createElement('dialog');panel.className='voice-panel';panel.setAttribute('aria-label','Dictée');
    panel.innerHTML=`<div class="vp-mic" aria-hidden="true">${ICON}</div><p class="vp-title" role="status"></p><p class="vp-hint"></p><button type="button" class="vp-end"></button>`;
    panel.addEventListener('click',e=>{if(e.target.closest('.vp-end'))finishNow();else if(e.target===panel)close();});
    panel.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(panel);
  }
  const put=(s,v)=>{panel.querySelector(s).textContent=v;};panel.dataset.phase=phase;
  put('.vp-title',{wait:'Un instant…',talk:'Vas-y, parle',heard:'C’est entendu',fail:'Ça n’a pas marché'}[phase]);
  put('.vp-hint',phase==='fail'?text:text?`« ${text} »`:phase==='talk'?`en ${wanted.L.name}`:'');
  put('.vp-end',phase==='fail'?'Fermer':'Fin');panel.querySelector('.vp-end').disabled=phase==='wait';if(!panel.open)panel.showModal();
}
export function close(){
  stop(true);wanted=null;if(panel?.open)panel.close();
  if(mic){clearTimeout(mic.soon);if(mic.results||mic.speech)mic.spent=true;} // des mots déjà dits ne doivent pas arriver plus tard
}
function ask(L){
  wanted={L,text:'',ending:false};if(!mic)return start(L);
  // L'écoute précédente tourne encore : on la reprend si elle n'a rien entendu, sinon on attend sa fin.
  if(!mic.spent&&mic.L===L&&mic.talking){show('talk');limit(mic,20000);}else{show('wait');if(mic.talking)limit(mic,6000);}
}
function finishNow(){
  if(!wanted||panel.dataset.phase==='fail')return close();if(wanted.ending)return;wanted.ending=true;
  if(!mic||wanted.text)return deliver();
  show('wait',mic.results?heard(mic.results,mic.L):'');if(mic.results)soon(mic);else limit(mic,4000);
}
function soon(me){clearTimeout(me.soon);me.soon=setTimeout(()=>{if(mic===me&&wanted?.ending&&!me.spent)deliver();},400);}
function deliver(){const text=mic?.results?heard(mic.results,wanted.L):wanted.text;if(!text)return show('fail',DEAF);if(mic)mic.spent=true;close();write(input,text);}
function limit(me,ms){clearTimeout(me.timer);me.timer=setTimeout(()=>{if(mic!==me)return;me.error='aborted';try{me.rec.abort();}catch{/* déjà finie */}over(me);},ms);}
function over(me){
  clearTimeout(me.timer);clearTimeout(me.soon);if(mic!==me)return;mic=null;if(!wanted)return;
  if(me.spent||wanted.L!==me.L)return start(wanted.L);
  if(me.results)wanted.text=heard(me.results,me.L);
  if(wanted.text)wanted.ending?deliver():show('heard',wanted.text);
  else show('fail',!me.error||me.error==='no-speech'||me.error==='aborted'?DEAF:message(me.error));
}
function start(L){
  const rec=new Recognition(),me=mic={rec,L,talking:false,speech:false,spent:false,error:'',timer:null,results:null,soon:null};
  rec.lang=L.code;rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
  rec.onspeechstart=()=>{me.speech=true;if(!wanted?.ending)limit(me,60000);};
  rec.onresult=e=>{if(me.spent)return;me.results=e;if(wanted?.L!==L)return;if(wanted.ending)soon(me);else{limit(me,60000);show('talk',heard(e,L));}};
  rec.onerror=e=>{me.error=e.error;};rec.onend=()=>over(me);show('wait');
  wake(L.code,()=>{
    if(mic!==me)return;if(wanted?.L!==L){me.spent=true;over(me);return;} // fermé ou changé avant l'ouverture du micro
    me.talking=true;show('talk');limit(me,20000);try{rec.start();}catch(err){me.error=err?.name||'erreur inconnue';over(me);}
  });
}
function wake(code,then){
  audio.stop();if(!globalThis.speechSynthesis)return then();
  let gone=false;const go=()=>{if(gone)return;gone=true;clearTimeout(late);then();},late=setTimeout(()=>{speechSynthesis.cancel();go();},1500);
  spoken=new SpeechSynthesisUtterance('a');spoken.lang=code;spoken.volume=0;spoken.rate=2;spoken.onend=spoken.onerror=go;speechSynthesis.speak(spoken);
}

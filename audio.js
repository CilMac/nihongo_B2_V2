// Lecture à voix haute : enregistrements s'ils sont là (serveur local seulement), sinon voix de synthèse.
'use strict';
import {settings} from './reglages.js?v=79b83d4c';
const speech=globalThis.speechSynthesis;
// Les enregistrements sont privés : lus en local dans le dossier de la V1, jamais publiés.
const FOLDER='../V1%20avec%20Astra/nihongoB2Astra%20FINAL/fichiers_audio_complet/';
let files=null,run=0,timer=0,player=null,pending=null,paused=false,ui=()=>{},notify=()=>{},heard=()=>{};
export const voices=()=>speech?speech.getVoices().filter(v=>/^ja([-_]|$)/i.test(v.lang)):[];
// Sans choix de l'utilisateur, une voix connue pour être bonne. Sur iPhone et iPad, on n'en impose aucune : l'appareil prend celle de ses réglages.
export const mobile=/iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent||'')||globalThis.navigator?.platform==='MacIntel'&&navigator.maxTouchPoints>1;
export const preferred=()=>{const l=voices();return l.find(x=>/kyoko|hana|haruka|mizuki/i.test(x.name))||l[0];};
export const hasRecordings=()=>!!files;
export function init({onState,onMessage,onVoices,onHeard}){ui=onState;if(onHeard)heard=onHeard;notify=onMessage;speech?.addEventListener?.('voiceschanged',onVoices);addEventListener('pagehide',()=>stop());}
export async function findRecordings(){
  if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return false;
  try{const r=await fetch(FOLDER+'index.json');if(r.ok){const d=await r.json();files=d.files?{...d.files}:null;
    // Exercices : « N57-T201-DICTATION » sert la phrase N57-T201.
    if(files)for(const [k,f] of Object.entries(d.extras||{}))files[k.split('-').slice(0,2).join('-')]??=f;}}catch{files=null;}
  return !!files;
}
export function stop(){
  run++;clearTimeout(timer);pending=null;paused=false;
  if(player){player.onended=player.onerror=null;player.pause();player=null;}
  speech?.cancel();if(speech?.paused)speech.resume();ui({playing:false,paused:false,card:null});
}
// Petit son « faux », le même que dans le carnet d'anglais : deux notes douces qui descendent. Sans son possible, l'exercice continue.
let bell=null;
export function wrong(){
  stop();const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return;
  try{
    bell||=new Context();
    const ring=()=>[[330,0],[220,.16]].forEach(([pitch,delay])=>{
      const at=bell.currentTime+.02+delay,tone=bell.createOscillator(),gain=bell.createGain();
      tone.type='triangle';tone.frequency.value=pitch;
      gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.2,at+.015);gain.gain.exponentialRampToValueAtTime(.001,at+.24);
      tone.connect(gain).connect(bell.destination);tone.start(at);tone.stop(at+.26);
    });
    if(bell.state==='running')ring();else bell.resume().then(ring).catch(()=>{});
  }catch{/* pas de son */}
}
// Réponse à un exercice : juste, le japonais est lu, sans cadre ; fausse, le petit son.
export const result=(good,item)=>{if(!good)wrong();else if(item?.text)play([{text:item.text}]);else stop();};
export function togglePause(){
  if(paused){paused=false;if(player)player.play().catch(()=>{});else if(pending){const go=pending;pending=null;go();}else speech?.resume();}
  else{paused=true;if(player)player.pause();else speech?.pause();}
  ui({playing:true,paused});
}
// Le cadre jaune suit la lecture, sauf celle d'une réponse d'exercice ; les boutons Pause et Arrêter sont réservés aux lectures à la suite.
// items : {text, ref, card, slow} ; slow : facteur de vitesse pour cette seule phrase
export function play(items){
  stop();const mine=run;let i=0;
  const alive=()=>mine===run;
  const later=(task,ms)=>{timer=setTimeout(()=>{if(!alive())return;if(paused)pending=task;else task();},ms);};
  const done=()=>{player=null;if(!alive())return;heard(items[i-1]);later(next,i<items.length?settings.gap*1000:0);};
  function synth(text,slow=1){
    if(!speech){stop();notify('La voix de synthèse n’est pas disponible dans ce navigateur.');return;}
    const u=new SpeechSynthesisUtterance(text.replace(/\s/g,''));u.lang='ja-JP';u.rate=settings.rate*slow;
    const v=voices().find(x=>x.voiceURI===settings.voice)||(mobile?null:preferred());if(v)u.voice=v;
    u.onend=()=>alive()&&done();
    u.onerror=e=>{if(!alive()||/canceled|interrupted/.test(e.error))return;stop();notify('Lecture impossible. Essaie une autre voix japonaise dans les réglages.');};
    play.current=u;speech.speak(u);
  }
  function next(){
    if(!alive())return;if(i>=items.length){stop();return;}
    const {text,ref,card,slow}=items[i++];const follow=items.length>1;ui({playing:follow,paused:false,card,follow});
    const file=settings.audio==='enregistre'&&files?.[ref];
    if(!file){synth(text,slow);return;}
    const a=player=new Audio(FOLDER+file.split('/').map(encodeURIComponent).join('/'));a.preservesPitch=true;a.playbackRate=a.defaultPlaybackRate=settings.rate/.86;
    let failed=false;const fallback=()=>{if(failed||!alive()||player!==a)return;failed=true;player=null;synth(text);};
    a.onended=()=>alive()&&done();a.onerror=fallback;a.play().catch(e=>{if(e.name!=='AbortError')fallback();});
  }
  next();
}

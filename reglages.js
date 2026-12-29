// Réglages et favoris, gardés sur l'appareil. Clés « nihongo2. » : la V1, publiée sur le même domaine, garde les siennes.
'use strict';
const DEFAULTS={kana:true,romaji:true,fr:true,font:'serif',size:28,rate:.86,gap:1.2,voice:'',audio:'enregistre',lecon:'N1',mode:'',dico:'list',atelier:null,guideNiveau:'facile',guideVus:{},amisEcoutes:{},cinq:null,cinqFamilier:null,recherches:[],formes:true};
export const KEYS=['nihongo2.reglages','nihongo2.favoris','nihongo2.revoir'];
const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('nihongo2.'+key))??fallback;}catch{return fallback;}};
const store=(key,value)=>{try{localStorage.setItem('nihongo2.'+key,JSON.stringify(value));}catch{/* stockage refusé : la séance continue */}};
export const settings={...DEFAULTS,...load('reglages',{})};
// « synthese » était l'ancienne valeur de départ : sur le Mac, les enregistrements passent désormais d'abord ; « voix » les refuse.
if(settings.audio==='synthese')settings.audio='enregistre';
export function set(key,value){settings[key]=value;store('reglages',settings);}
let favorites=load('favoris',[]);if(!Array.isArray(favorites))favorites=[];
export const isFavorite=id=>favorites.includes(id);
export const listFavorites=()=>[...favorites];
export function toggleFavorite(id){favorites=isFavorite(id)?favorites.filter(x=>x!==id):[...favorites,id];store('favoris',favorites);return isFavorite(id);}
// Atelier : ce qui est « à revoir », par sorte d'exercice.
const review=load('revoir',{});
export const toReview=kind=>Array.isArray(review[kind])?[...review[kind]]:[];
export const reviewKinds=()=>Object.keys(review).filter(k=>toReview(k).length);
export function setReview(kind,id,on){review[kind]=toReview(kind).filter(x=>x!==id);if(on)review[kind].push(id);store('revoir',review);}

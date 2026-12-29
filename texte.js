// Mise en forme des textes : échappement, kanji en rouge, espaces insécables, lecture à prononcer.
'use strict';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const jp=t=>esc(t).replace(/\p{Script=Han}+/gu,'<span class="kanji">$&</span>');
export const tidy=t=>jp(String(t).replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1'));
export const roma=t=>esc(globalThis.Romaji.display(t));
// Mot isolé : la particule は se dit « wa », へ se dit « e » ; le rōmaji tranche.
export function spoken(kana,romaji){
  const r=String(romaji).trim().split(/\s+/);
  return String(kana).trim().split(/\s+/).map((k,i)=>k==='は'&&r[i]==='wa'?'わ':k==='へ'&&r[i]==='e'?'え':k).join('');
}
export const kana=(text,say=text,ref='')=>`<button type="button" class="kana" lang="ja" data-say="${esc(say)}"${ref?` data-ref="${esc(ref)}"`:''} aria-label="Écouter : ${esc(text)}">${esc(text)}<span class="note" aria-hidden="true"> ♪</span></button>`;
// Une ligne masquée par l'œil se révèle phrase par phrase.
export const UNHIDE='<button type="button" class="unhide" data-unhide><span class="u-all">Voir les lignes masquées</span><span class="u-fr">Voir le français</span></button>';
// Les quatre lignes : japonais, kana, rōmaji, français.
export const lines=(p,ref='',say=p.kana)=>`<div class="lines"><p class="jp" lang="ja">${jp(p.jp)}</p>${kana(p.kana,say,ref)}<p class="romaji">${roma(p.romaji)}</p>${p.fr?`<p class="fr">${esc(p.fr)}</p>`:''}<button type="button" class="listen" data-say="${esc(say)}"${ref?` data-ref="${esc(ref)}"`:''}>▶ Écouter</button>${UNHIDE}</div>`;
// Renvoi à une phrase de leçon ; les exercices (T…) n'ont pas de page à eux.
export const where=id=>{const [l,s]=id.split('-');return s[0]==='T'?`Leçon ${l.slice(1)}`:`<a href="#lecons/${l}/${s}">Leçon ${l.slice(1)} · ${s}</a>`;};

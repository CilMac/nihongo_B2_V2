// Affichage d'un décorticage rédigé : ordre japonais, points à comprendre, groupes de sens, mots.
'use strict';
import {esc,jp,tidy,roma,kana,spoken} from './texte.js?v=64573d7a';
export const BOOK='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 3h15v18H6a2 2 0 0 1-2-2V3Zm0 14h15M8 3v14"/><path d="M11 7h5m-5 4h5"/></svg>';
const sheet=id=>id?` <button type="button" class="g" data-sheet="${id}">Fiche ${id.slice(1).replace(/^0/,'')}</button>`:'';
const order=a=>a.groups.flatMap(g=>g.words).map(w=>w.sense.startsWith('[')?`[${roma(w.romaji)}]`:roma(w.romaji)).join(' ');
function word(w){
  const id=w.dico||w.base?.dico;
  return `<li><div class="top"><span class="jp" lang="ja">${jp(w.jp)}</span>${kana(w.kana,spoken(w.kana,w.romaji))}<span class="romaji">${roma(w.romaji)}</span>${id?`<button type="button" class="dico" data-word="${esc(id)}" aria-label="Voir ${esc(w.jp)} dans le dictionnaire" title="Voir dans le dictionnaire">${BOOK}</button>`:''}</div><p class="sense">${tidy(w.sense)}</p>${w.note||w.sheet?`<p class="role">${tidy(w.note||'')}${sheet(w.sheet)}</p>`:''}${w.base?`<p class="from">Forme de dictionnaire : <span class="jp" lang="ja">${jp(w.base.jp)}</span> <span class="k" lang="ja">${esc(w.base.kana)}</span> <span class="romaji">${roma(w.base.romaji)}</span><span class="meaning"> — ${esc(w.base.fr)}</span></p>`:''}</li>`;
}
export const analysis=a=>`<div class="literal"><b>Dans l’ordre japonais</b><span class="romaji">${order(a)}</span><i class="gloss">${esc(a.literal)}</i></div>${a.points.length?`<div class="points"><h3>À comprendre</h3>${a.points.map(p=>`<p>${tidy(p.text)}${sheet(p.sheet)}</p>`).join('')}</div>`:''}${a.groups.map(g=>`<section class="group">${g.sense?`<h3 class="fr">${tidy(g.sense)}</h3>`:''}<ul>${g.words.map(word).join('')}</ul></section>`).join('')}`;

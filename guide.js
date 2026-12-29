// Rubrique Guide de conversation : accueil, situations, repères (grammaire, mots, tableaux, lexique), recherche.
'use strict';
import {esc,jp,tidy,spoken,UNHIDE} from './texte.js?v=79b83d4c';
import {settings,isFavorite} from './reglages.js?v=79b83d4c';
import * as ex from './guide-exercices.js?v=79b83d4c';
export const FAMILLES=[['Rencontrer et parler','sable',['saluer','presenter','inviter']],['Se déplacer','bleu',['voyager','orienter']],['Manger et boire','peche',['manger']],['Séjourner','lavande',['loger','acheter','sortir']],['Se débrouiller','rose',['temps','sante','services']]];
const PAGES={grammaire:'Grammaire pour parler',mots:'Vocabulaire par thème',tableaux:'Tableaux',lexique:'Lexique'};
const state={query:'',sort:'tout',shown:40,tab:'situations'},open=new Set(),families=new Map();
// Vocabulaire, lexique et tableaux : chacun garde sa recherche et ses filtres pendant qu'on visite une autre page.
const fresh=()=>({q:'',cat:'',sec:'',type:'',dir:'fr',cell:'',shown:60}),find={mots:fresh(),lexique:fresh(),tableaux:fresh()};
let main=null,list=[],rep=null,keep=false,here='',trip=null; // trip : page de recherche d'où part la visite d'une phrase
const key=t=>globalThis.Romaji.searchKey(String(t??'')).replace(/’/g,"'"),tight=t=>t.replace(/[\s'-]/g,'');
export const ready=l=>l.filter(s=>s.sections);
const n=(k,s)=>`${k.toLocaleString('fr-FR')} ${s}${k>1?'s':''}`;
export const sound=t=>t.replace(/…|・/g,'');
export const phrasesOf=s=>s.sections.flatMap(x=>x.blocs.flatMap(b=>b.phrases||[])),motsOf=s=>s.sections.flatMap(x=>x.blocs.flatMap(b=>b.mots||[]));

// Repère de chaque phrase et de chaque mot dans sa situation : e1, p2-1, q3, q3-1, x2, d1-4 ; s2-3 et m2-3 dans les sections d'origine.
export function rows(s){
  const out=[],add=(code,p,lieu)=>out.push({code,p,lieu,s});
  s.sections.forEach((x,i)=>{let k=0,m=0;for(const b of x.blocs){for(const p of b.phrases||[])add(`s${i+1}-${++k}`,p,x.titre);for(const w of b.mots||[])add(`m${i+1}-${++m}`,w,x.titre);}});
  const q=s.plus;if(!q)return out;
  q.essentiel.forEach((p,i)=>add(`e${i+1}`,p,'L’essentiel'));
  q.patrons.forEach((x,i)=>x.exemples.forEach((p,j)=>add(`p${i+1}-${j+1}`,p,'Les phrases à transformer')));
  q.echanges.forEach((x,i)=>{add(`q${i+1}`,x.question,'Ce qu’on peut te dire');x.reponses.forEach((p,j)=>add(`q${i+1}-${j+1}`,p,'Ce qu’on peut te dire'));});
  q.problemes.forEach((p,i)=>add(`x${i+1}`,p,'En cas de problème'));
  q.dialogues.forEach((d,i)=>d.repliques.forEach((p,j)=>add(`d${i+1}-${j+1}`,p,d.titre)));
  return out;
}
// Mots et questions qui ne figurent que dans les tableaux.
const FROM={id:'tableaux',title:'Tableaux',icon:'数'};
const tableRows=()=>(rep?.tableaux||[]).filter(t=>t.lignes).flatMap(t=>t.lignes.map(p=>({code:String(t.n),p,lieu:t.titre,s:FROM,mot:!/[。！]$/.test(p.jp)})));
// Une même phrase sert à plusieurs endroits : on renvoie au premier, de préférence sa section d'origine.
const allRows=l=>{const seen=new Map();const known=new Set();for(const r of ready(l).flatMap(rows)){r.mot=r.code[0]==='m';known.add(r.p.jp);const k=(r.mot?'m|'+r.p.fr:'')+r.p.jp;if(!seen.has(k))seen.set(k,r);}for(const r of tableRows())if(!known.has(r.p.jp)&&!seen.has(r.p.jp))seen.set(r.p.jp,r);return [...seen.values()];};
// Pour la recherche générale : phrases et mots d'un côté, tableaux de l'autre (leurs lignes de vocabulaire sont déjà dans les mots).
export const corpus=(l,reperes)=>{list=l;rep=reperes||rep;return allRows(l);};
export function boards(){
  const place=new Map(groups().map(g=>[g.id,g.titre]));
  return allTables().map(t=>({n:t.n,titre:t.titre,groupe:place.get(t.groupe),parts:t.lignes&&t.n<=rep.tableaux.length?[]:cells(t).filter(c=>c.jp||c.fr).map(c=>c.jp?c:c.fr)}));
}
export const href=r=>`#guide/${r.s.id}/${r.code}`;
export const favorite=(l,id,reperes)=>{rep=reperes||rep;const r=id.startsWith('gd-')&&allRows(l).find(x=>'gd-'+x.p.jp===id);return r?{p:r.p,href:href(r),lieu:r.s.title,mot:r.mot}:null;};
// Recherche : chaque terme doit être dans la même phrase ou le même mot, français, japonais, kana ou rōmaji.
const matcher=query=>{const terms=key(query).trim().split(/\s+/).filter(Boolean),whole=tight(key(query));return (p,plus='')=>{if(!whole)return true;const t=[p.fr,p.jp,p.kana,p.romaji,plus].map(key);return terms.every(q=>t.some(s=>s.includes(q)))||t.slice(1,4).some(s=>tight(s).includes(whole));};};
export function search(l,query){
  const ok=matcher(query),out={phrases:[],mots:[]};if(!tight(key(query)))return out;
  for(const r of allRows(l))if(ok(r.p))out[r.mot?'mots':'phrases'].push(r);
  return out;
}

// Briques d'affichage
const star=t=>{const id='gd-'+t,on=isFavorite(id),l=on?'Retirer des favoris':'Ajouter aux favoris';return `<button type="button" class="fav" data-fav="${esc(id)}" aria-pressed="${on}" aria-label="${l}" title="${l}">${on?'★':'☆'}</button>`;};
export const line=(p,{who='',id='',fav=true}={})=>`<article class="ph l"${id?` id="gd-${id}"`:''}><div>${who}<p class="jp" lang="ja">${jp(p.jp)}</p><button type="button" class="kana" lang="ja" data-say="${esc(sound(p.jp))}" aria-label="Écouter : ${esc(p.kana)}">${esc(p.kana)}<span class="note" aria-hidden="true"> ♪</span></button><p class="romaji">${esc(p.romaji)}</p><p class="fr">${tidy(p.fr)}</p>${p.mot?`<p class="n">Mot à mot : ${tidy(p.mot)}</p>`:''}${p.note?`<p class="n">${tidy(p.note)}</p>`:''}<button type="button" class="listen" data-say="${esc(sound(p.jp))}">▶ Écouter</button>${UNHIDE}</div>${fav?star(p.jp):''}</article>`;
const tag=(t,c='')=>`<span class="who ${c}">${esc(t)}</span>`;
const say=w=>`<button type="button" lang="ja" data-say="${esc(sound(spoken(w.kana||w.jp,w.romaji)))}" title="Écouter">${jp(w.jp)}${w.kana?`<span class="k">${esc(w.kana)}</span>`:''}<span class="r">${esc(w.romaji)}</span></button>`;
const words=(l,{code=null,rev=false,src=null}={})=>`<ul class="vo${rev?' rev':''}">${l.map((w,i)=>{const f=`<span class="f">${tidy(w.fr)}${src?src(i):''}</span>`;return `<li${code?` id="gd-${code(i)}"`:''}>${rev?say(w)+f:f+say(w)}${star(w.jp)}</li>`;}).join('')}</ul>`;
const box=(cls,k,head,body)=>`<details class="${cls}" data-key="${k}"${open.has(k)?' open':''}><summary>${head}</summary><div class="${cls==='family'?'in':''}">${body}</div></details>`;
const part=(k,title,sub,body)=>box('family',k,`<h2>${title}</h2>${sub?`<small>${sub}</small>`:''}`,body);
const unfold=h=>h.replace(/^<details class="fold" data-key="[^"]*"(?: open)?/,'<details class="fold" open');
const fold=(k,title,sub,body)=>box('fold',k,`<h3>${title}</h3>${sub?`<span>${sub}</span>`:''}`,body);
const all=(label='Tout écouter')=>`<button type="button" class="play" data-guide-all>▶ ${label}</button>`;
const card=(to,t,sub,icon='',tint='')=>`<a class="go" href="#guide/${to}"${tint?` data-tint="${tint}"`:''}>${icon?`<i aria-hidden="true">${icon}</i>`:''}<span><b>${tidy(t)} →</b><small>${tidy(sub)}</small></span></a>`;
export const seg=(items,cur,act)=>`<div class="seg" role="group">${items.map(([k,l])=>`<button type="button" data-gd="${act}" data-arg="${k}" aria-pressed="${k===cur}">${l}</button>`).join('')}</div>`;
export const BACK={mots:'au vocabulaire',lexique:'au lexique',tableaux:'aux tableaux'},frame=(t,lead,body,from='')=>`<div class="gd"><button type="button" class="up" data-go="guide${from?'/'+from:''}">← Retour ${from?BACK[from]:'au guide'}</button><div class="title"><h1>${tidy(t)}</h1></div>${lead?`<p class="lead">${lead}</p>`:''}${body}</div>`;

// Accueil
function home(){
  main.innerHTML=`<div class="gd"><div class="title"><h1>Guide de conversation</h1><button type="button" class="help" data-help="guide" aria-label="Guide de conversation : ce qu’on y trouve" title="Ce qu’on trouve ici">i</button></div>
<input type="search" class="find" id="g-q" value="${esc(state.query)}" placeholder="Chercher : addition, bagages, onegai…" aria-label="Chercher dans le guide" autocomplete="off" autocapitalize="off" spellcheck="false"><div id="g-body"></div></div>`;
  const q=main.querySelector('#g-q');q.oninput=()=>{state.query=q.value;state.shown=40;if(!q.value.trim())state.sort='tout';body();};body();
}
function body(){
  const el=main.querySelector('#g-body');if(!el)return;
  if(state.query.trim()){
    const {phrases:P,mots:M}=search(list,state.query),from=r=>`<p class="from-where"><a href="${href(r)}">${tidy(r.s.title)} · ${tidy(r.lieu)} →</a></p>`;
    const items=[...(state.sort==='phrases'?[]:M.map(r=>words([r.p])+from(r))),...(state.sort==='mots'?[]:P.map(r=>line(r.p,{who:r.p.qui?tag(r.p.qui):''})+from(r)))];
    const T=searchTables(state.query).length,more=T?`<p class="from-where"><button type="button" class="link" data-gd="totab">${T} tableau${T>1?'x':''} sur ce sujet →</button></p>`:'';
    el.innerHTML=P.length+M.length?`${more}${seg([['tout',`Tout ${P.length+M.length}`],['phrases',`Phrases ${P.length}`],['mots',`Mots ${M.length}`]],state.sort,'sort')}${items.length?items.slice(0,state.shown).map(h=>`<section class="found">${h}</section>`).join(''):`<p class="hint" role="status">Rien de ce genre. Touche « Tout ».</p>`}${items.length>state.shown?`<button type="button" class="main" data-gd="more">Afficher la suite (${items.length-state.shown})</button>`:''}`:`${more}<p class="hint" role="status">Aucune phrase, aucun mot. Essaie autrement, en français ou en rōmaji.</p>`;
    return;
  }
  const tabs=[['situations','Situations','sable'],['reperes','Grammaire, mots et repères','bleu'],['exercices','S’exercer','peche']],wide=globalThis.matchMedia?.('(min-width:901px)').matches;
  const panel=state.tab==='situations'?FAMILLES.map(([t,c,ids])=>{const L=ids.map(id=>list.find(s=>s.id===id)).filter(Boolean);return `<details class="fam" data-tint="${c}" data-family="${t}"${families.get(t)??wide?' open':''}><summary><h2>${t}</h2><span>${L.map(s=>tidy(s.title)).join(' · ')}</span></summary><div class="cards">${L.map(s=>card(s.id,s.title,s.about,s.icon)).join('')}</div></details>`;}).join('')
    :state.tab==='reperes'?`<div class="cards two">${card('grammaire',PAGES.grammaire,`${rep.grammaire.length} règles courtes, des phrases à réutiliser et le piège à éviter.`,'文','sable')}${card('mots',PAGES.mots,`${n(entries().length,'mot')} et expressions : recherche, situations et sous-catégories.`,'言','bleu')}${card('tableaux',PAGES.tableaux,`${allTables().length} tableaux par thème, avec recherche.`,'数','peche')}${card('lexique',PAGES.lexique,'De A à Z ou de あ à わ, avec recherche et catégories.','あ','lavande')}</div>`
    :ex.home(card);
  el.innerHTML=`<div class="tabs" role="tablist" aria-label="Contenu du guide">${tabs.map(([k,l,c])=>`<button type="button" role="tab" data-gd="tab" data-arg="${k}" data-tint="${c}" aria-selected="${k===state.tab}">${l}</button>`).join('')}</div><div role="tabpanel">${panel}</div>`;
  el.querySelectorAll('.fam').forEach(d=>d.addEventListener('toggle',()=>families.set(d.dataset.family,d.open)));
}

// Une situation
function situation(s){
  const p=s.plus,k=x=>`${s.id}/${x}`,L=(q,code,who='')=>line(q,{id:code,who:who||(q.qui&&!who?tag(q.qui):'')});
  // Les sections d'origine : phrases d'un côté, mots de l'autre. Une liste « Remplace… par » reste sous sa phrase.
  const talk=[],vocab=[],tips=[];
  s.sections.forEach((x,i)=>{
    let hp='',hw='',wait='',np=0,nw=0,cp=0,cw=0;
    for(const b of x.blocs){
      if(b.contexte){wait=b.contexte;continue;}
      if(b.savoir){if(/ci-dessous/.test(b.savoir))hw=`<p class="tip">${tidy(b.savoir)}</p>`+hw;else tips.push([x.titre,b.savoir]);continue;}
      const h=wait?`<p class="hint">${tidy(wait)}</p>`:'';
      if(b.phrases){hp+=h+b.phrases.map(q=>L(q,`s${i+1}-${++np}`)).join('');cp+=b.phrases.length;}
      else{if(/^Remplace /.test(wait))hp+=h+words(b.mots);hw+=(/^Remplace /.test(wait)?'':h)+words(b.mots,{code:()=>`m${i+1}-${++nw}`});cw+=b.mots.length;}
      wait='';
    }
    if(cp)talk.push(fold(k(`s${i+1}`),tidy(x.titre),n(cp,'phrase'),all()+hp));
    if(cw)vocab.push(fold(k(`m${i+1}`),tidy(x.titre),n(cw,'mot'),all()+hw));
  });
  const groups=[...new Set(tips.map(t=>t[0]))];
  return frame(s.title,tidy(s.about),
    part(k('e'),'L’essentiel',`${p.essentiel.length} phrases à savoir par cœur`,all()+p.essentiel.map((q,i)=>L(q,`e${i+1}`)).join(''))
   +part(k('p'),'Les phrases à transformer','Garde la formule, change le reste',p.patrons.map((x,i)=>fold(k(`p${i+1}`),`<span lang="ja">${esc(x.modele)}</span> <em>${esc(x.romaji)}</em>`,tidy(x.fr),`<p class="hint">${tidy(x.usage)}${x.fiche?` <a href="#grammaire/${x.fiche}">Fiche ${+x.fiche.slice(1)} →</a>`:''}</p>${x.exemples.map((q,j)=>L(q,`p${i+1}-${j+1}`)).join('')}`)).join(''))
   +part(k('q'),'Ce qu’on peut te dire','Écoute d’abord, puis cherche ta réponse',p.echanges.map((x,i)=>`<div class="exch">${L(x.question,`q${i+1}`,tag('On te dit','said'))}<details class="ans" data-key="${k(`q${i+1}`)}"${open.has(k(`q${i+1}`))?' open':''}><summary>${n(x.reponses.length,'réponse')} possible${x.reponses.length>1?'s':''}</summary><div>${x.reponses.map((q,j)=>L(q,`q${i+1}-${j+1}`,tag('Tu réponds','you'))).join('')}</div></details></div>`).join(''))
   +part(k('x'),'En cas de problème','Rester poli et se faire comprendre',p.problemes.map((q,i)=>L(q,`x${i+1}`)).join(''))
   +part(k('d'),p.dialogues.length>1?'Les dialogues':'Le dialogue','À écouter, puis à jouer',p.dialogues.map((d,i)=>fold(k(`d${i+1}`),tidy(d.titre),n(d.repliques.length,'réplique'),`<div class="seg">${all('Écouter le dialogue')}<button type="button" class="play" data-go="guide/dialogue/${s.id}-${i+1}">Jouer mon rôle</button></div>${d.repliques.map((q,j)=>L(q,`d${i+1}-${j+1}`,tag(q.qui,q.qui==='Toi'?'you':'said'))).join('')}`)).join(''))
   +(tips.length?part(k('t'),'Bon à savoir','',groups.map(g=>`<h4>${tidy(g)}</h4><ul class="tone">${tips.filter(t=>t[0]===g).map(t=>`<li>${tidy(t[1])}</li>`).join('')}</ul>`).join('')):'')
   +(talk.length?part(k('s'),'Toutes les phrases',`${n(phrasesOf(s).length,'phrase')}, par moment`,talk.join('')):'')
   +(vocab.length?part(k('m'),'Les mots utiles',n(motsOf(s).length,'mot'),vocab.join('')):'')
   +`<h2 class="sub">S’exercer sur cette situation</h2><div class="cards">${ex.cards(card,s,rep)}</div>`,trip?.id);
}
// Ouvre ce qui contient le repère demandé ; un simple numéro vient des anciennes adresses.
function openTo(s,code){
  if(/^\d+$/.test(code)){const x=s.sections[code-1];if(!x)return;code=(x.blocs.some(b=>b.phrases)?'s':'m')+code;}
  const m=/^([epqxdsm])(\d*)(-\d+)?$/.exec(code);if(!m)return;open.add(`${s.id}/${m[1]}`);if(m[2])open.add(`${s.id}/${m[1]}${m[2]}`);
  return {code,key:m[3]||/[ex]/.test(m[1])||m[1]==='q'?'':`${s.id}/${m[1]}${m[2]}`};
}

// Repères
const NUM='一二三四五六七八九十';
// Les 113 tableaux du guide d'origine, puis ceux qui servent à compter.
const EXTRA='compter';
let cache=null,cacheOf=null;
function allTables(){
  if(cacheOf===rep)return cache;const mots=t=>list.find(s=>s.id==='temps').sections.find(x=>x.titre===t).blocs.flatMap(b=>b.mots||[]);
  const extra=[...rep.compteurs.map(c=>({titre:`Compter ${c.emploi}`,signe:c.signe,compteur:c})),
    {titre:'Les heures, de 1 h à 12 h',lignes:rep.heures.map(([kana,romaji],i)=>({fr:`${i+1} h`,jp:['一','二','三','四','五','六','七','八','九','十','十一','十二'][i]+'時',kana,romaji}))},
    {titre:'Les nombres jusqu’à 20 000',lignes:mots('Les nombres').filter(w=>!/つ$/.test(w.jp)&&w.romaji!=='tō')},{titre:'D’autres jours du mois',lignes:mots('La date')}];
  cacheOf=rep;return cache=[...rep.tableaux,...extra.map((x,i)=>({...x,n:114+i,groupe:EXTRA}))];
}
const groups=()=>[...rep.groupes,{id:EXTRA,titre:'Pour compter'}];
const cells=t=>t.lignes?t.lignes:t.compteur?t.compteur.lectures.map(([k,r],i)=>({fr:String(i+1),jp:NUM[i]+t.signe,kana:k,romaji:r})):[...t.colonnes,...t.rangs.flat()].flat().map(c=>({fr:c.texte||'',jp:c.jp||'',kana:c.kana,romaji:c.romaji||''}));
function searchTables(query,cat=''){const ok=matcher(query),place=new Map(groups().map(g=>[g.id,g.titre]));return allTables().filter(t=>(!cat||t.groupe===cat)&&(ok({fr:`${t.titre} ${place.get(t.groupe)}`,jp:'',kana:'',romaji:''})||cells(t).some(c=>ok(c))));}
const jcell=(c,cls='',text='jp')=>`<button type="button" class="${text}${cls}" lang="ja" data-say="${esc(sound(spoken(c.kana||c.jp,c.romaji)))}" title="Écouter">${text==='jp'?jp(c.jp):esc(c.kana||c.jp)}</button>`;
const cell=l=>l.map(c=>c.texte!==undefined?`<span class="tx">${tidy(c.texte)}</span>`:`<span class="jc">${jcell(c)}${c.kana?`<span class="k" lang="ja">${esc(c.kana)}</span>`:''}<span class="r">${esc(c.romaji)}</span></span>`).join('');
const label=l=>l.map(c=>c.texte??c.jp).join(' ');
function table(t,ok=null){
  if(t.colonnes)return `<table class="tb free"><thead><tr>${t.colonnes.map(c=>`<th scope="col">${cell(c)}</th>`).join('')}</tr></thead><tbody>${t.rangs.map(r=>`<tr>${r.map((c,i)=>i?`<td data-th="${esc(label(t.colonnes[i]))}"><div>${cell(c)}</div></td>`:`<th scope="row">${cell(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  const odd=t.compteur?.pieges||[];
  return `<table class="tb"><thead><tr><th scope="col">${t.compteur?'Nombre':'Français'}</th><th scope="col">Japonais</th><th scope="col" class="ck">Kana</th><th scope="col" class="cr">Rōmaji</th><th scope="col"><span class="sr">Favori</span></th></tr></thead><tbody>${cells(t).map((w,i)=>`<tr${ok&&ok(w)?' class="hit"':''}><th scope="row" class="f">${tidy(w.fr)}</th><td class="cj">${jcell(w)}</td><td class="ck${odd.includes(i+1)?' odd':''}">${w.kana||t.compteur?jcell(w,'','k'):''}</td><td class="cr${odd.includes(i+1)?' odd':''}">${esc(w.romaji)}</td><td class="cs">${t.n>113?'':star(w.jp)}</td></tr>`).join('')}</tbody></table>`;
}
const field=(page,ph)=>`<input type="search" class="find" id="g-find" value="${esc(find[page].q)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
const select=(id,name,items,cur)=>`<label class="pick">${name}<select id="${id}">${items.map(([v,l,c])=>c?`<optgroup label="${esc(l)}">${c.map(([a,b])=>`<option value="${esc(a)}"${a===cur?' selected':''}>${esc(b)}</option>`).join('')}</optgroup>`:`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
// La page garde son champ de recherche : seul le résultat est redessiné pendant la frappe.
function wire(page,refresh){
  const st=find[page],q=main.querySelector('#g-find'),cat=main.querySelector('#g-cat');
  main.querySelector('#g-res').onclick=e=>{if(e.target.closest('.src'))trip={id:page,y:globalThis.scrollY};};
  q.oninput=()=>{st.q=q.value;st.shown=60;refresh();};cat.onchange=()=>{st.cat=cat.value;st.sec='';st.shown=60;refresh();};refresh();
}
function tables(){
  const st=find.tableaux,L=allTables(),count=id=>L.filter(t=>t.groupe===id).length;
  main.innerHTML=frame(PAGES.tableaux,`Les ${rep.tableaux.length} tableaux du guide, et ${L.length-rep.tableaux.length} de plus pour compter. Touche le japonais pour l’écouter.`,`${field('tableaux','Chercher un tableau : famille, météo, 駅, basu…')}<div class="picks">${select('g-cat','Thème',[['',`Tous les thèmes · ${L.length}`],...groups().map(g=>[g.id,`${g.titre} · ${count(g.id)}`])],st.cat)}</div><div id="g-res"></div>`);
  wire('tableaux',drawTables);
}
function drawTables(){
  const st=find.tableaux,on=!!st.q.trim(),ok=on?matcher(st.q):null,hits=searchTables(st.q,st.cat),k=t=>`tableaux/${t.n}`;
  const one=t=>{const d=fold(k(t),`${t.signe?`<span lang="ja">${t.signe}</span> `:''}${tidy(t.titre)}`,n((t.rangs||cells(t)).length,'ligne'),`${t.colonnes&&!t.rangs.flat(2).some(c=>c.jp)?'':all()}${t.compteur?'<p class="hint">En rouge, les lectures à retenir : elles sortent de la règle.</p>':''}${table(t,ok)}`);return on&&hits.length<=6?unfold(d):d;};
  main.querySelector('#g-res').innerHTML=`<p class="hint" role="status">${hits.length?`${hits.length} tableau${hits.length>1?'x':''}`:'Aucun tableau. Essaie un mot plus court ou un autre thème.'}</p>`+groups().map(g=>[g,hits.filter(t=>t.groupe===g.id)]).filter(x=>x[1].length).map(([g,l])=>{const b=l.map(one).join('');return on||st.cat?`<h2 class="sub">${tidy(g.titre)}</h2>${b}`:part(`tableaux/${g.id}`,tidy(g.titre),n(l.length,'tableau').replace(/tableaus$/,'tableaux'),b);}).join('');
  listen(main.querySelector('#g-res'));
}
const grammar=()=>frame(PAGES.grammaire,'La règle en quelques mots, des phrases à réutiliser et le piège à éviter.',rep.grammaire.map((g,i)=>part(`grammaire/${i+1}`,tidy(g.titre),'',`<p class="rule">${tidy(g.regle)}</p>${all()}${g.exemples.map(p=>line(p)).join('')}<div class="trap"><b>Le piège</b><p class="wrong" lang="ja"><span aria-label="À éviter">✗</span> ${esc(g.faux)}</p>${line(g.juste,{fav:false,who:tag('✓ À dire','you')})}<p class="n">${tidy(g.piege)}</p></div><p class="from-where"><a href="#grammaire/${g.fiche}">Fiche ${+g.fiche.slice(1)} de la Grammaire →</a></p>`)).join(''));
// Vocabulaire et lexique partagent les mêmes entrées : mots et expressions des situations, puis ce qui n'est que dans les tableaux.
let made=null,madeOf=null;
export function entries(l=list){
  if(!list.length)list=l;
  if(madeOf===l&&made.rep===rep)return made.out;const seen=new Set(),known=new Set(),out=[];
  const add=(p,cat,sec,mot,to)=>{const k=`${cat}|${p.jp}|${p.fr}`;known.add(p.jp);if(!seen.has(k)){seen.add(k);out.push({p,cat,sec,mot,to});}};
  for(const s of ready(l))for(const r of rows(s))if(/^[sm]/.test(r.code))add(r.p,s.id,r.lieu,r.code[0]==='m',href(r));
  const had=new Set(known);for(const r of tableRows())if(!had.has(r.p.jp))add(r.p,FROM.id,r.lieu,r.mot,href(r));
  madeOf=l;made={rep,out};return out;
}
const catTitle=id=>id===FROM.id?'Mots des tableaux':list.find(s=>s.id===id).title;
export function choose(l,{q='',cat='',sec='',type=''}={}){const ok=matcher(q);return entries(l).filter(e=>(!cat||e.cat===cat)&&(!sec||e.sec===sec)&&(!type||e.mot===(type==='mots'))&&ok(e.p,`${catTitle(e.cat)} ${e.sec}`));}
const catSelect=st=>{const N=id=>entries().filter(e=>e.cat===id).length,o=id=>[id,`${catTitle(id)} · ${N(id)}`];return select('g-cat','Catégorie',[['','Toutes les catégories'],...FAMILLES.map(([t,,ids])=>[t,t,ids.map(o)]),['x','Autres',[o(FROM.id)]]],st.cat);};
const subs=st=>{const l=entries().filter(e=>e.cat===st.cat),names=[...new Set(l.map(e=>e.sec))];return names.length<2?'':select('g-sec','Sous-catégorie',[['','Toutes les sous-catégories'],...names.map(x=>[x,`${x} · ${l.filter(e=>e.sec===x).length}`])],st.sec);};
const origin=e=>`<a class="src" href="${e.to}">${tidy(catTitle(e.cat))} · ${tidy(e.sec)}</a>`;
const types=(st,count)=>{const m=count('mots'),x=count('phrases');return seg([['',`Tout ${m+x}`],['mots',`Mots ${m}`],['phrases',`Expressions ${x}`]],st.type,'type');};
const suite=(st,total)=>total>st.shown?`<button type="button" class="main" data-gd="suite">Afficher la suite (${total-st.shown})</button>`:'';
function filters(st,refresh){
  const box=main.querySelector('#g-sub');box.innerHTML=st.cat?subs(st):'';const sec=box.querySelector('#g-sec');if(sec)sec.onchange=()=>{st.sec=sec.value;st.shown=60;refresh();};
  main.querySelector('#g-cat').value=st.cat;
}
function vocabulary(){
  main.innerHTML=frame(PAGES.mots,'Choisis une situation, ou cherche un mot. Touche le japonais pour l’écouter.',`${field('mots','Chercher : riz, valise, eki, 雨…')}<div class="picks">${catSelect(find.mots)}<span id="g-sub"></span></div><div id="g-res"></div>`);wire('mots',drawWords);
}
function drawWords(){
  const st=find.mots,el=main.querySelector('#g-res');filters(st,drawWords);
  if(!st.cat&&!st.q.trim()){
    el.innerHTML=[...FAMILLES,['Autres','sable',[FROM.id]]].map(([t,c,ids])=>`<h2 class="sub">${t}</h2><div class="cards">${ids.map(id=>{const l=entries().filter(e=>e.cat===id),m=l.filter(e=>e.mot).length;return `<button type="button" class="go" data-tint="${c}" data-gd="cat" data-arg="${id}"><i aria-hidden="true">${id===FROM.id?FROM.icon:list.find(s=>s.id===id).icon}</i><span><b>${tidy(catTitle(id))} →</b><small>${n(m,'mot')} · ${n(l.length-m,'expression')}</small></span></button>`;}).join('')}</div>`).join('');return;
  }
  const base={q:st.q,cat:st.cat,sec:st.sec},L=choose(list,{...base,type:st.type}),view=st.cat?L:L.slice(0,st.shown),by=new Map();
  // Dans une catégorie, chaque rubrique est un accordéon ; une recherche ou une rubrique seule s'ouvre d'elle-même.
  for(const e of view){const k=st.cat?e.sec:catTitle(e.cat);by.set(k,[...(by.get(k)||[]),e]);}
  el.innerHTML=`${types(st,type=>choose(list,{...base,type}).length)}<p class="hint" role="status">${L.length?n(L.length,'résultat'):'Rien trouvé. Essaie un autre mot ou une autre catégorie.'}</p>${[...by].map(([k,l])=>{const m=l.filter(e=>e.mot).length,x=l.length-m,d=fold(`mots/${st.cat}/${esc(k)}`,tidy(k),[m&&n(m,'mot'),x&&n(x,'expression')].filter(Boolean).join(' · '),`${all()}${words(l.map(e=>e.p),{src:st.cat?null:i=>`<a class="src" href="${l[i].to}">${tidy(l[i].sec)}</a>`})}`);return st.q.trim()||by.size<2?unfold(d):d;}).join('')}${st.cat?'':suite(st,L.length)}`;listen(el);
}
// Lexique : lettres en français sans compter l'article, lignes du syllabaire en japonais.
const ROWS=['あいうえおぁぃぅぇぉ','かきくけこ','さしすせそ','たちつてとっ','なにぬねの','はひふへほ','まみむめも','やゆよゃゅょ','らりるれろ','わをん'];
const hira=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).normalize('NFD').replace(/[\u3099\u309a]/g,'').replace(/^[…\s]+/,'');
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/^[^a-z0-9]+/,'').replace(/^(les |le |la |l’|une |un |des |du |mon |ma |mes |votre |vos )/,'');
export function lexicon(l,dir,filter={}){
  const seen=new Set();
  return choose(l,filter).filter(e=>{const k=e.p.jp+'|'+e.p.fr;return !seen.has(k)&&seen.add(k);}).map(e=>{const w=e.p,k=dir==='fr'?plain(w.fr):hira(w.kana||w.jp);return {w,e,k,c:dir==='fr'?/^[a-z]/.test(k)?k[0].toUpperCase():'#':ROWS.find(r=>r.includes(k[0]))?.[0]||'#'};}).sort((a,b)=>a.k.localeCompare(b.k,dir==='fr'?'fr':'ja'));
}
function lexiconPage(){
  const st=find.lexique;
  main.innerHTML=frame(PAGES.lexique,`${n(lexicon(list,'fr').length,'entrée')}. En français, l’article ne compte pas.`,`${field('lexique','Chercher : valise, 雨, eki…')}<div class="picks">${catSelect(st)}<span id="g-sub"></span></div><div id="g-res"></div>`);wire('lexique',drawLexicon);
}
function drawLexicon(){
  const st=find.lexique,base={q:st.q,cat:st.cat,sec:st.sec};filters(st,drawLexicon);
  const L=lexicon(list,st.dir,{...base,type:st.type}),got=new Set(L.map(x=>x.c)),letters=[...(st.dir==='fr'?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':ROWS.map(r=>r[0])),'#'].filter(c=>c!=='#'||got.has(c));
  if(st.cell&&!got.has(st.cell))st.cell='';const here=st.cell?L.filter(x=>x.c===st.cell):L,view=here.slice(0,st.shown);
  main.querySelector('#g-res').innerHTML=`${seg([['fr','Français → japonais'],['ja','Japonais → français']],st.dir,'dir')}${types(st,type=>lexicon(list,st.dir,{...base,type}).length)}<div class="letters" role="group" aria-label="Initiale">${[['','Toutes'],...letters.map(c=>[c,c])].map(([c,t])=>`<button type="button" data-gd="cell" data-arg="${c}" aria-pressed="${c===st.cell}"${!c||got.has(c)?'':' disabled'}>${t}</button>`).join('')}</div><p class="hint" role="status">${here.length?n(here.length,'entrée'):'Rien trouvé. Essaie un autre mot ou une autre catégorie.'}</p>${words(view.map(x=>x.w),{rev:st.dir==='ja',src:i=>origin(view[i].e)})}${suite(st,here.length)}`;
}
const DRAW={mots:drawWords,lexique:drawLexicon,tableaux:drawTables};
const RENDER={grammaire:()=>{main.innerHTML=grammar();},mots:vocabulary,tableaux:tables,lexique:lexiconPage};
const listen=el=>el.querySelectorAll('details[data-key]').forEach(d=>d.addEventListener('toggle',()=>open[d.open?'add':'delete'](d.dataset.key)));
export const title=(l,id)=>PAGES[id]||ex.TITLES[id]||ready(l||[]).find(s=>s.id===id)?.title||'Guide de conversation';
export function render(el,l,{id,detail},back,reperes){
  main=el;list=l;rep=reperes||rep;here=id;const s=ready(l).find(x=>x.id===id);let target=null;
  if(!back){open.clear();let y=0;if(trip?.id===id){keep=true;y=trip.y;trip=null;}else if(!s&&!Object.hasOwn(find,id))trip=null;if(!keep&&Object.hasOwn(find,id))find[id]=fresh();if(y)requestAnimationFrame(()=>scrollTo(0,y));}keep=false;
  if(ex.TITLES[id]){ex.render(main,{list,rep},id,detail,back);return null;}
  if(s){if(!back&&detail)target=openTo(s,detail);main.innerHTML=situation(s);}
  else if(Object.hasOwn(RENDER,id)){
    const t=id==='tableaux'&&!back&&allTables().find(t=>String(t.n)===detail);if(t){open.add(`tableaux/${t.groupe}`);open.add(`tableaux/${t.n}`);target={key:`tableaux/${t.n}`};}
    RENDER[id]();
  }
  else home();
  if(!DRAW[id])listen(main);
  if(!target)return null;
  const hit=target.key?main.querySelector(`[data-key="${target.key}"]`):main.querySelector('#gd-'+target.code);if(hit&&!target.key)hit.classList.add('target');return hit;
}
// Gestes ; `keys` : au clavier, le bouton redessiné garde la main.
export function act(name,arg,keys){
  if(name==='tab'){state.tab=arg;body();}
  else if(name==='sort'){state.sort=arg;state.shown=40;body();}
  else if(name==='more'){state.shown+=40;body();return;}
  else if(name==='totab'){find.tableaux={...fresh(),q:state.query};keep=true;location.hash='#guide/tableaux';return;}
  else if(name==='suite'){find[here].shown+=60;DRAW[here]();return;}
  else if(['dir','cell','type','cat'].includes(name)){const st=find[here];st[name]=arg;st.shown=60;if(name==='dir')st.cell='';if(name==='cat'){st.sec='';scrollTo(0,0);}DRAW[here]();}
  else if(name==='level'){ex.setLevel(arg);if(main.querySelector('#g-body'))body();}
  else ex.act(name,arg);
  if(keys)(main.querySelector(`[data-gd="${name}"][data-arg="${arg}"]:not(:disabled)`)||main.querySelector('.main:not(:disabled),[data-gd]:not(:disabled)'))?.focus({preventScroll:true});
}
export const submit=el=>{if(el.id==='g-num')ex.act('check');};
export const HELP=`<h3>Situations</h3><p>Douze situations, en cinq familles. Chacune a les mêmes parties : l’essentiel, les phrases à transformer, ce qu’on peut te dire et comment répondre, les problèmes, un dialogue, puis toutes les phrases et les mots.</p>
<h3>Les quatre lignes</h3><p>Japonais, kana, rōmaji, français. Touche les kana (♪) ou un mot pour l’écouter ; l’étoile range la phrase dans tes favoris.</p>
<h3>Grammaire, mots et repères</h3><p>Des règles courtes pour construire tes phrases, le vocabulaire par thème, 113 tableaux et un lexique dans les deux sens. Le vocabulaire, les tableaux et le lexique ont chacun leur recherche, leurs catégories et sous-catégories.</p>
<h3>S’exercer</h3><p>Six exercices à trois niveaux, sur tout le guide ou sur une situation. En facile, tout est écrit ; en moyen, le rōmaji disparaît ; en difficile, il ne reste que l’écoute ou les kanji.</p>
<h3>Chercher</h3><p>En français, en japonais ou en rōmaji, dans toutes les phrases et tous les mots.</p>
<p>Phrases tirées d’un guide de conversation, relues et parfois corrigées. Les questions entendues, une partie des réponses et les dialogues ont été écrits avec l’aide de l’IA, sans relecture par un Japonais.</p>`;

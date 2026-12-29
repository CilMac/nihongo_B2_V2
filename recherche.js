// Recherche dans tout le carnet, partie calculs : ce qu'on fouille, ce qui répond, dans quel ordre. Aucun affichage ici.
// Même principe que la loupe du carnet d'anglais (mots entiers d'abord, mots proches à part), adapté au japonais, qui n'a pas d'espaces.
'use strict';
import {jp as red,roma,spoken} from './texte.js?v=64573d7a';
import {isFavorite} from './reglages.js?v=64573d7a';
import * as conjugue from './formes.js?v=64573d7a';
import {GROUPS} from './expressions.js?v=64573d7a';
import * as guide from './guide.js?v=64573d7a';
import * as amis from './amis.js?v=64573d7a';
export const SOURCES={dictionnaire:'Dictionnaire',lecons:'Leçons',exercices:'Exercices',expressions:'Expressions',grammaire:'Grammaire',guide:'Guide',amis:'Entre amis'};
const HAN=/\p{Script=Han}/u,JA=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/u,KEEP=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ーa-z0-9]/u;
// Japonais : katakana ramenés aux hiragana (カメラ = かめら), が reste distinct de か ; les espaces et la ponctuation marquent les limites de mots.
export function japanese(text){
  let s='',i=0;const map=[],bounds=new Set([0]);
  for(const c of String(text??'').normalize('NFC')){
    const n=c.normalize('NFKC').toLowerCase();
    if(KEEP.test(n[0]||''))for(const k of n){s+=k>='ァ'&&k<='ヶ'?String.fromCharCode(k.charCodeAt(0)-96):k;map.push([i,i+c.length]);}
    else bounds.add(s.length);
    i+=c.length;
  }
  bounds.add(s.length);return {s,map,bounds};
}
const plain=t=>t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae');
// Rōmaji : ō = ou, « docchi » = « dotchi », « shimbun » = « shinbun », apostrophe facultative.
const latin=t=>globalThis.Romaji.searchKey(t).replace(/['’]/g,'').replace(/tch/g,'cch').replace(/m(?=[bp])/g,'n');
// Sans tenir compte des voyelles longues : « tokyo » trouve « Tōkyō ».
const loose=t=>t.replace(/ou|oo/g,'o').replace(/uu/g,'u').replace(/aa/g,'a').replace(/ii/g,'i').replace(/ee/g,'e');
const WORD=/[\p{L}\p{M}\p{N}]+/gu,ROMA=/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu;
const french=t=>[...String(t??'').matchAll(WORD)].map(m=>({t:plain(m[0]),at:m.index,end:m.index+m[0].length}));
const romaji=t=>[...String(t??'').matchAll(ROMA)].map(m=>{const k=latin(m[0]);return {t:k,l:loose(k),at:m.index,end:m.index+m[0].length};});
const joined=l=>l.map(x=>x.t).join('');

// ——— Ce qu'on fouille ———
let docs=[],words=[],lexicon=new Map(),families=new Map(),known=new Set(),data=null,vocabulary=null;
const field=(k,text,i)=>{
  if(!text)return null;
  if(k==='jp'||k==='kana')return {k,i,text,ja:japanese(text)};
  if(k==='romaji')return {k,i,text,ro:romaji(text)};
  const f={k,i,text,fr:french(text)};
  // Un texte d'explication mêle français, rōmaji et japonais.
  if(k==='texte'){f.ro=romaji(text);if(JA.test(text))f.ja=japanese(text);}
  return f;
};
// La ligne de kana retient le japonais qu'elle lit : した (de する) n'est pas 下.
const kanaField=(p,i)=>{const f=field('kana',p.kana||p.jp,i);if(f)f.jp=japanese(p.jp).s;return f;};
// Une partie est une phrase {jp,kana,romaji,fr} ou un texte.
const fieldsOf=parts=>parts.flatMap((p,i)=>typeof p==='string'?[field('texte',p,i)]:[field('jp',p.jp,i),kanaField(p,i),field('romaji',p.romaji,i),field('fr',p.fr,i)]).filter(Boolean);
const bare=t=>t.replace(/^(les? |la |l |une? |des |du |de |d |se |s )/,'');
const senses=fr=>String(fr||'').replace(/\([^)]*\)/g,'').split(/[;,/]/).map(t=>bare(french(t).map(x=>x.t).join(' '))).filter(Boolean);
// « Têtes » : ce qui, à l'identique, fait d'un résultat la réponse exacte.
const headsOf=p=>['j'+japanese(p.jp).s,'j'+japanese(p.kana||p.jp).s,'r'+joined(romaji(p.romaji)),...senses(p.fr).map(t=>'f'+t)].filter(h=>h.length>1);
const titleHead=t=>['f'+bare(french(t).map(x=>x.t).join(' '))];
const root=w=>{const b=typeof w.base==='string'?words.byId.get(w.base):w.base||w;return `${b.jp}|${b.kana}`;};
const strip=h=>h.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,'\u00a0').replace(/&#39;/g,'’').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/[ \t]+/g,' ').split(/\n+/).map(t=>t.trim()).filter(Boolean);
// Toutes les phrases japonaises rangées dans une fiche, chacune une fois ; les exercices restent à découvrir.
function linesIn(x,out=new Map()){
  if(Array.isArray(x))x.forEach(y=>linesIn(y,out));
  else if(x&&typeof x==='object'){
    if(typeof x.jp==='string'&&typeof x.romaji==='string'){if(!out.has(x.jp+x.fr))out.set(x.jp+x.fr,x);}
    else for(const k in x)if(!['exercices','vocabulaire','sources'].includes(k))linesIn(x[k],out);
  }
  return [...out.values()];
}
export function build(d){
  if(data===d)return docs;data=d;docs=[];vocabulary=null;
  words=d.dictionnaire;words.byId=new Map(words.map(w=>[w.id,w]));
  const num=id=>+id.slice(1),add=x=>{x.fields=fieldsOf(x.parts);docs.push(x);};
  for(const w of words){const n=w.exemples.length-1;add({id:w.id,source:'dictionnaire',kind:'mot',p:w,say:spoken(w.kana,w.romaji),cat:w.cat,form:!!w.base,loc:`${w.cat} · leçon ${num(w.exemples[0].split('-')[0])}${n?` et ${n} autre${n>1?'s':''} exemple${n>1?'s':''}`:''}`,href:'#dictionnaire/'+w.id,parts:[w],heads:headsOf(w)});}
  for(const l of d.lecons)for(const p of [l.titre,...l.phrases].filter(Boolean))add({id:`${l.id}-${p.ligne}`,source:'lecons',kind:'phrase',p,say:p.kana,ref:`${l.id}-${p.ligne}`,lesson:num(l.id),loc:`Leçon ${num(l.id)} · ${p.ligne==='S00'?'titre':p.ligne}`,href:`#lecons/${l.id}/${p.ligne}`,parts:[p],heads:[]});
  // Phrases d'exercice de l'Atelier : à traduire (T01…) ou en dictée (T201…).
  for(const x of d.exercices){const [l,t]=x.id.split('-'),kind=x.dictee?'dictée':'phrase à traduire';add({id:x.id,source:'exercices',kind:'phrase',p:x,say:x.kana,ref:x.id,lesson:num(l),group:l,cat:x.dictee?'Dictées':'Phrases à traduire',loc:`Leçon ${num(l)} · ${kind}`,href:`#atelier/${x.id}`,parts:[x],heads:[]});}
  for(const e of d.expressions)add({id:e.id,source:'expressions',kind:'phrase',p:e,say:spoken(e.kana,e.romaji),group:e.groupe,cat:e.cat,loc:`${GROUPS[e.groupe].title} · ${GROUPS[e.groupe].cats[e.cat]} · ${e.registre}`,href:`#expressions/${e.groupe}/${e.id}`,parts:[e],heads:headsOf(e)});
  for(const f of d.grammaire)add({id:f.id,source:'grammaire',kind:'fiche',title:f.titre,loc:`Fiche ${f.numero} · ${f.famille}`,family:f.famille,num:f.numero,href:'#grammaire/'+f.id,parts:[f.titre,f.objectif,f.explication,...f.reperes||[],...f.pieges||[],...linesIn(f)],heads:titleHead(f.titre)});
  for(const c of d.manuel)add({id:'',source:'grammaire',kind:'chapitre',title:c.titre,loc:'Les fondements du japonais',family:'Les fondements du japonais',num:c.numero||'·',href:'#grammaire/fondements/'+c.id,parts:[c.titre,...strip(c.html)],heads:[]});
  const table='Les particules en un coup d’œil';
  add({id:'',source:'grammaire',kind:'tableau',title:table,loc:'Tableau',family:'Tableau',num:'▦',href:'#grammaire/particules',parts:[table,...d.particules.groupes.flatMap(g=>g.emplois.flatMap(e=>[e.role,e]))],heads:[]});
  for(const r of guide.corpus(d.guide,d.reperes))add({id:'gd-'+r.p.jp,source:'guide',kind:r.mot?'mot':'phrase',p:r.p,say:r.mot?guide.sound(spoken(r.p.kana||r.p.jp,r.p.romaji)):guide.sound(r.p.jp),place:r.s.id,loc:`${r.s.title} · ${r.lieu}`,href:guide.href(r),parts:[r.p],heads:headsOf(r.p)});
  for(const g of d.reperes.grammaire)add({id:'',source:'guide',kind:'règle',title:g.titre,place:'reperes',loc:'Grammaire pour parler',href:'#guide/grammaire',parts:[g.titre,g.regle,g.piege,...g.exemples,g.juste],heads:titleHead(g.titre)});
  for(const t of guide.boards())add({id:'',source:'guide',kind:'tableau',title:t.titre,place:'reperes',loc:`Tableau · ${t.groupe}`,family:t.groupe,href:'#guide/tableaux/'+t.n,parts:[t.titre,...t.parts],heads:titleHead(t.titre)});
  for(const s of d.amis.situations)for(const line in s.turns){const id=`am-${s.id}-${line}`,x=amis.favorite(d.amis,id);if(x)add({id,source:'amis',kind:'phrase',p:x.p,say:x.p.say||x.p.jp,place:s.id,loc:x.lieu.replace(/ : $/,''),href:x.href,parts:[x.p],heads:[]});}
  // Formes d'un même mot : 食べました, 食べて, 食べたい… renvoient à 食べる.
  families=new Map();lexicon=new Map();known=new Set();
  const enter=(k,w)=>{if(k.length>1){if(!lexicon.has(k))lexicon.set(k,new Set());lexicon.get(k).add(w);}};
  for(const w of words){
    const r=root(w);if(!families.has(r))families.set(r,[]);const l=families.get(r);l.push(w);
    // Forme de dictionnaire absente des leçons : elle compte quand même.
    if(w.base&&typeof w.base==='object'&&!l.some(x=>x.jp===w.base.jp&&x.kana===w.base.kana))l.unshift({...w.base,id:'',root:l,cat:w.cat});
  }
  // Et ses formes conjuguées, même celles que les leçons n'emploient pas.
  for(const l of families.values()){const w=l.find(x=>!x.base),had=new Set(l.map(x=>x.kana));if(w)for(const x of conjugue.forms(w,w.cat))if(!had.has(x.kana))l.push({...x,romaji:conjugue.romaji(x.kana),id:'',root:l,made:true});}
  for(const l of families.values())for(const w of l){enter('j'+japanese(w.jp).s,w);enter('j'+japanese(w.kana).s,w);enter('r'+joined(romaji(w.romaji)),w);}
  for(const x of docs)for(const f of x.fields)if(f.k==='romaji')for(const t of f.ro)known.add(t.t);
  return docs;
}
export const all=()=>docs;
const familyOf=w=>w.root||families.get(root(w))||[w];

// ——— La demande ———
export function parse(query,forms=false){
  const raw=String(query||'').trim(),quoted=/^["«“「].+["»”」]$/.test(raw),text=quoted?raw.slice(1,-1).trim():raw,ja=JA.test(text);
  const q={raw,quoted,ja,terms:[],fr:[],ro:[],members:[],lemmas:new Set(),bases:[]};
  if(ja){q.terms=text.split(/[\s、。]+/).map(t=>japanese(t).s).filter(Boolean);q.tight=q.terms.join('');q.keys=['j'+q.tight];}
  else{q.fr=french(text).map(x=>x.t);q.ro=romaji(text);q.terms=q.fr;q.tight=joined(q.ro);q.loose=q.ro.some(x=>!known.has(x.t));q.keys=['r'+q.tight,'f'+bare(q.fr.join(' '))];}
  if(!q.terms.length)return q;
  // Chaque terme connu du dictionnaire amène ses autres formes, s'il en a.
  const parts=lexicon.has(q.keys[0])||q.terms.length===1?[q.keys[0]]:ja?q.terms.map(t=>'j'+t):q.ro.map(x=>'r'+x.t);
  q.members=parts.map(k=>[...lexicon.get(k)||[]]);
  if(forms&&!quoted&&q.members.every(l=>l.length)){
    const wide=q.members.map(l=>[...new Set(l.flatMap(familyOf))]);
    if(wide.some((l,i)=>l.length>q.members[i].length)){
      const bases=q.members.map(l=>l.flatMap(familyOf).filter(w=>!w.base&&!w.made));
      q.bases=[...new Set(bases.flat().filter(w=>familyOf(w).length>1).map(w=>w.jp))];
      if(bases.length===1)for(const w of bases[0])if(w.id)q.lemmas.add(w.id);
      q.members=wide;q.forms=wide.map(l=>l.map(w=>({jp:japanese(w.jp).s,kana:japanese(w.kana).s})));
    }
  }
  return q;
}
// Ce que vaut un terme japonais : 2, un mot entier (avec un kanji, n'importe où) ; 1, un début ou un morceau de mot.
function worth(J,t){
  let best=0;const han=HAN.test(t);
  for(let i=J.s.indexOf(t);i>=0&&best<2;i=J.s.indexOf(t,i+1)){
    const start=J.bounds.has(i);best=Math.max(best,han||start&&J.bounds.has(i+t.length)?2:start&&t.length>1||t.length>2?1:0);
  }
  return best;
}
// Places d'un mot connu dans une ligne : en kanji, pas au milieu d'un mot composé (見 n'est pas dans 意見) ; en kana, entier.
function spots(J,t){
  const out=[];if(!t)return out;const han=HAN.test(t);
  for(let i=J.s.indexOf(t);i>=0;i=J.s.indexOf(t,i+1)){
    const start=J.bounds.has(i),end=J.bounds.has(i+t.length);
    if(han?start||!HAN.test(J.s[i-1]):start&&end)if(t.length>1||start&&end)out.push(i);
  }
  return out;
}
const hasForm=(f,x)=>f.k==='jp'?spots(f.ja,x.jp).length>0:f.k==='kana'&&!HAN.test(x.jp)&&f.jp.includes(x.kana)&&spots(f.ja,x.kana).length>0;
// Suite de mots rōmaji dont l'assemblage donne la recherche : « ohayougozaimasu » = « ohayō gozaimasu ».
function run(list,tight,k='t'){
  for(let i=0;i<list.length;i++){let s='';for(let j=i;j<list.length&&s.length<tight.length;j++){s+=list[j][k];if(s===tight)return [i,j];}}
  return null;
}
const sequence=(list,seq)=>{for(let i=0;i+seq.length<=list.length;i++)if(seq.every((t,j)=>list[i+j].t===t))return true;return false;};
const near=(list,terms,k='t')=>terms.every(t=>list.some(x=>x[k]===t||t.length>2&&x[k].startsWith(t)));
function inField(f,q){
  let tier=0,phrase=false;const up=(t,p=false)=>{if(t>tier||t&&t===tier&&p){tier=t;phrase=p;}};
  if(q.ja){
    if(f.ja){up(worth(f.ja,q.tight),true);if(q.quoted){if(tier<2)tier=0;}else if(tier<2&&q.terms.length>1)up(Math.min(...q.terms.map(t=>worth(f.ja,t))));}
  }else{
    if(f.fr){if(sequence(f.fr,q.fr))up(2,true);else if(!q.quoted)up(q.fr.every(t=>f.fr.some(x=>x.t===t))?2:near(f.fr,q.fr)?1:0);}
    if(f.ro&&tier<2&&q.tight){
      const k=q.loose&&!q.quoted&&f.k==='romaji'?'l':'t',terms=q.ro.map(x=>x[k]);
      if(run(f.ro,k==='l'?loose(q.tight):q.tight,k))up(2,true);else if(!q.quoted)up(terms.every(t=>f.ro.some(x=>x[k]===t))?2:near(f.ro,terms,k)?1:0);
    }
  }
  if(tier<2&&q.forms&&f.ja&&f.k!=='texte'&&q.forms.every(l=>l.some(x=>hasForm(f,x))))return {tier:2,phrase:false,other:true};
  return {tier,phrase,other:false};
}
function match(d,q){
  const lemma=q.lemmas.has(d.id),exact=lemma||d.heads.some(h=>q.keys.includes(h));let best=null;
  for(const f of d.fields){
    const {tier,phrase,other}=inField(f,q);if(!tier&&!(lemma&&f.i===0))continue;
    // À égalité : expression d'un seul tenant, début du contenu, forme de dictionnaire, texte court.
    const score=(exact?3000:0)+tier*1000+(other?0:150)+(phrase&&q.terms.length>1?300:0)+(f.i===0?60:0)+(f.k==='jp'?20:0)-(d.form?90:0)-Math.min(f.text.length,200)/2;
    if(!best||score>best.score)best={d,field:f,tier:exact?3:tier,score};
  }
  return best;
}
// state : {query, from, to, place, favorites, forms}. Plage de leçons, partie du Guide, favoris seulement.
export function select(state){
  const q=parse(state.query,state.forms),groups=Object.fromEntries(Object.keys(SOURCES).map(s=>[s,{main:[],near:[]}]));
  if(!q.terms.length)return {query:q,groups,total:0};
  const a=+state.from||1,b=+state.to||98,low=Math.min(a,b),high=Math.max(a,b);let total=0;
  for(const d of docs){
    if(state.favorites&&!(d.id&&isFavorite(d.id))||d.lesson&&(d.lesson<low||d.lesson>high)||d.source==='guide'&&state.place&&d.place!==state.place)continue;
    const m=match(d,q);if(m)groups[d.source][m.tier>1?'main':'near'].push(m);
  }
  for(const g of Object.values(groups)){for(const l of [g.main,g.near])l.sort((x,y)=>y.score-x.score);total+=g.main.length;}
  return {query:q,groups,total};
}

// ——— Surlignage, sur le texte d'origine ———
const paint=(text,ranges,show)=>{
  let out='',at=0;for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0]||y[1]-x[1])){if(b<=at)continue;const s=Math.max(a,at);out+=show(text.slice(at,s))+'<mark>'+show(text.slice(s,b))+'</mark>';at=b;}
  return out+show(text.slice(at));
};
const each=(s,t,f)=>{for(let i=s.indexOf(t);i>=0;i=s.indexOf(t,i+t.length))f(i);};
function markJa(text,q,soft){
  const J=japanese(text),out=[],push=(i,n)=>out.push([J.map[i][0],J.map[i+n-1][1]]);
  if(q.ja)for(const t of new Set([q.tight,...q.quoted?[]:q.terms]))each(J.s,t,i=>{if(HAN.test(t)||J.bounds.has(i)&&J.bounds.has(i+t.length)||soft&&t.length>1)push(i,t.length);});
  // Un mot connu du dictionnaire se retrouve aussi dans les autres lignes.
  for(const l of q.members)for(const w of l)for(const t of new Set([japanese(w.jp).s,japanese(w.kana).s]))for(const i of spots(J,t))push(i,t.length);
  return paint(text,out,red);
}
function markRo(text,q,soft){
  const l=romaji(text),out=[],seek=(t,k)=>{const r=t&&run(l,t,k);if(r)out.push([l[r[0]].at,l[r[1]].end]);};
  if(!q.ja){const k=q.loose?'l':'t',terms=q.quoted?[]:q.ro.map(x=>x[k]);seek(k==='l'?loose(q.tight):q.tight,k);for(const x of l)if(terms.includes(x[k])||soft&&terms.some(t=>t.length>2&&x[k].startsWith(t)))out.push([x.at,x.end]);}
  for(const m of q.members)for(const w of m)seek(joined(romaji(w.romaji)),'t');
  return paint(text,out,roma);
}
const frHits=(text,q,soft)=>french(text).filter(x=>q.fr.includes(x.t)||soft&&q.fr.some(t=>t.length>2&&x.t.startsWith(t)));
function markText(text,q,soft){
  if(q.ja){const J=japanese(text),out=[];for(const t of q.terms)each(J.s,t,i=>out.push([J.map[i][0],J.map[i+t.length-1][1]]));return paint(text,out,red);}
  const ro=q.ro.map(x=>x.t);return paint(text,[...frHits(text,q,soft),...romaji(text).filter(x=>ro.includes(x.t))].map(x=>[x.at,x.end]),red);
}
export const highlight=(k,text,q,soft=false)=>!q?.terms.length?(k==='romaji'?roma(text):red(text)):k==='jp'||k==='kana'?markJa(text,q,soft):k==='romaji'?markRo(text,q,soft):k==='fr'?(q.ja?red(text):paint(text,frHits(text,q,soft).map(x=>[x.at,x.end]),red)):markText(text,q,soft);
// Extrait d'une explication, autour du premier mot trouvé.
export function excerpt(text,q,max=190){
  if(text.length<=max)return text;
  let at=0;if(q.ja){const J=japanese(text),i=J.s.indexOf(q.terms[0]);if(i>=0)at=J.map[i][0];}
  else at=[...frHits(text,q,true),...romaji(text).filter(x=>q.ro.some(t=>x.t===t.t))].sort((a,b)=>a.at-b.at)[0]?.at||0;
  let start=Math.max(0,at-70);if(start){const s=text.indexOf(' ',start);start=s>=0&&s<at?s+1:start;}
  let end=Math.min(text.length,start+max);if(end<text.length){const s=text.lastIndexOf(' ',end);if(s>at)end=s;}
  return (start?'… ':'')+text.slice(start,end)+(end<text.length?' …':'');
}

// ——— Parcourir sans rien taper ———
export const KANA=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や ゆ よ','らりるれろ','わ   を'];
const SMALL={ぁ:'あ',ぃ:'い',ぅ:'う',ぇ:'え',ぉ:'お',っ:'つ',ゃ:'や',ゅ:'ゆ',ょ:'よ'};
export const initial=d=>{const c=japanese(d.p.kana).s.normalize('NFD')[0]||'';return SMALL[c]||c;};
const tally=(l,f)=>{const m=new Map();for(const x of l){const k=f(x);m.set(k,(m.get(k)||0)+1);}return m;};
export function catalog(){
  const of=s=>docs.filter(d=>d.source===s),dict=of('dictionnaire'),expr=of('expressions'),gram=of('grammaire'),talk=of('guide');
  return {
    dictionnaire:{total:dict.length,kana:tally(dict,initial),cats:[...tally(dict,d=>d.cat)].sort((a,b)=>b[1]-a[1])},
    lecons:data.lecons.map(l=>({id:l.id,number:+l.id.slice(1),titre:l.titre||l.phrases[0]})),
    exercices:{total:of('exercices').length,cats:[...tally(of('exercices'),d=>d.cat)],lecons:[...tally(of('exercices'),d=>d.group)]},
    expressions:Object.entries(GROUPS).map(([id,g])=>{const l=expr.filter(d=>d.group===id),n=tally(l,d=>d.cat);return {id,label:g.title,total:l.length,cats:Object.entries(g.cats).map(([c,t])=>[c,t,n.get(c)||0]).filter(x=>x[2])};}),
    grammaire:[...new Set(gram.map(d=>d.family))].map(f=>({label:f,sheets:gram.filter(d=>d.family===f)})),
    guide:{total:talk.length,familles:guide.FAMILLES.map(([t,,ids])=>[t,ids.map(id=>data.guide.find(s=>s.id===id))]),tableaux:talk.filter(d=>d.kind==='tableau')},
    amis:data.amis.situations,total:docs.length};
}
export function browse({source,kana,cat,group,favorites}){
  const l=docs.filter(d=>d.source===source&&(!favorites||isFavorite(d.id))&&(!kana||initial(d)===kana)&&(!cat||d.cat===cat)&&(!group||d.group===group));
  return source==='dictionnaire'?l.sort((a,b)=>a.p.kana.localeCompare(b.p.kana,'ja')):l;
}
// Mots français du carnet : la dictée s'en sert pour choisir entre « médicament » et « médicaments ».
export const plainWord=w=>french(w).map(x=>x.t).join('');
export const frenchWords=()=>docs.length?vocabulary??=new Set(docs.filter(d=>d.source==='dictionnaire'||d.source==='expressions').flatMap(d=>french(d.p.fr).map(x=>x.t))):new Set();

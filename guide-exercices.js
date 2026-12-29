// Exercices du Guide : six exercices, trois niveaux, sur tout le Guide ou sur une situation.
'use strict';
import {esc,jp,tidy,spoken} from './texte.js?v=56028099';
import {settings,set} from './reglages.js?v=56028099';
import * as audio from './audio.js?v=56028099';
import {frame,seg,line,sound} from './guide.js?v=56028099';
const EX={repondre:['Que réponds-tu ?','On te parle : choisis la réplique qui convient.','sable',8],dialogue:['Jouer le dialogue','Tu tiens ton rôle, l’autre te donne la réplique.','bleu',1],particule:['La particule qui manque','は, が, を, に, で… et la raison à chaque fois.','peche',8],ordre:['Phrase en désordre','Remets les morceaux dans l’ordre japonais.','lavande',6],tri:['Le tri','Des mots à ranger, avec ou sans l’aide des kana.','rose',4],eclair:['Tableaux éclair','Compteurs, heures, dates, prix et panneaux.','sable',8]};
export const TITLES=Object.fromEntries(Object.entries(EX).map(([k,v])=>[k,v[0]]));
const LV=[['facile','Facile'],['moyen','Moyen'],['difficile','Difficile']];
const AIDE={facile:'Tout est écrit : japonais, kana, rōmaji et français.',moyen:'Plus de rōmaji : japonais et kana seulement.',difficile:'À l’oreille ou en kanji, sans aide.'};
const PARTICULES={は:'wa',が:'ga',を:'o',に:'ni',で:'de',と:'to',の:'no',も:'mo',へ:'e'};
let main=null,D=null,S=null;
const level=()=>LV.some(l=>l[0]===settings.guideNiveau)?settings.guideNiveau:'facile',lv=()=>LV.findIndex(l=>l[0]===level());
const shuffle=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(Math.random()*i--);[a[i],a[j]]=[a[j],a[i]];}return a;},pick=a=>a[Math.floor(Math.random()*a.length)];
export const home=card=>`${seg(LV,level(),'level')}<p class="hint">${AIDE[level()]}</p><div class="cards two">${Object.entries(EX).map(([k,[t,d,c]])=>card(k,t,d,'',c)).join('')}</div>`;
export const cards=(card,s,rep)=>Object.entries(EX).filter(([k])=>k!=='eclair'&&(k!=='tri'||rep.tri.some(t=>t.page===s.id))).map(([k,[t,d]])=>card(`${k}/${s.id}`,t,d)).join('');

// Ce qui a déjà été montré, gardé d'un jour à l'autre : d'abord l'inédit, puis le plus ancien.
const seen=kind=>Array.isArray(settings.guideVus?.[kind])?settings.guideVus[kind]:[];
const mark=x=>{if(!x?.key)return;set('guideVus',{...settings.guideVus,[S.kind]:[...seen(S.kind).filter(k=>k!==x.key),x.key].slice(-600)});};
export function draw(kind,all,count){
  const list=[...new Map(shuffle(all).map(x=>[x.key,x])).values()],age=new Map(seen(kind).map((k,i)=>[k,i])),fresh=list.filter(x=>!age.has(x.key)).slice(0,count),left=count-fresh.length;
  if(!left)return fresh;
  const old=list.filter(x=>age.has(x.key)).sort((a,b)=>age.get(a.key)-age.get(b.key));
  return [...fresh,...shuffle(old.slice(0,Math.max(left,Math.ceil(list.length/2)))).slice(0,left)];
}

// Nombres en japonais, lectures irrégulières comprises : [kana, rōmaji].
const U=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'],R=['','ichi','ni','san','yon','go','roku','nana','hachi','kyū'];
const group=(d,one,odd,r)=>!d?['','']:d===1?one:odd[d]||[U[d]+r[0],R[d]+r[1]];
export function nombre(n){
  const out=[],m=Math.floor(n/1e4),k=Math.floor(n/1e3)%10,h=Math.floor(n/100)%10,t=Math.floor(n/10)%10;
  if(m){const [a,b]=nombre(m);out.push([a+'まん',b+'man']);}
  out.push(group(k,m?['いっせん','’issen']:['せん','sen'],{3:['さんぜん','sanzen'],8:['はっせん','hassen']},['せん','sen']),group(h,['ひゃく','hyaku'],{3:['さんびゃく','sanbyaku'],6:['ろっぴゃく','roppyaku'],8:['はっぴゃく','happyaku']},['ひゃく','hyaku']),group(t,['じゅう','jū'],{},['じゅう','jū']),[U[n%10],R[n%10]]);
  return [out.map(x=>x[0]).join(''),out.map(x=>x[1]).join('').replace(/n(?=[aiueoyāīūēō])/g,'n’').replace(/’’/g,'’').replace(/n’(?=[aiueo]*$)/,'n')];
}

// Fabrique des questions
const choice=(o,good,wrong)=>({...o,type:'choix',opts:shuffle([[good,1],...wrong.map(w=>[w,0])])});
const here=where=>D.list.filter(s=>s.plus&&(!where||s.id===where));
const vocab=(id,titre)=>D.list.find(s=>s.id===id).sections.filter(x=>x.titre===titre).flatMap(x=>x.blocs.flatMap(b=>b.mots||[]));
const reply=x=>{const good=pick(x.reponses);return {...choice({line:good},good,x.hors),key:x.question.jp,ask:'On te dit :',say:x.question.jp,hidden:lv()===2,said:x.question};};
const talk=d=>{const mine=d.repliques.filter(r=>r.qui==='Toi');return mine.map(r=>{
  const i=d.repliques.indexOf(r),o={key:d.key,line:r,before:d.repliques.slice(0,i),say:i?d.repliques[i-1].jp:''},others=shuffle([...new Map(mine.filter(x=>x.jp!==r.jp).map(x=>[x.jp,x])).values()]).slice(0,2);
  return lv()===2?{...o,type:'dire',ask:i?'À toi de répondre, à voix haute.':'À toi de commencer, à voix haute.',cue:`<p>${tidy(r.fr)}</p>`}:{...choice(o,r,others),ask:'Quelle est ta réplique ?',cue:lv()?`<p>${tidy(r.fr)}</p>`:''};});};
const hole=t=>{const l=lv(),o={key:t.avant+'_'+t.apres,line:t.phrase,why:t.raison,short:1,ask:l===2?'Quelle particule entends-tu ?':'Quelle particule manque ?',say:l===2?t.phrase.jp:'',cue:`<p class="big" lang="ja">${jp(t.avant)} <b aria-label="mot manquant">＿＿</b> ${jp(t.apres)}</p>${l<2?`<p>${tidy(t.phrase.fr)}</p>`:''}`},m=x=>({jp:x,romaji:PARTICULES[x]});
  return l===2?{...o,type:'choix',opts:Object.keys(PARTICULES).map(x=>[m(x),+(x===t.bonne)])}:choice(o,m(t.bonne),t.fausses.map(m));};
const EXTRA=[{jp:'駅まで',kana:'えき まで',romaji:'eki made'},{jp:'昨日',kana:'きのう',romaji:'kinō'},{jp:'友達と',kana:'ともだち と',romaji:'tomodachi to'},{jp:'電話で',kana:'でんわ で',romaji:'denwa de'}];
const puzzle=o=>{
  const l=lv(),size=o.morceaux.length,first=o.morceaux.map((_,i)=>i).join(''),ok=[first,...(o.ordres||[])],tiles=l===2?[...o.morceaux,...shuffle(EXTRA.filter(e=>!o.phrase.jp.includes(e.jp.slice(0,2)))).slice(0,2)]:o.morceaux;
  let pool;do pool=shuffle(tiles.map((_,i)=>i));while(ok.includes(pool.slice(0,size).join('')));
  return {type:'ordre',key:o.phrase.jp,line:o.phrase,ask:l===2?'Écoute, puis reconstruis la phrase. Deux morceaux sont en trop.':'Reconstruis la phrase.',cue:l<2?`<p>${tidy(o.phrase.fr)}</p>`:'',say:l===2?o.phrase.jp:'',tiles,pool,built:[],ok,size};
};
const grid=t=>{const k=Math.min(t.bons.length,3+Math.floor(Math.random()*2)),bad=shuffle(t.intrus.filter(w=>!t.bons.some(g=>g.jp===w.jp))).slice(0,8-k);return {type:'tri',key:t.ask,ask:t.ask,cells:shuffle([...shuffle(t.bons).slice(0,k).map(w=>[w,1]),...bad.map(w=>[w,0])]),on:new Set()};};
// Tableaux éclair : une question tirée d'un tableau ; au niveau difficile, le nombre entendu s'écrit en chiffres.
export function flash(l=lv()){
  const kind=pick(l===2?['compteur','heure','date','prix','panneau']:l?['compteur','compteur','heure','date','prix','jour','panneau']:['compteur','heure','date','jour','panneau']);let list,q,cue;
  if(kind==='panneau'){
    const pool=[...vocab('orienter','Lire les panneaux'),...vocab('voyager','En voiture').filter(w=>/止|通行/.test(w.jp)),...vocab('manger','Arriver et s’installer')],w=pick(pool);
    return {...choice({key:'panneau '+w.jp,line:w,french:1},w,shuffle(pool.filter(x=>x!==w)).slice(0,l?3:2)),ask:'Que dit ce panneau ?',cue:`<p class="big" lang="ja">${jp(w.jp)}</p>${l<2&&w.kana?`<p class="o-k" lang="ja">${esc(w.kana)}</p>`:''}${l?'':`<p class="o-r">${esc(w.romaji)}</p>`}`};
  }
  if(kind==='compteur'){const c=pick(l?D.rep.compteurs:D.rep.compteurs.slice(0,3));list=c.lectures.map(([k,r],i)=>[k,r,i+1]);q=pick([...list,...c.pieges.map(i=>list[i-1])]);cue=`${q[2]} ${c.signe}`;cue=[cue,c.emploi];}
  else if(kind==='heure'){list=D.rep.heures.map(([k,r],i)=>[k,r,i+1]);q=pick([...list,list[3],list[6],list[8]]);cue=[`${q[2]} h`];}
  else if(kind==='date'){list=vocab('temps','La date').map(w=>[w.kana,w.romaji,parseInt(w.fr.slice(3))]);q=pick(list);cue=[`le ${q[2]===1?'1er':q[2]}`,'la date'];}
  else if(kind==='jour'){list=vocab('temps','Les jours et les mois').map(w=>[w.kana,w.romaji,w.fr]);q=pick(list);cue=[q[2]];}
  else{const v=pick([300,350,600,680,800,890,1300,2600,3600,3800,8000,8600,9800,12000,16300,38000]),mk=x=>{const [k,r]=nombre(x);return [k+'えん',(r+'en').replace(/nen$/,'n’en'),x];};q=mk(v);list=[q,...[v+100,v*10,v+1000,v>400?v-200:v+200].map(mk)];cue=[`${v.toLocaleString('fr-FR')} ¥`];}
  const o={key:`${kind} ${cue[0]}`,line:{jp:q[0],kana:q[0],romaji:q[1],fr:cue.join(', ')}};
  if(l===2)return {...o,type:'chiffre',ask:`Écoute : quel nombre entends-tu ?${kind==='prix'?' (en yens)':''}`,say:q[0],value:q[2]};
  const same=kind==='jour'?list.filter(x=>/日$|曜/.test(x[2])||/yōbi$/.test(x[1])===/yōbi$/.test(q[1])):list;
  return {...choice(o,{jp:q[0],romaji:q[1]},shuffle(same.filter(x=>x[0]!==q[0])).slice(0,l?3:2).map(x=>({jp:x[0],romaji:x[1]}))),short:1,ask:'Comment dit-on ?',cue:`<p class="big">${tidy(cue[0])}</p>${cue[1]?`<p>${tidy(cue[1])}</p>`:''}`};
}
export function build(kind,where,data=D){
  D=data;const count=EX[kind][3],[id,num]=(where||'').split('-'),pages=here(id);
  if(kind==='repondre')return draw(kind,pages.flatMap(s=>s.plus.echanges.map(x=>({...x,key:x.question.jp}))),count).map(reply);
  if(kind==='particule')return draw(kind,pages.flatMap(s=>s.plus.trous.map(x=>({...x,key:x.avant+'_'+x.apres}))),count).map(hole);
  if(kind==='ordre')return draw(kind,pages.flatMap(s=>s.plus.ordre.map(x=>({...x,key:x.phrase.jp}))),count).map(puzzle);
  if(kind==='tri')return draw(kind,D.rep.tri.filter(t=>!id||t.page===id).map(t=>({...t,key:t.ask})),count).map(grid);
  if(kind==='dialogue'){const all=pages.flatMap(s=>s.plus.dialogues.map((d,i)=>({...d,key:`${s.id}-${i+1}`,s})));const d=(num&&all.find(x=>x.key===where))||draw(kind,all,1)[0];return talk(d).map(x=>({...x,titre:d.titre}));}
  const out=new Map();for(let i=0;i<400&&out.size<count;i++){const x=flash();if(!out.has(x.key)&&(i>200||!seen(kind).slice(-40).includes(x.key)))out.set(x.key,x);}return [...out.values()];
}

// Écran
const show=(p,full)=>`<span class="o-jp" lang="ja">${jp(p.jp)}</span>${p.kana&&(full||lv()<2)?`<span class="o-k" lang="ja">${esc(p.kana)}</span>`:''}${full||!lv()?`<span class="o-r">${esc(p.romaji)}</span>`:''}${p.fr&&(full||!lv())?`<span class="o-f">${tidy(p.fr)}</span>`:''}`;
const button=(act,arg,html,o={})=>`<button type="button" data-gd="${act}" data-arg="${arg}"${o.cls?` class="${o.cls}"`:''}${o.off?' disabled':''}${o.on===undefined?'':` aria-pressed="${o.on}"`}>${html}</button>`;
const shorty=(p,full)=>`<span class="o-jp" lang="ja">${esc(p.jp)}</span>${full||!lv()?`<span class="o-r">${esc(p.romaji)}</span>`:''}`;
function start(kind,where){S={kind,where,items:build(kind,where),i:0,res:[]};mark(S.items[0]);screen(true);}
export function setLevel(v){if(!LV.some(l=>l[0]===v))return;set('guideNiveau',v);if(main?.querySelector?.('.ex')){audio.stop();start(S.kind,S.where);}}
function screen(auto){
  const [t,lead]=EX[S.kind],x=S.items[S.i],done=x?.done,page=S.where&&D.list.find(s=>s.id===S.where.split('-')[0]);
  const where=`<p class="lead">${lead}${page?` Situation : <a href="#guide/${page.id}">${tidy(page.title)}</a>.`:''}</p>`;
  if(!x){
    const good=S.res.filter(Boolean).length,all=good===S.items.length;
    main.innerHTML=frame(t,'',`${where}<div class="ex"><h2 tabindex="-1">${good} sur ${S.items.length}</h2><p>${all?'<span lang="ja">よくできました！</span> <em>Yoku dekimashita!</em> Très bien !':'<span lang="ja">もう いちど！</span> <em>Mō ichido!</em> Encore une fois !'}</p><div class="seg">${all?'':button('redo','','Reprendre mes erreurs',{cls:'main'})}${button('again','','Nouvelle séance',{cls:'main'})}</div>${page?'':'<p><a href="#guide">Choisir un autre exercice →</a></p>'}</div>`);return;
  }
  // Le bouton du moment reste en vue, dans une barre collée au bas de l'écran.
  let b='',foot='';
  if(x.type==='choix')b=`<div class="opts${x.short?' short':''}">${x.opts.map(([o,g],i)=>button('opt',i,x.french?tidy(o.fr):x.short?shorty(o,done):show(o,done),{off:done,cls:done?g?'good':i===x.chosen?'bad':'':''})).join('')}</div>`;
  if(x.type==='ordre')b=`<div class="tiles built" role="group" aria-label="Ta phrase">${x.built.map((k,i)=>button('out',i,show(x.tiles[k]),{off:done})).join('')||'<span class="muted">Touche les morceaux dans l’ordre.</span>'}</div><div class="tiles" role="group" aria-label="Morceaux">${x.pool.filter(k=>!x.built.includes(k)).map(k=>button('put',k,show(x.tiles[k]),{off:done})).join('')}</div>`;
  if(x.type==='tri')b=`<div class="grid8" role="group" aria-label="Mots à trier">${x.cells.map(([w,g],i)=>button('pick',i,`${show({...w,fr:done?w.fr:''},done)}${done&&(x.on.has(i)||g)?`<b class="mark">${x.on.has(i)?g?'✓ trouvé':'✗ en trop':'! oublié'}</b>`:''}`,{off:done,on:x.on.has(i),cls:done?x.on.has(i)?g?'good':'bad':g?'miss':'':''})).join('')}</div>`;
  if(x.type==='chiffre'&&!done)b=`<div class="seg"><input type="text" inputmode="numeric" id="g-num" aria-label="Le nombre en chiffres" autocomplete="off"></div>`;
  if(x.type==='dire')b=done||!x.shown?'':line(x.line,{fav:false});
  const cue=x.said?(x.hidden&&!done?'':show(x.said,done)):x.cue||'',last=S.i+1===S.items.length;
  if(done)foot=button('next','',last?'Voir le résultat →':'Suite →',{cls:'main'});
  else if(x.type==='dire')foot=x.shown?button('self',1,'Je l’ai dite',{cls:'main'})+button('self',0,'À revoir',{cls:'main'}):button('reveal','','Voir ma réplique',{cls:'main'});
  else if(x.type!=='choix')foot=button('check','','Vérifier',{cls:'main',off:x.type==='ordre'?x.built.length<x.size:x.type==='tri'&&!x.on.size});
  const verdict=done?`<p class="verdict ${x.right?'y':'n'}" role="status">${x.right?'✓ Exact.':'✗ Pas cette fois.'}${x.why?` <span>${tidy(x.why)}</span>`:''}</p>${x.type==='tri'||x.type==='choix'&&!x.short&&!x.french?'':line({...x.line,kana:x.line.kana||x.line.jp})}`:'';
  main.innerHTML=frame(t,'',`${where}${seg(LV,level(),'level')}<div class="ex"><div class="count"><span>${x.titre?tidy(x.titre):`${S.i+1} sur ${S.items.length}`}</span><span>${LV[lv()][1]}</span></div><div class="dots" aria-hidden="true">${S.items.map((_,i)=>`<i class="${i<S.res.length?S.res[i]?'ok':'no':i===S.i?'now':''}"></i>`).join('')}</div>${x.before?.length?`<div class="chat">${x.before.slice(-3).map(l=>`<div class="${l.qui==='Toi'?'me':''}"><small>${esc(l.qui)}</small>${show(l,false)}</div>`).join('')}</div>`:''}<h2>${x.ask}</h2>${x.say?`<p>${button('hear','','▶ Écouter',{cls:'play'})}</p>`:''}${cue?`<div class="cue">${cue}</div>`:''}${b}${verdict}${foot?`<div class="ex-foot">${foot}</div>`:''}</div>`);
  if(done||x.shown)settle();
  if(auto&&x.say&&globalThis.navigator?.userActivation?.hasBeenActive!==false)audio.play([{text:sound(x.say)}]);
}
// Comme dans le carnet d'anglais : « Le tri » juste reste muet (toute une liste), et une réplique qu'on juge soi-même n'a pas de son d'échec.
// Amène la correction juste au-dessus de la barre, sans cacher son début.
export function settle(el=main){
  const bar=el.querySelector('.ex-foot'),from=el.querySelector('.verdict')||el.querySelector('.ex>.ph'),to=bar?.previousElementSibling;if(!from?.getBoundingClientRect||!to)return;
  const over=to.getBoundingClientRect().bottom+12-(innerHeight-bar.offsetHeight);if(over>0)scrollBy(0,Math.min(over,from.getBoundingClientRect().top-14));
}
const end=ok=>{
  const x=S.items[S.i],p=x.line;x.done=true;x.right=!!ok;S.res[S.i]=!!ok;screen();
  if(!ok&&x.type==='dire'){audio.stop();return;}
  audio.result(ok,p&&{text:sound(x.french?spoken(p.kana||p.jp,p.romaji):p.jp)});
};
export function render(el,data,kind,where,back){
  main=el;D=data;where=D.list.some(s=>s.id===(where||'').split('-')[0])?where:'';
  if(back&&S?.kind===kind&&S.where===where)screen();else start(kind,where);
}
export function act(name,arg){
  if(!S)return;const x=S.items[S.i],k=Number(arg);
  if(name==='again')start(S.kind,S.kind==='dialogue'?S.where.split('-')[0]:S.where);
  else if(name==='redo'){S={...S,items:S.items.filter((_,i)=>!S.res[i]).map(y=>({...y,done:false,shown:false,chosen:undefined,...(y.opts&&!y.french&&y.opts.length<9&&{opts:shuffle(y.opts)}),...(y.built&&{built:[]}),...(y.on&&{on:new Set(),cells:shuffle(y.cells)})})),i:0,res:[]};screen(true);}
  else if(!x)return;
  else if(name==='hear')audio.play([{text:sound(x.say)}]);
  else if(name==='next'){audio.stop();S.i++;mark(S.items[S.i]);screen(true);const box=main.querySelector('.ex');if(box?.getBoundingClientRect().top<0)box.scrollIntoView();}
  else if(x.done)return;
  else if(name==='opt'){x.chosen=k;end(x.opts[k][1]);}
  else if(name==='put'){x.built.push(k);screen();}
  else if(name==='out'){x.built.splice(k,1);screen();}
  else if(name==='pick'){x.on[x.on.has(k)?'delete':'add'](k);screen();}
  else if(name==='reveal'){x.shown=true;screen();}
  else if(name==='self')end(k);
  else if(name==='check'){
    if(x.type==='ordre')end(x.ok.includes(x.built.join('')));
    else if(x.type==='tri')end(x.cells.every(([,g],i)=>!!g===x.on.has(i)));
    else if(x.type==='chiffre'){const v=main.querySelector('#g-num').value.replace(/\D/g,'');if(v)end(Number(v)===x.value);}
  }
}

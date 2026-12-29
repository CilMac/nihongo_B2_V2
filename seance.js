// Atelier, partie calculs : ce que chaque activité propose, tirage d'une séance, liste « à revoir ». Aucun affichage ici.
// Les exercices viennent des moteurs de la V1 (dossier moteurs/), nourris avec les textes corrigés de la V2.
'use strict';
export const number=id=>+id.slice(1);
export const ACTS={
  ecouter:['Écouter','Comprendre à l’oreille, ou faire une dictée',['phrase','phrases']],
  mots:['Mots','Le vocabulaire, en cartes à retourner',['carte','cartes']],
  traduire:['Traduire','Les phrases d’exercice des leçons',['phrase','phrases']],
  grammaire:['Particules et formes','は, が, に, で… et les formes des verbes',['question','questions']],
  construire:['Construire','Choisir, transformer, remettre dans l’ordre',['exercice','exercices']],
  hasard:['Au hasard','Des phrases nouvelles, composées par tirage au sort',['phrase possible','phrases possibles']]};
export const TYPES={Choisir:'Choisir la phrase',Transformer:'Transformer',Ordonner:'Remettre dans l’ordre',Relier:'Relier',Dialoguer:'Mini-dialogues'};
export const ROLES={'Repérer':'Repérer le rôle','Compléter':'Compléter','Comparer':'Comparer'};
const VALUES={act:Object.keys(ACTS),scope:['one','upto','range'],count:[5,10,20],ecouter:['repliques','dictees'],mots:['mots','mixed'],sens:['jp-fr','fr-jp'],traduire:['fr-jp','jp-fr'],grammaire:['particles','grammar'],role:['',...Object.keys(ROLES)],type:['',...Object.keys(TYPES)],theme:['all','repas-sortie','commander-compter'],hasard:['through_lesson','general','expressions'],level:['1','2','3'],auto:[true,false],review:[false,true]};
const FIRST={act:'ecouter',scope:'upto',count:10};
// Réglages gardés sur l'appareil : une valeur inconnue revient à celle de départ.
export function clean(saved,lesson){
  const s=saved&&typeof saved==='object'?saved:{},p={};
  for(const k in VALUES)p[k]=VALUES[k].includes(s[k])?s[k]:FIRST[k]??VALUES[k][0];
  for(const [k,d] of [['from',1],['to',lesson]])p[k]=Number.isInteger(s[k])&&s[k]>=1&&s[k]<=98?s[k]:d;
  return p;
}
// Adresses venues d'une leçon : « N12/mots », « N1-N12/reviser ».
const SHORT={ecouter:{act:'ecouter',ecouter:'repliques'},dictees:{act:'ecouter',ecouter:'dictees'},mots:{act:'mots',mots:'mots'},traduire:{act:'traduire'},particules:{act:'grammaire',grammaire:'particles',role:''},formes:{act:'grammaire',grammaire:'grammar'},construire:{act:'construire',type:'',theme:'all'},hasard:{act:'hasard',hasard:'through_lesson',level:'3'},expressions:{act:'hasard',hasard:'expressions',level:'3'},reviser:{act:'mots',mots:'mixed'}};
export function fromAddress(id,detail){
  const m=/^N(\d+)(?:-N(\d+))?$/.exec(id||'');if(!m||!Object.hasOwn(SHORT,detail))return null;
  const a=+m[1],b=+(m[2]||a);if(a<1||b>98||a>b)return null;
  return {...SHORT[detail],review:false,from:a,to:b,scope:a===b?'one':a===1?'upto':'range'};
}
export const bounds=p=>p.scope==='one'?[p.from,p.from]:p.scope==='upto'?[1,p.to]:[p.from,p.to];
export const scopeOf=p=>({mode:p.hasard==='through_lesson'?'through_lesson':'explore',repertoire:p.hasard==='expressions'?'expressions':'general',lesson:p.to});
// Liste « à revoir » : une par sorte d'exercice. Les révisions mélangées alimentent celles des mots et des formes.
const KIND={listening:'repliques',dictee:'dictees',vocab:'mots',traduire:'traduire',grammar:'grammar',particles:'particles',constructions:'construire'};
export const kindOf=q=>KIND[q.type];
export const kindsOf=p=>p.act==='hasard'?[]:p.act==='mots'?p.mots==='mixed'?['mots','grammar']:['mots']:p.act==='ecouter'?[p.ecouter]:p.act==='grammaire'?[p.grammaire]:[p.act];

export function create({lessons,words,drills},{AtelierEngine:E,DecorticageAuto,PhraseGenerator:G}){
  // Les moteurs attendent les noms de champs de la V1.
  const rows=lessons.flatMap(l=>[l.titre,...l.phrases].filter(Boolean).map(p=>({Leçon:l.id,Ligne:p.ligne,Japonais:p.jp,Kana:p.kana,Romaji:p.romaji,Français:p.fr})));
  const byId=new Map(rows.map(r=>[`${r.Leçon}-${r.Ligne}`,r])),byWord=new Map(words.map(w=>[w.id,w.jp]));
  const vocab=words.map(w=>({id:w.id,mot:w.jp,kana:w.kana,romaji:w.romaji,fr:w.fr,categorie_grammaticale:w.cat,...(w.base&&{forme_base:byWord.get(w.base)||w.base.jp}),source:'Leçons '+w.exemples[0],exemples_supplementaires:w.exemples.slice(1).map(source=>({source}))}));
  // L'analyse des formes est la seule étape longue : faite une fois par phrase, et seulement si on en a besoin.
  let real=null;const seen=new Map(),none={analyze:()=>({segments:[]})};
  const analyzer={analyze(row){real??=DecorticageAuto.create(vocab);const k=`${row.Leçon}-${row.Ligne}`;if(!seen.has(k))seen.set(k,real.analyze(row));return seen.get(k);}};
  const built=new Map();
  function engine(a,b,forms=false){
    const key=`${a}-${b}`,full=built.get(key+'+');if(full)return full;
    if(!forms&&built.has(key))return built.get(key);
    // Le moteur de la V1 oubliait les mots vus seulement dans un titre de leçon : la liste des mots suit donc le dictionnaire.
    const v={...E.build(rows,vocab,forms?analyzer:none,b,'range',a),vocab:wordsIn(a,b)};
    if(built.size>6)built.clear();built.set(key+(forms?'+':''),v);return v;
  }
  const inside=(id,a,b)=>{const n=number(id.split('-')[0]);return n>=a&&n<=b;};
  function wordsIn(a,b){
    const out=[];
    for(const [i,w] of words.entries()){const source=w.exemples.find(e=>inside(e,a,b));if(source)out.push({type:'vocab',id:w.id,word:vocab[i],source,row:byId.get(source)});}
    return out;
  }
  const recorded=(dictee,a,b)=>drills.filter(x=>!!x.dictee===dictee&&inside(x.id,a,b)).map(x=>({type:dictee?'dictee':'traduire',id:x.id,source:x.id,notes:x.notes||[],row:{Japonais:x.jp,Kana:x.kana,Romaji:x.romaji,Français:x.fr}}));
  function pool(p,catalog){
    if(p.act==='hasard')return catalog?G.eligible(catalog,p.level,scopeOf(p)).flatMap(t=>t.variants):[];
    const [a,b]=bounds(p);if(a>b)return [];
    if(p.act==='ecouter')return p.ecouter==='dictees'?recorded(true,a,b):engine(a,b).listening;
    if(p.act==='mots')return p.mots==='mixed'?[...engine(a,b,true).vocab,...engine(a,b,true).grammar]:engine(a,b).vocab;
    if(p.act==='traduire')return recorded(false,a,b);
    if(p.act==='grammaire')return p.grammaire==='grammar'?engine(a,b,true).grammar:engine(a,b).particles.filter(q=>!p.role||q.activity===p.role);
    return engine(a,b).constructions.filter(q=>(!p.type||q.activity===p.type)&&(p.theme==='all'||q.theme===p.theme));
  }
  // Retrouve les exercices « à revoir », toutes leçons confondues. Une forme est reconnue à son écriture : sa phrase d'appui change avec les leçons choisies.
  function find(kind,ids){
    if(!ids.length)return [];const all=engine(1,98,kind==='grammar');
    const list={repliques:()=>all.listening,dictees:()=>recorded(true,1,98),mots:()=>all.vocab,traduire:()=>recorded(false,1,98),grammar:()=>all.grammar,particles:()=>all.particles,construire:()=>all.constructions}[kind]?.()||[];
    const wanted=new Set(ids);return list.filter(q=>wanted.has(key(q)));
  }
  const key=q=>q.type==='grammar'?q.part.jp:q.id;
  function draw(p,review=null){
    if(review)return E.shuffle(review).slice(0,p.count);
    if(p.act==='mots'&&p.mots==='mixed'){const [a,b]=bounds(p);return E.session(engine(a,b,true),'mixed',p.count);}
    return E.shuffle(pool(p)).slice(0,p.count);
  }
  return {rows,byId,pool,find,key,draw,shuffle:E.shuffle};
}
export function describe(p,review=false){
  const [a,b]=bounds(p),parts=[ACTS[p.act][0]];
  if(p.act==='hasard')parts.push({through_lesson:'mes leçons',general:'explorer librement',expressions:'expressions du quotidien'}[p.hasard]);
  if(p.act==='ecouter')parts.push(p.ecouter==='dictees'?'dictées':'répliques des dialogues');
  if(p.act==='mots')parts.push(p.mots==='mixed'?'mots et formes mélangés':p.sens==='jp-fr'?'japonais → français':'français → japonais');
  if(p.act==='traduire')parts.push(p.traduire==='jp-fr'?'japonais → français':'français → japonais');
  if(p.act==='grammaire')parts.push(p.grammaire==='grammar'?'formes des verbes':p.role&&!review?ROLES[p.role].toLowerCase():'particules');
  if(p.act==='construire'&&!review){if(p.type)parts.push(TYPES[p.type].toLowerCase());if(p.theme!=='all')parts.push(p.theme==='repas-sortie'?'repas et sortie':'commander et compter');}
  if(review)parts.push('à revoir');
  else if(p.act!=='hasard')parts.push(a===b?`leçon ${a}`:`leçons ${a} à ${b}`);
  else if(p.hasard==='through_lesson')parts.push(`jusqu’à la leçon ${p.to}`);
  return parts.join(' · ');
}

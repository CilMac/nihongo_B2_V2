// Formes d'un verbe ou d'un adjectif en い, à partir de sa forme de dictionnaire : 食べる → 食べます, 食べた, 食べて, 食べたい…
// Sert à la recherche seulement : une forme tapée ramène son verbe. Rien n'est affiché tel quel.
'use strict';
// Verbes en -iru ou -eru qui se conjuguent comme 読む et non comme 食べる.
const GODAN=new Set(['帰る','知る','散る','入る','走る','切る','要る','参る','減る','限る','滑る','しゃべる','喋る','焦る','握る','握る','蹴る','照る','茂る','練る','湿る','かじる']);
//        う-ligne : [négatif, radical, potentiel, volitif, て, た]
const ROW={う:['わ','い','え','お','って','った'],く:['か','き','け','こ','いて','いた'],ぐ:['が','ぎ','げ','ご','いで','いだ'],す:['さ','し','せ','そ','して','した'],つ:['た','ち','て','と','って','った'],ぬ:['な','に','ね','の','んで','んだ'],ぶ:['ば','び','べ','ぼ','んで','んだ'],む:['ま','み','め','も','んで','んだ'],る:['ら','り','れ','ろ','って','った']};
const POLITE=['ます','ました','ません','ませんでした','ましょう','たい','たくない','たかった','たくて','ながら','に','すぎる'],PLAIN=['ない','なかった','なくて','なければ','ないで','ず'];
const TE=['','も','は','いる','いた','いて','います','いました','いません','いない','ください','みる','みます','おく','しまう','しまった','から'];
const RU=s=>['る','ます','ました','ません','ませんでした','ない','なかった','て','た'].map(x=>s+x); // formes d'un verbe dérivé en -る
const endings=(neg,stem,te,ta,more)=>[stem,...POLITE.map(x=>stem+x),...PLAIN.map(x=>neg+x),...TE.map(x=>te+x),ta,ta+'ら',ta+'り',...more];
function rules(kana,jp){
  if(/する$/.test(kana))return [2,endings('し','し','して','した',['する','すれば','しよう','しろ',...RU('でき'),...RU('され'),...RU('させ')])];
  if(/来る$/.test(jp)||kana==='くる')return [2,endings('こ','き','きて','きた',['くる','くれば','こよう','こい',...RU('こられ'),...RU('こさせ')])];
  const last=kana.at(-1),r=ROW[last];if(!r)return null;
  if(last==='る'&&/[いきしちにひみりぎじびぴえけせてねへめれげぜでべぺ]る$/.test(kana)&&!GODAN.has(jp))return [1,endings('','','て','た',['る','れば','よう','ろ','られ','られる',...RU('られ'),...RU('させ')])];
  const [a,i,e,o]=r;let [,,,,te,ta]=r;if(/(行く|いく)$/.test(jp)){te='って';ta='った';}
  // いらっしゃる, くださる, ござる, なさる, おっしゃる : radical en い.
  const stem=/(しゃる|くださる|下さる|ござる|なさる)$/.test(kana)?'い':i;
  return [1,endings(a,stem,te,ta,[last,e+'ば',o+'う',e,...RU(e),...RU(a+'れ'),...RU(a+'せ')]).filter(x=>kana!=='ある'||!x.startsWith('ら'))];
}
export function forms({jp,kana},cat=''){
  let r=null,k=kana,j=jp;
  if(/adjectif en i/.test(cat)){
    if(!/い$/.test(kana))return [];
    const s=kana==='いい'||kana==='よい';r=[s?2:1,['い','く','くて','かった','くない','くなかった','ければ','さ','そう','すぎる','くなる','くありません'].map(x=>s?'よ'+x:x)];
  }else if(/verbe/.test(cat))r=rules(kana,jp);
  if(!r)return [];
  // La fin en kana change ; 来る garde son kanji, dont la lecture change avec elle.
  const [cut,ends]=r,come=/来る$/.test(jp);
  if(!come&&jp.slice(-cut)!==kana.slice(-cut)&&cut===2)return [];
  k=kana.slice(0,-cut);j=jp.slice(0,-cut);const seen=new Set([kana]);
  return ends.map(x=>({jp:come?j+'来'+x.slice(1):j+x,kana:k+x})).filter(x=>x.kana.length>1&&!seen.has(x.kana)&&seen.add(x.kana));
}
// Kana → rōmaji de recherche (celui des leçons : « ou », « oo », sans macron).
const K={};
'a i u e o/ka ki ku ke ko/sa shi su se so/ta chi tsu te to/na ni nu ne no/ha hi fu he ho/ma mi mu me mo/ya . yu . yo/ra ri ru re ro/wa . . . o/ga gi gu ge go/za ji zu ze zo/da ji zu de do/ba bi bu be bo/pa pi pu pe po'.split('/').forEach((l,i)=>l.split(' ').forEach((r,n)=>{const c=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や.ゆ.よ','らりるれろ','わ...を','がぎぐげご','ざじずぜぞ','だぢづでど','ばびぶべぼ','ぱぴぷぺぽ'][i][n];if(c!=='.')K[c]=r;}));K['ん']='n';
export function romaji(kana){
  let r='',double=false;
  for(const c of kana.replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96))){
    if(c==='っ'){double=true;continue;}if(c==='ー'){r+=r.at(-1)||'';continue;}
    if('ゃゅょ'.includes(c)){const v={ゃ:'a',ゅ:'u',ょ:'o'}[c];r=r.slice(0,-1)+(/(sh|ch|j)i$/.test(r)?'':'y')+v;continue;}
    let x=K[c];if(!x)return '';if(double){x=(x.startsWith('ch')?'t':x[0])+x;double=false;}r+=x;
  }
  return r;
}

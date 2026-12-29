// Parcours pratique « Commander et compter » : six situations, douze exercices chacune. La progression dure le temps de la visite.
'use strict';
import {esc,jp,lines} from './texte.js?v=56028099';
// Correction : reprise telle quelle du parcours de la V1.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ALIASES={o:'を',wo:'を',ni:'に',de:'で',to:'と',wa:'は',ha:'は',ga:'が',no:'の','0':'∅','aucune':'∅','rien':'∅','∅':'∅'};
const particle=value=>{const v=String(value??'').normalize('NFKC').trim().toLowerCase();return ALIASES[v]||v;};
export function accepts(q,answer){
  if(q.mode==='order')return q.orders.some(order=>same(order,answer));
  if(q.mode==='gaps')return Array.isArray(answer)&&same(q.answers,answer.map(particle));
  if(q.mode==='amount')return String(answer??'').normalize('NFKC').replace(/[\s,¥円]/g,'')===q.answer;
  return particle(answer)===q.answer;
}
const progress=new Map();
const over=step=>[...(progress.get(step.id)?.answers.values()||[])].filter(a=>a.over).length;
function state(step,shuffle){
  let s=progress.get(step.id);if(!s)progress.set(step.id,s={i:0,answers:new Map(),aids:false});
  const q=step.exercises[s.i];let a=s.answers.get(q.id);
  if(!a){
    a={order:[],values:q.mode==='gaps'?['','']:['']};
    // Jamais la bonne réponse toute prête dans le tirage.
    if(q.mode==='order'){a.bank=shuffle(q.bank.map((_,i)=>i));if(accepts(q,a.bank))a.bank.push(a.bank.shift());}
    s.answers.set(q.id,a);
  }
  return {s,q,a};
}
const value=(q,a)=>q.mode==='order'?a.order:q.mode==='gaps'?a.values:a.values[0];
const ready=(q,a)=>q.mode==='order'?a.order.length>0:a.values.every(v=>v.trim());
const go=(id,text,cls='btn')=>`<button type="button" class="${cls}" data-go="atelier/parcours${id?'/'+id:''}">${text}</button>`;
export function view(course,id,{explain,sheets,tile,shuffle}){
  const step=course.steps.find(s=>s.id===id),phrase=x=>course.phrases[x];
  const top=`<button type="button" class="back" data-go="atelier">← Retour à l’atelier</button><div class="title" style="margin-top:14px"><h1>Commander et compter</h1></div>`;
  const steps=`<nav class="steps" aria-label="Situations">${course.steps.map((s,i)=>`<button type="button" data-go="atelier/parcours/${s.id}"${s===step?' aria-current="step"':''}>${i+1}. ${esc(s.title)}<small>${over(s)} sur 12 faits</small></button>`).join('')}</nav>`;
  const fold=(t,h)=>`<details class="fold" data-fold="${esc(t)}"><summary>${t}</summary><div class="in">${h}</div></details>`;
  const origins=fold('Sources et méthode',`<p>Exemples rédigés pour le carnet, à partir de ce que tu as déjà rencontré. L’écoute se fait en voix de synthèse.</p>${course.sources.map(s=>`<p><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></p>`).join('')}`);
  if(!step)return `${top}<p>Choisis une situation : on t’explique, tu écoutes les exemples, puis tu pratiques. Ta progression s’efface quand tu recharges la page.</p>${steps}${origins}`;
  const {s,q,a}=state(step,shuffle);
  const read=p=>s.aids?`<div class="reveal">${lines({...p,fr:''})}</div>`:`<p class="jp" lang="ja">${jp(p.jp)}</p><div class="btns" style="margin-top:8px"><button type="button" class="btn" data-say="${esc(p.kana)}">▶ Écouter</button></div>`;
  let task;
  if(q.mode==='order')task=`<p class="label">Ta phrase${a.over?'':' · certains éléments ne servent pas'}</p><div class="tiles slot">${a.order.map((g,k)=>tile(q.bank[g],'pTake',k,a.over,s.aids)).join('')||'<span class="sub">Touche les éléments dans l’ordre.</span>'}</div>${a.over?'':`<div class="tiles">${a.bank.filter(i=>!a.order.includes(i)).map(i=>tile(q.bank[i],'pPut',i,false,s.aids)).join('')}</div>`}`;
  else task=`${q.masked?`<div class="ask">${s.aids?`<div class="reveal">${lines({...q.masked,fr:''},'',q.masked.kana.replace(/［[^］]*］/g,'、'))}</div>`:`<p class="jp" lang="ja">${jp(q.masked.jp)}</p>`}</div>`:''}<div class="type">${a.values.map((v,i)=>`<label>${q.mode==='amount'?'Montant en yens':q.mode==='gaps'?`Emplacement ${i+1}`:'La particule'}<input type="text" data-gap="${i}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false"${q.mode==='amount'?' inputmode="numeric"':''}${a.over?' readonly':''}></label>`).join('')}</div>${q.mode==='amount'?'':'<p class="sub" style="margin-bottom:14px">En kana ou en rōmaji : « no » vaut の. Aucune particule : écris 0.</p>'}`;
  const next=course.steps[course.steps.indexOf(step)+1],last=s.i===step.exercises.length-1;
  const forward=last?next?go(next.id,'Situation suivante →','btn main'):go('','Terminer','btn main'):'<button type="button" class="btn main" data-do="pNext">Continuer →</button>';
  return `${top}${steps}<section class="work steps-work"><h2>${esc(step.title)}</h2><p style="margin-bottom:14px">${explain(step.context)}</p>
${fold('Comprendre avant de pratiquer',step.notes.map(n=>`<p>${explain(n)}</p>`).join('')+sheets(['G30','G17']))}${fold(`Les phrases repères (${step.phrases.length})`,step.phrases.map(i=>lines(phrase(i))).join(''))}${fold('Les autres formulations de cette situation',step.support.map(i=>lines(phrase(i))).join(''))}${fold('Le dialogue',step.dialogue.map(([who,i])=>`<div><p class="sub"><b>${esc(who)}</b></p>${lines(phrase(i))}</div>`).join(''))}
<div class="progress" id="exercise" style="margin-top:22px"><span>Exercice ${s.i+1} sur ${step.exercises.length}</span><i><i style="width:${100*over(step)/step.exercises.length}%"></i></i></div><div class="ask"><p class="eyebrow">${esc(q.activity)}</p><h2>${explain(q.prompt)}</h2>${q.source?`<h3>Phrase de départ</h3>${read(phrase(q.source))}`:''}${q.context?q.mode==='amount'?`<div class="btns"><button type="button" class="btn main" data-say="${esc(phrase(q.context).kana)}">▶ Écouter le montant</button></div>${fold('Voir le montant en japonais',read(phrase(q.context)))}`:`<h3>Le personnel</h3>${read(phrase(q.context))}${fold('Traduire la réplique',`<p>${esc(phrase(q.context).fr)}</p>`)}`:''}${q.wrong?`<h3>Réponse à corriger</h3>${read(phrase(q.wrong))}`:''}</div>
<div class="aids"><button type="button" data-do="pAids" aria-pressed="${s.aids}">Kana et rōmaji</button></div>${task}${a.over?`<div class="answer ${a.good?'ok':a.shown?'':'ko'}" role="status"><p class="verdict">${a.shown?'Le corrigé':a.good?'✓ Juste':'✗ À revoir'}</p>${lines(phrase(q.target))}<p class="expl">${explain(q.explanation)}</p></div>`:''}
<div class="foot"><div class="go">${a.over?`<button type="button" class="btn" data-do="pRedo">Refaire</button>${forward}`:`<button type="button" class="btn" data-do="pShow">Voir le corrigé</button><button type="button" class="btn main" data-do="pCheck"${ready(q,a)?'':' disabled'}>Vérifier</button>`}</div><div class="around"><button type="button" data-do="pPrev"${s.i?'':' disabled'}>← Précédent</button><button type="button" data-do="pNext"${last?' disabled':''}>Suivant →</button></div></div></section>${origins}`;
}
// Gestes. Rend ce qui doit défiler : « exercise » (nouvel exercice), « answer » (correction) ou rien.
export function act(course,id,name,arg,shuffle){
  const {s,q,a}=state(course.steps.find(x=>x.id===id),shuffle);
  if(name==='pAids')s.aids=!s.aids;
  else if(name==='pPut')a.order.push(+arg);else if(name==='pTake')a.order.splice(+arg,1);
  else if(name==='pCheck'){a.over=true;a.good=accepts(q,value(q,a));return 'answer';}
  else if(name==='pShow'){a.over=a.shown=true;return 'answer';}
  else if(name==='pRedo')s.answers.delete(q.id);
  else if(name==='pNext'||name==='pPrev'){s.i=Math.max(0,Math.min(11,s.i+(name==='pNext'?1:-1)));return 'exercise';}
  return '';
}
export function outcome(course,id,shuffle){const {q,a}=state(course.steps.find(x=>x.id===id),shuffle);return {good:a.good,text:course.phrases[q.target].kana};}
export function type(course,id,i,text,shuffle){const {q,a}=state(course.steps.find(x=>x.id===id),shuffle);if(!a.over)a.values[i]=text;return ready(q,a);}

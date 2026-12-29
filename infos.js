// Fenêtre Informations (bouton ⓘ) : « Mode d'emploi » affiche mode-emploi.html dans un cadre, « Sous le capot » un schéma à toucher.
'use strict';
const box=document.querySelector('#info'),body=box.querySelector('.info-body'),tabs=[...box.querySelectorAll('.info-tab')],frame=box.querySelector('.info-frame'),PAGE='mode-emploi.html';
// Chargé une seule fois ; rouvert, il repart du début, ou de la rubrique demandée.
function guide(anchor=''){
  if(!frame.getAttribute('src')){frame.src=PAGE+anchor;return;}
  const doc=frame.contentDocument;if(doc?.readyState!=='complete')return;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const t=anchor&&doc.querySelector(anchor);if(t)t.scrollIntoView({block:'start'});else frame.contentWindow.scrollTo(0,0);}));
}
function select(tab,focus){
  for(const t of tabs){const on=t===tab;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!on;}
  const how=tab===tabs[0];body.classList.toggle('is-frame',how);box.querySelector('#info-title').textContent=how?'Le carnet, mode d’emploi':'Le carnet, sous le capot';body.scrollTop=0;if(focus)tab.focus();
}
function detail(id){
  box.querySelectorAll('[data-tech]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tech===id));
  box.querySelectorAll('[data-tech-for]').forEach(d=>{d.hidden=d.dataset.techFor!==id;});box.querySelector('.en-empty').hidden=!!id;
  if(id)box.querySelector(`[data-tech-for="${id}"]`).scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
export function open(which='how',anchor=''){select(tabs[which==='tech'?1:0]);if(!box.open)box.showModal();if(which!=='tech')guide(anchor);}
export function init(){
  tabs.forEach((t,i)=>{
    const go=(x,focus)=>{select(x,focus);if(x===tabs[0]&&!frame.getAttribute('src'))guide();};t.onclick=()=>go(t);
    t.onkeydown=e=>{const k={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];if(k===undefined)return;e.preventDefault();go(tabs[(k+tabs.length)%tabs.length],true);};
  });
  box.addEventListener('click',e=>{if(e.target===box||e.target.closest('.info-close'))box.close();const t=e.target.closest('[data-tech]');if(t)detail(t.dataset.tech);});
  box.addEventListener('close',()=>{select(tabs[0]);detail('');});
  if(new URLSearchParams(location.search).has('infos')){history.replaceState(null,'',location.pathname+location.hash);open('tech');}
}

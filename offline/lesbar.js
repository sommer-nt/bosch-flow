/* Auswahlfelder: passt der gewählte Text nicht in das Feld, erscheint er vollständig darunter (Tooltip zusätzlich). */
(function(){
'use strict';
const cv=document.createElement('canvas').getContext('2d');
function pruefen(){
  document.querySelectorAll('.field select').forEach(sel=>{
    const o=sel.options[sel.selectedIndex]; if(!o) return;
    const cs=getComputedStyle(sel); cv.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const platz=sel.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    let hint=sel.nextElementSibling&&sel.nextElementSibling.classList.contains('sel-voll')?sel.nextElementSibling:null;
    sel.title=o.text;
    const zuLang=sel.offsetParent && cv.measureText(o.text).width>platz+3;
    if(zuLang){ if(!hint){hint=document.createElement('div');hint.className='sel-voll';sel.after(hint);} hint.textContent=o.text; }
    else if(hint) hint.remove();
  });
}
let raf=0; const planen=()=>{ if(!raf) raf=requestAnimationFrame(()=>{raf=0;pruefen();}); };
document.addEventListener('input',planen); document.addEventListener('change',planen);
addEventListener('resize',planen);
if(window.ResizeObserver){ const g=document.querySelector('.grid>.stack'); if(g) new ResizeObserver(planen).observe(g); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',planen); else planen();
})();

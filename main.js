const button=document.querySelector('.menu-toggle');
const nav=document.querySelector('.nav');
if(button&&nav){
  button.addEventListener('click',()=>{
    nav.classList.toggle('open');
    button.setAttribute('aria-expanded',nav.classList.contains('open'));
  });
}
document.querySelectorAll('.nav a').forEach(a=>a.addEventListener('click',()=>nav?.classList.remove('open')));
document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
document.querySelectorAll('a[href*="wa.me"]').forEach(a=>a.addEventListener('click',()=>{
  if(typeof gtag==='function'){
    gtag('event','clique_whatsapp',{botao:a.textContent.trim(),pagina:location.pathname});
  }
}));
/* Menu Planos */
{
  const abre=document.querySelector('.abre'),mega=document.querySelector('.mega'),veu=document.querySelector('.veu');
  if(abre&&mega){
    const mostra=sim=>{
      mega.hidden=!sim;
      if(veu)veu.hidden=!sim;
      abre.setAttribute('aria-expanded',sim);
      if(sim&&nav){nav.classList.remove('open');button?.setAttribute('aria-expanded','false');}
    };
    abre.addEventListener('click',()=>mostra(mega.hidden));
    button?.addEventListener('click',()=>mostra(false));
    mega.addEventListener('click',e=>{if(e.target.closest('a'))mostra(false);});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mega.hidden){mostra(false);abre.focus();}});
    document.addEventListener('click',e=>{if(!mega.contains(e.target)&&e.target!==abre)mostra(false);});
    addEventListener('pageshow',()=>mostra(false));
  }
}

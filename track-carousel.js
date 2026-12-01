(()=>{
 function init(){
  const grid=document.getElementById('trackGrid'),tabs=document.getElementById('trackTabs');if(!grid||!tabs)return; if(tabs.dataset.ready==='1')return;
  const cards=[...grid.querySelectorAll('.track-card-dark')];if(!cards.length){setTimeout(init,200);return;} tabs.dataset.ready='1';
  tabs.innerHTML='';let current=0, timer=0, visible=false, over=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const buttons=cards.map((card,i)=>{card.removeAttribute('data-reveal');card.classList.add('in');const b=document.createElement('button');b.type='button';b.className='track-tab';b.textContent=card.querySelector('.tcd-title').textContent.replace(/^\d+\s*/, '');b.setAttribute('aria-selected',i===0?'true':'false');b.onclick=()=>go(i);tabs.appendChild(b);return b});
  function select(i){current=i;buttons.forEach((b,j)=>b.setAttribute('aria-selected',j===i?'true':'false'));}
  function go(i){const c=cards[(i+cards.length)%cards.length];if(!c)return;grid.scrollTo({left:grid.scrollLeft+c.getBoundingClientRect().left-grid.getBoundingClientRect().left,behavior:motion.matches?'instant':'smooth'});select(cards.indexOf(c));}
  let queued=false;grid.addEventListener('scroll',()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;let best=0,dist=Infinity;cards.forEach((c,i)=>{const d=Math.abs(c.getBoundingClientRect().left-grid.getBoundingClientRect().left);if(d<dist){dist=d;best=i}});select(best)})},{passive:true});
  grid.addEventListener('wheel',e=>{const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;const max=grid.scrollWidth-grid.clientWidth;if((delta>0&&grid.scrollLeft<max-2)||(delta<0&&grid.scrollLeft>2)){e.preventDefault();grid.scrollBy({left:delta,behavior:'auto'});}},{passive:false});
  document.getElementById('trackPrev').onclick=()=>go(current-1);document.getElementById('trackNext').onclick=()=>go(current+1);
  const stop=()=>{clearInterval(timer);timer=0};const start=()=>{stop();if(visible&&!over&&!document.hidden&&!motion.matches)timer=setInterval(()=>go(current+1),6500)};
  grid.addEventListener('mouseenter',()=>{over=true;stop()});grid.addEventListener('mouseleave',()=>{over=false;start()});grid.addEventListener('focusin',()=>{over=true;stop()});grid.addEventListener('focusout',()=>{over=false;start()});tabs.addEventListener('focusin',stop);tabs.addEventListener('focusout',start);document.addEventListener('visibilitychange',start);motion.addEventListener('change',start);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;start()},{threshold:.15}).observe(grid);select(0);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,100));else setTimeout(init,100);
})();

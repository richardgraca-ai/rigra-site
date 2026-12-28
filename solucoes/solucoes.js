(() => {
  const toolbar=document.querySelector('.solutions-toolbar');
  const buttons=[...document.querySelectorAll('.solutions-filters [data-filter]')];
  const cards=[...document.querySelectorAll('.solution-card')];
  const count=document.querySelector('.solutions-count');
  const advisor=document.querySelector('.solutions-advisor');
  if(toolbar && cards.length){
    toolbar.hidden=false;
    buttons.forEach(button=>button.addEventListener('click',()=>{
      const filter=button.dataset.filter;
      buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      cards.forEach(card=>card.hidden=filter!=='all'&&card.dataset.category!==filter);
      const visible=cards.filter(card=>!card.hidden).length;
      count.textContent=visible+' '+(visible===1?'divisão':'divisões');
      advisor.classList.toggle('is-filtered',filter!=='all');
    }));
  }
  const menu=document.querySelector('.solutions-menu');
  const nav=document.getElementById('solutions-nav');
  if(menu&&nav){
    document.body.classList.add('solutions-nav-ready');menu.hidden=false;
    const toggle=open=>{menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);};
    menu.addEventListener('click',()=>toggle(menu.getAttribute('aria-expanded')!=='true'));
    nav.addEventListener('click',event=>{if(event.target.closest('a'))toggle(false);});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus();}});
    matchMedia('(min-width:851px)').addEventListener('change',event=>{if(event.matches)toggle(false);});
  }
})();
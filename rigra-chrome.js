/* Shared navigation: augment pages without a mobile menu, preserve existing page handlers. */
(()=> {
 const header=document.querySelector('.rigra-site-header');
 const menu=header?.querySelector('.rigra-header-menu');
 const nav=header?.querySelector('.rigra-header-nav');
 if(!menu||!nav)return;
 document.body.classList.add('rigra-header-ready');
 const setOpen=open=>{menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)};
 if(menu.classList.contains('rigra-menu-new')){
   menu.addEventListener('click',()=>setOpen(menu.getAttribute('aria-expanded')!=='true'));
   nav.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false)});
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'&&getComputedStyle(menu).display!=='none'){
     // Delegate closing to the existing handler (including page-specific state).
     menu.click();menu.focus();
   }
 });
 const desktop=matchMedia('(min-width:1051px)');
 desktop.addEventListener('change',e=>{if(e.matches&&menu.getAttribute('aria-expanded')==='true')menu.click()});
})();
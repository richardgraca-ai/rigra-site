(() => {
  const cards = Array.from(document.querySelectorAll('.studio-work'));
  let visible = cards.slice();
  let current = 0;
  let lastFocus = null;
  const dialog = document.querySelector('#studio-lightbox');
  const image = document.querySelector('#studio-dialog-image');
  const title = document.querySelector('#studio-dialog-title');
  const desc = document.querySelector('#studio-dialog-description');

  document.querySelectorAll('[data-filter]').forEach(button => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      visible = cards.filter(card => category === 'all' || card.dataset.category === category);
      cards.forEach(card => { card.hidden = !visible.includes(card); });
    });
  });
  function showWork(index) {
    if (!visible.length) return;
    current = (index + visible.length) % visible.length;
    const link = visible[current].querySelector('.studio-work-image');
    image.src = link.href;
    image.alt = link.dataset.description;
    title.textContent = link.dataset.title;
    desc.textContent = link.dataset.description;
  }
  function openWork(card, e) {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    e.preventDefault();
    lastFocus = e.currentTarget;
    showWork(visible.indexOf(card));
    dialog.showModal();
    dialog.querySelector('[data-close-dialog]').focus();
  }
  cards.forEach(card => {
    card.querySelector('.studio-work-image').addEventListener('click', e => openWork(card, e));
    card.querySelector('[data-open-work]').addEventListener('click', e => openWork(card, e));
  });
  if (dialog) {
    dialog.querySelector('[data-close-dialog]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-prev-work]').addEventListener('click', () => showWork(current - 1));
    dialog.querySelector('[data-next-work]').addEventListener('click', () => showWork(current + 1));
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', e => {
      if(e.key === 'ArrowLeft'){e.preventDefault();showWork(current - 1);}
      if(e.key === 'ArrowRight'){e.preventDefault();showWork(current + 1);}
    });
    dialog.addEventListener('close', () => { if(lastFocus) lastFocus.focus(); });
  }
  const service = document.querySelector('#studio-service');
  document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', () => {
    service.value = link.dataset.service;
  }));
  const form = document.querySelector('#studio-brief-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const name = document.querySelector('#studio-name').value.trim();
    const message = document.querySelector('#studio-message').value.trim();
    if (!message) { document.querySelector('#studio-message').focus(); return; }
    const text = ['Olá, RIGRA Design Studio!', name && ('O meu nome é ' + name + '.'), 'Gostaria de pedir uma proposta para: ' + service.value + '.', 'Sobre o projecto: ' + message].filter(Boolean).join('\n');
    window.open('https://wa.me/258870777666?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
  });
})();

/* Compact navigation, only on the Studio page. Navigation remains visible without JS. */
(() => {
 const button = document.querySelector('.studio-menu-toggle');
 const nav = document.querySelector('#studio-nav-links');
 if (!button || !nav) return;
 const label = button.querySelector('span');
 const icon = button.querySelector('span[aria-hidden]');
 const setOpen = open => {
   button.setAttribute('aria-expanded', String(open));
   label.textContent = open ? 'Fechar' : 'Menu';
   icon.textContent = open ? '×' : '☰';
 };
 document.body.classList.add('studio-nav-ready');
 button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
 nav.addEventListener('click', e => {if (e.target.closest('a')) setOpen(false);});
 document.addEventListener('keydown', e => {
   if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true' && getComputedStyle(button).display !== 'none') {
     setOpen(false);
     button.focus();
   }
 });
})();

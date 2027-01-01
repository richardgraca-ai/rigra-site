const contact = 'https://wa.me/258870777666';
function trackWhatsApp(serviceName, contactPoint) {
 window.gtag('event', 'whatsapp_click', {
   send_to: 'G-GQ581GVFDG',
   service_name: serviceName,
   contact_point: contactPoint
 });
}

document.addEventListener('click', event => {
 const link = event.target.closest('a[data-whatsapp-service]');
 if (link) trackWhatsApp(link.dataset.whatsappService, link.dataset.contactPoint || 'rodape');
});
document.addEventListener('auxclick', event => {
 if (event.button !== 1) return;
 const link = event.target.closest('a[data-whatsapp-service]');
 if (link) trackWhatsApp(link.dataset.whatsappService, link.dataset.contactPoint || 'rodape');
});

const services = [
 ['digital','Criação de websites','Criamos sites institucionais, portfólios e páginas comerciais.','M3 4h18v16H3z M3 8h18 M8 13l-2 2 2 2m8-4 2 2-2 2', 'websites'],
 ['digital','Sistemas de gestão','Organize vendas, stock e clientes com sistemas de gestão.','M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z', 'gestao'],
 ['digital','E-mails corporativos','Configure e-mails com o domínio da sua empresa.','M2 5h20v14H2z M2 6l10 8L22 6', 'email'],
 ['digital','Gestão de redes sociais','Planeamos conteúdos, criamos publicações e gerimos páginas.','M3 4h18v13H9l-5 4v-4H3z M7 9h10m-10 4h6', 'redes-sociais'],
 ['infra','Reparação de computadores','Diagnosticamos e reparamos portáteis e computadores de secretária.','M3 4h18v12H3z M7 20h10m-5-4v4 M9 10h6', 'reparacao'],
 ['formacao','Aulas de informática ao domicílio','Aprenda informática em casa com exercícios e apoio individual.','M2 4h20v13H2z M7 21h10m-5-4v4', 'aulas'],
 ['infra','Redes de computadores','Instalamos e mantemos redes por cabo e Wi-Fi.','M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4m-6 4v-4h12v4', 'redes'],
 ['infra','Instalação de Starlink','Montamos e configuramos a internet por satélite.','M4 4c0 8 6 14 14 14L4 4z M11 14l-3 6m-3 1h10m1-11a4 4 0 0 0-4-4m8 4a8 8 0 0 0-8-8', 'starlink'],
 ['infra','Câmaras de segurança (CCTV)','Instalamos câmaras para casas e empresas.','M3 6h13v11H3z M16 10l5-3v9l-5-3 M7 17v4H3', 'cctv']
];
const servicePhotos = {
 gestao: ["rigra-erp-pos.jpg",804,379],
 websites: ["assets/brand/rigra-websites-luz-natural.png",1672,941],
 starlink: ["assets/brand/rigra-tecnico-starlink.png",1672,941],
 redes: ["assets/brand/rigra-tecnico-redes.png",1672,941],
 cctv: ["assets/brand/rigra-tecnico-cctv.png",1672,941],
 reparacao: ["assets/brand/rigra-tecnico-reparacao.png",1672,941]
};
const list = document.querySelector('#service-list');
for (const [category,title,description,path,photo] of services) {
 const card = document.createElement('article');
 card.className = 'service';
 card.dataset.category = category;
 card.dataset.service = photo;
 card.innerHTML = '<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg></span><h3></h3><p></p><a></a>';
 const image = document.createElement('img');
 image.className = 'service-photo';
 const [src, width, height] = servicePhotos[photo] || ['servico-' + photo + '-premium.webp', 960, 540];
 image.src = src;
 image.alt = photo === 'gestao' ? 'Interface do RIGRA ERP: ponto de venda e carrinho' : '';
 image.loading = 'lazy';
 image.decoding = 'async';
 image.width = width;
 image.height = height;
 const media = document.createElement('div');
 media.className = 'service-media';
 const copy = document.createElement('div');
 copy.className = 'service-photo-copy';
 copy.append(card.querySelector('.icon'), card.querySelector('h3'), card.querySelector('p'));
 const visual = document.createElement('div');
 visual.className = 'service-visual';
 visual.append(image);
 media.append(visual, copy);
 card.prepend(media);
 card.querySelector('h3').textContent = title;
 card.querySelector('p').textContent = description;
 const link = card.querySelector('a');
 if (category === 'formacao') {
   link.href = '#aulas';
   link.textContent = 'Ver pacotes';
 } else {
   link.href = contact + '?text=' + encodeURIComponent('Olá, RIGRA! Gostaria de pedir um orçamento para: ' + title + '.');
   link.dataset.whatsappService = title;
   link.dataset.contactPoint = 'catalogo';
   link.target = '_blank';
   link.rel = 'noopener';
   link.textContent = 'Pedir orçamento';
   link.setAttribute('aria-label', 'Pedir orçamento para ' + title);
 }
 if (category === 'formacao') {
   const actions = document.createElement('div');
   actions.className = 'card-actions';
   const quote = document.createElement('a');
   quote.className = 'card-action-quote';
   quote.href = contact + '?text=' + encodeURIComponent('Olá, RIGRA! Gostaria de pedir um orçamento para ' + title + '.');
   quote.target = '_blank';
   quote.rel = 'noopener';
   quote.dataset.whatsappService = title;
   quote.dataset.contactPoint = 'catalogo';
   quote.textContent = 'Pedir orçamento';
   quote.setAttribute('aria-label', 'Pedir orçamento para ' + title);
   actions.append(link, quote);
   card.append(actions);
 }
 if (photo === 'gestao' || photo === 'websites') {
   const actions = document.createElement('div');
   actions.className = 'card-actions';
   const erpLink = document.createElement('a');
   erpLink.href = photo === 'gestao' ? 'erp.html' : 'websites.html';
   erpLink.textContent = photo === 'gestao' ? 'Conhecer o RIGRA ERP' : 'Ver modelos';
   link.classList.add('card-action-quote');
   actions.append(erpLink, link);
   card.append(actions);
 }
 if (link.parentElement === card) {
   const actions = document.createElement('div');
   actions.className = 'card-actions';
   link.classList.add('card-action-quote');
   actions.append(link);
   card.append(actions);
 }
 copy.append(card.querySelector('.card-actions'));
 list.append(card);
}
const filters = [...document.querySelectorAll('[data-filter]')];
for (const filter of filters) filter.addEventListener('click', () => {
 list.dataset.activeFilter = filter.dataset.filter;
 for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
 for (const card of list.children) card.hidden = filter.dataset.filter !== 'todos' && card.dataset.category !== filter.dataset.filter;
});
for (const link of document.querySelectorAll('[data-show-services]')) {
 link.addEventListener('click', () => {
   filters.find(button => button.dataset.filter === link.dataset.showServices)?.click();
 });
}
const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
function setMenu(open) {
 menu.setAttribute('aria-expanded', String(open));
 nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
for (const link of nav.querySelectorAll('a')) link.addEventListener('click', () => setMenu(false));

const form = document.querySelector('#enrol');
const packageSelect = form.elements.pacote;
const packageSummary = document.querySelector('#pacote-seleccionado');
function showSelectedPackage() {
 packageSummary.hidden = !packageSelect.value;
 packageSummary.textContent = packageSelect.value ? 'Pacote seleccionado: ' + packageSelect.selectedOptions[0].textContent : '';
}
packageSelect.addEventListener('change', showSelectedPackage);
window.addEventListener('pageshow', showSelectedPackage);
showSelectedPackage();
const retry = document.querySelector('#retry');
let enrolmentUrl;
retry.addEventListener('click', () => {
 if (!enrolmentUrl) return;
 trackWhatsApp('Aulas de informatica ao domicilio', 'reabrir_inscricao');
 window.open(enrolmentUrl, '_blank', 'noopener');
});
for (const link of document.querySelectorAll('[data-plan]')) link.addEventListener('click', () => {
 packageSelect.value = link.dataset.plan;
 showSelectedPackage();
 form.elements.nome.focus({preventScroll: true});
});
form.addEventListener('submit', event => {
 event.preventDefault();
 const data = new FormData(form);
 const name = data.get('nome').trim();
 const district = data.get('bairro').trim();
 const phone = data.get('telefone').replace(/ /g,'');
 if (!name || !district || !/^(?:\+?258)?8\d{8}$/.test(phone)) {
   const field = !name ? form.elements.nome : !district ? form.elements.bairro : form.elements.telefone;
   field.setCustomValidity('Preencha este campo com um valor válido.');
   field.reportValidity();
   field.addEventListener('input', () => field.setCustomValidity(''), {once:true});
   return;
 }
 const message = [
   'Olá, RIGRA! Gostaria de me inscrever nas aulas de informática ao domicílio.',
   'Nome: ' + name,
   'Telemóvel: ' + phone,
   'Bairro: ' + district,
   'Pacote: ' + packageSelect.selectedOptions[0].textContent,
   'Horário: ' + data.get('horario'),
   data.get('notas').trim() && 'Objectivo: ' + data.get('notas').trim()
 ].filter(Boolean).join('\n');
 enrolmentUrl = contact + '?text=' + encodeURIComponent(message);
 document.querySelector('#feedback').hidden = false;
 trackWhatsApp('Aulas de informatica ao domicilio', 'inscricao');
 window.open(enrolmentUrl, '_blank', 'noopener');
});

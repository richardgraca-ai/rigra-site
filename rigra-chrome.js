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

(() => {
  if (document.querySelector('.rigra-assistant')) return;
  document.body.insertAdjacentHTML('beforeend', "<aside class=\"rigra-assistant\" aria-label=\"Assistente RIGRA\">\n  <button class=\"rigra-assistant-launch\" type=\"button\" aria-expanded=\"false\" aria-controls=\"rigra-assistant-panel\" aria-label=\"Assistente RIGRA\" hidden><span class=\"rigra-assistant-robot\" aria-hidden=\"true\"><i></i></span></button>\n  <section id=\"rigra-assistant-panel\" class=\"rigra-assistant-panel\" aria-labelledby=\"rigra-assistant-title\" hidden>\n    <div class=\"rigra-assistant-heading\">\n      <div class=\"rigra-assistant-brand\"><span class=\"rigra-assistant-robot\" aria-hidden=\"true\"><i></i></span><h2 id=\"rigra-assistant-title\">Assistente RIGRA</h2></div>\n      <div class=\"rigra-assistant-controls\"><button type=\"button\" class=\"rigra-assistant-close rigra-assistant-reset\" aria-label=\"Começar nova conversa\" title=\"Nova conversa\">↻</button><button type=\"button\" class=\"rigra-assistant-close\" aria-label=\"Fechar assistente\">×</button></div>\n    </div>\n    <div class=\"rigra-chat-log\" role=\"log\" aria-label=\"Conversa\" tabindex=\"0\">\n      <p data-role=\"assistant\">Olá! Como posso ajudar?</p>\n    </div>\n    <form class=\"rigra-chat-free\">\n      <textarea id=\"rigra-chat-question\" aria-label=\"Mensagem para o Assistente RIGRA\" rows=\"1\" maxlength=\"500\" placeholder=\"Escreva a sua mensagem…\"></textarea>\n      <button class=\"button red\" type=\"submit\" disabled>Enviar</button>\n    </form>\n  </section>\n</aside>");
  const widget = document.querySelector('.rigra-assistant');
  const launch = widget.querySelector('.rigra-assistant-launch');
  const panel = widget.querySelector('.rigra-assistant-panel');
  const close = widget.querySelector('.rigra-assistant-close');
  const form = widget.querySelector('.rigra-chat-free');
  const field = form.querySelector('textarea');
  const send = form.querySelector('button');
  const log = widget.querySelector('.rigra-chat-log');

  const storageKey = 'rigra-assistant-v1';
  const state = { open:false, messages:[], topic:null, webFormat:null, mailAccounts:null, diagnostico:null };
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
    state.open = saved.open === true;
    if (saved.diagnostico && typeof saved.diagnostico.passo === 'string' &&
        Array.isArray(saved.diagnostico.resumo)) state.diagnostico = saved.diagnostico;
    state.mailAccounts = Number.isSafeInteger(saved.mailAccounts) && saved.mailAccounts > 0 ? saved.mailAccounts : null;
    state.webFormat = typeof saved.webFormat === 'string' ? saved.webFormat : null;
    state.topic = typeof saved.topic === 'string' ? saved.topic : null;
    state.messages = Array.isArray(saved.messages) ? saved.messages.filter(item =>
      item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string'
    ).slice(-20) : [];
  } catch {
    // A conversa continua a funcionar se o armazenamento estiver desactivado.
  }
  function saveState() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  }
  function setOpen(open, focus = true) {
    state.open = open;
    panel.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    if (open) log.scrollTop = log.scrollHeight;
    if (focus) (open ? close : launch).focus();
    saveState();
  }
  launch.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  widget.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false);
  });
  field.addEventListener('input', () => { send.disabled = pending || !field.value.trim(); });
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!send.disabled) form.requestSubmit();
    }
  });
  const viewport = window.visualViewport;
  if (viewport) {
    const fitKeyboard = () => {
      const layoutHeight = document.documentElement.clientHeight;
      const keyboardInset = Math.max(0, layoutHeight - viewport.height - viewport.offsetTop);
      if (!state.open || !matchMedia('(pointer: coarse)').matches || viewport.scale !== 1 || keyboardInset < 80) {
        widget.style.removeProperty('--rigra-chat-bottom-inset');
        widget.style.removeProperty('--rigra-chat-viewport-height');
        return;
      }
      widget.style.setProperty('--rigra-chat-bottom-inset', keyboardInset + 'px');
      widget.style.setProperty('--rigra-chat-viewport-height', viewport.height + 'px');
      log.scrollTop = log.scrollHeight;
    };
    viewport.addEventListener('resize', fitKeyboard);
    viewport.addEventListener('scroll', fitKeyboard);
    close.addEventListener('click', fitKeyboard);
  }
  launch.hidden = false;
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const contains = (text, phrase) => (' ' + text + ' ').includes(' ' + normalize(phrase) + ' ');
  let knowledgeRequest;
  function loadKnowledge() {
    if (!knowledgeRequest) {
      knowledgeRequest = fetch('/assistente-rigra.json', {cache:'no-cache',signal:AbortSignal.timeout(6000)})
        .then(response => {
          if (!response.ok) throw Error('Base indisponível');
          return response.json();
        })
        .then(data => {
          if (data.versao !== 1 || !data.regras || !Array.isArray(data.temas) || !data.temas.length) throw Error('Formato inválido');
          return data;
        })
        .catch(error => { knowledgeRequest = undefined; throw error; });
    }
    return knowledgeRequest;
  }
  const correctionsByKnowledge = new WeakMap();
  function normalizeMessage(input, knowledge) {
    const text = normalize(input);
    const settings = knowledge.correcao;
    if (!settings) return text;

    if (!correctionsByKnowledge.has(knowledge)) {
      const explicit = new Map(Object.entries({...settings.abreviacoes, ...settings.gralhas})
        .map(([word, replacement]) => [normalize(word), normalize(replacement)]));
      const vocabulary = new Set(settings.vocabulario.map(normalize));
      const generated = new Map();
      const remember = (variant, word) => {
        if (vocabulary.has(variant)) return;
        if (!generated.has(variant)) generated.set(variant, word);
        else if (generated.get(variant) !== word) generated.set(variant, null);
      };
      for (const word of vocabulary) {
        for (let i = 1; i < word.length - 1; i++) {
          remember(word.slice(0, i) + word.slice(i + 1), word);
        }
        for (let i = 0; i < word.length - 1; i++) {
          remember(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2), word);
        }
      }
      correctionsByKnowledge.set(knowledge, {explicit, generated});
    }

    const {explicit, generated} = correctionsByKnowledge.get(knowledge);
    return text.split(' ').map(word => explicit.get(word) || generated.get(word) || word).join(' ');
  }

  function asksForPerson(text, regras) {
    return (regras.pedirPessoa || []).some(term => contains(text, term));
  }
  function confirms(text, regras) {
    return (regras.confirmacoes || []).includes(text);
  }
  function findAnswer(input, previous, knowledge) {
    const text = normalizeMessage(input, knowledge);
    const {regras, temas} = knowledge;
    if (regras.cumprimentos.some(word => normalize(word) === text)) return {reply:regras.saudacao};
    if (regras.agradecimentos.some(word => normalize(word) === text)) return {reply:regras.agradecimento};
    if (confirms(text, regras)) return {reply: state.diagnostico
      ? 'Certo. Quando puder, diga-me o que observou para continuarmos.'
      : 'Certo. Se precisar de mais alguma coisa, estou por aqui.'};
    if (asksForPerson(text, regras)) {
      const recent = state.messages.slice(0, -1).filter(item => item.role === 'user')
        .map(item => item.content).filter(message => {
          const value = normalizeMessage(message, knowledge);
          return !confirms(value, regras) && !regras.cumprimentos.some(term => normalize(term) === value);
        }).slice(-3);
      return {reply:'Claro. Pode falar com a equipa da RIGRA pelo WhatsApp. A mensagem fica pronta para rever e enviar.',
        handoff:true, question:[input, ...recent].join('\n')};
    }
    const price = regras.termosDePreco.some(term => contains(text, term));
    const score = item => Math.max(0, ...item.termos
      .filter(term => contains(text, term))
      .map(term => normalize(term).split(' ').length));
    const ranked = items => items.map(item => ({item, score:score(item)}))
      .filter(match => match.score > 0)
      .sort((left, right) => right.score - left.score);
    const questions = knowledge.perguntas || [];
    const formats = ranked(questions.filter(item => item.tema === 'web' && item.soPreco));
    const previousFormat = questions.find(item => item.tema === 'web' && item.soPreco && item.termos[0] === state.webFormat);
    const website = temas.find(item => item.id === 'web');
    const webContext = (previous?.id === 'web' || previous?.id === 'showcase') &&
      /^(?:e )?(?:qual (?:e )?)?(?:o )?(?:prazo|demora|tempo de entrega|quanto tempo|pagamento|como pago|como pagar)\b/.test(text);
    if (webContext) {
      const payment = /\b(?:pagamento|pago|pagar)\b/.test(text);
      const detail = questions.find(item => item.tema === 'web' &&
        item.termos[0] === (payment ? 'como pago o site' : 'prazo de entrega do site'));
      if (detail) return {topic:previous, reply:detail.resposta, link:detail.pagina};
    }
    if (price && (formats.length > 1 || (formats.length && /\bcomparar\b/.test(text)))) {
      return {topic:website, webFormat:null, reply:formats.map(({item}) => item.resposta).join(' '), link:'websites.html#precos'};
    }
    if (price && previous?.id === 'web' && previousFormat &&
        /^(?:e )?(?:qual (?:e )?)?(?:o )?(?:preco|valor|quanto custa|quanto fica)$/.test(text)) {
      return {topic:website, reply:previousFormat.resposta, link:previousFormat.pagina};
    }
    const [faq, nextFaq] = ranked((knowledge.perguntas || []).filter(item => price || !item.soPreco));
    if (faq && (!nextFaq || faq.score > nextFaq.score)) {
      const {tema, resposta, pagina} = faq.item;
      return {topic:temas.find(item => item.id === tema), reply:resposta, link:pagina,
        ...(faq.item.soPreco && tema === 'web' ? {webFormat:faq.item.termos[0]} : {})};
    }
    const matches = ranked(temas);
    const specific = matches.filter(match => !regras.temasGerais.includes(match.item.id));
    const candidates = specific.length ? specific : matches;
    const [first, second] = candidates;
    const mailFollowup = previous?.id === 'mail' && /\b\d+ (?:contas?|caixas?|e mails?|emails?)\b/.test(text);
    const chosen = first && (!second || first.score > second.score)
      ? first.item : (!first && (price || mailFollowup) ? previous : undefined);
    if (!chosen && candidates.length > 1) return {reply:regras.ambiguidade};
    if (!chosen && (regras.pedirOrcamento || []).some(term => contains(text, term))) {
      return {reply:'Claro. Para que serviço precisa de orçamento?'};
    }
    if (!chosen) return {handoff:true, reply:regras.semResposta};
    if (chosen.id === 'web' && formats.length === 1) {
      const format = formats[0].item;
      return {topic:chosen, webFormat:format.termos[0], reply:'Sim, desenvolvemos esse tipo de site. ' + format.resposta, link:format.pagina};
    }
    if (chosen.id === 'mail') {
      const count = Number(text.match(/\b(\d+) (?:contas?|caixas?|e mails?|emails?)\b/)?.[1]);
      const accounts = Number.isSafeInteger(count) && count > 0 ? count : state.mailAccounts;
      if (accounts) {
        const quantity = accounts === 1 ? 'uma conta' : accounts + ' contas';
        return {topic:chosen, mailAccounts:accounts, reply:price
          ? 'O e-mail corporativo para ' + quantity + ' é sob proposta. Já tem domínio próprio?'
          : 'Podemos avaliar a configuração para ' + quantity + '. Já tem domínio próprio?', link:chosen.pagina};
      }
    }
    if (chosen.id === 'starlink' && /\bem (?:nampula|nacala(?: porto)?|pemba|maputo)\b/.test(text)) {
      return {topic:chosen, reply:'A RIGRA instala e configura Starlink. A equipa pode confirmar a cobertura na sua localidade, o prazo e o valor pelo WhatsApp.', link:chosen.pagina, handoff:true};
    }
    if (price && chosen.preco) return {topic:chosen, reply:chosen.preco, link:chosen.paginaPrecos || chosen.pagina};
    if (price && chosen.id !== 'contact') return {topic:chosen, reply:chosen.resposta + ' ' + regras.confirmarPreco, link:chosen.pagina, handoff:true};
    return {topic:chosen.id === 'contact' && previous ? undefined : chosen, reply:chosen.resposta, link:chosen.pagina};
  }

  function nearWord(left, right) {
    if (left === right) return true;
    if (Math.min(left.length, right.length) < 5 || Math.abs(left.length - right.length) > 1) return false;
    if (left.length > right.length) [left, right] = [right, left];
    let i = 0, j = 0, edits = 0;
    while (i < left.length && j < right.length) {
      if (left[i] !== right[j]) {
        if (++edits > 1) return false;
        if (left.length !== right.length) { j++; continue; }
      }
      i++;
      j++;
    }
    return edits + right.length - j <= 1;
  }
  function matchesTechnicalPhrase(text, phrase) {
    const words = text.split(' ');
    const pattern = normalize(phrase).split(' ');
    return words.some((_, index) =>
      index + pattern.length <= words.length &&
      pattern.every((word, offset) => nearWord(word, words[index + offset])));
  }
  function technicalDirection(text, active, flow) {
    const equals = list => (list || []).some(term => normalize(term) === text);
    if (equals(flow.negativas) || (active.naoFrases || []).some(term => matchesTechnicalPhrase(text, term))) return 'nao';
    if (equals(flow.afirmativas)) return 'sim';
    if (!/\b(?:nao|nem|sem|nunca)\b/.test(text) &&
        (active.simFrases || []).some(term => matchesTechnicalPhrase(text, term))) return 'sim';
  }

  function technicalAnswer(input, knowledge) {
    const flow = knowledge.diagnostico;
    if (!flow) return;
    const text = normalizeMessage(input, knowledge);
    const session = state.diagnostico;
    const active = session ? flow.passos[session.passo] : undefined;
    const matches = items => (items || []).some(term => normalize(term) === text);
    const urgentPaths = new Set(['seguranca', 'liquido']);
    const clauses = input.split(/[.!?,;\n]+|\b(?:mas|porém|contudo)\b/i)
      .map(clause => normalizeMessage(clause, knowledge));
    const urgent = flow.percursos.find(item => urgentPaths.has(item.inicio) &&
      item.termos.some(term => clauses.some(clause => {
        const phrase = normalize(term);
        if (!contains(clause, phrase)) return false;
        const before = (' ' + clause + ' ').split(' ' + phrase + ' ')[0].trim();
        // An explicit affirmative predicate after "e" starts a separate observation.
        if (/\be(?: (?:a bateria|o portatil|o pc|o carregador|o|a))?$/.test(before) &&
            /^(?:(?:carregador|bateria) )?(?:cheira|sai|apanhou|molhou|faz|esta a fazer)\b/.test(phrase)) return true;
        return !/\b(?:nao|nem|sem|nunca)(?: \w+){0,4}$/.test(before);
      })));
    const route = flow.percursos.find(item => !urgentPaths.has(item.inicio) &&
      item.termos.some(term => contains(text, term)));
    function step(id, context) {
      const next = flow.passos[id];
      if (!next) return;
      const pergunta = next.sim && next.nao;
      state.diagnostico = pergunta ? {passo:id, resumo:context} : null;
      return {
        reply:next.texto,
        handoff:next.encaminhar === true,
        question:next.encaminhar ? context.join('\n') : undefined
      };
    }
    if (urgent) return step(urgent.inicio, [input]);
    if (asksForPerson(text, knowledge.regras) || confirms(text, knowledge.regras)) return;
    if ((knowledge.perguntas || []).some(item => item.tema === 'support' &&
        item.termos.some(term => contains(text, term)))) return;
    if (active) {
      const recovery = /^(?:ja respondi|eu ja respondi|acabei de responder|ja disse|eu ja disse)$/.test(text);
      const lastReply = recovery && state.messages.slice(0, -1).reverse().find(item => item.role === 'user');
      const reply = lastReply ? lastReply.content : input;
      const direction = technicalDirection(normalizeMessage(reply, knowledge), active, flow);
      const context = [...session.resumo, active.texto + ' → ' + reply].slice(-6);
      if (direction) return step(active[direction], context);
      if (session.passo === 'carga-percentagem') {
        const percent = normalize(reply).match(/\b(?:fica|continua|parou|nao passa) (?:nos? |na |em |a |de )?(\d{1,3})(?: por cento)?$/);
        if (percent && Number(percent[1]) <= 100) {
          return step(Number(percent[1]) === 0 ? 'carga-carregador' : 'carga-valor-estavel', context);
        }
      }
      if (route && route.inicio !== session.passo) return step(route.inicio, [...session.resumo, input].slice(-6));
      const newTopic = knowledge.temas.some(item =>
        !item.id.startsWith('support') && !knowledge.regras.temasGerais.includes(item.id) &&
        item.termos.some(term => contains(text, term)));
      if (newTopic && !route) {
        state.diagnostico = null;
        return;
      }
      if (matches(knowledge.regras.cumprimentos) || matches(knowledge.regras.agradecimentos)) return;
      const clarificationCount = (session.clarificationCount || 0) + 1;
      state.diagnostico = {...session, resumo:context, clarificationCount};
      if (clarificationCount > 1) {
        return {reply:'Posso encaminhar o que já descreveu para a equipa técnica pelo WhatsApp.',
          handoff:true, question:context.join('\n')};
      }
      return {reply:active.esclarecer || active.texto};
    }
    if (route) return step(route.inicio, [input]);
  }

  let pending = false;
  const reset = widget.querySelector('.rigra-assistant-reset');
  reset.addEventListener('click', () => {
    state.messages = [];
    state.topic = null;
    state.webFormat = null;
    state.mailAccounts = null;
    state.diagnostico = null;
    field.value = '';
    send.disabled = true;
    log.replaceChildren();
    add('assistant', 'Olá! Como posso ajudar?', undefined, undefined, false);
    saveState();
    field.focus();
  });
  function add(role, content, href, question, remember = true) {
    if (remember) {
      state.messages.push({role, content, href, question});
      if (state.messages.length > 20) state.messages.shift();
      saveState();
    }
    const line = document.createElement('p');
    line.dataset.role = role;
    line.textContent = content;
    if (typeof href === 'string' && /^#|^\/(?!\/)|^[a-z][a-z0-9-]*(?:[./#]|$)/i.test(href)) {
      const url = new URL(href, location.origin + '/');
      if (url.origin === location.origin) {
        const link = document.createElement('a');
        link.href = url.href;
        link.textContent = 'Ver detalhes';
        line.append(document.createElement('br'), link);
      }
    }
    if (typeof question === 'string' && question) {
      const link = document.createElement('a');
      link.href = 'https://wa.me/258870777666?text=' + encodeURIComponent('Olá, RIGRA! ' + question);
      link.target = '_blank';
      link.rel = 'noopener';
      link.dataset.whatsappService = 'Contacto geral';
      link.dataset.contactPoint = 'assistente';
      link.textContent = 'Falar no WhatsApp ↗';
      line.append(document.createElement('br'), link);
    }
    log.append(line);
    if (log.children.length > 21) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  for (const {role, content, href, question} of state.messages) add(role, content, href, question, false);
  setOpen(state.open, false);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const content = field.value.trim();
    if (!content || pending) return;
    pending = true;
    reset.disabled = true;
    add('user', content);
    field.value = '';
    send.disabled = true;
    field.focus();

    const typing = document.createElement('p');
    typing.className = 'rigra-chat-typing';
    typing.textContent = 'A escrever…';
    log.append(typing);
    log.scrollTop = log.scrollHeight;
    const delay = new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520));
    let answer;
    try {
      const [knowledge] = await Promise.all([loadKnowledge(), delay]);
      const previous = knowledge.temas.find(topic => topic.id === state.topic);
      answer = technicalAnswer(content, knowledge) || findAnswer(content, previous, knowledge);
      if (answer.mailAccounts) state.mailAccounts = answer.mailAccounts;
      if (answer.topic) {
        if (state.topic !== answer.topic.id || answer.webFormat !== undefined) {
          state.webFormat = answer.webFormat || null;
        }
        state.topic = answer.topic.id;
      }
    } catch {
      await delay;
      answer = {handoff:true, reply:'Não consegui consultar as respostas agora. Pode repetir a pergunta ou falar connosco pelo WhatsApp.'};
    } finally {
      typing.remove();
      pending = false;
      reset.disabled = false;
      send.disabled = !field.value.trim();
    }
    add('assistant', answer.reply, answer.link, answer.handoff ? (answer.question || content) : undefined);
  });
})();

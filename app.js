/*
  Portfólio de Nycolas Vieira
  JavaScript puro, sem biblioteca e sem etapa de build.

  Partes deste arquivo:
    1. Utilidades
    2. Idioma
    3. Demonstração da Uni.A.I.: semana e assistente
    4. Abas da Uni.A.I.
    5. Protótipo do GameVault
    6. Modo claro e escuro
    7. E-mail
    8. Formulário de contato
    9. Início

  Outros arquivos:
    traducao.js   textos em inglês
    nuvem.js      nuvem de pontos da abertura
*/
(() => {
'use strict';

/* ---------- 1. Utilidades ---------- */

const EMAIL = 'nycolas.vieira1405@gmail.com';
const root = document.documentElement;
const $ = id => document.getElementById(id);

// Guarda uma escolha no navegador. Em navegação privada pode não haver onde guardar: aí só não lembra.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* segue sem lembrar */ } }
};

/* ---------- 2. Idioma ---------- */

let lang = 'pt';
const isEn = () => lang === 'en';
const say = (pt, en) => isEn() ? en : pt;          // textos montados pelo código
const t = pt => (isEn() && EN[pt]) || pt;          // textos que estão no dicionário

// Anota cada texto fixo da página que tem tradução, para trocar sem recarregar.
const fixedTexts = [], fixedLabels = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode, key = node.data.trim().replace(/\s+/g, ' ');
  if (!Object.hasOwn(EN, key)) continue;
  // O espaço em volta separa o texto de um link ou negrito vizinho, então é preservado.
  fixedTexts.push({ node, key, before: node.data.match(/^\s*/)[0], after: node.data.match(/\s*$/)[0] });
}
for (const name of ['aria-label', 'alt', 'title']) {
  document.querySelectorAll(`[${name}]`).forEach(el => {
    const key = el.getAttribute(name);
    if (Object.hasOwn(EN, key)) fixedLabels.push({ el, name, key });
  });
}

const setLang = next => {
  lang = next;
  root.lang = isEn() ? 'en' : 'pt-BR';             // nuvem.js acompanha esta mudança
  fixedTexts.forEach(f => { f.node.data = f.before + t(f.key) + f.after; });
  fixedLabels.forEach(f => f.el.setAttribute(f.name, t(f.key)));
  $('pt').setAttribute('aria-pressed', !isEn());
  $('en').setAttribute('aria-pressed', isEn());
  document.querySelectorAll('.cvmsg, #msgstatus').forEach(message => { message.textContent = ''; });
  renderWeek();
  renderChat();
};
for (const option of ['pt', 'en']) {
  $(option).addEventListener('click', () => { setLang(option); store.set('lang', option); });
}

/* ---------- 3. Demonstração da Uni.A.I. ---------- */

// As regras são as do aplicativo: lib/features/workload e lib/features/ai_chat/domain/local_assistant.dart.
// As atividades são exemplos.
const DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const WEEK_LIMIT = 3;                              // acima disto, a semana está sobrecarregada
const DAY_MAX = 5;
const TASKS = [
  ['Lista de exercícios', 'Exercise list'], ['Trabalho em grupo', 'Group assignment'], ['Prova', 'Exam'],
  ['Relatório', 'Report'], ['Leitura', 'Reading']
];
const QUESTIONS = [
  ['O que vence esta semana?', 'What is due this week?'],
  ['Monte meu plano de hoje', 'Build my plan for today'],
  ['Estou sobrecarregado?', 'Am I overloaded?']
];
let week = [1, 0, 2, 0, 1, 0, 0];                  // quantas atividades há em cada dia
let question = 0;

const total = () => week.reduce((sum, count) => sum + count, 0);
const overloaded = () => total() > WEEK_LIMIT;
const tasksOf = day => Array.from({ length: week[day] }, (_, i) => say(...TASKS[(day + i) % TASKS.length]));

const countPt = n => `${n} ${n === 1 ? 'atividade' : 'atividades'}`;
const countEn = n => `${n} ${n === 1 ? 'activity' : 'activities'}`;

const renderWeek = () => {
  $('week').classList.toggle('over', overloaded());
  DAYS.forEach((day, i) => {
    const button = $('day' + i);
    button.innerHTML = '<i></i>'.repeat(week[i]) + `<span>${t(day)}</span>`;
    button.setAttribute('aria-label', say(
      `${day}, ${countPt(week[i])}. Adicionar mais uma`,
      `${t(day)}, ${countEn(week[i])}. Add one more`));
  });
  $('msg').textContent = say(
    `${countPt(total())}. ${overloaded() ? 'Semana sobrecarregada, hora de redistribuir.' : 'Semana dentro do limite.'}`,
    `${countEn(total())}. ${overloaded() ? 'Overloaded week, time to spread things out.' : 'This week is within the limit.'}`);
};

const answers = [
  // O que vence esta semana?
  () => {
    if (!total()) return say(
      'Você não tem atividades cadastradas nesta semana. Aproveite para planejar seus estudos!',
      'You have no activities this week. A good time to plan your studies!');
    const lines = DAYS.flatMap((day, i) => week[i] ? [`${t(day)}: ${tasksOf(i).join(', ')}`] : []);
    return say('Esta semana você tem:\n', 'This week you have:\n') + lines.join('\n');
  },
  // Monte meu plano de hoje
  () => {
    const today = (new Date().getDay() + 6) % 7;   // a semana começa na segunda
    const tasks = tasksOf(today);
    if (!tasks.length) return say(
      'Você não tem atividades marcadas para hoje. Sugestão: 25 minutos de revisão, uma pausa de 5 minutos e depois 25 minutos de exercícios.',
      'Nothing is set for today. Suggestion: 25 minutes of review, a 5-minute break, then 25 minutes of exercises.');
    return say('Plano sugerido para hoje:\n', 'Suggested plan for today:\n') + tasks.join('\n')
      + say('\nReserve pausas curtas entre as atividades.', '\nLeave short breaks in between.');
  },
  // Estou sobrecarregado?
  () => overloaded()
    ? say('Esta semana tem mais de três atividades. Reorganize por prazo e prioridade, incluindo pequenas pausas.',
      'This week has more than three activities. Reorganize by deadline and priority, with short breaks.')
    : say('Esta semana não passa de três atividades. Continue reservando tempo para descanso.',
      'This week has no more than three activities. Keep some time to rest.')
];
const renderChat = () => {
  const bubble = (className, content) => {
    const p = document.createElement('p');
    p.className = className;
    p.textContent = content;
    return p;
  };
  $('chat').replaceChildren(bubble('me', say(...QUESTIONS[question])), bubble('ai', answers[question]()));
  QUESTIONS.forEach((pair, i) => {
    $('ask' + i).textContent = say(...pair);
    $('ask' + i).setAttribute('aria-pressed', i === question);
  });
};

const makeButtons = (parent, prefix, count, onClick) => {
  parent.replaceChildren(...Array.from({ length: count }, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = prefix + i;
    button.addEventListener('click', () => onClick(i));
    return button;
  }));
};
const changeWeek = next => { week = next; renderWeek(); renderChat(); };
makeButtons($('asks'), 'ask', QUESTIONS.length, i => { question = i; renderChat(); });
makeButtons($('week'), 'day', DAYS.length, i => changeWeek(week.map((count, day) => day === i ? Math.min(count + 1, DAY_MAX) : count)));
$('clear').addEventListener('click', () => changeWeek(week.map(() => 0)));

/* ---------- 4. Abas da Uni.A.I. ---------- */

// Sem JavaScript, todas as partes ficam visíveis. Com ele, uma por vez.
const tabs = [...document.querySelectorAll('[role=tab]')];
const openTab = tab => tabs.forEach(other => {
  const active = other === tab;
  other.setAttribute('aria-selected', active);
  other.tabIndex = active ? 0 : -1;
  $(other.getAttribute('aria-controls')).classList.toggle('on', active);
});
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    openTab(next);
    next.focus();
  });
});
root.classList.add('js');
openTab(tabs[0]);

/* ---------- 5. Protótipo do GameVault ---------- */

// Abre o protótipo em uma janela por cima da página. Ele só é carregado na primeira vez que alguém abre.
const prototype = $('prototype');
document.querySelectorAll('.prototype').forEach(button => button.addEventListener('click', () => {
  const frame = prototype.querySelector('iframe');
  if (!frame.src) frame.src = frame.dataset.src;
  prototype.showModal();
}));
prototype.querySelector('button').addEventListener('click', () => prototype.close());
prototype.addEventListener('click', event => { if (event.target === prototype) prototype.close(); });   // clique fora
// Com o foco dentro do protótipo, a tecla Esc chega nele. Ele avisa, e a janela fecha.
addEventListener('message', event => {
  if (event.data === 'fechar' && event.source === prototype.querySelector('iframe').contentWindow) prototype.close();
});

/* ---------- 6. Modo claro e escuro ---------- */

// O tema inicial é escolhido no <head>, antes de a página aparecer. O botão troca e lembra a escolha.
const showMode = () => {
  const dark = root.dataset.mode === 'dark';
  $('mode').setAttribute('aria-pressed', dark);
  document.querySelector('meta[name=theme-color]').content = dark ? '#121212' : '#ffffff';
};
$('mode').addEventListener('click', () => {
  root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
  store.set('tema', root.dataset.mode);
  showMode();
});
showMode();

/* ---------- 7. E-mail ---------- */

// O botão abre o programa de e-mail. Como nem todo mundo tem um, também copia o endereço e avisa.
$('email').addEventListener('click', async () => {
  const status = document.querySelector('#contato .cvmsg');
  try {
    await navigator.clipboard.writeText(EMAIL);
    status.textContent = say('E-mail copiado: ', 'Email copied: ') + EMAIL;
  } catch {
    status.textContent = say('Meu e-mail: ', 'My email: ') + EMAIL;
  }
});

/* ---------- 8. Formulário de contato ---------- */

// Confere os dados e abre o e-mail da pessoa com a mensagem já escrita.
const form = $('formcontato');
const status = (pt, en) => { $('msgstatus').textContent = say(pt, en); };

const problemsOf = ({ nome, email, mensagem }) => ({
  nome: nome.length < 2 && ['Escreva seu nome.', 'Enter your name.'],
  email: !(form.elements.email.validity.valid && /@.+\..+/.test(email))
    && ['Confira seu e-mail. Exemplo: ana@empresa.com', 'Check your email. Example: ana@company.com'],
  mensagem: mensagem.length < 10
    && ['Escreva uma mensagem com pelo menos 10 letras.', 'Write a message with at least 10 characters.']
});
const openEmail = ({ nome, email, mensagem }) => {
  const link = document.createElement('a');
  const subject = encodeURIComponent('Portfólio: mensagem de ' + nome);
  link.href = `mailto:${EMAIL}?subject=${subject}&body=${encodeURIComponent(`${mensagem}\n\n${nome}\n${email}`)}`;
  link.click();
};

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, value.trim()]));
  const problems = problemsOf(data);
  Object.keys(problems).forEach(name => form.elements[name].setAttribute('aria-invalid', !!problems[name]));
  const wrong = Object.keys(problems).find(name => problems[name]);
  if (wrong) {
    status(...problems[wrong]);
    form.elements[wrong].focus();
    return;
  }

  openEmail(data);
  status('Seu e-mail vai abrir com a mensagem pronta: é só enviar. Se não abrir, use o botão "Enviar e-mail".',
    'Your email app will open with the message ready: just send it. If it does not open, use the "Send email" button.');
});

/* ---------- 9. Início ---------- */

setLang(store.get('lang') === 'en' ? 'en' : 'pt');
})();

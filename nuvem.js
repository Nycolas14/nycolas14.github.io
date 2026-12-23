/*
  Nuvem de pontos da abertura.

  Como funciona:
    1. Cada cena (um desenho ou uma palavra) é pintada em um canvas escondido.
    2. Os pixels pintados viram pontos, e cada ponto ganha uma profundidade.
    3. A animação leva cada ponto da cena atual até o lugar dele na próxima.

  Este arquivo não depende do app.js: acompanha o idioma e o tema pelos atributos do <html>.
*/
(() => {
'use strict';

const root = document.documentElement;
const $ = id => document.getElementById(id);
const cloud = $('cloud');
const isEn = () => root.lang === 'en';

const SIZE = 400;                                  // lado do canvas escondido
const POINTS = matchMedia('(max-width: 700px)').matches ? 5000 : 7000;
const GONE = .5;                                   // segundos em que os pontos ficam espalhados entre duas linguagens

/* ---------- Desenhos ---------- */

const line = (g, points) => {
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
};
// Escreve uma palavra no maior tamanho que cabe na largura.
const write = (g, word, y, largest) => {
  const font = size => { g.font = `800 ${size}px Archivo, system-ui, sans-serif`; };
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  font(100);
  font(Math.min(largest, 100 * 376 / g.measureText(word).width));
  g.fillText(word, SIZE / 2, y);
};
const drawCode = g => {
  g.lineWidth = 34;
  line(g, [[118, 116], [34, 200], [118, 284]]);
  line(g, [[282, 116], [366, 200], [282, 284]]);
  line(g, [[232, 84], [168, 316]]);
};
const drawDatabase = g => {
  g.lineWidth = 16;
  g.beginPath(); g.ellipse(200, 62, 84, 28, 0, 0, 7); g.stroke();
  line(g, [[116, 62], [116, 206]]);
  line(g, [[284, 62], [284, 206]]);
  [110, 158, 206].forEach(y => { g.beginPath(); g.ellipse(200, y, 84, 28, 0, 0, Math.PI); g.stroke(); });
  write(g, 'SQL', 310, 118);
};
const drawController = g => {
  g.beginPath();
  g.moveTo(112, 108);
  g.bezierCurveTo(150, 100, 160, 122, 200, 122);
  g.bezierCurveTo(240, 122, 250, 100, 288, 108);
  g.bezierCurveTo(350, 118, 392, 250, 376, 292);
  g.bezierCurveTo(360, 330, 316, 302, 280, 246);
  g.bezierCurveTo(262, 226, 138, 226, 120, 246);
  g.bezierCurveTo(84, 302, 40, 330, 24, 292);
  g.bezierCurveTo(8, 250, 50, 118, 112, 108);
  g.fill();
  g.globalCompositeOperation = 'destination-out';  // os botões são furos no controle
  g.lineWidth = 17;
  line(g, [[116, 146], [116, 202]]);
  line(g, [[88, 174], [144, 174]]);
  [[286, 148], [286, 200], [260, 174], [312, 174]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); });
};
const logo = new Image();
logo.src = UNIAI_LOGO;

/* ---------- Cenas ---------- */

// deep: espessura do desenho. fine: linhas finas, que pedem mais precisão. dust: os pontos se espalham antes da próxima.
const language = { group: 0, seconds: 2.8, dust: true };
const word = name => ({ ...language, deep: 16, fine: true, calm: true, draw: g => write(g, name, SIZE / 2, 190) });
const SCENES = [
  { ...language, deep: 34, draw: drawCode },
  word('Python'), word('Java'), word('JavaScript'),
  { ...language, deep: 9, fine: true, calm: true, draw: drawDatabase },
  { group: 1, seconds: 6, deep: 40, draw: drawController },
  { group: 2, seconds: 6, deep: 7, fine: true, draw: g => { if (logo.complete) g.drawImage(logo, 0, 0, SIZE, SIZE); } }
];
const GROUPS = [
  { pt: 'Linguagens', en: 'Languages' },
  { pt: 'GameVault', en: 'GameVault', href: '#gamevault', caption: ['Sistema web em Java e MySQL', 'Web system in Java and MySQL'] },
  { pt: 'Uni.A.I.', en: 'Uni.A.I.', href: '#uniai', caption: ['Aplicativo de organização dos estudos', 'Study planning app'] }
];
const firstOf = group => SCENES.findIndex(s => s.group === group);

/* ---------- Do desenho aos pontos ---------- */

// Sorteio com semente fixa: a nuvem sai igual em toda visita.
let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const toPoints = ({ draw, deep, fine }) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.lineCap = g.lineJoin = 'round';
  draw(g);
  const data = g.getImageData(0, 0, SIZE, SIZE).data;
  const painted = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && data[(y * SIZE + x) * 4 + 3] > 128;

  const inside = [], edge = [], step = fine ? 1 : 2;
  for (let y = 0; y < SIZE; y += step) for (let x = 0; x < SIZE; x += step) {
    if (!painted(x, y)) continue;
    const surrounded = painted(x - 3, y) && painted(x + 3, y) && painted(x, y - 3) && painted(x, y + 3);
    (surrounded ? inside : edge).push([x, y]);
  }
  if (!edge.length) edge.push([SIZE / 2, SIZE / 2]);

  // Parte dos pontos marca o contorno em toda a espessura. O resto cobre a frente e o fundo.
  const unit = v => (v + random() * step - SIZE / 2) / (SIZE / 2);
  return Array.from({ length: POINTS }, (_, i) => {
    const onEdge = !inside.length || (fine ? i % 3 !== 0 : i % 2 === 0);
    const list = onEdge ? edge : inside;
    const [x, y] = list[Math.floor(random() * list.length)];
    const depth = onEdge ? random() * 2 - 1 : random() < .5 ? -1 : 1;
    return [unit(x), unit(y), depth * deep / (SIZE / 2)];
  });
};
// Cada cena só é calculada quando aparece pela primeira vez.
const ready = new Map();
const pointsOf = scene => {
  if (!ready.has(scene)) ready.set(scene, toPoints(SCENES[scene]));
  return ready.get(scene);
};
const dust = Array.from({ length: POINTS }, () => [(random() * 2 - 1) * 1.25, (random() * 2 - 1) * .95, (random() * 2 - 1) * .6]);

/* ---------- Estado ---------- */

const context = cloud.getContext('2d');
const points = pointsOf(0).map(([x, y, z]) => ({
  x: x * 1.6 + random() - .5, y: y * 1.6 + random() - .5, z: z + (random() - .5) * 2,
  pushX: 0, pushY: 0, speed: 3 + random() * 4
}));
const levels = Array.from({ length: 6 }, () => []);   // pontos separados por distância: os de perto são maiores e mais fortes

let scene = 0, wanted = null;                      // cena atual e cena pedida por um clique
let auto = true;                                   // passa sozinho de um grupo para o outro, até alguém mexer
let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible = true;
let time = 0, since = 0, last = 0;                 // relógio da animação, início da cena e último quadro
let glow = 1, sway = .62;                          // brilho e quanto a nuvem gira
let width = 0, height = 0, ink = '#000';
let dragX = 0, dragY = 0, grabbed = null, pointer = null;

/* ---------- Quadro ---------- */

const draw = delta => {
  const { dust: scatters, seconds, calm } = SCENES[scene];
  const leaving = scatters && !still && time - since > seconds - GONE;
  const target = leaving ? dust : pointsOf(scene);
  const toward = rate => 1 - Math.exp(-delta * rate);
  glow += ((leaving ? .12 : 1) - glow) * toward(7);
  sway += ((calm ? .24 : .62) - sway) * toward(4);   // palavras giram menos, para continuarem legíveis

  const spinY = Math.sin(time * .55) * sway + dragX, spinX = Math.sin(time * .38) * .16 + dragY;
  const cosY = Math.cos(spinY), sinY = Math.sin(spinY), cosX = Math.cos(spinX), sinX = Math.sin(spinX);
  const scale = Math.min(width, height) * .48;
  levels.forEach(level => { level.length = 0; });

  points.forEach((p, i) => {
    const [goalX, goalY, goalZ] = target[i], ease = toward(p.speed);
    p.x += (goalX - p.x) * ease;
    p.y += (goalY - p.y) * ease;
    p.z += (goalZ - p.z) * ease;

    // gira e projeta na tela
    const x = p.x * cosY + p.z * sinY, depth = p.z * cosY - p.x * sinY;
    const y = p.y * cosX - depth * sinX, z = depth * cosX + p.y * sinX;
    const near = scale / (1 + z * .28);
    let screenX = width / 2 + x * near, screenY = height / 2 + y * near;

    // o ponteiro afasta os pontos, que depois voltam para o lugar
    let goX = 0, goY = 0;
    if (pointer && !grabbed) {
      const dx = screenX - pointer.x, dy = screenY - pointer.y, distance = Math.hypot(dx, dy) || 1;
      if (distance < 70) {
        const force = (70 - distance) * .75 / distance;
        goX = dx * force;
        goY = dy * force;
      }
    }
    p.pushX += (goX - p.pushX) * Math.min(1, delta * 9);
    p.pushY += (goY - p.pushY) * Math.min(1, delta * 9);
    screenX += p.pushX;
    screenY += p.pushY;
    levels[Math.max(0, Math.min(5, Math.floor((.75 - z) * 4)))].push(screenX, screenY);
  });

  context.clearRect(0, 0, width, height);
  context.fillStyle = ink;
  levels.forEach((level, k) => {
    const size = 1.1 + k * .24;
    context.globalAlpha = (.2 + k * .16) * glow;
    for (let i = 0; i < level.length; i += 2) context.fillRect(level[i], level[i + 1], size, size);
  });
};
const settle = () => draw(10);                     // vai direto para a forma final, sem animar

/* ---------- Troca de cena ---------- */

const show = next => {
  scene = next;
  wanted = null;
  since = time;
  renderText();
  if (still) settle();
};
// Sozinha, a nuvem passa por todas as cenas. Depois de um clique, fica no grupo escolhido.
const following = () => {
  const next = (scene + 1) % SCENES.length;
  return auto || SCENES[next].group === SCENES[scene].group ? next : firstOf(SCENES[scene].group);
};
const advance = () => {
  auto = false;
  const next = (scene + 1) % SCENES.length;
  if (still || SCENES[next].group !== SCENES[scene].group) return show(next);
  wanted = next;                                   // entre linguagens, os pontos se espalham antes
  since = Math.min(since, time - (SCENES[scene].seconds - GONE));
};
const frame = now => {
  const delta = Math.min(.05, (now - last) / 1000);
  last = now;
  if (visible && !still) {
    time += delta;
    if (time - since > SCENES[scene].seconds) show(wanted ?? following());
    draw(delta);
  }
  requestAnimationFrame(frame);
};

/* ---------- Botões e textos ---------- */

const buttons = GROUPS.map((_, group) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'shape' + group;
  button.addEventListener('click', () => { auto = false; show(firstOf(group)); });
  return button;
});
$('shapes').replaceChildren(...buttons);

const renderText = () => {
  const en = isEn(), current = SCENES[scene].group, { href, caption } = GROUPS[current];
  const nameOf = group => en ? group.en : group.pt;
  buttons.forEach((button, i) => {
    button.textContent = nameOf(GROUPS[i]);
    button.setAttribute('aria-pressed', i === current);
  });
  cloud.setAttribute('aria-label', (en ? 'Point cloud: ' : 'Nuvem de pontos: ') + nameOf(GROUPS[current]));
  $('shapes').setAttribute('aria-label', en ? 'Shape' : 'Forma');
  $('still').setAttribute('aria-label', en ? 'Pause animation' : 'Pausar animação');
  // Nas linguagens, a própria nuvem mostra o nome. Nos projetos, há um link para a parte da página.
  const link = document.createElement('a');
  if (href) {
    link.href = href;
    link.textContent = caption[en ? 1 : 0];
  }
  $('cloudcap').replaceChildren(...(href ? [link] : []));
};
const showStill = () => $('still').setAttribute('aria-pressed', still);
$('still').addEventListener('click', () => { still = !still; showStill(); if (still) settle(); });

/* ---------- Ponteiro: afastar, arrastar para girar e tocar para avançar ---------- */

cloud.addEventListener('pointerdown', event => {
  grabbed = { x: event.clientX, y: event.clientY, dragX, dragY };
  cloud.setPointerCapture(event.pointerId);
});
cloud.addEventListener('pointermove', event => {
  const box = cloud.getBoundingClientRect();
  pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  if (!grabbed) return;
  dragX = grabbed.dragX + (event.clientX - grabbed.x) * .008;
  dragY = Math.max(-1, Math.min(1, grabbed.dragY - (event.clientY - grabbed.y) * .006));
  if (still) settle();
});
cloud.addEventListener('pointerup', event => {
  const moved = grabbed && Math.hypot(event.clientX - grabbed.x, event.clientY - grabbed.y);
  grabbed = null;
  if (moved !== null && moved < 6) advance();
});
cloud.addEventListener('pointercancel', () => { grabbed = null; });
cloud.addEventListener('pointerleave', () => { pointer = null; });

/* ---------- Início ---------- */

new ResizeObserver(() => {
  const ratio = Math.min(2, devicePixelRatio || 1);
  width = cloud.clientWidth;
  height = cloud.clientHeight;
  cloud.width = width * ratio;
  cloud.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (still) settle();
}).observe(cloud);
new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; }).observe(cloud);
new MutationObserver(() => {
  ink = getComputedStyle(cloud).color;
  renderText();
  if (still) settle();
}).observe(root, { attributes: true, attributeFilter: ['lang', 'data-mode'] });

// Palavras e logo dependem de arquivos que chegam depois: o que foi calculado antes deles é refeito.
const redo = () => { ready.clear(); if (still) settle(); };
document.fonts.load('800 100px Archivo').then(redo, () => {});
logo.decode().then(redo, () => {});

ink = getComputedStyle(cloud).color;
renderText();
showStill();
requestAnimationFrame(frame);
})();

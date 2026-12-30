import { decode, webGL, webGPU } from './studio.js';

const painting = document.querySelector('.painting');
let canvas = painting.querySelector('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const frame = new Float32Array(20);
let visible = true;
let artist, last, request;

function draw(ms) {
  if (last) frame[3] += Math.min(ms - last, 120) / 5000;
  last = ms;
  artist.draw(frame);
  canvas.dataset.renderer = artist.name;
  if (!reduced.matches) request = requestAnimationFrame(draw);
}

function sync() {
  cancelAnimationFrame(request);
  last = 0;
  if (artist && visible && !document.hidden) request = requestAnimationFrame(draw);
}

function resize() {
  const {width, height} = painting.getBoundingClientRect();
  if (!width || !height || !artist) return;
  const density = Math.min(devicePixelRatio, 4096/Math.max(width,height), Math.sqrt(8294400/(width*height)));
  canvas.width = Math.round(width*density);
  canvas.height = Math.round(height*density);

  // Look through a window in the extended field, keeping one scale on both
  // axes. Reveal sky on tall screens, more of the trailing edge on wide ones.
  const screenHeight = painting.parentElement.getBoundingClientRect().height;
  const aspect = width/screenHeight;
  const h = Math.min(1850, 2730/aspect, 1177*Math.max(1,(1568/1177/aspect)**.43));
  const w = aspect*h;
  const left = w<1568 ? (1568-w)*.275 : (1568-w)*.4;
  frame.set([left,1177-h,w,h*height/screenHeight],4);
  frame.set([canvas.width,canvas.height,0,1],16);
  painting.parentElement.style.setProperty('--comet-x', `${Math.max(.08,(336-left)/w)*100}%`);
  artist.resize(frame);
  sync();
}

async function start(marks, attempt = 0) {
  const target = canvas;
  function recover(error) {
    if (target !== canvas) return;
    console.warn('Indigo renderer:',error);
    cancelAnimationFrame(request);
    artist?.close?.();
    canvas = target.cloneNode(false);
    delete canvas.dataset.renderer;
    target.replaceWith(canvas);
    artist = null;
    if (attempt < 1) start(marks,attempt+1);
  }
  try {
    const adapter = !attempt && await navigator.gpu?.requestAdapter();
    const renderer = adapter ? await webGPU(target,adapter,marks,recover) : webGL(target,marks,recover);
    if (target !== canvas) return renderer.close?.();
    artist = renderer;
    resize();
  } catch (error) { recover(error); }
}

document.addEventListener('visibilitychange', sync);
reduced.addEventListener('change', sync);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(painting);
new ResizeObserver(resize).observe(painting);
fetch(canvas.dataset.strokes).then(response => {
  if (!response.ok) throw new Error(`Brush data: ${response.status}`);
  return response.arrayBuffer();
}).then(decode).then(start).catch(console.error);

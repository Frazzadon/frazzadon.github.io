import studio from "./studio.js";
import oil from "./oil.wgsl?raw";
import wake from "./wake.wgsl?raw";

const painting = document.querySelector(".painting");
const image = painting.querySelector("img");
let canvas = painting.querySelector("canvas");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const frame = new Float32Array(20);
frame.set([canvas.width, canvas.height, 0, 1], 16);
let visible = true;
let artist, last, request;

function draw(ms) {
  // Preserve Indigo's original one-fifth-speed clock and native resolution.
  if (last) frame[3] += Math.min(ms - last, 120) / 5000;
  last = ms;
  artist.draw(frame);
  canvas.dataset.renderer = artist.name;
  request = requestAnimationFrame(draw);
}

function sync() {
  cancelAnimationFrame(request);
  last = 0;
  const playing = visible && !reduced.matches && !document.hidden;
  painting.classList.toggle("playing", playing);
  if (artist && playing) request = requestAnimationFrame(draw);
}

// A device loss or unsupported backend must leave the original painting visible.
async function start(attempt = 0) {
  const target = canvas;
  function recover() {
    if (canvas !== target) return;
    cancelAnimationFrame(request);
    canvas = target.cloneNode(false);
    delete canvas.dataset.renderer;
    target.replaceWith(canvas);
    artist?.close();
    artist = null;
    if (attempt < 2) start(attempt + 1);
    else painting.classList.add("fallback");
  }
  try {
    await image.decode();
    const next = await studio(
      target,
      { plate: image, shaders: oil + "\n" + wake },
      attempt === 0,
      recover,
    );
    if (canvas !== target) return next.close();
    artist = next;
    artist.resize(canvas.width, canvas.height);
    sync();
  } catch {
    recover();
  }
}

document.addEventListener("visibilitychange", sync);
reduced.addEventListener("change", sync);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(painting);

sync();
start();

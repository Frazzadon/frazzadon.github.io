// With npm run dev running, open /about/ and run this in the browser console:
// (await import('/tools/swatches.js')).swatches()
// Save both linked WebPs in public/. No shader runtime needed on reading pages.
import { webGL } from '../src/indigo/studio.js';

function render(width, height, marks) {
  const canvas = Object.assign(document.createElement('canvas'), {width, height});
  const artist = webGL(canvas, new Float32Array(marks.flat()), console.error);
  const frame = new Float32Array(20);
  frame.set([0, 0, width, height], 4);
  frame.set([width, height, 0, 1], 16);
  artist.resize(frame);
  artist.draw(frame);
  const copy = Object.assign(document.createElement('canvas'), {width, height});
  const ctx = copy.getContext('2d');
  ctx.drawImage(canvas, 0, 0);
  return ctx;
}

export function swatches() {
  let seed = 17;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Crossed charcoal knife marks, with two passages of cobalt at the margins.
  const ground = [];
  for (let i=0; i<240; i++) {
    const v = .11 + rand()*.12;
    ground.push([rand()*1600, rand()*1000, 140+rand()*230, 100+rand()*90,
      rand()*3, v, v-.01, v+.04]);
  }
  for (let i=0; i<130; i++) {
    const right = i%2;
    const x = rand()*560;
    const y = rand()*530 - x*.66;
    const v = rand()*.22;
    ground.push([right?1600-x:x, right?1000-y:y, 80+rand()*330, 6+rand()*58,
      -.6+rand()*.32, .15+v, .18+v, .46+v]);
  }
  const field = render(1600,1000,ground);
  const stroke = render(768,144,[
    [380,74,318,35,-.031,.86,.8,.68], [415,74,299,19,-.017,.82,.78,.7],
    [328,53,267,9,-.04,.75,.7,.62], [397,106,284,4,-.023,.8,.76,.63]
  ]);
  // Lift the paint off the ground so CSS can load the brush with any colour.
  const image = stroke.getImageData(0,0,768,144);
  for (let i=0; i<image.data.length; i+=4) {
    image.data[i+3] = (image.data[i]-92)*2.45;
  }
  stroke.putImageData(image,0,0);
  for (const [name,ctx] of [['ground',field],['stroke',stroke]]) {
    const link = document.createElement('a');
    link.download = `indigo-${name}.webp`;
    link.href = ctx.canvas.toDataURL('image/webp',.85);
    link.textContent = `Save ${name} `;
    document.body.prepend(link);
  }
}

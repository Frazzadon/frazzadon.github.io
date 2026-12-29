// ---- stroke
// Local coordinates are measured in half-lengths and half-widths. Every
// loaded brush follows its own bowed path with an uneven, split tip.
fn stroke(st:vec2f,extent:vec2f,seed:f32,rgb:vec3f)->vec4f {
  // Broad, blunt knife deposits: a flat face, an uneven skirt and a little
  // displaced paint at the lifted edge. No comb running through the grey.
  if (extent.y > .46*extent.x && rgb.b-rgb.r < .068) {
    let q:vec2f = st*extent+vec2f(seed);
    let pool:f32 = noise(st*2.3+vec2f(seed))-.5;
    let scrape:f32 = noise(q*.095)-.5;
    let d:vec2f = abs(st+vec2f(.19*st.y,.06*st.x));
    let edge:f32 = max(d.x,d.y)+.24*min(d.x,d.y)+.34*pool+.13*scrape;
    let tooth:f32 = noise(q*.51)-.5;
    let mask:f32 = 1.-smoothstep(.81,.97,edge+.08*tooth);
    let rim:f32 = 1.-smoothstep(.0,.055,abs(edge-.84));
    let tone:f32 = .052*pool+.034*scrape+.032*rim+.029*tooth;
    return vec4f(rgb+vec3f(tone),mask*(.64+.24*pool));
  }
  let x:f32 = st.x;
  let bow:f32 = sin(17.31*seed)*.12;
  let y:f32 = st.y+bow*(x*x-.28)+.042*sin(x*5.+seed);
  let hair:f32 = y*extent.y;
  let rake:f32 = noise(vec2f(3.*x+seed,hair*.42));
  let comb:f32 = noise(vec2f(x*.63+seed,hair*1.55+seed));
  let ridges:f32 = .66*comb+.34*rake-.5;
  let drag:f32 = .12*sin(y*5.+seed)+.44*ridges;
  let taper:f32 = abs(y)+.12*x*x+.11*x*sin(seed);
  let end:f32 = abs(x)+.17*y*y+drag;
  let edge:f32 = max(taper-.22*ridges,end);
  let lip:f32 = 1.-smoothstep(.0,.09,abs(edge-.78));
  let coverage:f32 = 1.-smoothstep(.85,1.03,edge);
  let load:f32 = clamp(.87+.64*ridges+.09*sin(seed*19.),.21,.98);
  let dry:f32 = noise(vec2f(st.x*extent.x*.38+seed,hair*1.37));
  let tone:f32 = (.17*ridges+.03*lip+.029*sin(2.4*hair+seed)+.12*(dry-.5))*(.46+rgb.g);
  // A lightly loaded ivory brush skips over the weave in broken bands.
  let ivory:f32 = smoothstep(.32,.7,rgb.g)*(1.-smoothstep(.02,.11,rgb.b-rgb.r));
  let contact:f32 = smoothstep(.24,.49,dry+.61*ridges-.15*edge);
  return vec4f(rgb+vec3f(tone),coverage*load*mix(1.,contact,ivory*.89));
}

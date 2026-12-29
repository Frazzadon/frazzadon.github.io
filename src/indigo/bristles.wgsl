// ---- stroke
// Local coordinates are measured in half-lengths and half-widths. Every
// loaded brush follows its own bowed path with an uneven, split tip.
fn stroke(st:vec2f,extent:vec2f,seed:f32,rgb:vec3f)->vec4f {
  // Heavy acrylic: the brush flattens a load of paint, then lifts, leaving
  // a broken bead. Measure the bevel in painting units even on wide marks.
  if (extent.y > .46*extent.x && rgb.b-rgb.r < .068) {
    let sweep:f32 = st.y+.12*sin(seed)*st.x*st.x+.055*st.x*st.y;
    let q:vec2f = vec2f(st.x,sweep)*extent+vec2f(seed);
    let drag:f32 = noise(q*vec2f(.012,.17))-.5;
    let groove:vec2f = q*vec2f(.036,.59)+vec2f(0.,drag*.72);
    let hair:f32 = noise(groove)-noise(groove+vec2f(0.,.81));
    let fleck:f32 = noise(q*.48)-.5;
    let rough:f32 = noise(q*.096)-.5;
    let bend:f32 = noise(st*2.1+vec2f(seed))-.5;
    let end:f32 = abs(st.x+.3*sweep*sin(seed*3.))+.29*sweep*sweep+.08*drag+.024*hair;
    let side:f32 = abs(sweep)*1.12+.19*st.x*st.x+.036*drag;
    let edge:f32 = min((1.06-end+.24*bend)*extent.x,(.96-side+.17*bend)*extent.y)+4.6*rough+1.8*fleck;
    let mask:f32 = smoothstep(-1.8,1.2,edge);
    let bead:f32 = (.72+.62*rough+.44*drag)*(.52+.48*abs(st.x));
    let lip:f32 = bell((edge-1.7)/1.38)-.58*bell((edge+.45)/1.25);
    // Press into the previous coat at one end, lift cleanly at the other.
    let lift:f32 = smoothstep(-.92,.32,st.x+.42*bend+.18*drag);
    let tone:f32 = .025*drag+.045*hair+.018*fleck+.015*rough+.098*bead*lip*lift;
    return vec4f(rgb+vec3f(tone),mask*(.28+.65*lift+.07*drag));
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

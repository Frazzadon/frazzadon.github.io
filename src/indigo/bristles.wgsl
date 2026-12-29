// ---- stroke
// Local coordinates are measured in half-lengths and half-widths. Every
// loaded brush follows its own bowed path with an uneven, split tip.
fn stroke(st:vec2f,extent:vec2f,seed:f32,rgb:vec3f)->vec4f {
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
  return vec4f(rgb+vec3f(tone),coverage*load);
}

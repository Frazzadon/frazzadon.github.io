// ---- shared
fn tide(p:vec3f,seconds:f32)->f32 {
  return .041*sin(p.z*1.68+p.x*.52+seconds*1.08)+.036*cos(.78*p.z-.38*p.x+seconds*.75);
}
fn bell(x:f32)->f32 {return exp(-x*x);}
// ---- common
// Tube colours are specified in display space; mixes below model paint, not radiance.
fn hash(q:vec2f)->f32 {
  var p:vec3f = fract(q.xyx * vec3f(.1031,.1030,.0973));
  p = p + vec3f(dot(p,p.yzx+vec3f(33.33)));
  return fract((p.x+p.y)*p.z);
}
fn noise(q:vec2f)->f32 {
  let i:vec2f = floor(q);
  let f:vec2f = fract(q);
  let s:vec2f = f*f*(vec2f(3.)-2.*f);
  return mix(mix(hash(i),hash(i+vec2f(1.,0.)),s.x),
             mix(hash(i+vec2f(0.,1.)),hash(i+vec2f(1.)),s.x),s.y);
}
fn sat(k:f32)->f32 {return clamp(k,0.,1.);}
fn sq(x:f32)->f32 {return x*x;}
fn brush(q:vec2f)->vec4f {return paint(q/vec2f(17.,23.))-vec4f(.5);}
fn grit(p:vec2f)->f32 {return hash(fract(p*.018371)*59.);}
fn swash(q:vec2f)->vec2f {
  return vec2f(noise(q+vec2f(1.71,2.37)),noise(q.yx-vec2f(2.2)))-vec2f(.5);
}
// ---- atlas
// Press, load, comb and lift a flat brush. Layers of bowed strokes cross
// the four edges of this seamless paint field. It is made once on the GPU.
fn atlas(uv:vec2f)->vec4f {
  let cells:vec2f = vec2f(17.,23.);
  let q:vec2f = uv*cells;
  var pigment:vec4f = vec4f(.5,.5,.31,.5);
  for (var j:i32 = -1; j<=1; j++) {
    for (var i:i32 = -1; i<=1; i++) {
      let tile:vec2f = floor(q)+vec2f(f32(i),f32(j));
      let key:vec2f = tile-cells*floor(tile/cells);
      let a:f32 = hash(key+vec2f(7.));
      let b:f32 = hash(key+vec2f(1.));
      let c:f32 = hash(key+vec2f(3.));
      let d:f32 = hash(key+vec2f(12.));
      let p:vec2f = q-tile-vec2f(.5)-(vec2f(a,b)-vec2f(.5))*.7;
      let x:f32 = p.x/(.58+.61*c);
      let t:f32 = (p.y+(.51-d)*.92*x+(b-.5)*1.12*(x*x-.32)+.066*sin(x*4.+a*27.))/(.34+.32*d);
      let y:f32 = t*(1.+.28*x*(a-.4));
      let trace:f32 = y+.041*sin(x*6.+d*13.+y*4.)+.021*cos(13.*x+c*23.);
      let r:f32 = sin(12.*trace+a*311.)*.49+sin(trace*29.-a*11.)*.37+sin(trace*56.+c*8.)*.32;
      let tip:f32 = abs(x)-.135*r+.26*sq(y);
      let body:f32 = max(tip,abs(y)+.35*x*x-.067*r);
      let skim:f32 = .48+.5*sin(6.*x+18.*c+3.*y);
      let amount:f32 = (1.-smoothstep(.83,1.,body))*(.93+.23*a+.26*r-.27*skim);
      let ridge:f32 = .47*bell((body-.816)*11.)+.28*bell((body-.56)*24.);
      let load:f32 = .48+.24*b+.19*r+ridge-.21*skim-.08*x*x;
      let stria:f32 = .45+.31*r+.15*sin(6.*trace+.84*x)+.09*cos(45.*trace)+.31*ridge;
      pigment = mix(pigment,vec4f(a+.11*skim-.05,b,load,stria),sat(amount*1.3));
    }
  }
  return pigment;
}
// ---- varnish
fn varnish(uv:vec2f)->vec4f {
  let px:vec2f = vec2f(1.)/frame.size.xy;
  let v:vec2f = uv*frame.size.xy;
  let grain:f32 = grit(v)-.5;
  let pull:vec4f = brush(v*vec2f(.039,.081)+vec2f(.5,.31)*noise(.048*v));
  let ink:vec4f = mirror(uv);
  let jump:vec2f = vec2f(.92*pull.x+.51*pull.a,.72*pull.y+.58*pull.b)+vec2f(grain*.33);
  let spread:f32 = .32;
  let q:vec2f = uv+px*jump*(2.24*spread);
  let mainColor:vec4f = mirror(q);
  let high:vec4f = mirror(q+px*vec2f(-.65,-.87));
  let low:vec4f = mirror(q+px*vec2f(.65,.87));
  let comb:vec4f = mirror(q+px*vec2f(8.,-2.)*(pull.y+.42));
  let weight:f32 = .32+.55*abs(pull.g);
  var col:vec3f = mix(mainColor.rgb,ink.rgb,.64);
  let grey:f32 = (1.-smoothstep(.015,.105,ink.b-ink.r))*(1.-smoothstep(.31,.74,ink.g));
  col += (ink.rgb-(high.rgb+low.rgb)*.5)*(.35-.32*grey);
  col = mix(col,comb.rgb,weight*(.27*spread));
  let lip:f32 = dot(low-high,vec4f(.115,.116,.105,.32));
  // A stationary, slightly uneven linen weave under the moving pigment.
  let cloth:vec2f = (frame.right.xy+uv*frame.right.zw)*min(1.,frame.size.x/frame.right.z);
  let yarn:f32 = noise(cloth*.035);
  let warp:f32 = sin(2.63*cloth.x+.07*cloth.y+3.*yarn+.54*grain);
  let weft:f32 = sin(2.46*cloth.y-.14*cloth.x+2.*yarn+.78*grain);
  let thread:f32 = .046*warp*weft+.019*weft;
  // Warm stone grey in the photographed acrylic. Lift the middle values
  // while letting the blue scumbles and the dry ivory show through.
  let stone:f32 = (1.-smoothstep(.008,.073,ink.b-ink.g))*smoothstep(.055,.17,ink.g)*(1.-smoothstep(.42,.76,ink.g));
  let value:f32 = .245+.85*col.g;
  let taupe:vec3f = vec3f(value)+vec3f(.032,0.,-.036)+.24*(col-vec3f(col.g));
  col = mix(col,taupe,stone);
  // Small deposits catch light on the upper edge of the canvas tooth.
  let lump:vec2f = cloth*.31+vec2f(yarn);
  let flecks:f32 = smoothstep(.69,.96,noise(lump))-smoothstep(.69,.96,noise(lump-vec2f(.22,.42)));
  let relief:f32 = 1.-.35*grey;
  col += vec3f(.045*grain+thread*(1.-.54*grey)+relief*(lip+.028*pull.a+.029*pull.b)+.074*stone*flecks);
  col += vec3f(.019,.002,-.018)*pull.x*relief;
  return vec4f(col,1.);
}

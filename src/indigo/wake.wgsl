// ---- current
// Two shears unwrap the bent bristles. In this space the separate streams
// are rays; across the plate the left ones first climb, then hook right,
// while the low ones rake almost horizontally across the ivory.
fn opened(p:vec2f)->vec2f {
  let h:f32 = (1.067-p.y)*(1177./1568.);
  let x:f32 = p.x-.172+.095*h-.57*h*h;
  return vec2f(x,h+.043*x-.235*x*x);
}
fn laid(r:f32,a:f32)->vec2f {
  let x:f32 = r*sin(a);
  let h:f32 = r*cos(a)-.043*x+.235*x*x;
  let sheet:vec2f = vec2f(.172+x-.095*h+.57*h*h,1.067-h*(1568./1177.));
  return (sheet*vec2f(1568.,1177.)-frame.right.xy)/frame.right.zw;
}
// Ease each normal component before it runs out of canvas. An oblique
// stroke can still sweep along the cut, with no stretched edge texels.
fn insidePlate(p:vec2f,q:vec2f)->vec2f {
  let bound:vec2f = min(p,vec2f(1.)-p);
  let d:vec2f = (q-p)/bound;
  return p+(q-p)/sqrt(vec2f(1.)+d*d);
}
fn wet(c:vec3f)->f32 {
  return smoothstep(.003,.064,c.b-.77*c.r-.23*c.g);
}
// Left-hand ivory swatch: a solid upright pass, then a nearly spent
// cobalt spoolie swept across it. Work in the original painting's pixels.
fn overprint(pos:vec2f,base:vec3f,under:vec3f,canvas:vec3f)->vec3f {
  let area:f32 = smoothstep(-22.,48.,pos.x)*(1.-smoothstep(335.,459.,pos.x))*smoothstep(165.,300.,pos.y)*(1.-smoothstep(970.,1100.,pos.y));
  let stain:f32 = smoothstep(.01,.135,under.b-under.r);
  let pale:f32 = smoothstep(.49,.68,under.g+.33*stain)*(1.-smoothstep(.12,.29,under.b-under.r));
  if(area<=0. || under.g<.32) {return base;}
  let grit:f32 = noise(pos*.84)-.5;
  let rake:f32 = noise(vec2f((pos.x-.12*pos.y+6.*sin(pos.y*.019))*.48,pos.y*.032))-.5;
  let tooth:f32 = noise(pos*vec2f(.14,.61))-.5;
  // Muted ivory picks up a cool cast around traces of cobalt.
  let tint:f32 = smoothstep(-.085,.055,under.b-under.r);
  let cream:vec3f = mix(vec3f(.79,.74,.66),vec3f(.68,.67,.69),tint)
                    +vec3f(.11*grit+.076*rake+.064*tooth);
  let ivory:vec3f = mix(base,cream,.65+.15*stain);

  // Fan out from the rim, letting the individual teeth run dry at
  // different distances. The previous coat shows between deposits.
  let h:f32 = (740.-pos.y)/440.;
  let lane:f32 = pos.x-285.-156.*h*h;
  let bent:f32 = lane+4.*noise(pos*.026)+1.8*sin(pos.y*.058);
  let tuft:f32 = noise(vec2f(bent*.049,pos.y*.013));
  let hair:f32 = noise(vec2f(bent*.47,pos.y*.051));
  let load:f32 = smoothstep(-195.,18.,lane+80.*(tuft-.5)+32.*grit);
  let press:f32 = .39*load+.19*stain+.36*hair+.12*grit+.08*tooth;
  let blue:f32 = smoothstep(.45,.74,press);
  let pigment:vec3f = mix(vec3f(.33,.41,.69),vec3f(.16,.22,.51),hair);
  // At the charcoal boundary use individual bristle contacts rather than
  // the averaged undercoat to decide where the ivory ends.
  let edge:f32 = (1.-stain)*smoothstep(.32,.46,under.g)*(1.-smoothstep(.57,.69,under.g));
  let contact:f32 = smoothstep(.50,.555,mix(under.g,canvas.g,.78)+.12*rake+.055*grit);
  let border:vec3f = mix(canvas,cream,contact);
  let painted:vec3f = mix(base,mix(ivory,pigment,blue*.78),pale);
  return mix(base,mix(painted,border,edge),area);
}
fn current(uv:vec2f)->vec4f {
  let t:f32 = frame.eye.w;
  // Identical full-plate coordinates at every window size. Only the wet
  // pigment is advected below. No crop, zoom or viewport-dependent warp.
  let p:vec2f = uv;
  let fan:vec2f = opened((frame.right.xy+p*frame.right.zw)/vec2f(1568.,1177.));
  let r:f32 = length(fan);
  let a:f32 = atan2(fan.x,fan.y);
  let body:f32 = smoothstep(-.52,-.084,a)*(1.-smoothstep(1.34,1.66,a));
  let near:f32 = smoothstep(.042,.38,r);
  let load:f32 = wet(wash(p,6.).rgb);
  let reach:f32 = body*(1.-smoothstep(.75,1.05,r));

  // Travel time, not distance. The paint unfurls from the compact head,
  // accelerating as the wake opens. The two shear layers slip past one
  // another, the smaller eddies riding a broad, slower pressure front.
  let age:f32 = 4.9*log(1.+1.85*r);
  let slip:f32 = age-t;
  let lee:f32 = age-.72*t;
  let roll:vec2f = swash(vec2f(.67*lee,3.7*a+.55*sin(1.79*lee)));
  let cut:vec2f = swash(vec2f(.99*slip+.86*roll.y,8.2*a+.87*roll.x));
  let surge:f32 = sin(2.56*lee+1.22*sin(4.7*a+.53*t)+1.93*roll.x);
  let hook:f32 = .052*roll.y+.022*cut.x+.013*surge;
  let push:f32 = .027*sin(7.24*a-.84*t+1.84*roll.y)
                 +.018*sin(14.6*a+1.05*lee)+.036*roll.x+.012*surge;
  let spread:f32 = reach*(.21+.79*near)*.68;
  let R:f32 = r+push*spread;
  let A:f32 = a+spread*(hook+.026*sin(5.12*a+.96*lee));
  let base:vec2f = insidePlate(p,laid(R,A));
  let dry:vec3f = mirror(base).rgb;
  let local:vec3f = wash(base,3.65).rgb;
  let ink:f32 = wet(local);

  // A pair of staggered pulls of the loaded colour. Each disappears at
  // zero weight before it is re-inked. No sample drifts back down the fan.
  let cycle:f32 = .88*t-.17*age+.54*a+.108*sin(9.*a)+.13*roll.x;
  let first:f32 = fract(cycle)-.5;
  let second:f32 = fract(cycle+.5)-.5;
  let stepLength:f32 = (.076+.123*r)*(.22+.78*near);
  let bend:f32 = .018*roll.x+.011*cut.y;
  let left:vec2f = insidePlate(p,laid(R-first*stepLength,A+bend*first));
  let right:vec2f = insidePlate(p,laid(R-second*stepLength,A+bend*second));
  let swept:vec3f = mix(mirror(left).rgb,mirror(right).rgb,smoothstep(.06,.44,abs(first)));
  let blue:f32 = max(ink,wet(swept));
  let carry:f32 = body*(.41+.32*blue)*(.55+.45*near)*(.61+.39*load);
  var col:vec3f = mix(dry,swept,carry);

  // Across-stream coordinate is warped by the eddies; elongated prints
  // from the Cove atlas slide along it at three different velocities.
  let lane:f32 = a+hook+.023*sin(2.91*lee+3.4*a);
  let thick:vec4f = brush(vec2f(1.08*lee+.51*roll.y,9.3*lane+2.31));
  let rake:vec4f = brush(vec2f(1.73*slip+.63*cut.x,37.*lane+.96*cut.y));
  let comb:vec4f = brush(vec2f(3.37*(age-1.17*t),107.*lane+2.21*cut.x));
  // The fast layer skims over the denser, slower body. A thin cobalt
  // leading lip catches the light, followed by a violet furrow.
  let rip:vec4f = brush(vec2f(1.34*(age-1.35*t)-.32*rake.x,
                            64.*(lane-.029*roll.y)+.62*cut.y));
  let hot:f32 = smoothstep(.29,.76,rip.a+.73*rip.r+.29*comb.b+.57*cut.y);
  let cool:f32 = smoothstep(.24,.75,-rip.a-.38*comb.a+.42*thick.y-.51*roll.x);
  let pressure:f32 = .9*roll.x+.36*surge+.41*thick.x+.25*thick.a+.23*rake.y;
  let striation:f32 = .61*rake.a+.45*comb.a+.48*comb.b+.26*rake.x;
  let veil:f32 = body*wet(col)*(.25+.75*blue);
  // Keep the moving light within the range of the close-up colours.
  // The dark core takes less reflected light than the ultramarine rim.
  let pool:f32 = smoothstep(.085,.296,local.g);
  let shade:f32 = veil*(.63+.37*near)*(.42+.38*pool);
  col += shade*(vec3f(.119,.122,.164)*pressure+vec3f(.095,.091,.1)*striation);
  let slipBlue:f32 = smoothstep(.21,.74,rake.x+.48*thick.y+.46*comb.w+.67*cut.x);
  let pigment:vec3f = mix(vec3f(.151,.144,.285),vec3f(.277,.337,.60),pool);
  col = mix(col,pigment,shade*slipBlue*(.14+.19*near));
  col += shade*(vec3f(.032,.038,.069)*hot-vec3f(.057,.062,.075)*cool);
  col += shade*vec3f(.005,-.007,-.016)*(1.-pool);
  col += shade*vec3f(-.016,-.014,-.025)*(1.-near);
  let tip:f32 = smoothstep(.32,.68,r);
  let knife:f32 = smoothstep(.42,.83,.94*rake.b+.52*comb.a+.47*cut.y+.22*surge);
  col += vec3f(.057,.063,.091)*knife*shade*tip;
  // The spoolie covers the ground. Keep the dry texture between its tracks.
  let canvas:vec3f = mirror(p).rgb;
  let pulp:vec3f = wash(p,2.05).rgb;
  let indigo:f32 = smoothstep(.012,.065,canvas.b-max(canvas.r,canvas.g));
  let gritLine:f32 = clamp(dot(canvas-pulp,vec3f(.31,.47,.22)),-.091,.108);
  let oil:f32 = smoothstep(.02,.75,max(blue,max(wet(canvas),wet(pulp))));
  let ridge:f32 = sat((local.r-.24)*3.8);
  let fleck:f32 = (.47+.32*ridge)*gritLine*(1.-indigo);
  // Leave the broken, high-contrast edges anchored in the dry ground.
  let broken:f32 = smoothstep(.015,.10,abs(gritLine));
  col = mix(canvas,col+vec3f(fleck),oil*(.62-.44*broken));
  col += .28*(canvas-pulp)*(1.-indigo);
  // Adjacent teeth follow the same curved fan, varying slowly along the
  // stroke and breaking into finer strands as the brush opens out.
  let track:f32 = a+.006*sin(11.*r+4.*a)+.003*roll.x;
  let bundle:f32 = noise(vec2f(10.*r,95.*track))-.5;
  let strand:f32 = noise(vec2f(24.*r,384.*track+bundle))-.5;
  // Keep the spoolie grooves in shadow; only the outer tips catch light.
  let tracks:f32 = .047*bundle+.102*strand;
  let glint:f32 = min(tracks,0.)+max(tracks,0.)*(.18+.22*tip);
  col += vec3f(.82,.86,1.)*indigo*glint;
  // Preserve room for the darker side of the oil ridges in the varnish
  // pass. Lift only the very deepest channels rather than greying the ink.
  let dye:vec3f = max(col,vec3f(0.));
  col = sqrt(dye*dye+vec3f(.00052));
  // Darken the pigment itself, fading the adjustment into the cobalt rim.
  let core:f32 = smoothstep(.02,.075,pulp.b-max(pulp.r,pulp.g))*(1.-smoothstep(.16,.32,pulp.g));
  col *= mix(vec3f(1.),vec3f(.58,.56,.68),core);
  // The dry ivory passes stand more upright than the indigo fan. Group
  // neighbouring teeth along a bowed path and leave gaps as the load runs out.
  let ivory:f32 = smoothstep(.35,.59,pulp.g)*(1.-smoothstep(.0,.07,pulp.b-pulp.r));
  if (ivory>0.) {
    let pos:vec2f = frame.right.xy+p*frame.right.zw;
    let arc:f32 = pos.x+.19*pos.y+22.*sin(.006*pos.y+.003*pos.x)+13.*noise(pos*.009);
    let tuft:f32 = noise(vec2f(arc*.054,pos.y*.007))-.5;
    let tooth:f32 = noise(vec2f(arc*.41+tuft,pos.y*.017))-.5;
    let drag:f32 = noise(vec2f(arc*.72,pos.y*.083))-.5;
    let skip:f32 = smoothstep(.16,.55,drag-.46*tooth-gritLine);
    let dryPaint:vec3f = pulp+vec3f(.09*tuft+.17*tooth+.065*drag-.1*skip);
    col = mix(col,dryPaint,ivory*(.72-.37*skip));
    // Inside the stroke, model bristle relief in opaque ivory. Only the
    // broken perimeter above lets the charcoal ground show through.
    let interior:f32 = smoothstep(.57,.98,ivory+.88*gritLine);
    let pressure:f32 = noise(vec2f(arc*.034,pos.y*.027));
    let groove:f32 = smoothstep(.17,.34,-tooth+.29*drag+.32*(pressure-.5));
    let loaded:vec3f = mix(pulp,vec3f(.92,.86,.74),.32);
    let scuff:f32 = .22*gritLine+.039*drag+.036*tuft-.027*groove+.032*tooth;
    col = mix(col,loaded+vec3f(scuff),interior);
  }
  col = overprint(frame.right.xy+p*frame.right.zw,col,pulp,canvas);
  let relief:f32 = .49+shade*(.22*rake.b+.19*comb.w+.085*thick.a+.24*knife+.17*hot)+.49*gritLine;
  return vec4f(col,relief);
}

import oil from './oil.wgsl?raw';
import wake from './wake.wgsl?raw';
import bristles from './bristles.wgsl?raw';

const sections = (oil+'\n'+wake+'\n'+bristles).split(/^\/\/ ---- (\w+)\n/gm);
const shaders = {};
for (let i=1; i<sections.length; i+=2) shaders[sections[i]]=sections[i+1];
const fields = ['eye','right','up','front','size'];
const atlasSize = 1536;
const passes = ['atlas','coat','stroke','current','varnish'];
const brushPass = name => name==='coat'||name==='stroke';
// The wet layer holds pooled pigment, not the fine ridges of the final coat.
const coatSize = canvas => [canvas.width,canvas.height].map(v=>Math.ceil(v/6));

// Geometry is independent of both the screen resolution and animation clock.
// The same strokes can be rendered again at any scale or on a wider field.
export function decode(buffer) {
  if (!buffer.byteLength || buffer.byteLength%12) throw new Error('Invalid Indigo brush data');
  const bytes = new DataView(buffer);
  const marks = new Float32Array(buffer.byteLength/12*8);
  for(let i=0,j=0;i<buffer.byteLength;i+=12,j+=8){
    for (let c=0;c<4;c++) marks[j+c]=bytes.getInt16(i+c*2,true)/8;
    marks[j+4]=bytes.getUint8(i+8)*Math.PI/255;
    for (let c=0;c<3;c++) marks[j+5+c]=bytes.getUint8(i+9+c)/255;
  }
  // Continue the lower palette beneath the original strokes. Shift and
  // turn each new dab as it recedes, breaking up repeated silhouettes.
  const extension = [];
  for (let i=0; i<marks.length; i+=8) {
    const [x,y,length,radius,angle,r,g,b] = marks.subarray(i,i+8);
    const depth = 1177-y;
    if (depth<0 || depth>420) continue;
    const turn = Math.sin(x*.037+y*.061);
    extension.push(x+depth*(.24*turn-.27),1177+depth*1.3,
      length*1.25,radius*1.3,angle+.37*turn,r,g,b);
  }
  const field = new Float32Array(extension.length+marks.length);
  field.set(extension);
  field.set(marks,extension.length);
  return field;
}

const brushPosition = `
  let along:vec2f = vec2f(cos(dye.x),sin(dye.x));
  let across:vec2f = vec2f(-along.y,along.x);
  let world:vec2f = mark.xy+along*(st.x*mark.z)+across*(st.y*mark.w);
  let uv:vec2f = (world-frame.right.xy)/frame.right.zw;
  let seed:f32 = fract(dot(mark.xy,vec2f(.3791,.7133)))*221.;
`;

function moduleSource(name){
  const shared = `
    struct Frame { ${fields.map(k=>`${k}:vec4f,`).join(' ')} }
    @group(0) @binding(0) var<uniform> frame:Frame;
    @group(0) @binding(1) var pigments:texture_2d<f32>;
    @group(0) @binding(2) var linearRepeat:sampler;
    @group(0) @binding(3) var source:texture_2d<f32>;
    @group(0) @binding(4) var linearClamp:sampler;
    fn paint(uv:vec2f)->vec4f {return textureSample(pigments,linearRepeat,uv);}
    fn mirror(uv:vec2f)->vec4f {return textureSample(source,linearClamp,uv);}
    fn wash(uv:vec2f,level:f32)->vec4f {return textureSampleLevel(source,linearClamp,uv,level);}
    ${shaders.shared+shaders.common+(shaders[name]||'')}`;
  if (brushPass(name)) return shared+`
    struct Dab {
      @builtin(position) clip:vec4f, @location(0) local:vec2f,
      @location(1) shape:vec3f, @location(2) tint:vec3f,
      @location(3) path:vec4f,
    }
    @vertex fn vs(@builtin(vertex_index) i:u32, @location(0) mark:vec4f, @location(1) dye:vec4f)->Dab {
      let st=vec2f(f32(i&1u),f32(i>>1u))*2.6-vec2f(1.3);
      ${brushPosition}
      return Dab(vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),st,vec3f(mark.zw,seed),dye.yzw,vec4f(uv,along));
    }
    @fragment fn fs(d:Dab)->@location(0) vec4f {return ${name}(d.local,d.shape.xy,d.shape.z,d.tint,d.path);}`;
  return shared+`
    struct Surface { @builtin(position) clip:vec4f, @location(0) uv:vec2f, }
    @vertex fn vs(@builtin(vertex_index) i:u32)->Surface {
      let uv=vec2f(f32(i&1u),f32(i>>1u))*2.;
      return Surface(vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),uv);
    }
    @fragment fn fs(s:Surface)->@location(0) vec4f {return ${name==='down'?'mirror':name}(s.uv);}`;
}

export async function webGPU(canvas,adapter,marks,onLost){
  const device=await adapter.requestDevice();
  device.lost.then(info=>{if(info.reason!=='destroyed')onLost(info.message)});
  device.addEventListener('uncapturederror',ev=>onLost(ev.error));
  try {
    const ctx=canvas.getContext('webgpu');
    const format=navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({device,format,alphaMode:'opaque'});
    const uniform=device.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
    const vertices=device.createBuffer({size:marks.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
    device.queue.writeBuffer(vertices,0,marks);
    const layout=device.createBindGroupLayout({entries:[
      {binding:0,visibility:GPUShaderStage.FRAGMENT|GPUShaderStage.VERTEX,buffer:{}},
      ...[1,2,3,4].map(binding=>({binding,visibility:GPUShaderStage.FRAGMENT,[binding%2?'texture':'sampler']:{}}))
    ]});
    const pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[layout]});
    const pipelines={};
    await Promise.all([...passes,'down'].map(async name=>{
      const module=device.createShaderModule({label:name,code:moduleSource(name)});
      const stroke=brushPass(name);
      const blend=stroke?{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{}}:undefined;
      pipelines[name]=await device.createRenderPipelineAsync({
        label:name,layout:pipelineLayout,primitive:{topology:stroke?'triangle-strip':'triangle-list'},
        vertex:{module,entryPoint:'vs',buffers:stroke?[{arrayStride:32,stepMode:'instance',attributes:[
          {shaderLocation:0,format:'float32x4',offset:0},{shaderLocation:1,format:'float32x4',offset:16}
        ]}]:[]},
        fragment:{module,entryPoint:'fs',targets:[{format:name==='varnish'?format:'rgba8unorm',blend}]}
      });
    }));
    const texture=(w,h,mipLevelCount=1)=>device.createTexture({size:[w,h],mipLevelCount,format:'rgba8unorm',
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});
    const blank=texture(1,1).createView();
    const linear={magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'};
    const tile=device.createSampler({...linear,addressModeU:'repeat',addressModeV:'repeat'});
    const clamp=device.createSampler(linear);
    function group(pigments=blank,source=blank){
      return device.createBindGroup({layout,entries:[{buffer:uniform},pigments,tile,source,clamp].map((resource,binding)=>({binding,resource}))});
    }
    function layer(cmd,view,name,bindings){
      const pass=cmd.beginRenderPass({colorAttachments:[{view,clearValue:[.258,.24,.24,1],loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(pipelines[name]);
      pass.setBindGroup(0,bindings);
      if(brushPass(name)){
        pass.setVertexBuffer(0,vertices);
        pass.draw(4,marks.length/8);
      }else pass.draw(3);
      pass.end();
    }
    function bake(sheet,name,previous){
      const cmd=device.createCommandEncoder();
      for(let i=0;i<sheet.mipLevelCount;i++){
        const view=sheet.createView({baseMipLevel:i,mipLevelCount:1});
        layer(cmd,view,i?'down':name,group(blank,previous));
        previous=view;
      }
      device.queue.submit([cmd.finish()]);
      return sheet.createView();
    }
    const atlas=bake(texture(atlasSize,atlasSize,11),'atlas');
    let ground,wet,main,underpaint,finish;
    return {name:'webgpu',close:()=>device.destroy(),
      resize(frame){
        device.queue.writeBuffer(uniform,0,frame);
        ground?.destroy();wet?.destroy();
        ground=texture(canvas.width,canvas.height,7);
        wet=texture(canvas.width,canvas.height);
        main=wet.createView();
        const coat=texture(...coatSize(canvas));
        underpaint=group(atlas,bake(ground,'stroke',bake(coat,'coat')));
        coat.destroy();
        finish=group(atlas,main);
      },
      draw(frame){
        device.queue.writeBuffer(uniform,0,frame);
        const cmd=device.createCommandEncoder();
        layer(cmd,main,'current',underpaint);
        layer(cmd,ctx.getCurrentTexture().createView(),'varnish',finish);
        device.queue.submit([cmd.finish()]);
      }
    };
  } catch(err){ device.destroy(); throw err; }
}

// Indigo's shader functions use the common arithmetic subset of WGSL and GLSL.
const glsl = src => src
  .replace(/fn (\w+)\((.*?)\)\s*->\s*(\w+)/g,(_,name,params,type)=>
    `${type} ${name}(${params.replace(/(\w+):(\w+)/g,'$2 $1')})`)
  .replace(/(?:let|var) (\w+):(\w+)/g,'$2 $1')
  .replace(/\bvec([234])f\b/g,'vec$1').replace(/\bf32\b/g,'float').replace(/\bi32\b/g,'int')
  .replace(/\batan2\b/g,'atan');

export function webGL(canvas, marks, onLost) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
  if(!gl) throw new Error('WebGL 2 unavailable');
  canvas.addEventListener('webglcontextlost',onLost,{once:true});
  const header=`#version 300 es
    precision highp float;
    struct Frame {${fields.map(k=>`vec4 ${k};`).join(' ')}};
    uniform Frame frame;
  `;
  function program(name){
    const p=gl.createProgram();
    function attach(type,src){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,header+src);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(name+': '+gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);
      gl.deleteShader(sh);
    }
    const stroke=brushPass(name);
    const vary=stroke?'out vec2 local; out vec3 shape; out vec3 tint; out vec4 path;':'out vec2 uv;';
    attach(gl.VERTEX_SHADER,vary+(stroke?`
      layout(location=0) in vec4 mark;
      layout(location=1) in vec4 dye;
      void main(){
        vec2 st=vec2(gl_VertexID&1,gl_VertexID>>1)*2.6-1.3;
        ${glsl(brushPosition)}
        gl_Position=vec4(uv*2.-1.,0.,1.);
        local=st; shape=vec3(mark.zw,seed); tint=dye.yzw; path=vec4(uv,along);
      }`:`
      void main(){
        uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;
        gl_Position=vec4((uv*2.-1.)*vec2(1.,${name==='varnish'?'-':''}1.),0.,1.);
      }`));
    attach(gl.FRAGMENT_SHADER,vary.replaceAll('out ','in ')+`
      out vec4 color;
      uniform highp sampler2D pigmentMap, source;
      vec4 paint(vec2 q){return texture(pigmentMap,q);}
      vec4 mirror(vec2 q){return texture(source,q);}
      vec4 wash(vec2 q,float level){return textureLod(source,q,level);}
      ${glsl(shaders.shared+shaders.common+shaders[name])}
      void main(){color=${name}${stroke?'(local,shape.xy,shape.z,tint,path)':'(uv)'};}`);
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    gl.uniform1i(gl.getUniformLocation(p,'source'),1);
    const locations=fields.map(k=>gl.getUniformLocation(p,'frame.'+k));
    return data=>{
      gl.useProgram(p);
      locations.forEach((loc,i)=>{if(loc)gl.uniform4fv(loc,data,i*4,4)});
    };
  }
  const use=Object.fromEntries(passes.map(n=>[n,program(n)]));
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,marks,gl.STATIC_DRAW);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
    gl.vertexAttribDivisor(i,1);
  }
  const tex=gl.TEXTURE_2D;
  const bind=t=>gl.bindTexture(tex,t);
  function layer(w,h,levels,repeat=false){
    const texture=gl.createTexture(),fb=gl.createFramebuffer();
    bind(texture);
    gl.texStorage2D(tex,levels,gl.RGBA8,w,h);
    gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,levels>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(tex,param,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,texture,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('Indigo layer allocation failed');
    return {texture,fb,free(){gl.deleteTexture(texture);gl.deleteFramebuffer(fb)}};
  }
  layer(atlasSize,atlasSize,11,true);
  gl.viewport(0,0,atlasSize,atlasSize);
  use.atlas();
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.generateMipmap(tex);
  gl.activeTexture(gl.TEXTURE1);
  let ground,wet;
  return {name:'webgl2',
    resize(frame){
      ground?.free(); wet?.free();
      const {width:w,height:h}=canvas;
      const size=coatSize(canvas);
      const coat=layer(...size,1);
      gl.viewport(0,0,...size);
      gl.clearColor(.258,.24,.24,1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      use.coat(frame);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,marks.length/8);
      ground=layer(w,h,7);
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      bind(coat.texture);
      use.stroke(frame);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,marks.length/8);
      bind(ground.texture);
      coat.free();
      gl.disable(gl.BLEND);
      gl.generateMipmap(tex);
      wet=layer(w,h,1);
    },
    draw(frame){
      gl.bindFramebuffer(gl.FRAMEBUFFER,wet.fb);
      bind(ground.texture);
      use.current(frame);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      bind(wet.texture);
      use.varnish(frame);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}

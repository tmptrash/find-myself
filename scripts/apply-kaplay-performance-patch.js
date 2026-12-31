import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

//
// Kaplay performance patches (see .claude/rules/performance.md). Plain string replacements
// instead of patch-package so Linux CI and Netlify caches do not break on
// minified one-line diffs. Each patch carries its own markers (any one of
// them means it is in), so a file that already has the older patches still
// receives the newer ones, and running the script again over a patched file
// (npm install over a cached node_modules, e.g. on Netlify) changes nothing.
// A patch whose text a later patch rewrites also lists that patch's marker.
//
const KAPLAY_DIST = join('node_modules', 'kaplay', 'dist')
const DIST_FILES = ['kaplay.mjs', 'kaplay.cjs']
//
// flush(): bufferData (orphans the previous buffer) instead of bufferSubData
// at offset 0, which stalls the macOS WebGL→Metal path once per batch.
//
const FLUSH_OLD =
  'this.ctx.pushArrayBuffer(this.glVBuf),n.bufferSubData(n.ARRAY_BUFFER,0,new Float32Array(this.vqueue)),this.ctx.pushElementArrayBuffer(this.glIBuf),n.bufferSubData(n.ELEMENT_ARRAY_BUFFER,0,new Uint16Array(this.iqueue)),'
const FLUSH_NEW =
  'this.ctx.pushArrayBuffer(this.glVBuf),this._vScratch&&this._vScratch.length>=this.vqueue.length||(this._vScratch=new Float32Array(this.vqueue.length)),this._vScratch.set(this.vqueue),n.bufferData(n.ARRAY_BUFFER,this._vScratch.subarray(0,this.vqueue.length),n.DYNAMIC_DRAW),this.ctx.pushElementArrayBuffer(this.glIBuf),this._iScratch&&this._iScratch.length>=this.iqueue.length||(this._iScratch=new Uint16Array(this.iqueue.length)),this._iScratch.set(this.iqueue),n.bufferData(n.ELEMENT_ARRAY_BUFFER,this._iScratch.subarray(0,this.iqueue.length),n.DYNAMIC_DRAW),'
//
// Uniform locations are looked up once per shader program, not per draw.
//
const UNIFORM_OLD = 'let o=e[n],s=r.getUniformLocation(this.glProgram,n);'
const UNIFORM_NEW =
  'let o=e[n],locs=this._locs||(this._locs={}),s=n in locs?locs[n]:(locs[n]=r.getUniformLocation(this.glProgram,n));'
//
// Direct-to-screen frames. Kaplay renders every frame into its own offscreen
// framebuffer and then blits it to the canvas. When that buffer is exactly
// the canvas size, at 0,0, with no post shader (native-resolution scenes),
// the blit is a 1:1 copy: one more full-screen pass plus a render-target
// switch, which on tile-based GPUs (Apple) costs a tile flush every frame.
// In that case the frame is drawn straight onto the canvas instead.
//
const FRAME_START_OLD =
  'function o(){e.gl.clear(e.gl.COLOR_BUFFER_BIT),e.frameBuffer.bind(),e.gl.clear(e.gl.COLOR_BUFFER_BIT),'
const FRAME_START_NEW =
  'function o(){e._direct=!e.postShader&&e.viewport.x===0&&e.viewport.y===0&&e.viewport.width===e.gl.drawingBufferWidth&&e.viewport.height===e.gl.drawingBufferHeight&&e.frameBuffer.width===e.gl.drawingBufferWidth&&e.frameBuffer.height===e.gl.drawingBufferHeight,e.gl.clear(e.gl.COLOR_BUFFER_BIT),e._direct?e.ggl.pushViewport({x:0,y:0,w:e.gl.drawingBufferWidth,h:e.gl.drawingBufferHeight}):(e.frameBuffer.bind(),e.gl.clear(e.gl.COLOR_BUFFER_BIT)),'
const FRAME_END_OLD =
  'function s(){xe(),e.lastDrawCalls=e.renderer.numDraws,e.frameBuffer.unbind(),'
const FRAME_END_NEW =
  'function s(){if(xe(),e.lastDrawCalls=e.renderer.numDraws,e._direct)return void e.ggl.popViewport();e.frameBuffer.unbind(),'
//
// drawPolygon(): the default fan indices were built (spread, map, flat over
// every vertex) on every call and thrown away whenever the caller passed its
// own indices — a large per-frame allocation for big batched polygons
// (utils/poly-batch.js). They are built only when no indices are given.
//
const POLY_FAN_OLD =
  'let o;t.triangulate?o=qr(t.pts).map(i=>i.map(a=>t.pts.indexOf(a))).flat():o=[...Array(e-2).keys()].map(s=>[0,s+1,s+2]).flat(),ze(n,t.indices??o,'
const POLY_FAN_NEW =
  'let o=t.indices;o||(t.triangulate?o=qr(t.pts).map(i=>i.map(a=>t.pts.indexOf(a))).flat():o=[...Array(e-2).keys()].map(s=>[0,s+1,s+2]).flat()),ze(n,o,'
//
// renderer.push(): the overflow check multiplied the incoming vertex data
// (already a flat array of floats) by the stride again, so any polygon of
// more than ~1000 vertices flushed the batch before it — an extra draw call
// and buffer upload per big polygon every frame.
//
const PUSH_LIMIT_OLD = 'this.vqueue.length+r.length*this.stride>this.maxVertices'
const PUSH_LIMIT_NEW = 'this.vqueue.length+r.length>this.maxVertices'
//
// drawPolygon() fast path for polygons with per-vertex colours and their own
// indices (every utils/poly-batch.js flush): the vertices go straight into
// the one interleaved array the renderer takes, instead of first into four
// per-attribute arrays (pos, uv, colour, opacity) that the raw draw then
// re-reads, and the transform matrix is applied inline instead of through
// a method call per vertex. Same output; one array and one pass per call
// instead of five.
//
const POLY_FAST_SE_OLD =
  't.fill!==!1){let r=t.color??F.WHITE,n={pos:'
const POLY_FAST_SE_NEW =
  't.fill!==!1&&t.colors&&t.indices&&!t.uv&&!t.opacities&&!t.triangulate)ze({fast:1,pts:t.pts,colors:t.colors,op:t.opacity??1},t.indices,t.fixed,void 0,t.shader,t.uniform??void 0,t.blend??0);else if(t.fill!==!1){let r=t.color??F.WHITE,n={pos:'
const POLY_FAST_ZE_OLD =
  'let u=l.gfx.transform,f=t.pos.length/2,p=new Array(f*8),g=0;for('
const POLY_FAST_ZE_NEW =
  'let u=l.gfx.transform,f=t.fast?t.pts.length:t.pos.length/2,p=new Array(f*8),g=0;if(t.fast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,O=t.op;for(let x=0;x<f;x++){let P=t.pts[x],K=t.colors[x],X=P.x,V=P.y;p[g++]=A*X+C*V+E,p[g++]=B*X+D*V+H,p[g++]=1,p[g++]=1,p[g++]=K.r/255,p[g++]=K.g/255,p[g++]=K.b/255,p[g++]=O}}else for('
//
// Zero-allocation sprite/quad/polygon vertex packing: reuses one Float32Array
// in ze() instead of allocating `new Array(f*8)` per draw, adds a direct quad
// path for drawUVQuad/drawSprite (skipping per-sprite Object.assign clones,
// Quad/Vec2 allocations and temporary attribute arrays), and extends the
// polygon fast path to per-vertex opacities.
//
const ZERO_ALLOC_SE_OLD =
  't.fill!==!1&&t.colors&&t.indices&&!t.uv&&!t.opacities&&!t.triangulate)ze({fast:1,pts:t.pts,colors:t.colors,op:t.opacity??1},'
const ZERO_ALLOC_SE_NEW =
  't.fill!==!1&&t.colors&&t.indices&&!t.uv&&!t.triangulate)ze({fast:1,pts:t.pts,colors:t.colors,ops:t.opacities,op:t.opacity??1},'
const ZERO_ALLOC_ZE_OLD =
  'let u=l.gfx.transform,f=t.fast?t.pts.length:t.pos.length/2,p=new Array(f*8),g=0;if(t.fast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,O=t.op;for(let x=0;x<f;x++){let P=t.pts[x],K=t.colors[x],X=P.x,V=P.y;p[g++]=A*X+C*V+E,p[g++]=B*X+D*V+H,p[g++]=1,p[g++]=1,p[g++]=K.r/255,p[g++]=K.g/255,p[g++]=K.b/255,p[g++]=O}}else for('
const ZERO_ALLOC_ZE_NEW =
  'let u=l.gfx.transform,f=t.qfast?4:t.fast?t.pts.length:t.pos.length/2,_zN=f*8,_zB=l.gfx._zeBuf&&l.gfx._zeBuf.length>=_zN?l.gfx._zeBuf:(l.gfx._zeBuf=new Float32Array(Math.max(_zN,8192))),p=_zB.subarray(0,_zN),g=0;if(t.qfast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,hw=t.hw,hh=t.hh,cr=t.cr,cg=t.cg,cb=t.cb,O=t.op;p[0]=-hw*A+hh*C+E,p[1]=-hw*B+hh*D+H,p[2]=t.u0,p[3]=t.v1,p[4]=cr,p[5]=cg,p[6]=cb,p[7]=O,p[8]=-hw*A-hh*C+E,p[9]=-hw*B-hh*D+H,p[10]=t.u0,p[11]=t.v0,p[12]=cr,p[13]=cg,p[14]=cb,p[15]=O,p[16]=hw*A-hh*C+E,p[17]=hw*B-hh*D+H,p[18]=t.u1,p[19]=t.v0,p[20]=cr,p[21]=cg,p[22]=cb,p[23]=O,p[24]=hw*A+hh*C+E,p[25]=hw*B+hh*D+H,p[26]=t.u1,p[27]=t.v1,p[28]=cr,p[29]=cg,p[30]=cb,p[31]=O}else if(t.fast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,O=t.op,Os=t.ops;for(let x=0;x<f;x++){let P=t.pts[x],K=t.colors[x],X=P.x,V=P.y;p[g++]=A*X+C*V+E,p[g++]=B*X+D*V+H,p[g++]=1,p[g++]=1,p[g++]=K.r/255,p[g++]=K.g/255,p[g++]=K.b/255,p[g++]=Os?Os[x]:O}}else for('
const ZERO_ALLOC_FE_OLD =
  'let e=t.width,r=t.height,n=ge(t.anchor||tt),o=n.x*e*-.5,s=n.y*r*-.5,i=t.quad||new Y(0,0,1,1),a=t.color||F.WHITE,c=t.opacity??1;re(),Ee(t.pos),We(t.angle),ht(t.scale),Xt(t.skew),$e(o,s),ze({pos:[-e/2,r/2,-e/2,-r/2,e/2,-r/2,e/2,r/2],uv:[t.flipX?i.x+i.w:i.x,t.flipY?i.y:i.y+i.h,t.flipX?i.x+i.w:i.x,t.flipY?i.y+i.h:i.y,t.flipX?i.x:i.x+i.w,t.flipY?i.y+i.h:i.y,t.flipX?i.x:i.x+i.w,t.flipY?i.y:i.y+i.h],color:[a.r,a.g,a.b,a.r,a.g,a.b,a.r,a.g,a.b,a.r,a.g,a.b],opacity:[c,c,c,c]},[0,1,3,1,2,3],t.fixed,t.tex,t.shader,t.uniform??void 0,t.blend??0),W()'
const ZERO_ALLOC_FE_NEW =
  'let e=t.width,r=t.height,n=ge(t.anchor||tt),o=n.x*e*-.5,s=n.y*r*-.5,i=t.quad||(l.gfx._unitQ||(l.gfx._unitQ=new Y(0,0,1,1))),a=t.color||F.WHITE,c=t.opacity??1,q=l.gfx._feQ||(l.gfx._feQ={qfast:1,hw:0,hh:0,u0:0,v0:0,u1:0,v1:0,cr:1,cg:1,cb:1,op:1}),qi=l.gfx._feI||(l.gfx._feI=new Uint16Array([0,1,3,1,2,3]));q.hw=e*.5,q.hh=r*.5,q.u0=t.flipX?i.x+i.w:i.x,q.u1=t.flipX?i.x:i.x+i.w,q.v0=t.flipY?i.y+i.h:i.y,q.v1=t.flipY?i.y:i.y+i.h,q.cr=a.r/255,q.cg=a.g/255,q.cb=a.b/255,q.op=c,re(),Ee(t.pos),We(t.angle),ht(t.scale),Xt(t.skew),$e(o,s),ze(q,qi,t.fixed,t.tex,t.shader,t.uniform??void 0,t.blend??0),W()'
const ZERO_ALLOC_IL_OLD =
  'let r=(c,m,u,f)=>{let p=b(1,1);return u&&f?(p.x=u/(c.width*m.w),p.y=f/(c.height*m.h)):u?(p.x=u/(c.width*m.w),p.y=p.x):f&&(p.y=f/(c.height*m.h),p.x=p.y),p},n=e.data.frames[t.frame??0];if(!n)throw new Error(`Frame not found: ${t.frame??0}`);let o=n.q.scale(t.quad??new Y(0,0,1,1)),s=r(n.tex,o,t.width,t.height),i=t.width??n.tex.width*o.w*s.x,a=t.height??n.tex.height*o.h*s.y;Ft(Object.assign({},t,{tex:n.tex,quad:o,width:i,height:a}))'
const ZERO_ALLOC_IL_NEW =
  'let n=e.data.frames[t.frame??0];if(!n)throw new Error(`Frame not found: ${t.frame??0}`);let fq=n.q,tq=t.quad,ox=tq?fq.x+fq.w*tq.x:fq.x,oy=tq?fq.y+fq.h*tq.y:fq.y,ow=tq?fq.w*tq.w:fq.w,oh=tq?fq.h*tq.h:fq.h,tw=n.tex.width*ow,th=n.tex.height*oh,uw=t.width,uh=t.height,sx=1,sy=1;uw&&uh?(sx=uw/tw,sy=uh/th):uw?(sx=uw/tw,sy=sx):uh&&(sy=uh/th,sx=sy);let i=uw??tw*sx,a=uh??th*sy;if(t.tiled){Ft(Object.assign({},t,{tex:n.tex,quad:new Y(ox,oy,ow,oh),width:i,height:a}));return}let qd=l.gfx._ilQ||(l.gfx._ilQ=new Y(0,0,1,1));qd.x=ox,qd.y=oy,qd.w=ow,qd.h=oh;let d=l.gfx._ilT||(l.gfx._ilT={});d.width=i,d.height=a,d.anchor=t.anchor,d.pos=t.pos,d.angle=t.angle,d.scale=t.scale??w.ONE,d.skew=t.skew,d.quad=qd,d.color=t.color,d.opacity=t.opacity,d.flipX=t.flipX,d.flipY=t.flipY,d.fixed=t.fixed,d.tex=n.tex,d.shader=t.shader,d.uniform=t.uniform,d.blend=t.blend,Fe(d)'
//
// Typed-array renderer queues: writes vertices and indices directly into
// persistent Float32Array / Uint16Array buffers instead of pushing element by
// element onto JS arrays and re-copying on every flush().
//
const TYPED_QUEUE_OLD =
  '(e!==this.curPrimitive||s!==this.curTex||o!==this.curShader||this.curUniform!=i&&!ln(this.curUniform,i)||a!==this.curBlend||u!==this.curFixed||this.vqueue.length+r.length>this.maxVertices||this.iqueue.length+n.length>this.maxIndices)&&(this.flush(c,m),this.setBlend(a));let f=this.vqueue.length/this.stride,p=r.length;for(let g=0;g<p;g++)this.vqueue.push(r[g]);p=n.length;for(let g=0;g<p;g++)this.iqueue.push(n[g]+f);this.curPrimitive=e,this.curShader=o,this.curTex=s,this.curUniform=i,this.curFixed=u}flush(e,r){if(!this.curPrimitive||!this.curShader||this.vqueue.length===0||this.iqueue.length===0)return;let n=this.ctx.gl;this.ctx.pushArrayBuffer(this.glVBuf),this._vScratch&&this._vScratch.length>=this.vqueue.length||(this._vScratch=new Float32Array(this.vqueue.length)),this._vScratch.set(this.vqueue),n.bufferData(n.ARRAY_BUFFER,this._vScratch.subarray(0,this.vqueue.length),n.DYNAMIC_DRAW),this.ctx.pushElementArrayBuffer(this.glIBuf),this._iScratch&&this._iScratch.length>=this.iqueue.length||(this._iScratch=new Uint16Array(this.iqueue.length)),this._iScratch.set(this.iqueue),n.bufferData(n.ELEMENT_ARRAY_BUFFER,this._iScratch.subarray(0,this.iqueue.length),n.DYNAMIC_DRAW),this.ctx.setVertexFormat(this.vertexFormat),this.curShader.bind(),this.curUniform&&this.curShader.send(this.curUniform),this.curShader.send({width:e,height:r,camera:this.curFixed?yr:Pt(),transform:yr}),this.curTex?.bind(),n.drawElements(this.curPrimitive,this.iqueue.length,n.UNSIGNED_SHORT,0),this.curTex?.unbind(),this.curShader.unbind(),this.ctx.popArrayBuffer(),this.ctx.popElementArrayBuffer(),this.vqueue.length=0,this.iqueue.length=0,this.numDraws++}'
const TYPED_QUEUE_NEW =
  'let _vl=this._vqLen||0,_il=this._iqLen||0;(e!==this.curPrimitive||s!==this.curTex||o!==this.curShader||this.curUniform!=i&&!ln(this.curUniform,i)||a!==this.curBlend||u!==this.curFixed||_vl+r.length>this.maxVertices||_il+n.length>this.maxIndices)&&(this.flush(c,m),this.setBlend(a),_vl=0,_il=0);let _vn=_vl+r.length,_in=_il+n.length,vb=this._vScratch;if(!vb||vb.length<_vn){let nv=new Float32Array(Math.max(this.maxVertices,_vn*2));vb&&_vl>0&&nv.set(vb.subarray(0,_vl)),vb=this._vScratch=nv}let ib=this._iScratch;if(!ib||ib.length<_in){let ni=new Uint16Array(Math.max(this.maxIndices,_in*2));ib&&_il>0&&ni.set(ib.subarray(0,_il)),ib=this._iScratch=ni}vb.set(r,_vl);let f=_vl/this.stride,p=n.length;for(let g=0;g<p;g++)ib[_il+g]=n[g]+f;this._vqLen=_vn,this._iqLen=_in,this.curPrimitive=e,this.curShader=o,this.curTex=s,this.curUniform=i,this.curFixed=u}flush(e,r){let vl=this._vqLen||0,il=this._iqLen||0;if(!this.curPrimitive||!this.curShader||vl===0||il===0)return;let n=this.ctx.gl;this.ctx.pushArrayBuffer(this.glVBuf),n.bufferData(n.ARRAY_BUFFER,this._vScratch.subarray(0,vl),n.DYNAMIC_DRAW),this.ctx.pushElementArrayBuffer(this.glIBuf),n.bufferData(n.ELEMENT_ARRAY_BUFFER,this._iScratch.subarray(0,il),n.DYNAMIC_DRAW),this.ctx.setVertexFormat(this.vertexFormat),this.curShader.bind(),this.curUniform&&this.curShader.send(this.curUniform),this.curShader.send({width:e,height:r,camera:this.curFixed?yr:Pt(),transform:yr}),this.curTex?.bind(),n.drawElements(this.curPrimitive,il,n.UNSIGNED_SHORT,0),this.curTex?.unbind(),this.curShader.unbind(),this.ctx.popArrayBuffer(),this.ctx.popElementArrayBuffer(),this._vqLen=0,this._iqLen=0,this.numDraws++}'
//
// World size from a fractional `scale`: drawingBuffer / pixelDensity / scale
// lands a hair off a whole number (1949.9999…) whenever pixelDensity is not
// a power of two, though the game sets pixelDensity = 1 / scale so it is
// meant to be the buffer size exactly (game-engine.js scales a phone's
// world). Rounded at boot and on every resize, so k.width() / k.height()
// stay whole.
//
const WORLD_SIZE_BOOT_OLD =
  'width:e.width??o.drawingBufferWidth/n/e.scale,height:e.height??o.drawingBufferHeight/n/e.scale,'
const WORLD_SIZE_BOOT_NEW =
  'width:e.width??Math.round(o.drawingBufferWidth/n/e.scale),height:e.height??Math.round(o.drawingBufferHeight/n/e.scale),'
const WORLD_SIZE_RESIZE_OLD =
  'l.gfx.width=l.gfx.ggl.gl.drawingBufferWidth/l.gfx.pixelDensity/l.globalOpt.scale,l.gfx.height=l.gfx.ggl.gl.drawingBufferHeight/l.gfx.pixelDensity/l.globalOpt.scale)'
const WORLD_SIZE_RESIZE_NEW =
  'l.gfx.width=Math.round(l.gfx.ggl.gl.drawingBufferWidth/l.gfx.pixelDensity/l.globalOpt.scale),l.gfx.height=Math.round(l.gfx.ggl.gl.drawingBufferHeight/l.gfx.pixelDensity/l.globalOpt.scale))'
//
// drawUVQuad(): a fully transparent quad is skipped. The levels keep their
// invisible colliders (platform pads, walls, ledges: k.rect + k.opacity(0))
// as drawn game objects; each still went through the vertex packer, broke the
// batch on its texture and filled its pixels with nothing — long ones across
// the whole play area every frame.
//
const SKIP_CLEAR_QUAD_OLD =
  'function Fe(t){if(t.width===void 0||t.height===void 0)throw new Error(\'drawUVQuad() requires property "width" and "height".\');if(t.width<=0||t.height<=0)return;'
const SKIP_CLEAR_QUAD_NEW =
  'function Fe(t){if(t.width===void 0||t.height===void 0)throw new Error(\'drawUVQuad() requires property "width" and "height".\');if(t.width<=0||t.height<=0||(t.opacity??1)<=0)return;'
//
// drawRect() the same way: a rectangle (and its outline) at zero opacity is
// skipped before its corner points and options are allocated. Kaplay draws
// rect game objects (the invisible colliders, the full-screen click catcher
// in utils/pointer-activate.js) through drawRect, not drawUVQuad.
//
const SKIP_CLEAR_RECT_OLD =
  'function ue(t){if(t.width===void 0||t.height===void 0)throw new Error(\'drawRect() requires property "width" and "height".\');if(t.width<=0||t.height<=0)return;'
const SKIP_CLEAR_RECT_NEW =
  'function ue(t){if(t.width===void 0||t.height===void 0)throw new Error(\'drawRect() requires property "width" and "height".\');if(t.width<=0||t.height<=0||(t.opacity??1)<=0)return;'
//
// Texture packer: a whole image (not a frame cut out of a sheet) bigger than
// 1/16 of a 2048² page gets a texture of its own, of its exact size (as
// Kaplay already does for images over a page). The packer only tries the
// spots right of and below the images already on a page, so big bakes (the
// levels' terrain and parallax tiles, screen-sized menu layers) left most of
// every page empty: on a phone ~150–250 MB of GPU memory for ~60–130 MB of
// pictures, enough for the system to drop the game's WebGL context.
//
const PACK_BIG_OLD = 'h=new _(new w,c,m),y=h.pos;if(c>g||m>x)return this._single(e);'
const PACK_BIG_NEW =
  'h=new _(new w,c,m),y=h.pos;if(c>g||m>x||n*o*16>g*x&&(!r||r.x===0&&r.y===0&&r.w===1&&r.h===1))return this._single(e);'
//
// A texture of its own (a big bake) no longer keeps its source: Kaplay
// stored the image on every texture (`src`, read only by its sprite-outline
// helper, which the game never calls), so each baked canvas stayed in
// memory for as long as its texture lived — tens of MB of 2D canvases per
// level on top of the same pixels on the GPU. On a phone that memory is
// what gets the tab's WebGL context dropped.
//
const SINGLE_SRC_OLD = 'new Y(0,0,1,1));return this._big.push(r),r}'
const SINGLE_SRC_NEW = 'new Y(0,0,1,1));return r.tex.src=null,this._big.push(r),r}'
//
// Texture packer pages without a 2D canvas each. Kaplay drew every small
// picture into a page-sized canvas (2048², 16 MB) kept for the page's whole
// life and uploaded that whole canvas again after each change. A picture
// now goes through one small scratch canvas straight into its place on the
// page's texture (texSubImage2D), a removed one's place is cleared the same
// way, and the page is a bare texture: 16 MB of memory less per page, and
// no page-sized upload per loaded sprite or text glyph.
//
const PAGE_NEW_OLD =
  '_newTexture(){this._sync();let e=document.createElement("canvas");e.width=this._w,e.height=this._h;let r=Ne.fromImage(this._gfx,e,{filter:this._f});this._textures.push(r);let n=e.getContext("2d");if(!n)throw new Error("Failed to get 2d context");return this._tex2Map.set(r,this._curMap={tex:r,el:e,ctx:n}),this._curMap}'
const PAGE_NEW_NEW =
  '_newTexture(){let r=new Ne(this._gfx,this._w,this._h,{filter:this._f});this._textures.push(r);return this._tex2Map.set(r,this._curMap={tex:r,el:{width:this._w,height:this._h},ctx:null}),this._curMap}'
const PAGE_SYNC_OLD = '_sync(){this._hasPendingRefresh&&(this._curMap.tex.update(this._curMap.el),this._hasPendingRefresh=!1)}'
const PAGE_SYNC_NEW =
  '_sync(){}_scratch(e,r){let n=this._sc||(this._sc=document.createElement("canvas"));return n.width=Math.max(1,Math.ceil(e)),n.height=Math.max(1,Math.ceil(r)),n}_put(e,r,n,o,s,i,a){if(i<=0||a<=0)return;let c=this._scratch(i,a),m=this._sx||(this._sx=c.getContext("2d"));e instanceof ImageData?m.putImageData(e,-o,-s,o,s,i,a):m.drawImage(e,o,s,i,a,0,0,i,a),this._curMap.tex.update(c,r,n)}'
const PAGE_BLIT_OLD = '_blit(e,r,n,o,s,i,a){let c=this._curMap.ctx;'
const PAGE_BLIT_NEW = '_blit(e,r,n,o,s,i,a){return this._put(e,r,n,o,s,i,a);let c=this._curMap.ctx;'
const PAGE_REMOVE_OLD = 'this._tex2Map.get(a).ctx.clearRect(n,o,s,i),this._used.delete(e),this._hasPendingRefresh=!0}'
const PAGE_REMOVE_NEW = 'a.update(this._scratch(s,i),n,o),this._used.delete(e)}'
//
// A packer's first page only once a picture is packed onto it. Kaplay has
// one packer per texture filter and gave each a 2048² page (16 MB) the
// moment it was made — and it is made by the first sprite loaded with
// that filter, a texture of its own or not. Every level loads its smooth
// atlases (`filter: 'linear'`, each on its own texture) and so carried
// an empty 16 MB page for the smooth packer all along. The page's size is
// read off the packer, and the page is made when the first packed picture
// (or the white pixel) needs it.
//
const PAGE_LAZY_CTOR_OLD = 'this._pad=i;this._newTexture()}_textures=[]'
const PAGE_LAZY_CTOR_NEW = 'this._pad=i}_textures=[]'
const PAGE_LAZY_ADD_OLD = '{el:u,ctx:f,tex:p}=this._curMap,g=u.width,x=u.height,'
const PAGE_LAZY_ADD_NEW = 'u,f,p,g=this._w,x=this._h,'
const PAGE_LAZY_FIT_OLD = '&&r.h===1))return this._single(e);let d=a,A=a,'
const PAGE_LAZY_FIT_NEW = '&&r.h===1))return this._single(e);({el:u,ctx:f,tex:p}=this._curMap||this._newTexture());let d=a,A=a,'
const PAGE_LAZY_WHITE_OLD = '{el:{width:r,height:n},tex:o}=e._curMap,'
const PAGE_LAZY_WHITE_NEW = '{el:{width:r,height:n},tex:o}=e._curMap||e._newTexture(),'
//
// Direct-to-screen frames on a scaled world too. The viewport is kept in the
// canvas's px over the pixel density, and the patch compared it with the
// canvas's px as they are: the same only where the density is 1. On every
// phone and tablet, and on a monitor wider than the world, each frame still
// went through the offscreen buffer, a full-screen copy and two buffers of
// the screen's size for nothing.
//
const FRAME_SCALED_OLD = 'e.viewport.width===e.gl.drawingBufferWidth&&e.viewport.height===e.gl.drawingBufferHeight'
const FRAME_SCALED_NEW =
  'Math.abs(e.viewport.width*e.pixelDensity-e.gl.drawingBufferWidth)<.01&&Math.abs(e.viewport.height*e.pixelDensity-e.gl.drawingBufferHeight)<.01'
//
// Texture packer pages of 2048 x 1024, half of Kaplay's own (8 MB, not 16):
// a scene rarely fills more — the ready screen has three small pictures on
// its page, the cave eighteen — and one picture too many for a page took
// another 16 MB. PACK_BIG's share is of this page too: middling pictures, that
// left the forest's three pages half empty, have textures of their own size.
//
const PAGE_HALF_OLD = 'this._w=o;this._h=s;this._pad=i}'
const PAGE_HALF_NEW = 'this._w=o;this._h=s/2;this._pad=i}'
//
// Then 2048 x 512 (4 MB): the ready screen had four small pictures on its 8 MB, and one that found no room on the forest's page
// took as much again.
//
const PAGE_LOW_OLD = 'this._h=s/2;this._pad=i}'
const PAGE_LOW_NEW = 'this._h=s/4;this._pad=i}'
//
// A picture that does not fit on the page being filled is tried on the ones
// begun before it, and only then takes a new page: Kaplay never came back to
// a page, however much room (or what an unloaded picture left) was on it.
//
const PAGE_BACK_OLD = 'if(!S())for(let O of this._used.values()){'
const PAGE_BACK_NEW = 'let V=()=>{d=A=a;if(!S())for(let O of this._used.values()){'
const PAGE_BACK_END_OLD = '(d=M.x,A=M.y+G,S())){O.used|=2;break}}}P||('
const PAGE_BACK_END_NEW =
  '(d=M.x,A=M.y+G,S())){O.used|=2;break}}}};V();if(!P)for(let O of this._tex2Map.values()){if(O===this._curMap)continue;({el:u,ctx:f,tex:p}=O);V();if(P){this._curMap=O;break}}P||('
//
// The engine's own framebuffer only when a frame first needs it. Frames go
// straight onto the canvas (see "Direct-to-screen frames"), yet Kaplay made
// its screen-sized framebuffer as the engine started and after each resize:
// a picture and a depth and stencil buffer of the whole screen, never drawn
// to (11 MB in a 1600x900 window, more on a phone). A stand-in of the same
// size takes its place and makes the real one once something binds it.
//
const FRAME_BUFFER_OLD =
  's=e.width&&e.height?new Je(t,e.width*n*e.scale,e.height*n*e.scale):new Je(t,o.drawingBufferWidth,o.drawingBufferHeight),i=null'
const FRAME_BUFFER_NEW =
  's=(t.lazyFb=(w,h)=>{let b=null,m=()=>b||(b=new Je(t,w,h));return{width:w,height:h,get tex(){return m().tex},bind(){m().bind()},unbind(){m().unbind()},free(){b&&b.free(),b=null}}},e.width&&e.height?t.lazyFb(e.width*n*e.scale,e.height*n*e.scale):t.lazyFb(o.drawingBufferWidth,o.drawingBufferHeight)),i=null'
const FRAME_BUFFER_RESIZE_OLD = 'l.gfx.frameBuffer=new Je(l.gfx.ggl,l.gfx.ggl.gl.drawingBufferWidth,'
const FRAME_BUFFER_RESIZE_NEW = 'l.gfx.frameBuffer=l.gfx.ggl.lazyFb(l.gfx.ggl.gl.drawingBufferWidth,'
//
// The typed queues rewrite the push-limit patch's line, so their marker
// stands for both.
//
const TYPED_QUEUE_MARKER = 'this._vqLen'
//
// drawPolygon() with a texture: a textured polygon in one colour with its
// own indices (a limb's strip, a skinned mesh) built four throwaway arrays
// per call (pos, uv, colour, opacity) that ze() then re-read. Its vertices
// and uvs now go straight into ze()'s one buffer, as the untextured fast
// path's do. ze()'s view of that buffer is kept per length instead of
// being a new subarray on every draw call.
//
const TEX_POLY_SE_OLD = ';else if(t.fill!==!1){let r=t.color??F.WHITE,n={pos:'
const TEX_POLY_SE_NEW =
  ';else if(t.fill!==!1&&t.uv&&t.indices&&!t.colors&&!t.opacities&&!t.triangulate&&t.uv.length>=t.pts.length)ze({tfast:1,pts:t.pts,uv:t.uv,c:t.color??F.WHITE,op:t.opacity??1},t.indices,t.fixed,t.tex,t.shader,t.uniform??void 0,t.blend??0);else if(t.fill!==!1){let r=t.color??F.WHITE,n={pos:'
const TEX_POLY_COUNT_OLD = 'f=t.qfast?4:t.fast?t.pts.length:t.pos.length/2,'
const TEX_POLY_COUNT_NEW = 'f=t.qfast?4:t.fast||t.tfast?t.pts.length:t.pos.length/2,'
const TEX_POLY_ZE_OLD = '}else if(t.fast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,O=t.op,Os=t.ops;'
const TEX_POLY_ZE_NEW =
  '}else if(t.tfast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,O=t.op,K=t.c,cr=K.r/255,cg=K.g/255,cb=K.b/255,U=t.uv;for(let x=0;x<f;x++){let P=t.pts[x],Q=U[x],X=P.x,V=P.y;p[g++]=A*X+C*V+E,p[g++]=B*X+D*V+H,p[g++]=Q.x,p[g++]=Q.y,p[g++]=cr,p[g++]=cg,p[g++]=cb,p[g++]=O}}else if(t.fast){let A=u.a,B=u.b,C=u.c,D=u.d,E=u.e,H=u.f,O=t.op,Os=t.ops;'
const ZE_VIEW_OLD = 'p=_zB.subarray(0,_zN),g=0;'
const ZE_VIEW_NEW = 'p=(_zB._v||(_zB._v=new Map)).get(_zN)||(_zB._v.set(_zN,_zB.subarray(0,_zN)),_zB._v.get(_zN)),g=0;'
//
// The same path for a textured polygon with a colour or an opacity of its own
// at every vertex (a round body's shaded skin, a tail wound round a branch):
// Valera's tail alone took it four times a frame, a thousand vertices each,
// and made half of the forest's garbage.
//
const TINTED_SE_OLD =
  't.uv&&t.indices&&!t.colors&&!t.opacities&&!t.triangulate&&t.uv.length>=t.pts.length)ze({tfast:1,pts:t.pts,uv:t.uv,c:t.color??F.WHITE,op:t.opacity??1},'
const TINTED_SE_NEW =
  't.uv&&t.indices&&!t.triangulate&&t.uv.length>=t.pts.length&&!(t.colors&&t.colors.length<t.pts.length)&&!(t.opacities&&t.opacities.length<t.pts.length))ze({tfast:1,pts:t.pts,uv:t.uv,c:t.color??F.WHITE,cs:t.colors,ops:t.opacities,op:t.opacity??1},'
const TINTED_ZE_OLD =
  'K=t.c,cr=K.r/255,cg=K.g/255,cb=K.b/255,U=t.uv;for(let x=0;x<f;x++){let P=t.pts[x],Q=U[x],X=P.x,V=P.y;p[g++]=A*X+C*V+E,p[g++]=B*X+D*V+H,p[g++]=Q.x,p[g++]=Q.y,p[g++]=cr,p[g++]=cg,p[g++]=cb,p[g++]=O}}'
const TINTED_ZE_NEW =
  'K=t.c,cr=K.r/255,cg=K.g/255,cb=K.b/255,U=t.uv,Cs=t.cs,Os=t.ops;for(let x=0;x<f;x++){let P=t.pts[x],Q=U[x],X=P.x,V=P.y;if(Cs){let Kx=Cs[x];cr=Kx.r/255,cg=Kx.g/255,cb=Kx.b/255}p[g++]=A*X+C*V+E,p[g++]=B*X+D*V+H,p[g++]=Q.x,p[g++]=Q.y,p[g++]=cr,p[g++]=cg,p[g++]=cb,p[g++]=Os?Os[x]:O}}'
//
// go(): the scene's own event handlers (every k.onUpdate, k.onKeyPress,
// k.onSceneLeave … made at scene level) were cancelled on leaving it but
// never taken off game.sceneEvents — the list only grew, and through the
// cancelled handlers' closures every scene ever entered stayed in memory
// (a whole level: its sounds' buffers, masks, typed arrays; ~5 MB a visit).
// The list is emptied once its handlers are cancelled.
//
const SCENE_EVENTS_OLD = 'l.game.sceneEvents.forEach(r=>r?.cancel()),'
const SCENE_EVENTS_NEW = 'l.game.sceneEvents.forEach(r=>r?.cancel()),l.game.sceneEvents.length=0,'
//
// onTabHide listened for "show", not "hide" (both the tab's hide and
// show handlers ran as the page showed again): Kaplay never put its own
// AudioContext to sleep with the page hidden, and suspended it then
// resumed it at once each time the page came back. It listens for "hide".
//
const TAB_HIDE_OLD = '{return e.events.on("show",v)}function '
const TAB_HIDE_NEW = '{return e.events.on("hide",v)}function '
//
// GL state set only as it changes. Every batch bound its two buffers, its
// program and its texture, and unbound all four after it: eight calls of
// fourteen, some 400 a frame in the cave, for a state the next batch mostly
// sets again. What is bound now is remembered, and what is taken off with
// nothing under it stays bound. (Framebuffers and viewports go as they
// went.) Nothing in the game binds past these stacks.
//
const STATE_STACK_OLD =
  'function _t(t){let e=[],r=s=>{e.push(s),t(s)},n=()=>{e.pop(),t(o()??null)},o=()=>e[e.length-1];return[r,n,o]}'
const STATE_STACK_NEW =
  'function _t(t,k){let e=[],c,r=s=>{e.push(s),k&&c===s||t(c=s)},n=()=>{e.pop();let s=o()??null;k&&(s===null||c===s)||t(c=s)},o=()=>e[e.length-1];return[r,n,o]}'
const STATE_TEX_OLD = '=_t(C=>t.bindTexture(t.TEXTURE_2D,C))'
const STATE_TEX_NEW = '=_t(C=>t.bindTexture(t.TEXTURE_2D,C),1)'
const STATE_VBUF_OLD = '=_t(C=>t.bindBuffer(t.ARRAY_BUFFER,C))'
const STATE_VBUF_NEW = '=_t(C=>t.bindBuffer(t.ARRAY_BUFFER,C),1)'
const STATE_IBUF_OLD = '=_t(C=>t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,C))'
const STATE_IBUF_NEW = '=_t(C=>t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,C),1)'
const STATE_PROGRAM_OLD = '=_t(C=>t.useProgram(C))'
const STATE_PROGRAM_NEW = '=_t(C=>t.useProgram(C),1)'
//
// A shader's numbers and matrices sent only as they change (a program keeps
// its own): the screen's size, the camera and a transform that is always the
// identity went out with every batch, a new Float32Array for each matrix.
//
const SEND_OLD =
  'if(typeof o=="number")r.uniform1f(s,o);else if(o instanceof ft)r.uniformMatrix4fv(s,!1,new Float32Array(o.m));else if(o instanceof fe)r.uniformMatrix4fv(s,!1,new Float32Array([o.a,o.b,0,0,o.c,o.d,0,0,0,0,1,0,o.e,o.f,0,1]));'
const SEND_NEW =
  'let sent=this._sent||(this._sent={}),q=sent[n];if(typeof o=="number")q===o||r.uniform1f(s,sent[n]=o);else if(o instanceof ft)o===yr&&q===yr||(sent[n]=o,r.uniformMatrix4fv(s,!1,new Float32Array(o.m)));else if(o instanceof fe){if(!(q instanceof Float64Array&&q[0]===o.a&&q[1]===o.b&&q[2]===o.c&&q[3]===o.d&&q[4]===o.e&&q[5]===o.f))sent[n]=Float64Array.of(o.a,o.b,o.c,o.d,o.e,o.f),r.uniformMatrix4fv(s,!1,new Float32Array([o.a,o.b,0,0,o.c,o.d,0,0,0,0,1,0,o.e,o.f,0,1]))}'
//
// drawPolygon({ kept }): a mesh that has not changed since it was last drawn
// is not worked out again vertex by vertex. `kept` is the caller's own object
// for that mesh ({ isNew: true }): the engine keeps the vertices in it as
// they went to the GPU (and its indices), and takes them from there while the caller leaves
// isNew false and the transform (to a hundredth of a px), the colour and the
// opacity are the same.
// Only for the two fast paths (own indices, no triangulation).
//
const KEPT_TEX_OLD = 'ze({tfast:1,pts:t.pts,'
const KEPT_TEX_NEW = 'ze({tfast:1,kept:t.kept,pts:t.pts,'
const KEPT_TINT_OLD = 'ze({fast:1,pts:t.pts,'
const KEPT_TINT_NEW = 'ze({fast:1,kept:t.kept,pts:t.pts,'
const KEPT_TAKE_OLD = 'g=0;if(t.qfast){'
const KEPT_TAKE_NEW =
  'g=0,kp=t.kept,kd=kp&&!kp.isNew&&kp.v&&kp.v.length===_zN&&Math.abs(kp.a-u.a)<1e-5&&Math.abs(kp.b-u.b)<1e-5&&Math.abs(kp.c-u.c)<1e-5&&Math.abs(kp.d-u.d)<1e-5&&Math.abs(kp.e-u.e)<.01&&Math.abs(kp.f-u.f)<.01&&kp.op===t.op&&(!t.c||kp.r===t.c.r&&kp.g===t.c.g&&kp.bl===t.c.b);if(kd)p=kp.v,e=kp.i;else if(t.qfast){'
const KEPT_KEEP_OLD = 'p[g++]=t.opacity[x];l.gfx.renderer.push(l.gfx.ggl.gl.TRIANGLES,p,e,'
const KEPT_KEEP_NEW =
  'p[g++]=t.opacity[x];kp&&!kd&&(kp.v&&kp.v.length===_zN?kp.v.set(p):kp.v=p.slice(),kp.i&&kp.i.length===e.length?kp.i.set(e):kp.i=Uint16Array.from(e),kp.isNew=!1,kp.a=u.a,kp.b=u.b,kp.c=u.c,kp.d=u.d,kp.e=u.e,kp.f=u.f,kp.op=t.op,t.c&&(kp.r=t.c.r,kp.g=t.c.g,kp.bl=t.c.b));l.gfx.renderer.push(l.gfx.ggl.gl.TRIANGLES,p,e,'
//
// `kept.hold`: the caller has looked itself whether it lies as it did (joined-limb.js),
// it is drawn where it was.
//
const KEPT_HOLD_FROM_OLD = 'kp.v.length===_zN&&Math.abs(kp.a-u.a)<1e-5'
const KEPT_HOLD_FROM_NEW = 'kp.v.length===_zN&&(kp.hold||Math.abs(kp.a-u.a)<1e-5'
const KEPT_HOLD_TO_OLD = 'Math.abs(kp.f-u.f)<.01&&kp.op===t.op'
const KEPT_HOLD_TO_NEW = 'Math.abs(kp.f-u.f)<.01)&&kp.op===t.op'
//
// A batch's first indices, typed ones, are copied as they are: they count
// from its first vertex.
//
const PUSH_INDICES_OLD = 'for(let g=0;g<p;g++)ib[_il+g]=n[g]+f;'
const PUSH_INDICES_NEW = 'if(f===0&&n.BYTES_PER_ELEMENT===2)ib.set(n,_il);else for(let g=0;g<p;g++)ib[_il+g]=n[g]+f;'
//
// The walk over the scene's objects (some 200 in the cave, most of them only
// a draw of their own at a depth). The order they are drawn in was sorted
// anew every frame, from the order they were added in: it is kept while the
// same objects are there at the same depths (_inOrder). An object with no
// children no longer copies its empty list of them twice a frame, nor does an
// event nobody listens to go through its empty list of handlers.
//
const ORDER_OLD = 'if(t.sort((e,r)=>{let n=e._drawLayerIndex,o=r._drawLayerIndex;return n-o||(e.z??0)-(r.z??0)}),this.mask){'
const ORDER_NEW = 'if(t=_inOrder(this,t),this.mask){'
const ORDER_FN_OLD = 'function Ae(t){return t.fixed?!0:t.parent?Ae(t.parent):!1}'
const ORDER_FN_NEW =
  ORDER_FN_OLD +
  'function _inOrder(o,t){let p=o._order,n=t.length,i=0;if(p&&p.of.length===n)for(;i<n&&p.of[i]===t[i]&&p.z[i]===(t[i].z??0)&&p.layer[i]===t[i]._drawLayerIndex;)i++;return p&&i===n&&p.of.length===n?p.list:(o._order={of:t,z:t.map(e=>e.z??0),layer:t.map(e=>e._drawLayerIndex),list:t.slice().sort((e,r)=>e._drawLayerIndex-r._drawLayerIndex||(e.z??0)-(r.z??0))}).list}'
const LEAF_UPDATE_OLD = 'l.game.defaultLayerIndex);let t=this.children.slice();'
const LEAF_UPDATE_NEW = 'l.game.defaultLayerIndex);if(!this.children.length)return;let t=this.children.slice();'
const LEAF_FIXED_OLD = 'this._fixedUpdateEvents.trigger();let t=this.children.slice();'
const LEAF_FIXED_NEW = 'this._fixedUpdateEvents.trigger();if(!this.children.length)return;let t=this.children.slice();'
const TRIGGER_OLD = 'trigger(...e){this.handlers.forEach('
const TRIGGER_NEW = 'trigger(...e){this.handlers.size&&this.handlers.forEach('
//
// Nor is an object gone into at all that has no children and nobody listening to
// its updates (a draw at a depth): only its layer is read.
//
const LEAF_SKIP_UPDATE_OLD = 'for(let e=0;e<t.length;e++)t[e].update()}'
const LEAF_SKIP_UPDATE_NEW = 'for(let e=0;e<t.length;e++){let c=t[e];if(!c.children.length&&!c._updateEvents.handlers.size&&!c.paused)c._drawLayerIndex=c.layerIndex??(c.parent?c.parent._drawLayerIndex:l.game.defaultLayerIndex);else c.update()}}'
const LEAF_SKIP_FIXED_OLD = 'for(let e=0;e<t.length;e++)t[e].fixedUpdate()}'
const LEAF_SKIP_FIXED_NEW = 'for(let e=0;e<t.length;e++){let c=t[e];(c.children.length||c._fixedUpdateEvents.handlers.size)&&c.fixedUpdate()}}'
//
// Every look for a sprite by its name (each picture drawn, each getSprite) went round
// all the sheets to send what waited to be sent, and nothing waits: a sheet is sent as
// it is added (_sync does nothing). Whether an object is fixed was asked of its parents
// by calls one in another.
//
const SYNC_ALL_OLD = 'syncIfPending(){Object.values(this._packers).forEach(e=>e._sync())}'
const SYNC_ALL_NEW = 'syncIfPending(){}'
const FIXED_OLD = 'function Ae(t){return t.fixed?!0:t.parent?Ae(t.parent):!1}'
const FIXED_NEW = 'function Ae(t){for(;t;t=t._parent)if(t.fixed)return!0;return!1}'
//
// The browser asked for its gamepads every frame, none being there: asked only
// once one has been connected (its event adds it to the list).
//
const GAMEPADS_OLD = 'for(let v of navigator.getGamepads())'
const GAMEPADS_NEW = 'if(e.gamepads.length)for(let v of navigator.getGamepads())'
//
// Two bodies that never move are not tried for a collision: a level's own
// platforms, pads and walls lie over each other for good, and every pair of
// them went through the whole of it at every step for nothing (two still
// bodies are not pushed apart). So no onCollide() between two still ones.
//
const STILL_PAIR_OLD = 'function s(u,f){for(let g of u.collisionIgnore)if(f.is(g))return!1;'
const STILL_PAIR_NEW = 'function s(u,f){if(u.isStatic&&f.isStatic)return!1;for(let g of u.collisionIgnore)if(f.is(g))return!1;'
//
// A body that never moves is left as it lies: at every step the engine wrote its
// own place to it again (it eases a moving body between two steps), so the
// matrix, the area and the box of each platform of a level were worked out anew
// over and over. One put elsewhere by hand (pos.x = ...) is still seen to be,
// in the same frame.
//
const STILL_BODY_SEEN_OLD = 'r=e.pos.clone());let c=l.app.restDt();'
const STILL_BODY_SEEN_NEW = 'r=e.pos.clone()),this.isStatic&&(this.pos.x!==a.x||this.pos.y!==a.y)&&(a=this.pos.clone(),this.pos=this.pos);let c=l.app.restDt();'
const STILL_BODY_OLD = 'this.pos=m,s=null}if(l.game.gravity&&!this.isStatic){'
const STILL_BODY_NEW = 'this.pos=m,s=null}if(this.isStatic&&!this.vel.x&&!this.vel.y){(this.pos.x!==a.x||this.pos.y!==a.y)&&(a=this.pos.clone(),this.pos=this.pos);return}if(l.game.gravity&&!this.isStatic){'

const PATCHES = [
  { markers: ['_vScratch'], pairs: [[FLUSH_OLD, FLUSH_NEW], [UNIFORM_OLD, UNIFORM_NEW]] },
  { markers: ['e._direct'], pairs: [[FRAME_START_OLD, FRAME_START_NEW], [FRAME_END_OLD, FRAME_END_NEW]] },
  { markers: ['let o=t.indices;o||'], pairs: [[POLY_FAN_OLD, POLY_FAN_NEW]] },
  { markers: ['this.vqueue.length+r.length>this.maxVertices', TYPED_QUEUE_MARKER], pairs: [[PUSH_LIMIT_OLD, PUSH_LIMIT_NEW]] },
  { markers: ['ze({fast:1,'], pairs: [[POLY_FAST_SE_OLD, POLY_FAST_SE_NEW], [POLY_FAST_ZE_OLD, POLY_FAST_ZE_NEW]] },
  {
    markers: ['l.gfx._zeBuf'],
    pairs: [
      [ZERO_ALLOC_SE_OLD, ZERO_ALLOC_SE_NEW],
      [ZERO_ALLOC_ZE_OLD, ZERO_ALLOC_ZE_NEW],
      [ZERO_ALLOC_FE_OLD, ZERO_ALLOC_FE_NEW],
      [ZERO_ALLOC_IL_OLD, ZERO_ALLOC_IL_NEW]
    ]
  },
  { markers: [TYPED_QUEUE_MARKER], pairs: [[TYPED_QUEUE_OLD, TYPED_QUEUE_NEW]] },
  { markers: ['drawUVQuad() requires property "width" and "height".\');if(t.width<=0||t.height<=0||(t.opacity??1)<=0)'], pairs: [[SKIP_CLEAR_QUAD_OLD, SKIP_CLEAR_QUAD_NEW]] },
  { markers: ['drawRect() requires property "width" and "height".\');if(t.width<=0||t.height<=0||(t.opacity??1)<=0)'], pairs: [[SKIP_CLEAR_RECT_OLD, SKIP_CLEAR_RECT_NEW]] },
  {
    markers: ['??Math.round(o.drawingBufferWidth/n/e.scale)'],
    pairs: [[WORLD_SIZE_BOOT_OLD, WORLD_SIZE_BOOT_NEW], [WORLD_SIZE_RESIZE_OLD, WORLD_SIZE_RESIZE_NEW]]
  },
  { markers: ['n*o*16>g*x'], pairs: [[PACK_BIG_OLD, PACK_BIG_NEW]] },
  { markers: ['r.tex.src=null'], pairs: [[SINGLE_SRC_OLD, SINGLE_SRC_NEW]] },
  {
    markers: ['_put(e,r,n,o,s,i,a)'],
    pairs: [[PAGE_NEW_OLD, PAGE_NEW_NEW], [PAGE_SYNC_OLD, PAGE_SYNC_NEW], [PAGE_BLIT_OLD, PAGE_BLIT_NEW], [PAGE_REMOVE_OLD, PAGE_REMOVE_NEW]]
  },
  {
    markers: ['ze({tfast:1,'],
    pairs: [[TEX_POLY_SE_OLD, TEX_POLY_SE_NEW], [TEX_POLY_COUNT_OLD, TEX_POLY_COUNT_NEW], [TEX_POLY_ZE_OLD, TEX_POLY_ZE_NEW], [ZE_VIEW_OLD, ZE_VIEW_NEW]]
  },
  { markers: ['cs:t.colors'], pairs: [[TINTED_SE_OLD, TINTED_SE_NEW], [TINTED_ZE_OLD, TINTED_ZE_NEW]] },
  { markers: ['l.game.sceneEvents.length=0'], pairs: [[SCENE_EVENTS_OLD, SCENE_EVENTS_NEW]] },
  { markers: ['events.on("hide",v)'], pairs: [[TAB_HIDE_OLD, TAB_HIDE_NEW]] },
  {
    markers: ['this._curMap||this._newTexture()'],
    pairs: [
      [PAGE_LAZY_CTOR_OLD, PAGE_LAZY_CTOR_NEW],
      [PAGE_LAZY_ADD_OLD, PAGE_LAZY_ADD_NEW],
      [PAGE_LAZY_FIT_OLD, PAGE_LAZY_FIT_NEW],
      [PAGE_LAZY_WHITE_OLD, PAGE_LAZY_WHITE_NEW]
    ]
  },
  { markers: ['e.viewport.width*e.pixelDensity'], pairs: [[FRAME_SCALED_OLD, FRAME_SCALED_NEW]] },
  { markers: ['this._h=s/2', PAGE_LOW_NEW], pairs: [[PAGE_HALF_OLD, PAGE_HALF_NEW]] },
  { markers: [PAGE_LOW_NEW], pairs: [[PAGE_LOW_OLD, PAGE_LOW_NEW]] },
  { markers: ['let V=()=>{d=A=a;'], pairs: [[PAGE_BACK_OLD, PAGE_BACK_NEW], [PAGE_BACK_END_OLD, PAGE_BACK_END_NEW]] },
  { markers: ['t.lazyFb='], pairs: [[FRAME_BUFFER_OLD, FRAME_BUFFER_NEW], [FRAME_BUFFER_RESIZE_OLD, FRAME_BUFFER_RESIZE_NEW]] },
  {
    markers: ['function _t(t,k)'],
    pairs: [
      [STATE_STACK_OLD, STATE_STACK_NEW],
      [STATE_TEX_OLD, STATE_TEX_NEW],
      [STATE_VBUF_OLD, STATE_VBUF_NEW],
      [STATE_IBUF_OLD, STATE_IBUF_NEW],
      [STATE_PROGRAM_OLD, STATE_PROGRAM_NEW]
    ]
  },
  { markers: ['this._sent={}'], pairs: [[SEND_OLD, SEND_NEW]] },
  {
    markers: ['function _inOrder('],
    pairs: [
      [ORDER_OLD, ORDER_NEW],
      [ORDER_FN_OLD, ORDER_FN_NEW],
      [LEAF_UPDATE_OLD, LEAF_UPDATE_NEW],
      [LEAF_FIXED_OLD, LEAF_FIXED_NEW],
      [TRIGGER_OLD, TRIGGER_NEW]
    ]
  },
  { markers: ['handlers.size&&!c.paused'], pairs: [[LEAF_SKIP_UPDATE_OLD, LEAF_SKIP_UPDATE_NEW], [LEAF_SKIP_FIXED_OLD, LEAF_SKIP_FIXED_NEW]] },
  { markers: ['syncIfPending(){}'], pairs: [[SYNC_ALL_OLD, SYNC_ALL_NEW], [FIXED_OLD, FIXED_NEW]] },
  { markers: ['if(e.gamepads.length)for('], pairs: [[GAMEPADS_OLD, GAMEPADS_NEW]] },
  { markers: ['if(u.isStatic&&f.isStatic)return!1;'], pairs: [[STILL_PAIR_OLD, STILL_PAIR_NEW]] },
  { markers: ['n.BYTES_PER_ELEMENT===2'], pairs: [[PUSH_INDICES_OLD, PUSH_INDICES_NEW]] },
  {
    markers: ['kept:t.kept'],
    pairs: [[KEPT_TEX_OLD, KEPT_TEX_NEW], [KEPT_TINT_OLD, KEPT_TINT_NEW], [KEPT_TAKE_OLD, KEPT_TAKE_NEW], [KEPT_KEEP_OLD, KEPT_KEEP_NEW]]
  },
  { markers: ['(kp.hold||'], pairs: [[KEPT_HOLD_FROM_OLD, KEPT_HOLD_FROM_NEW], [KEPT_HOLD_TO_OLD, KEPT_HOLD_TO_NEW]] },
  { markers: ['a=this.pos.clone(),this.pos=this.pos'], pairs: [[STILL_BODY_SEEN_OLD, STILL_BODY_SEEN_NEW], [STILL_BODY_OLD, STILL_BODY_NEW]] }
]

for (const name of DIST_FILES) {
  const path = join(KAPLAY_DIST, name)
  if (!existsSync(path)) {
    console.error(`apply-kaplay-performance-patch: missing ${path}`)
    process.exit(1)
  }
  let src = readFileSync(path, 'utf8')
  for (const patch of PATCHES) {
    if (patch.markers.some(marker => src.includes(marker))) continue
    if (!patch.pairs.every(([from]) => src.includes(from))) {
      console.error(`apply-kaplay-performance-patch: unexpected ${name} (${patch.markers[0]}) — cannot patch`)
      process.exit(1)
    }
    for (const [from, to] of patch.pairs) src = src.replace(from, to)
  }
  writeFileSync(path, src)
}

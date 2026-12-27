// One real sheet of paper in 3D: it bends, floats, flies to its place and peels off when the design changes. Raw WebGL, no library.
const VS = `#version 300 es
precision highp float;in vec2 q;uniform vec2 size,view,mid;uniform vec3 turn;uniform float zoom,wave,bend,time,far,roll,rad;uniform vec2 dir;out vec2 uv;out vec3 nor;out vec3 pos;
vec3 put(vec2 u){vec2 p=(u-.5)*size;float z=0.;
 z+=wave*size.y*(.020*sin(u.x*3.1+u.y*2.3+time)+.013*sin(u.y*5.2-time*.8+u.x));
 z+=bend*size.y*(u.y-.35)*(u.y-.35)*.42;z+=bend*size.x*(u.x-.5)*(u.x-.5)*-.20;
 float s=dot(p,dir)-roll;if(s>0.){float a=s/rad;vec2 b=p-dir*s;if(a<3.14159){p=b+dir*sin(a)*rad;z+=rad*(1.-cos(a));}else{p=b-dir*(s-3.14159*rad);z+=2.*rad;}}
 vec3 v=vec3(p,z);float c=cos(turn.z),n=sin(turn.z);v.xy=mat2(c,n,-n,c)*v.xy;c=cos(turn.x);n=sin(turn.x);v.yz=mat2(c,n,-n,c)*v.yz;c=cos(turn.y);n=sin(turn.y);v.xz=mat2(c,-n,n,c)*v.xz;return v*zoom;}
void main(){uv=q;vec3 a=put(q),b=put(q+vec2(.004,0)),c=put(q+vec2(0,.004));nor=normalize(cross(b-a,c-a));pos=a;vec2 p=a.xy+mid-view*.5;gl_Position=vec4(p.x*2./view.x,-p.y*2./view.y,-a.z/far*.5,1.-a.z/far);}`
const FS = `#version 300 es
precision highp float;in vec2 uv;in vec3 nor;in vec3 pos;uniform sampler2D tex;uniform float lit,alpha;out vec4 o;
void main(){vec3 n=normalize(nor);bool back=!gl_FrontFacing;if(back)n=-n;vec3 t=texture(tex,uv).rgb;if(back)t=mix(vec3(.93,.945,1.),t,.10);
 float key=dot(n,normalize(vec3(-.42,.30,.86))),sky=.5-.5*n.y;vec3 l=vec3(.40,.47,.78)+vec3(.60,.52,.22)*smoothstep(.45,1.,key)+vec3(.02,.03,.12)*sky+vec3(.10,.05,-.02)*smoothstep(.55,1.,uv.y)*smoothstep(.7,0.,uv.x);
 float g=pow(max(dot(n,normalize(vec3(-.30,.16,.94))),0.),60.)*.05;vec3 c=t*mix(vec3(1),l,lit)+g*lit;if(back)c*=.93;o=vec4(c,1)*alpha;}`

export function makeSheet(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null
  const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); return null } gl.attachShader(P, x) }
  gl.linkProgram(P); gl.useProgram(P); const U = {}; for (const k of ['size', 'view', 'mid', 'turn', 'zoom', 'wave', 'bend', 'time', 'far', 'roll', 'rad', 'dir', 'lit', 'alpha']) U[k] = gl.getUniformLocation(P, k)
  const X = 48, Y = 62, v = [], ix = []; for (let y = 0; y <= Y; y++) for (let x = 0; x <= X; x++) v.push(x / X, y / Y); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const a = y * (X + 1) + x, b = a + X + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'q'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'q'), 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW)
  const tex = gl.createTexture(), aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.frontFace(gl.CCW)
  const S = { size: [612, 792], mid: [0, 0], turn: [0, 0, 0], zoom: 1, wave: 0, bend: 0, time: 0, roll: 1e5, rad: 60, dir: [.8, .6], lit: 1, alpha: 1 }; let lost = false
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; canvas.classList.remove('on') })
  return {
    S, get lost() { return lost },
    /** The picture on the paper: a canvas. */
    face(c) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8 && gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8) },
    draw() {
      if (lost) return; const r = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r) }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.view, w, h); gl.uniform1f(U.far, Math.max(w, h) * 1.25)
      for (const k of ['size', 'mid', 'dir']) gl.uniform2f(U[k], ...S[k]); gl.uniform3f(U.turn, ...S.turn); for (const k of ['zoom', 'wave', 'bend', 'time', 'roll', 'rad', 'lit', 'alpha']) gl.uniform1f(U[k], S[k])
      gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0)
    },
  }
}

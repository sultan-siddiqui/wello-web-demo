// The groovy tone-on-tone pattern from Wello's campaign work, alive in a shader.
// Theme changes pour outwards from a point as a wobbly O.
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;uniform float T,W,Y;uniform vec2 C;uniform vec3 a1,b1,a2,b2;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 uv=gl_FragCoord.xy/R; vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);
  vec2 p=q*1.25+vec2(0.,Y); float t=T*.045;
  p+=.55*vec2(n(p*1.3+t),n(p*1.3+9.-t)); p+=.22*vec2(n(p*2.6-t+4.),n(p*2.6+t+13.));
  float v=n(p*1.15+t*.6)*7.5; float s=abs(fract(v)-.5)*2.; float w=fwidth_(v)*2.;
  float line=smoothstep(.46-w,.46+w,s);
  vec2 d=(gl_FragCoord.xy-C*R)/length(R); d.x*=1.22; float an=atan(d.y,d.x);
  float r=length(d)+.012*sin(an*5.+T*1.4)+.008*sin(an*9.-T); float e=1.6/length(R);
  float m=1.-smoothstep(W*1.25-e,W*1.25+e,r); if(W<=0.)m=0.; if(W>=1.)m=1.;
  vec3 c=mix(mix(a1,b1,line),mix(a2,b2,line),m);
  c+= (h(gl_FragCoord.xy+T)-.5)*.018; float vg=dot(q,q); c*=1.-.07*vg;
  gl_FragColor=vec4(c,1.);
}`.replace('void main(){\n', 'void main(){\n').replace('fwidth_(v)', 'fwidth(v)');

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export function createBackground(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return { s: {}, set() {}, frame() {}, resize() {} };
  gl.getExtension('OES_standard_derivatives');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['R', 'T', 'W', 'Y', 'C', 'a1', 'b1', 'a2', 'b2'].map((k) => [k, gl.getUniformLocation(pr, k)]));
  const s = { from: ['#f26522', '#ec5a18'], to: ['#f26522', '#ec5a18'], w: 1, c: [0.5, 0.5], y: 0 };
  return {
    s,
    set(pair, { instant = false, at = [0.5, 0.5], dur = 1.15 } = {}) {
      if (pair[0] === s.to[0] && pair[1] === s.to[1]) return;
      s.from = s.w > 0.5 ? s.to : s.from; s.to = pair; s.c = at; gsap.killTweensOf(s, 'w'); s.w = 0;
      if (instant) { s.w = 1; s.from = pair; } else gsap.to(s, { w: 1, duration: dur, ease: 'power2.inOut' });
    },
    resize() { const k = Math.min(devicePixelRatio, innerWidth < 800 ? 1 : 1.25); canvas.width = innerWidth * k; canvas.height = canvas.clientHeight * k; gl.viewport(0, 0, canvas.width, canvas.height); },
    frame(t) { gl.uniform2f(u.R, canvas.width, canvas.height); gl.uniform1f(u.T, t); gl.uniform1f(u.W, s.w); gl.uniform1f(u.Y, s.y); gl.uniform2f(u.C, ...s.c); gl.uniform3fv(u.a1, rgb(s.from[0])); gl.uniform3fv(u.b1, rgb(s.from[1])); gl.uniform3fv(u.a2, rgb(s.to[0])); gl.uniform3fv(u.b2, rgb(s.to[1])); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}

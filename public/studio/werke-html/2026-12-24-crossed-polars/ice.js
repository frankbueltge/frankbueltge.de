/* CROSSED POLARS, the picture. WebGL2, no library. Apache-2.0.

   What is physics here: an ice crystal between two crossed polarising filters sends light through with the strength
       I(λ) = sin²(2(φ − α)) · sin²(π Γ / λ),   Γ = Δn · d · sin²θ,
   Δn = 0.0014 (1.3104 − 1.3090, Reading and Bartlett 1971), d = 0.55 mm, the thickness of a section of ice as it is laid under the
   filters; θ and φ are the direction of the crystal's axis, α the angle of the filters. lut() turns Γ into colour through the
   eye's colour matching functions (the fits of Wyman, Sloan and Shirley 2013). Liquid water does not turn light: it stays
   black at every α.
   What is measured: where there is ice and where not, and which winter's ice it is (the state texture, made in work.js).
   What is calculated is lit by one colour only, the blue line of a hydrogen lamp, 486.1 nm: a crystal is then bright or dark and has no
   colour of its own. (Until session 288 it was the yellow of sodium; two readers saw fire in it.) The slice is thinner there, 0.21 mm, so
   that no crystal is dark at every angle. The window is then 48 slits side by side, one for each calculation
   (again.js). A slit stands in a low light until the frosts meet in its calculation; then it is lit from top to foot, until the next
   winter begins. The rock around keeps no colour: the lamp is on the ice.
   What is drawn by lot: the crystals, their places, sizes and axes, and the raggedness of the frost's edge. */
(function () {
'use strict';
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 O;
#define PI 3.14159265
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h3(ivec2 c,int s){ return vec3(pcg(uvec3(ivec3(c+4096,s)))&0xffffffu)/16777215.; }
`;
const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* one tile of slate, once: height, slope in x and y, and a slow noise */
const SLATE = HEAD + `
uniform float uN;
float vn(vec2 p,int per,int s){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); ivec2 a=ivec2(i);
  #define W(o) h3(ivec2(mod(vec2(a+o),float(per))),s).x
  return mix(mix(W(ivec2(0,0)),W(ivec2(1,0)),f.x),mix(W(ivec2(0,1)),W(ivec2(1,1)),f.x),f.y); }
float fbm(vec2 u,int per,int s,int n){ float a=.5,r=0.; for(int i=0;i<n;i++){ r+=a*vn(u*float(per),per,s+i); per*=2; a*=.5; } return r; }
float hgt(vec2 u){
  float w=fbm(u,3,5,5);
  float l=u.y*14.+w*2.6, j=floor(l), f=l-j;                       // the beds of the slate
  float a=h3(ivec2(int(mod(j,14.)),1),77).x, b=h3(ivec2(int(mod(j+1.,14.)),1),77).x;
  float bed=mix(a,b,smoothstep(.80,1.,f));
  float r=0.,am=.5; int per=5; for(int i=0;i<6;i++){ r+=am*(1.-abs(2.*vn(u*vec2(per*2,per),per*2,40+i)-1.)); per*=2; am*=.52; }
  float v=abs(vn(u*vec2(9.,3.)+w*1.4,9,91)-.5); float joint=1.-smoothstep(0.,.045,v);
  return bed*.50+r*.42+fbm(u,24,60,4)*.22-joint*.30;
}
void main(){ vec2 u=gl_FragCoord.xy/uN; float e=1./uN; float h=hgt(u),x=hgt(u+vec2(e,0.)),y=hgt(u+vec2(0.,e));
  O=vec4(clamp(h*.8,0.,1.), clamp(.5+(h-x)*uN*.0075,0.,1.), clamp(.5+(h-y)*uN*.0075,0.,1.), fbm(u,4,7,4)); }`;

const MAIN = HEAD + `
uniform vec2 uRes; uniform vec4 uCam; uniform vec4 uGeo; uniform vec2 uBottom; uniform vec4 uReg;
uniform float uAng,uYear,uMelt,uGate,uExpo; uniform vec3 uSky; uniform int uLit;
uniform float uOne,uSum; uniform vec2 uOpen;                        // one colour or all; the readings or the calculation; how far each window stands open
uniform sampler2D uState,uSlate,uLut,uMask,uLight,uCalc;
float slow(vec2 p){ return texture(uSlate,p).a; }
float slow2(vec2 p){ return textureLod(uSlate,p,2.).a; }                // the same where neighbouring pixels may ask for different places: at a level of its own, or the borders of the grains get specks
struct Cell{ ivec2 id; float e; vec2 c; };              // which, how far from its border, and the way to its middle
Cell cell(vec2 q,int s){ ivec2 b=ivec2(floor(q)),w=b; vec2 f=q-vec2(b),m=vec2(0.); float a=9.,c=9.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 o=ivec2(i,j); vec3 h=h3(b+o,s); vec2 r=vec2(o)+.1+.8*h.xy-f; float d=dot(r,r);
    if(d<a){ c=a; a=d; w=b+o; m=r; } else if(d<c) c=d; }
  return Cell(w,sqrt(c)-sqrt(a),m); }
/* the mountain at one depth: temperature, whose ice (0 never thawed since the readings began, n the nth winter's; thawed: -1 and, in the readings, less what it had been), read or not, how fresh */
int one=0;                                                          // which of the 48 calculations this place belongs to
vec4 calc(float x,float z){ float t=clamp(z*10.,0.,249.); int i=int(t); float T=mix(texelFetch(uCalc,ivec2(i,one),0).x,texelFetch(uCalc,ivec2(i+1,one),0).x,t-float(i));
  float q=slow(vec2(z,x)*.33+.37)-.5; vec4 r=texelFetch(uCalc,ivec2(clamp(t+q*16.,0.,249.),one),0);                 // whose ice: from the neighbourhood, so that no border is a ruled line
  return vec4(T,T>=0.?-1.:r.y<-.5?uYear:r.y,1.,r.z); }
float calcRing(float z){ return texelFetch(uCalc,ivec2(clamp(z*10.,0.,249.),one),0).w; }
vec4 st(float x,float z,int k){ if(uSum>.5&&k==0) return calc(x,z); float t=clamp(z*10.,0.,250.); int i=int(t); float f=t-float(i); vec4 a=texelFetch(uState,ivec2(i,k),0),b=texelFetch(uState,ivec2(i+1,k),0);
  vec4 r=f<.5?a:b; r.x=mix(a.x,b.x,f); return r; }
float ring(float z,int k){ float t=clamp(z*10.,0.,250.); int i=int(t); return mix(texelFetch(uState,ivec2(i,k+2),0).x,texelFetch(uState,ivec2(i+1,k+2),0).x,t-float(i)); }
float vein(float T,float hit){ return (.030+(uSum>.5?.38:.50)*exp(T/.07))*(1.-.62*clamp(hit,0.,1.)); }     // the nearer to melting, the wider the water between the crystals; a stroke draws them together
vec3 crystal(vec3 h,float e,float g,vec2 p,float hit,float thick){
  float c=2.*h.x-1.,s2=1.-c*c;                                     // an axis, every direction as likely as any other
  float phi=h.y*PI+.55*(slow(p*.071+h.yz)-.5);                     // a crystal under load is bent a little
  float rim=smoothstep(g,g+.16,e);
  float gam=770.*s2*thick*(.94+.12*h.z)*(.30+.70*rim)*(.97+.06*slow(p*.19+h.xz))+hit*460.;
  float b=sin(2.*(phi-uAng)); b=mix(b*b,1.,clamp(hit*.8,0.,.85));
  vec3 all=texture(uLut,vec2(clamp(gam/1200.,0.,1.),.5)).rgb; if(uOne<.001) return all*b*(1.+hit*.9);
  float q=sin(PI*(gam-hit*460.)*.383/486.1); return mix(all,vec3(0.,.51,1.)*(q*q*2.60+hit*.80),uOne)*b*(1.+hit*.9); }
/* the plane the old grains are cut in is bent a little, so that no border is straight */
vec2 bend(vec2 p,float k){ return (vec2(slow2(p*.047+vec2(.13,.71)*(k+1.)),slow2(p*.047+vec2(.57,.29)*(k+1.)))-.5)*2.6+(vec2(slow2(p*.21),slow2(p*.21+.4))-.5)*.75; }
/* how thick the ice still is at a depth z where it reads T: whole, unless thawed rock lies within r metres above or below; from there
   on it is a wedge that runs out where the reading crosses zero. A thinner slice has a lower colour: at such an edge the colours run
   back in their order, through white and grey, to black. */
float wedge(float T,float x,float z,float r,int k){ float a=st(x,max(z-r,0.),k).x,b=st(x,z+r,k).x,f=1.; if(a>=0.) f=min(f,-T/max(a-T,1e-6)); if(b>=0.) f=min(f,-T/max(b-T,1e-6)); return clamp(f,0.,1.); }
/* colour that comes through the ice at p (metres: across, down) in hole k */
vec3 through(vec2 p,int k,float px){
  float K=float(k), wob=((slow(vec2(p.x*.050,.31+K*.23))-.5)*1.5+(slow(vec2(p.x*.31,.83+K*.11))-.5)*.35)*smoothstep(.0,1.6,p.y);   // no front in rock is level
  bool sum=uSum>.5&&k==0; float lamp=1.;
  if(sum){ wob=0.; float u=clamp((p.x-uGeo.x)/uGeo.y+.5,0.,.99999)*48.,s=uGeo.y/48.,e=min(fract(u),1.-fract(u))*s,g=.065*s+.45*px; one=int(u);   // one slit for each calculation, its edges its own
    lamp=mix(.17,1.32,texelFetch(uCalc,ivec2(250,one),0).w)*smoothstep(g,g+px*1.3,e); }
  vec2 at=p; p.y+=wob; vec4 d=st(p.x,p.y,k); if(d.z>=.5&&d.x>=0.) return vec3(0.);   // thawed: black, and nothing to work out
  vec2 w=vec2(slow(p*.047+vec2(.13,.71)*float(k+1)),slow(p*.047+vec2(.57,.29)*float(k+1)))-.5;
  vec2 fine=vec2(slow(p*.21),slow(p*.21+.4))-.5;
  // the old ice: large grains, grown into one another
  const vec2 GR=vec2(.98,.86); vec2 q0=p*GR+bend(p,K); Cell o=cell(q0,11+k); vec3 ho=h3(o.id,31+k); vec2 mq=q0+o.c,m=p+o.c/GR;
  for(int i=0;i<8;i++) m=mix(m,(mq-bend(m,K))/GR,.75);              // the grain's middle, the same from wherever in it one asks
  vec4 so=st(m.x,max(m.y,.0),k);
  float kin=so.y>-.5?so.y:sum?d.y:-1.-so.y;                        // a grain belongs as a whole to the old ice or to a winter's, as its middle does, or did before it thawed
  // this winter's ice, or an earlier one's: columns that grew down from the cold, their middles first
  if(!sum&&d.y>.5){ float v=st(p.x,clamp(p.y+(slow2(vec2(p.x*.33,.17+K*.29))-.5)*1.5+(slow2(vec2(p.x*1.27,.61+K*.29))-.5)*.9,0.,25.),k).y; if(v>.5) d.y=v; }   // two winters' ice meet on no ruled line: whose it is, one asks a little higher or lower
  float y=d.y>.5?d.y:kin>.5?kin:uYear; int Y=int(y); float lean=(h3(ivec2(Y,3),5).x-.5)*.34;
  Cell n=cell(vec2(p.x*2.35+p.y*lean,p.y*.30)+w*vec2(1.5,.2)+fine*vec2(.42,.05),100+Y*4+k); vec3 hn=h3(n.id,200+Y*4+k); float tip=max(0.,.60-n.e); float xn=p.x+n.c.x/2.35; vec4 sn=st(xn,p.y+(hn.z-.5)*.8+tip*1.15,k),sa=st(xn,max(p.y+(hn.x-.5)*.6-tip*.9,.02),k);
  float hit=sum?calcRing(at.y):ring(at.y,k);
  if(d.z<.5){                                                      // nobody read: the second filter is missing, ice and water look alike
    float e=min(o.e,1.); return vec3(.115,.120,.128)*(.72+.28*smoothstep(.0,.09,e))*(.8+.5*slow(p*.09)); }
  float aa=px*1.6; vec3 c=vec3(0.);
  if(kin<.5){ float t=wedge(d.x,p.x,p.y,.7,k),lot=.16*ho.z; t=clamp((sqrt(t)-lot)/(1.-lot),0.,1.);
    float g=min(vein(min(mix(so.x,d.x,.4),0.),hit),mix(.14,.60,t)); c=crystal(ho,o.e,g,p,hit,t)*smoothstep(g-aa,g+aa,o.e); }
  else if(sn.y>-.5&&(sa.y>-.5||p.y<.35)){ float g=vein(min(max(sn.x,d.x),0.),hit),t=sqrt(wedge(d.x,p.x,p.y,.6,k)); c=crystal(hn,n.e,g,p,hit,t)*smoothstep(g-aa*1.6,g+aa*1.6,n.e)*(1.+1.4*sn.w); }
  return c*(.86+.28*slow(p*.031))*lamp; }
float edge(vec2 p,float s){ return (slow(vec2(p.y*.09,s))-.5)*.60+(slow(vec2(p.y*.41,s+.3))-.5)*.30; }
/* how far p lies outside pane k (negative: inside) */
float outside(vec2 p,int k){ float hw=.5*(k==0?uGeo.y:uGeo.w); float cx=k==0?uGeo.x:uGeo.z; float s=p.x-cx;
  float a=abs(s)-hw-edge(p,s<0.?.11+.2*float(k):.63+.2*float(k))*min(1.,hw)*(k==0?1.-.9*uSum:1.); float b=p.y-(k==0?uBottom.x:uBottom.y)-edge(p.yx*vec2(1.,1.),.37)*.8; return max(a,b); }
vec3 grey(vec3 c,float a){ return mix(c,vec3(dot(c,vec3(.30,.55,.15))),a*uOne); }                  // the calculated part: colour in the ice alone
vec2 lightUv(vec2 p){ return (p-uReg.xy)/uReg.zw; }
vec3 slate(vec2 p,float px){
  mat2 R=mat2(.962,.272,-.272,.962); vec2 q=R*p; vec4 a=texture(uSlate,q*.052),b=texture(uSlate,q*.171+.31);
  vec3 N=normalize(vec3((a.yz-.5)*2.3+(b.yz-.5)*1.7,.62)); float al=(.05+.22*a.x*a.x+.10*b.x)*(.75+.5*b.a);
  vec3 L=vec3(0.);
  for(int k=0;k<2;k++){ float op=k==0?uOpen.x:uOpen.y; if(op<.01) continue; float hw=.5*(k==0?uGeo.y:uGeo.w),cx=k==0?uGeo.x:uGeo.z; float bt=k==0?uBottom.x:uBottom.y;
    vec2 c=vec2(clamp(p.x,cx-hw,cx+hw),clamp(p.y,.1,bt)); float s=length(c-p),i=min(.47,hw*.5);
    vec2 v=vec2(clamp(p.x,cx-hw+i,cx+hw-i),clamp(p.y,.1,bt-.38))-p; vec2 dir=v/max(length(v),.001)*mix(.62,1.,smoothstep(0.,.45,outside(p,k)));   // the broken edge turns towards us; the light turns with it, and shows no ruled line
    vec2 inn=vec2(cx+(c.x-cx)*max(0.,1.-(.7+s*.45)/max(hw,.1)),min(c.y,bt-.6));
    vec4 l=textureLod(uLight,lightUv(inn),clamp(2.7+log2(1.+s*1.25),0.,6.5)); vec3 E=grey(l.rgb,.88)/max(l.a,.06);
    float f=1./(1.+.42*s+.10*s*s); vec3 ld=normalize(vec3(dir,.42)); float df=max(dot(N,ld),0.); vec3 hv=normalize(ld+vec3(0.,0.,1.)); float sp=pow(max(dot(N,hv),0.),46.);
    L+=E*f*op*(al*df*7.5+sp*(.6+1.2*b.x))*smoothstep(-.1,1.1,p.y); }
  L+=uSky*exp(-max(p.y,0.)*.9)*al*1.7*max(dot(N,normalize(vec3(.2,-1.,.4))),0.);
  L+=vec3(.040,.046,.056)*al*(.5+.9*N.z)+vec3(.0016,.0019,.0024);         // enough to tell a black window from the dark around it
  return L; }
vec3 tone(vec3 c){ c*=uExpo; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.); return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){
  if(uLit==1){ vec2 p=uReg.xy+gl_FragCoord.xy/uRes*uReg.zw; float a=0.; vec3 c=vec3(0.);
    for(int k=0;k<2;k++){ if(k==1&&uOpen.y<.01) continue; if(outside(p,k)<0.){ c=through(p,k,.05); a=1.; } } O=vec4(c,a); return; }
  vec2 s=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float px=1./uCam.z; vec2 p=vec2(uCam.x+(s.x-.5*uRes.x)*px,uCam.y+s.y*px); vec3 col;
  float floorZ=uCam.y+uCam.w*px;
  if(p.y>floorZ){                                                  // the wet floor of the place
    float d=p.y-floorZ; vec2 m=vec2(p.x+(slow(p*vec2(.12,.7))-.5)*d*.35,floorZ-d*1.15);
    vec4 l=textureLod(uLight,lightUv(m),clamp(1.6+log2(1.+d*2.2),0.,5.)); vec4 g=texture(uSlate,p*vec2(.05,.16));
    vec4 l2=textureLod(uLight,lightUv(vec2(p.x,floorZ-1.2)),5.);
    col=grey(l.rgb,.55)*.34*exp(-d*uCam.z/uRes.y*7.)*(.45+1.1*g.x)+grey(l2.rgb,.88)*.020*g.x; col*=smoothstep(0.,.10,d)*.9+.1;
  } else {
    float skin=(slow(vec2(p.x*.021,.77))-.5)*.75+(slow(vec2(p.x*.13,.23))-.5)*.22;         // the surface of the mountain
    if(p.y<skin){ float a=clamp((skin-p.y)/1.2,0.,1.); col=uSky*(.45+.75*a); }
    else { float a=outside(p,0),b=uOpen.y<.01?9.:outside(p,1); int k=a<b?0:1; float o=min(a,b);
      vec3 r=slate(p,px); vec3 i=o<px*2.?through(p,k,px):vec3(0.);
      float m=smoothstep(px*.8,-px*.8,o); float lip=smoothstep(.42,0.,-o);                  // the pane sits a little way in
      col=mix(r,i*(1.-.55*lip*lip),m)*smoothstep(-.02,.10,p.y-skin); }
    vec4 gl=textureLod(uLight,lightUv(p),5.2); col+=grey(gl.rgb,.70)*.030;
  }
  if(uGate>.001){ float mk=texture(uMask,vec2(s.x,s.y)/uRes).r; float gm=textureLod(uMask,s/uRes,5.).r;
    vec2 q=p*uCam.z/uRes.y*13.; Cell c=cell(q*vec2(1.05,.8)+(vec2(slow(q*.05),slow(q*.05+.5))-.5)*2.4,7); vec3 h=h3(c.id,8); float g=mix(.03,1.25,uMelt);
    vec3 t=crystal(vec3(.5+(h.x-.5)*.86,h.yz),c.e,g,q,0.,1.)*smoothstep(g-.03,g+.03,c.e)+vec3(.075,.090,.112)*(1.-uMelt);
    col=mix(col*(1.-.55*gm*(1.-uMelt)),t*1.12,mk*uGate*(1.-smoothstep(.75,1.,uMelt))); }
  col+=(h3(ivec2(gl_FragCoord.xy),3).x-.5)*.0035;
  O=vec4(tone(max(col,0.)),1.); }`;

/* Γ (nanometres) to linear light */
function lut(n, max) {
  const g = (x, a, m, s1, s2) => a * Math.exp(-.5 * ((x - m) * (x < m ? s1 : s2)) ** 2);
  const X = l => g(l, .362, 442, .0624, .0374) + g(l, 1.056, 599.8, .0264, .0323) + g(l, -.065, 501.1, .0490, .0382);
  const Y = l => g(l, .821, 568.8, .0213, .0247) + g(l, .286, 530.9, .0613, .0322);
  const Z = l => g(l, 1.217, 437, .0845, .0278) + g(l, .681, 459, .0385, .0725);
  const rgb = (x, y, z) => [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .2040 * y + 1.0570 * z];
  const sum = f => { let x = 0, y = 0, z = 0; for (let l = 385; l <= 745; l += 5) { const w = f(l); x += w * X(l); y += w * Y(l); z += w * Z(l); } return [x, y, z]; };
  const one = sum(() => 1), white = rgb(...one.map(v => v / one[1])), out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const G = i / (n - 1) * max, c = rgb(...sum(l => Math.sin(Math.PI * G / l) ** 2).map(v => v / one[1]));
    for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.max(0, c[j] / white[j]);
    out[i * 4 + 3] = 1;
  }
  return out;
}

function Ice(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const floats = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const tex = (w, h, inner, fmt, type, data, min, mag, wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
  gl.bindVertexArray(gl.createVertexArray());
  const N = 1024, L = 256;
  // the slate, once
  const slateP = prog(SLATE), slateT = tex(N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, slateT, 0);
  gl.viewport(0, 0, N, N); gl.useProgram(slateP.p); gl.uniform1f(slateP.u.uN, N); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, slateT); gl.generateMipmap(gl.TEXTURE_2D);
  const lutT = tex(601, 1, gl.RGBA16F, gl.RGBA, gl.FLOAT, lut(601, 1200), gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
  const stateT = tex(256, 4, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
  const calcT = tex(251, 48, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
  const maskT = tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4), gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
  const lightT = floats ? tex(L, L, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE) : tex(L, L, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lightT, 0);
  gl.generateMipmap(gl.TEXTURE_2D);
  const main = prog(MAIN), u = main.u;
  gl.useProgram(main.p);
  [['uState', stateT], ['uSlate', slateT], ['uLut', lutT], ['uMask', maskT], ['uLight', lightT], ['uCalc', calcT]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); });
  return {
    gl, state: new Float32Array(256 * 4 * 4),
    mask(cv) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, maskT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); },
    /* v.panes: for each window its middle, its width and its foot, in metres, and how far it stands open; v.sum: the first window shows the
       calculation, v.calc 48 x 251 values; v.box: draw only so wide and so high, in the lower left corner of the canvas, for the slices above the mountain */
    draw(v) {
      const [a, b] = v.panes, box = v.box || [canvas.width, canvas.height]; gl.useProgram(main.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stateT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 4, gl.RGBA, gl.FLOAT, this.state);
      if (v.sum) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, calcT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 251, 48, gl.RGBA, gl.FLOAT, v.calc); }
      const left = Math.min(a.x - a.w / 2, b.x - b.w / 2) - 1.2, right = Math.max(a.x + a.w / 2, b.x + b.w / 2) + 1.2, reg = [left, -.5, right - left, 24.5];
      gl.uniform4f(u.uGeo, a.x, a.w, b.x, b.w); gl.uniform2f(u.uBottom, a.foot, b.foot); gl.uniform2f(u.uOpen, a.open, b.open); gl.uniform4f(u.uReg, ...reg); gl.uniform1f(u.uOne, v.one || 0); gl.uniform1f(u.uSum, v.sum ? 1 : 0);
      gl.uniform1f(u.uAng, v.angle); gl.uniform1f(u.uYear, v.year); gl.uniform1f(u.uMelt, v.melt); gl.uniform1f(u.uGate, v.gate); gl.uniform1f(u.uExpo, v.expo == null ? 1 : v.expo); gl.uniform3f(u.uSky, ...v.sky);
      // first the light the ice sends into the place, small and blurred
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, L, L); gl.uniform1i(u.uLit, 1); gl.uniform2f(u.uRes, L, L); gl.uniform4f(u.uCam, 0, 0, 10, 0);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, lightT); gl.generateMipmap(gl.TEXTURE_2D);
      // then the place
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, box[0], box[1]); gl.uniform1i(u.uLit, 0); gl.uniform2f(u.uRes, box[0], box[1]);
      gl.uniform4f(u.uCam, v.cx, v.top, v.ppm, v.floor); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
window.CROSSED = { Ice, lut };
})();

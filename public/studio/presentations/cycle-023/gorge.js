/* CRY WATER — the gorge. The Studio's own renderer in WebGL2, no library.
   The water is the record: every scrap of white at height y left the edge t(y) seconds ago, and it is as strong as the
   record was at that moment. So a stop is a gap that falls. */
(function (root) {
  "use strict";
  var CRY = root.CRY = root.CRY || {};

  var SIDE = 60, OURS = 2 * SIDE, ALL = OURS + 1;         // sixty falls a wall, ours at the head
  var HALFGORGE = 26, PITCH = 7.4, FIRSTZ = 26, POSTX = 12.5;
  var HEAD = 150, HEADHALF = 19;                          // our edge: metres high, half its width
  var VT = 34, G = 9.81;                                  // broken water stops speeding up at about 34 m/s
  var RATE = 64, ROWS = 512;                              // the ring holds the last eight seconds of the edge

  function fallTime(d) { return VT / G * Math.acosh(Math.exp(G * (d + 0.1) / (VT * VT))); }

  /* ---------- a little noise for the shape of the rock ---------- */
  function hash(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
  }
  function fallZ(i) { return FIRSTZ + PITCH * i; }
  function rimHeight(side, z) { return 60 + 13 * noise(z * 0.021 + side * 9.3, 4.2) + 3 * noise(z * 0.11, side * 5 + 1.5); }
  function wallX(side, z, y) {
    var k = (z - FIRSTZ) / PITCH, rib = 0.5 - 0.5 * Math.cos(2 * Math.PI * k);
    var low = (noise(z * 0.03 + side * 31, y * 0.02 + 3) - 0.5) * 7 + (noise(z * 0.12 + side * 17, y * 0.05) - 0.5) * 2.4;
    return side * (HALFGORGE + low + y * 0.055 - rib * 1.5);
  }
  function headRim(x) {
    var a = Math.abs(x), notch = a < HEADHALF ? 0 : Math.min(1, (a - HEADHALF) / 9);
    var far = Math.max(0, a - 34) / 95;
    return HEAD + notch * (7 + 9 * noise(x * 0.11 + 40, 2.2)) - 78 * far * far * (3 - 2 * Math.min(1, far)) * 0.6 + (noise(x * 0.5, 9) - 0.5) * 1.6 * notch;
  }
  function headZ(x, y) {
    var bed = Math.min(1, Math.max(0, (Math.abs(x) - 17) / 14)); bed = 0.12 + 0.88 * bed * bed * (3 - 2 * bed);
    return -1.5 + 0.0065 * x * x * (Math.abs(x) < 60 ? 1 : 3600 / (x * x)) + (noise(x * 0.05 + 7, y * 0.03) - 0.5) * 6 * bed + (noise(x * 0.2, y * 0.09 + 5) - 0.5) * 2.2 * bed - y * 0.02;
  }

  var LINES = 10;                                          // rows of lettering for the backs of the chairs, three to a row

  /* ---------- shaders ---------- */
  var HEADER = "#version 300 es\nprecision highp float;precision highp sampler2D;precision highp int;\n";
  var COMMON = [
    "uniform vec3 uCam;uniform vec2 uWet;uniform float uNow;uniform float uFlip;uniform sampler2D uN;uniform sampler2D uRing;uniform float uVeil;",
    "const float VT=34.,GR=9.81;",
    "float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/256.,0.).r;}",
    "float flow(float idx,float tau){float r=max(tau,0.)*64.;float i=floor(r);float f=r-i;int a=int(mod(i,512.)),b=int(mod(i+1.,512.));",
    " return mix(texelFetch(uRing,ivec2(int(idx),a),0).r,texelFetch(uRing,ivec2(int(idx),b),0).r,f);}",
    "vec3 air(vec3 dir){vec3 d=normalize(dir);d.y=abs(d.y);",
    " vec3 c=mix(vec3(.405,.475,.515),vec3(.60,.665,.695),smoothstep(-.05,.70,d.y));",
    " float g=max(0.,dot(d,normalize(vec3(0.,.42,-1.))));",
    " c+=vec3(.455,.35,.205)*pow(g,7.)+vec3(.22,.16,.080)*pow(g,30.);",
    /* where the head is closed the mist drifts. It is drawn as light and shade in the mist alone, so nothing shows through */
    " if(uVeil>.01){float a=n2(vec2(d.x*4.2+uNow*.050,d.y*3.1-uNow*.034)),b=n2(vec2(d.x*10.5-uNow*.070+a*1.6,d.y*7.3-uNow*.055)),e=n2(vec2(d.x*27.+uNow*.06,d.y*17.-uNow*.12));c*=1.-uVeil*.34*smoothstep(.34,.80,a*.50+b*.36+e*.14);}",
    " return c;}",
    "float mist(vec3 p){vec3 c=vec3(uCam.x,abs(uCam.y),uCam.z);vec3 q=vec3(p.x,abs(p.y),p.z);float L=distance(c,q);",
    " float wet=mix(uWet.x,uWet.y,smoothstep(-9.,9.,p.x));",
    " float a=.00062+.00070*wet,b=.0004+.0040*wet,h=10.;float dy=q.y-c.y;",
    " float k=abs(dy)<.05?exp(-c.y/h):h*(exp(-c.y/h)-exp(-q.y/h))/dy;",
    " float s=L*(a+b*k);",
    " s+=uVeil*smoothstep(70.,14.,p.z)*3.4*smoothstep(-20.,40.,c.z-p.z);",
    " return 1.-exp(-s);}"
  ].join("\n");

  var VS_ROCK = HEADER + "layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;uniform mat4 uVP;uniform float uFlip;out vec3 vP;out vec3 vN;out vec2 vU;void main(){vP=aP;vN=aN;vU=aU;gl_Position=uVP*vec4(aP.x,aP.y*uFlip,aP.z,1.);}";
  var FS_ROCK = HEADER + COMMON + [
    "in vec3 vP;in vec3 vN;in vec2 vU;out vec4 o;uniform sampler2D uRock;uniform float uHead;uniform vec4 uBare[30];",
    "void main(){",
    " vec4 r=texture(uRock,vU);vec4 big=texture(uRock,vU*.171+vec2(.37,.11));",
    " vec3 T=uHead>.5?vec3(1.,0.,0.):vec3(0.,0.,1.);vec3 N=normalize(vN);vec2 nn=r.rg*2.-1.;",
    " vec3 n=normalize(N+T*nn.x*2.3+vec3(0.,1.,0.)*nn.y*1.7);",
    " float top=uHead>.5?150.:66.;float up=clamp(vP.y/top,0.,1.);",
    " float open=.16+.84*pow(up,.85);",
    " float sky=.42+.58*n.y;float head=max(0.,dot(n,normalize(vec3(0.,.35,-1.))))*(uHead>.5?0.:1.);float mouth=max(0.,dot(n,normalize(vec3(0.,.25,1.))));",
    " float ao=mix(.16,1.,r.b);",
    " vec3 alb=mix(vec3(.012,.015,.018),vec3(.098,.094,.086),r.a*r.a*.8+.2*r.a)*(.45+1.05*big.a);",
    " float ledge=smoothstep(.18,.62,nn.y);alb=mix(alb,vec3(.105,.115,.060)*(.6+.8*big.b),ledge*.75);",
    " float near;if(uHead>.5){near=1.-smoothstep(14.,24.,abs(vP.x));}else{float k=(vP.z-" + FIRSTZ.toFixed(1) + ")/" + PITCH.toFixed(1) + ";near=1.-smoothstep(.16,.42,abs(k-floor(k+.5)));}",
    " float wet=near*(.75+.25*big.a);alb*=mix(1.,.55,wet);",
    " if(uHead<.5){float k=(vP.z-" + FIRSTZ.toFixed(1) + ")/" + PITCH.toFixed(1) + ",at=floor(k+.5);if(at>-.5&&at<59.5){int i=int(at)+(vP.x>0.?60:0);float bare=uBare[i/4][i%4],off=abs(k-at)+(n2(vec2(vP.y*.16,at*3.1))-.5)*.16;float bed=bare*(1.-smoothstep(.16,.29,off))*(.62+.38*n2(vec2(k*46.,vP.y*.11)));alb=mix(alb,vec3(.56,.53,.455)*(.55+.60*big.a)*(.50+.50*r.a),bed*.94);wet*=1.-bed;}}",
    " vec3 light=vec3(.82,.94,1.)*sky*open*1.45+vec3(1.,.88,.70)*head*1.9*(.30+.70*up)+vec3(.80,.90,1.)*mouth*.40*(.4+.6*up);",
    " vec3 c=alb*light*ao;",
    " vec3 V=normalize(vec3(uCam.x,uCam.y*uFlip,uCam.z)-vP);float fr=pow(1.-max(0.,dot(V,n)),4.);",
    " c+=air(reflect(-V,n))*(fr*.22+.018)*(.25+.75*wet)*ao*(.3+.7*up);",
    " float m=mist(vP);vec3 dir=vP-vec3(uCam.x,uCam.y*uFlip,uCam.z);",
    " o=vec4(mix(c,air(dir),m),1.);}"
  ].join("\n");

  var VS_FALL = HEADER + COMMON + [
    "layout(location=0) in vec2 aQ;layout(location=1) in vec4 iA;layout(location=2) in vec4 iB;uniform mat4 uVP;",
    "out float vT;out vec2 vQ;out vec3 vP;out float vD;flat out vec4 vA;flat out vec4 vB;",
    "void main(){float kind=iB.w;float H=iA.z;float d=H*pow(aQ.y,1.2);vec3 c;",
    " float t=VT/GR*acosh(exp(GR*(d+.1)/(VT*VT)));",
    " float out_=1.75*t*(1.-.055*t);",
    " if(kind<.5){c=vec3(iA.x+iB.z*(.35+out_),H-d,iA.y);vec2 v=normalize(c.xz-uCam.xz);vec2 r=vec2(-v.y,v.x);c.xz+=r*aQ.x*iA.w*(.62+.24*t);}",
    " else if(kind<1.5){c=vec3(aQ.x*iA.w*(1.+.012*t),H-d,iA.y+.5+out_*1.3-1.1*(1.-aQ.x*aQ.x));}",
    " else{d=(H+30.)*aQ.y;float y=H+30.-d;c=vec3(aQ.x*iA.w*(1.16-.30*smoothstep(0.,H,y)+.08*sin(y*.05+aQ.x*2.)),y,iA.y+3.5+9.*(1.-smoothstep(0.,H,y))-smoothstep(H-6.,H+30.,y)*30.);t=y/27.;}",
    " vT=t;vQ=aQ;vA=iA;vB=iB;vP=c;vD=d;gl_Position=uVP*vec4(c.x,c.y*uFlip,c.z,1.);}"
  ].join("\n");
  var FS_FALL = HEADER + COMMON + [
    "in float vT;in vec2 vQ;in vec3 vP;in float vD;flat in vec4 vA;flat in vec4 vB;out vec4 o;",
    "void main(){float tau=uNow-vT;float idx=vB.x,seed=vB.y,kind=vB.w;float lag=(n2(vec2(vQ.x*vA.w*(kind<.5?3.1:1.1)+seed*7.,3.))-.5)*.75+(n2(vec2(vQ.x*vA.w*(kind<.5?9.:3.7)+seed*3.,8.))-.5)*.35;float q=flow(idx,min(tau+lag*min(1.,vT*1.6),uNow));",
    " float up=0.;if(kind>1.5){q=-q*4.6;up=1.;}",
    " float c=q/17.;if(c<.006)discard;",
    " float H=vA.z,X=vQ.x*vA.w;float e=vT/6.;",
    " float ours=step(.5,kind);",
    " float f1=mix(1.1,.34,ours),f2=mix(3.2,1.15,ours),f3=mix(9.,4.2,ours);",
    " X+=(n2(vec2(seed+vQ.y*3.,tau*.7))-.5)*mix(.5,1.3,ours)*vQ.y;",
    " float a1=n2(vec2(X*f1+seed*13.,tau*.95)),a2=n2(vec2(X*f2+seed*29.+a1,tau*2.3)),a3=n2(vec2(X*f3+seed*7.,tau*5.5)),a4=n2(vec2(X*f3*1.25+seed*3.,tau*.42)),a5=n2(vec2(X*f3*3.1+seed*11.,tau*.8));",
    " float ph=fract(tau*.85+n2(vec2(X*f2*.8+seed*5.,2.))*5.+n2(vec2(X*f3*.7+seed,7.))*.8);float comet=smoothstep(0.,.14,ph)*pow(1.-ph,1.4);",
    " float f=a1*.30+a2*.25+a3*.08+a4*.20+a5*.09+comet*.22;",
    " float notch=n2(vec2(X*.42+3.7+seed,9.))*.6+n2(vec2(X*1.7+1.3+seed,4.))*.4;",
    " float want=clamp(mix(pow(c,1.5),c,ours),0.,1.75);",
    " float th=mix(.80,.30,smoothstep(0.,1.45,want))-(notch-.5)*.62*(1.-smoothstep(.0,1.35,want));",
    " float a=smoothstep(th-.05,th+.20,f);",
    " float edge=smoothstep(1.,mix(.55,.90,ours),abs(vQ.x)+(a2-.5)*mix(.55,.10,ours));",
    " float veil=smoothstep(0.,1.,c)*(.30+.30*a1)*edge;",
    " a=mix(a*edge,max(a*edge*.72,veil),smoothstep(.05,1.,e)*.85);",
    " a*=smoothstep(.0,.10,c);",
    " float thick=a*(.45+.55*min(1.,c));",
    " vec3 shade=mix(vec3(.33,.40,.44),vec3(1.02,1.02,1.0),clamp(.10+1.02*(a1*.30+a2*.30+a4*.30+a5*.20)*mix(.70,1.20,a),0.,1.));",
    " float open=.62+.38*clamp(vP.y/H,0.,1.);shade*=open;",
    " float foot=smoothstep(0.,mix(4.,14.,ours),vP.y);a*=mix(.55,1.,foot);",
    " if(up>.5){float s1=n2(vec2(X*.55+5.,tau*1.4)),s2=n2(vec2(X*1.9+9.,tau*2.2)),s3=n2(vec2(X*6.,tau*3.6));float w=s1*.45+s2*.35+s3*.20;a=smoothstep(.40,.78,w)*min(1.,c)*smoothstep(1.,.62,abs(vQ.x)+(s1-.5)*.5)*.80*smoothstep(0.,22.,vP.y)*(1.-smoothstep(H-2.,H+28.,vP.y));shade=mix(vec3(.55,.62,.66),vec3(.98),w)*open;}",
    " float m=mist(vP);vec3 dir=vP-uCam;vec3 col=mix(shade,air(dir),m);",
    " float nearFade=smoothstep(1.5,7.,distance(vP,uCam));a*=mix(.97,.90,m)*nearFade;",
    " o=vec4(col*a,a);}"
  ].join("\n");

  var VS_PUFF = HEADER + COMMON + [
    "layout(location=0) in vec2 aQ;layout(location=1) in vec4 iA;layout(location=2) in vec4 iB;uniform mat4 uVP;",
    "out vec2 vQ;out vec3 vP;flat out vec4 vB;flat out float vAmt;",
    "void main(){vec3 c=iA.xyz;float s=iA.w;vec2 v=normalize(c.xz-uCam.xz);vec2 r=vec2(-v.y,v.x);",
    " float q=flow(iB.x,uNow-iB.z);vAmt=smoothstep(0.,1.4,q/17.)*iB.w;",
    " s*=.72+.38*clamp(q/17.,0.,1.7);",
    " vec2 k=aQ*s;c.xz+=r*k.x;c.y+=k.y*.72+.1*s;vQ=aQ;vP=c;vB=iB;gl_Position=uVP*vec4(c,1.);}"
  ].join("\n");
  var FS_PUFF = HEADER + COMMON + [
    "in vec2 vQ;in vec3 vP;flat in vec4 vB;flat in float vAmt;out vec4 o;",
    "void main(){if(vAmt<.004)discard;float r=length(vQ);if(r>1.)discard;float s=vB.y;",
    " float t=uNow*.22;float a=n2(vQ*2.1+vec2(s*17.,s*5.-t*1.3)),b=n2(vQ*5.2+vec2(s*3.+t*.4,-t*2.4)),c=n2(vQ*11.+vec2(s*9.,-t*4.));",
    " float d=a*.55+b*.30+c*.15;float al=smoothstep(1.,.05,r+(d-.5)*.55);al*=al*(.45+.9*d);",
    " al*=vAmt*smoothstep(-.6,1.6,vP.y)*smoothstep(3.,16.,distance(vP,uCam));",
    " vec3 col=mix(vec3(.58,.655,.695),vec3(.96,.97,.97),d);float m=mist(vP);col=mix(col,air(vP-uCam),m*.8);",
    " al=clamp(al,0.,.96);o=vec4(col*al,al);}"
  ].join("\n");

  var VS_FLOOR = HEADER + "layout(location=0) in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}";
  var FS_FLOOR = HEADER + COMMON + [
    "in vec3 vP;out vec4 o;uniform sampler2D uMirror;uniform vec2 uRes;uniform float uSideT;uniform float uHeadT;",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=vP.xz;vec3 V=uCam-vP;float L=length(V);",
    " float a=n2(p*vec2(.55,.24)+vec2(0.,-uNow*.55)),b=n2(p*vec2(1.7,.8)+vec2(7.,-uNow*1.15)),c=n2(p*vec2(5.5,2.6)+vec2(3.,-uNow*2.3)),d=n2(p*vec2(1.2,.5)+vec2(31.,-uNow*.8));",
    " float calm=1./(1.+L*.035);",
    " vec2 w=vec2((a-.5)*.9+(b-.5)*.7+(c-.5)*.35,(d-.5)*1.1+(b-.5)*.9+(c-.5)*.5);",
    " vec2 k=w*vec2(.022,.055)*(.25+calm);",
    " vec3 r=texture(uMirror,uv+k).rgb*.40+texture(uMirror,uv+k*1.7+vec2(0.,.010*calm)).rgb*.24+texture(uMirror,uv+k*.5-vec2(0.,.014*calm)).rgb*.22+texture(uMirror,uv+k*2.6-vec2(.0,.022*calm)).rgb*.14;",
    " float cs=max(0.,normalize(V).y);cs=clamp(cs+(b-.5)*.10*calm+(c-.5)*.08*calm,0.,1.);float F=.03+.97*pow(1.-cs,4.2);",
    " vec3 body=vec3(.020,.034,.038)+vec3(.02,.03,.03)*a;",
    " vec3 col=mix(body,r*.93,F);",
    " float side=step(0.,p.x);float i=clamp(floor((p.y-" + FIRSTZ.toFixed(1) + ")/" + PITCH.toFixed(1) + "+.5),0.,59.);",
    " float q=flow(i+side*60.,uNow-uSideT)/17.;float gate=step(12.,p.y);",
    " float dx=abs(abs(p.x)-19.);float dz=(p.y-(" + FIRSTZ.toFixed(1) + "+i*" + PITCH.toFixed(1) + "))/3.3;",
    " float fo=gate*q*exp(-dx*dx*.045)*(1.-.55*dz*dz);float qh=flow(120.,uNow-uHeadT)/17.;fo+=max(0.,qh)*1.5*smoothstep(58.,16.,p.y);",
    " float lace=n2(p*vec2(1.4,1.1)+vec2(0.,-uNow*1.4))*.5+n2(p*vec2(3.8,3.)+vec2(5.,-uNow*2.4))*.32+c*.25;",
    " float foam=smoothstep(.80-.62*clamp(fo,0.,1.),1.25-.45*clamp(fo,0.,1.),lace+.12*fo);",
    " col=mix(col,vec3(.70,.755,.775),foam*.80*smoothstep(.02,.30,fo));",
    " float m=mist(vP);col=mix(col,air(vP-uCam),m);o=vec4(col,1.);}"
  ].join("\n");

  var VS_POST = HEADER + COMMON + [
    "layout(location=0) in vec2 aQ;layout(location=1) in vec4 iA;layout(location=2) in vec4 iB;layout(location=3) in float iL;uniform mat4 uVP;uniform float uGlow;",
    "out vec2 vQ;out vec3 vP;flat out float vL;flat out float vS;",
    "void main(){vec3 c=iA.xyz;vec2 v=normalize(c.xz-uCam.xz);vec2 r=vec2(-v.y,v.x);vL=iL;vS=iB.x;",
    " if(uGlow<.5){float s=iA.w;c.xz+=r*aQ.x*1.15*s;c.y=(aQ.y*.5+.5)*4.1*s;vQ=vec2(aQ.x*1.15,(aQ.y*.5+.5)*4.1);}",
    " else{float s=iA.w*(3.4+iL*2.2);c.y=3.72*iA.w;c.xz+=r*aQ.x*s;c.y+=aQ.y*s;vQ=aQ;}",
    " vP=c;gl_Position=uVP*vec4(c.x,c.y*uFlip,c.z,1.);}"
  ].join("\n");
  var FS_POST = HEADER + COMMON + [
    "in vec2 vQ;in vec3 vP;flat in float vL;flat in float vS;out vec4 o;uniform float uGlow;",
    "float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}",
    "void main(){float m=mist(vP);vec3 A=air(vP-uCam);",
    " if(uGlow>.5){if(vL<.01)discard;float r=length(vQ);float g=exp(-r*r*7.)*.50+exp(-r*r*48.)*.9;g*=smoothstep(4.,14.,distance(vP,uCam))*.85+.15;g*=vL*(1.-m*.35)*smoothstep(1.,.6,r);",
    "  vec3 c=mix(vec3(1.,.16,.03),vec3(1.,.62,.36),exp(-r*r*70.));o=vec4(c*g,g*.62);return;}",
    " vec2 p=vQ;float w=fwidth(p.y)*1.1+.001;",
    " float pole=box(p-vec2(0.,1.7),vec2(.05,1.7));",
    " float y=p.y-3.08;float x=p.x*vS;float fl=.085+.24*smoothstep(-.1,.72,x)*smoothstep(-.1,.72,x);",
    " float horn=max(abs(y)-fl,box(vec2(x-.27,0.),vec2(.45,1.)));",
    " float cap=box(p-vec2(0.,3.44),vec2(.13,.05));float lamp=length((p-vec2(0.,3.72))*vec2(1.,.82))-.165;",
    " float d=min(min(pole,horn),cap);float a=1.-smoothstep(-w,w,d);",
    " float belly=clamp(.5-y/(2.*fl+.001),0.,1.);vec3 c=vec3(.055,.062,.068)+vec3(.10,.105,.11)*(1.-belly)*step(horn,w);",
    " c=mix(c,vec3(.24,.245,.24),smoothstep(.62,.70,x)*step(horn,w));c+=vec3(.05)*step(pole,w)*smoothstep(-.05,.0,-p.x);",
    " float la=1.-smoothstep(-w,w,lamp);vec3 lc=mix(vec3(.075,.030,.024),vec3(1.9,.42,.12),vL);lc+=vec3(.25)*smoothstep(.11,.02,length(p-vec2(-.05,3.79)))*(.25+vL);",
    " c=mix(c,lc,la);a=max(a,la);if(a<.02)discard;",
    " c=mix(c,A,m*(1.-.55*la*vL));o=vec4(c*a,a);}"
  ].join("\n");

  /* a chair: white-painted wood standing in the river, its back turned to whoever comes up the gorge. Its height above the
     water, its place and which cell of the lettering it carries come with it. What lies below the water is not drawn. */
  var VS_CHAIR = HEADER + "layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aU;uniform mat4 uVP;uniform float uFlip;uniform vec4 uAt;out vec3 vP;out vec3 vN;out vec3 vU;void main(){float c=cos(uAt.w),s=sin(uAt.w);vec3 p=aP*1.25;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+vec3(uAt.x,uAt.z,uAt.y);vP=p;vN=vec3(c*aN.x+s*aN.z,aN.y,-s*aN.x+c*aN.z);vU=aU;gl_Position=uVP*vec4(p.x,p.y*uFlip,p.z,1.);}";
  var FS_CHAIR = HEADER + COMMON + [
    "in vec3 vP;in vec3 vN;in vec3 vU;out vec4 o;uniform sampler2D uText;uniform vec3 uCell;uniform vec3 uLamp;",
    "void main(){if(vP.y<0.)discard;vec3 n=normalize(vN);",
    " float g=n2(vec2(vP.x+vP.z,vP.y)*vec2(3.,26.))*.6+n2(vec2(vP.x-vP.z,vP.y)*vec2(11.,3.))*.4;",
    " vec3 alb=vec3(.80,.80,.77)*(.80+.26*g);",
    " if(vU.z>.5&&vU.z<1.5){alb=texture(uText,vec2((uCell.x+vU.x)/3.,(uCell.y+vU.y)/" + LINES + ".)).rgb;alb*=alb*(.90+.12*g);}",
    " else if(vU.z>1.5&&vU.z<2.5)alb=vec3(.05,.05,.05);",
    " float soaked=step(1.5,uCell.z),wet=max(1.-smoothstep(.15,.95,vP.y+.3*g),soaked*(.80+.20*smoothstep(.3,.7,n2(vec2((vP.x+vP.z)*9.,vP.y*1.6+uNow*1.2)))));if(soaked>.5&&vU.z>.5&&vU.z<1.5){float run=smoothstep(.42,.70,n2(vec2(vU.x*17.,vP.y*2.2+uNow*1.1))*.65+n2(vec2(vU.x*43.+9.,vP.y*3.4+uNow*1.9))*.35);alb*=mix(.60,.34,run);}else alb*=mix(1.,mix(.42,.17,soaked),wet);",
    " vec3 light=vec3(.82,.94,1.)*(.46+.54*n.y)*.86+vec3(1.,.88,.70)*max(0.,dot(n,normalize(vec3(0.,.35,-1.))))*1.15+vec3(.86,.94,1.)*max(0.,dot(n,normalize(vec3(0.,.25,1.))))*.44;",
    " light+=vec3(1.,.55,.20)*step(.5,uCell.z)*(1.-soaked)*2.6*exp(-3.2*length(vP-uLamp))*step(vU.z,.5);",
    " vec3 back=normalize(vec3(uCam.x,uCam.y*uFlip,uCam.z)-vP);light+=soaked*vec3(.8,.92,1.)*pow(max(0.,dot(reflect(-back,n),normalize(vec3(0.,.55,-1.)))),5.)*5.;",
    " vec3 c=alb*light;if(vU.z>2.5)c=vec3(2.6,1.55,.62);float m=mist(vP);o=vec4(mix(c,air(vP-vec3(uCam.x,uCam.y*uFlip,uCam.z)),m*(vU.z>2.5?.4:1.)),1.);}"
  ].join("\n");

  var VS_FULL = HEADER + "layout(location=0) in vec2 aQ;out vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ,0.9999,1.);}";
  var FS_SKY = HEADER + COMMON + [
    "in vec2 vQ;out vec4 o;uniform mat4 uInv;",
    "void main(){vec4 p=uInv*vec4(vQ,1.,1.);vec3 d=normalize(p.xyz/p.w-uCam);d.y*=uFlip;",
    " float c=n2(d.xy*vec2(3.,7.)/(abs(d.z)+.4)+vec2(uNow*.01,0.))*.6+n2(d.xy*vec2(8.,17.)/(abs(d.z)+.4)+vec2(uNow*.02,4.))*.4;",
    " o=vec4(air(d)*(.965+.07*c),1.);}"
  ].join("\n");
  var FS_POSTFX = HEADER + [
    "in vec2 vQ;out vec4 o;uniform sampler2D uScene;uniform vec2 uRes;uniform float uNow;uniform float uDim;",
    "float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}",
    "void main(){vec2 uv=vQ*.5+.5;vec3 c=texture(uScene,uv).rgb;",
    " vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;b+=max(vec3(0.),texture(uScene,uv+vec2(cos(a),sin(a)*uRes.x/uRes.y)*.011).rgb-.92);}c+=b*.09;",
    " c=c/(1.+max(vec3(0.),c-.75)*.42);",
    " c=pow(max(c,0.),vec3(1./2.2));",
    " c=mix(c,c*c*(3.-2.*c),.22);",
    " vec2 v=vQ*vec2(.82,.92);c*=1.-.16*smoothstep(.45,1.5,dot(v,v));",
    " c+=(h(gl_FragCoord.xy+fract(uNow)*61.)-.5)*.022;",
    " c=mix(c,vec3(.93,.94,.94),uDim);",
    " o=vec4(c,1.);}"
  ].join("\n");

  /* the rock itself: basalt in columns, drawn once into a picture that repeats */
  var FS_BASALT = HEADER + [
    "in vec2 vQ;out vec4 o;",
    "float h1(float n){return fract(sin(n*91.345)*47453.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h2(mod(i,per)),b=h2(mod(i+vec2(1.,0.),per)),c=h2(mod(i+vec2(0.,1.),per)),d=h2(mod(i+vec2(1.),per));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}",
    "float fbm(vec2 p,vec2 per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}",
    "const float NC=44.;",
    "vec2 rock(vec2 uv){float bend=(fbm(uv*vec2(2.,3.),vec2(2.,3.))-.5)*1.1+(vn(uv*vec2(22.,60.),vec2(22.,60.))-.5)*.09;",
    " float s=uv.x*NC+bend;float id=floor(s);float b0=id+.62*(h1(mod(id,NC))-.5),b1=id+1.+.62*(h1(mod(id+1.,NC))-.5);",
    " if(s<b0){b1=b0;id-=1.;b0=id+.62*(h1(mod(id,NC))-.5);}else if(s>=b1){b0=b1;id+=1.;b1=id+1.+.62*(h1(mod(id+1.,NC))-.5);}",
    " float I=mod(id,NC);float u=(s-b0)/(b1-b0);float u1=.18+.22*h1(I+7.),u2=.62+.24*h1(I+19.);",
    " float face=u<u1?mix(.0,1.,u/u1):u<u2?1.-.10*(u-u1)/(u2-u1):mix(.9,.0,(u-u2)/(1.-u2));",
    " float K=5.;float y=uv.y*K+h1(I+3.)*K+.25*(vn(uv*vec2(NC,9.),vec2(NC,9.))-.5);float seg=mod(floor(y),K),fy=fract(y);",
    " float cut=.30+.45*h2(vec2(I,seg+40.));float sg=seg*2.+step(cut,fy);",
    " float group=vn(vec2(id/4.,uv.y*6.),vec2(NC/4.,6.));",
    " float back=h2(vec2(I,sg))*.95+group*1.5;",
    " float cr=fract(uv.y*K*4.+h1(I+11.)*4.);float crack=smoothstep(.0,.035,cr)*smoothstep(1.,.965,cr);",
    " float rough=fbm(uv*vec2(90.,120.),vec2(90.,120.));",
    " float H=face*.80+back+rough*.20-(1.-crack)*.09;",
    " float alb=.35+.5*fbm(uv*vec2(12.,9.),vec2(12.,9.))+.28*(h2(vec2(I,sg+7.))-.5)+.4*(rough-.5);",
    " return vec2(H,alb*mix(.72,1.,crack));}",
    "void main(){vec2 uv=vQ*.5+.5;float e=1./1024.;vec2 c=rock(uv);float hx=rock(uv+vec2(e,0.)).x-rock(uv-vec2(e,0.)).x,hy=rock(uv+vec2(0.,e)).x-rock(uv-vec2(0.,e)).x;",
    " float M=2.*e*52.8;vec2 g=-vec2(hx,hy)/M;g=g/(1.+length(g)*.55);",
    " o=vec4(clamp(g*.5+.5,0.,1.),smoothstep(.15,2.5,c.x),clamp(c.y,0.,1.));}"
  ].join("\n");

  /* ---------- small matrix kit ---------- */
  function perspective(fovy, asp, n, f) { var t = 1 / Math.tan(fovy / 2), q = 1 / (n - f); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * q, -1, 0, 0, 2 * f * n * q, 0]); }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function view(cam) {
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var f = [sy * cp, sp, -cy * cp], r = [cy, 0, sy], u = [-sy * sp, cp, cy * sp];
    var e = [cam.x, cam.y, cam.z], d = function (a) { return -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); };
    return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, d(r), d(u), -d(f), 1]);
  }
  function invert(m) {
    var a = m, b = new Float32Array(16), o = [], i;
    var s0 = a[0] * a[5] - a[4] * a[1], s1 = a[0] * a[6] - a[4] * a[2], s2 = a[0] * a[7] - a[4] * a[3], s3 = a[1] * a[6] - a[5] * a[2], s4 = a[1] * a[7] - a[5] * a[3], s5 = a[2] * a[7] - a[6] * a[3];
    var c5 = a[10] * a[15] - a[14] * a[11], c4 = a[9] * a[15] - a[13] * a[11], c3 = a[9] * a[14] - a[13] * a[10], c2 = a[8] * a[15] - a[12] * a[11], c1 = a[8] * a[14] - a[12] * a[10], c0 = a[8] * a[13] - a[12] * a[9];
    var D = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
    o[0] = (a[5] * c5 - a[6] * c4 + a[7] * c3); o[1] = (-a[1] * c5 + a[2] * c4 - a[3] * c3); o[2] = (a[13] * s5 - a[14] * s4 + a[15] * s3); o[3] = (-a[9] * s5 + a[10] * s4 - a[11] * s3);
    o[4] = (-a[4] * c5 + a[6] * c2 - a[7] * c1); o[5] = (a[0] * c5 - a[2] * c2 + a[3] * c1); o[6] = (-a[12] * s5 + a[14] * s2 - a[15] * s1); o[7] = (a[8] * s5 - a[10] * s2 + a[11] * s1);
    o[8] = (a[4] * c4 - a[5] * c2 + a[7] * c0); o[9] = (-a[0] * c4 + a[1] * c2 - a[3] * c0); o[10] = (a[12] * s4 - a[13] * s2 + a[15] * s0); o[11] = (-a[8] * s4 + a[9] * s2 - a[11] * s0);
    o[12] = (-a[4] * c3 + a[5] * c1 - a[6] * c0); o[13] = (a[0] * c3 - a[1] * c1 + a[2] * c0); o[14] = (-a[12] * s3 + a[13] * s1 - a[14] * s0); o[15] = (a[8] * s3 - a[9] * s1 + a[10] * s0);
    for (i = 0; i < 16; i++) b[i] = o[i] * D;
    return b;
  }

  /* ---------- meshes ---------- */
  function grid(nu, nv, at, uv) {
    var P = new Float32Array((nu + 1) * (nv + 1) * 3), N = new Float32Array(P.length), U = new Float32Array((nu + 1) * (nv + 1) * 2), I = new Uint32Array(nu * nv * 6), k = 0, i, j;
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var p = at(i / nu, j / nv), t = uv(p); var q = j * (nu + 1) + i; P.set(p, q * 3); U.set(t, q * 2); }
    var g = function (i, j) { i = Math.max(0, Math.min(nu, i)); j = Math.max(0, Math.min(nv, j)); var q = (j * (nu + 1) + i) * 3; return [P[q], P[q + 1], P[q + 2]]; };
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
      var a = g(i + 1, j), b = g(i - 1, j), c = g(i, j + 1), d = g(i, j - 1);
      var x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      var n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
      N.set([n[0] / l, n[1] / l, n[2] / l], (j * (nu + 1) + i) * 3);
    }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var o = j * (nu + 1) + i; I.set([o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1], k); k += 6; }
    return { P: P, N: N, U: U, I: I };
  }

  /* ---------- the renderer ---------- */
  function create(canvas, opt) {
    opt = opt || {};
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    var aniso = gl.getExtension("EXT_texture_filter_anisotropic"); gl.getExtension("EXT_color_buffer_float");
    var half = !!gl.getExtension("EXT_color_buffer_half_float") || !!gl.getExtension("EXT_color_buffer_float");

    function program(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + "\n" + s[1].split("\n").slice(0, 60).join("\n"));
        gl.attachShader(p, o);
      });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p: p, u: u };
    }
    function buffer(data, target, usage) { var b = gl.createBuffer(); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW); return b; }
    function attrib(b, loc, size, div) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(loc, div); }

    var prog = { rock: program(VS_ROCK, FS_ROCK), fall: program(VS_FALL, FS_FALL), puff: program(VS_PUFF, FS_PUFF), floor: program(VS_FLOOR, FS_FLOOR),
      post: program(VS_POST, FS_POST), sky: program(VS_FULL, FS_SKY), fx: program(VS_FULL, FS_POSTFX), basalt: program(VS_FULL, FS_BASALT), chair: program(VS_CHAIR, FS_CHAIR) };

    var quad = gl.createVertexArray(); gl.bindVertexArray(quad); attrib(buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), 0, 2);

    /* noise */
    var noiseTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, noiseTex);
    (function () { var r = CRY.ocean.rng(4711), d = new Uint8Array(256 * 256); for (var i = 0; i < d.length; i++) d[i] = Math.floor(r.u() * 256); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, d); })();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    /* basalt */
    var RS = opt.small ? 1024 : 2048, rockTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rockTex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(RS) + 1, gl.RGBA8, RS, RS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(opt.small ? 4 : 8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    (function () { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rockTex, 0); gl.viewport(0, 0, RS, RS); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog.basalt.p); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D, rockTex); gl.generateMipmap(gl.TEXTURE_2D); })();

    /* walls */
    var ZEND = fallZ(SIDE) + 70, TILE = 52.8;
    function mesh(m) { var v = gl.createVertexArray(); gl.bindVertexArray(v); attrib(buffer(m.P), 0, 3); attrib(buffer(m.N), 1, 3); attrib(buffer(m.U), 2, 2); buffer(m.I, gl.ELEMENT_ARRAY_BUFFER); return { v: v, n: m.I.length }; }
    var walls = [-1, 1].map(function (side) {
      return mesh(grid(520, 22, function (u, v) {
        var z = -8 + (ZEND + 8) * (side < 0 ? u : 1 - u), y = v * rimHeight(side, z);
        return [wallX(side, z, y), y - 0.6, z];
      }, function (p) { return [p[2] / TILE + (side > 0 ? 0.43 : 0), p[1] / TILE + (side > 0 ? 0.31 : 0)]; }));
    });
    var head = mesh(grid(220, 44, function (u, v) {
      var s = u * 2 - 1, x = 128 * s * (0.35 + 0.65 * s * s), y = v * headRim(x); return [x, y - 0.6, headZ(x, y)];
    }, function (p) { return [p[0] / TILE * 0.72 + 0.2, p[1] / TILE * 0.72]; }));
    var floor = gl.createVertexArray(); gl.bindVertexArray(floor); attrib(buffer(new Float32Array([-40, 0, -12, 40, 0, -12, -40, 0, ZEND, 40, 0, ZEND])), 0, 3);

    /* the falls */
    var SEG = 30, strip = []; for (var s = 0; s <= SEG; s++) strip.push(-1, s / SEG, 1, s / SEG);
    var stripB = buffer(new Float32Array(strip)), quadB = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    var falls = [], r0 = CRY.ocean.rng(99);
    for (var w = 0; w < 2; w++) for (var i = 0; i < SIDE; i++) {
      var side = w ? 1 : -1, z = fallZ(i), H = rimHeight(side, z) - 1.2, lip = wallX(side, z, H);
      falls.push({ idx: w * SIDE + i, side: side, z: z, H: H, lip: lip, width: 1.0 + 0.75 * r0.u(), seed: 1 + r0.u() * 50, T: fallTime(H) });
    }
    /* order: far to near, and with it the instance buffers */
    var order = falls.slice().sort(function (a, b) { return a.z - b.z; });
    var fA = new Float32Array((ALL + 1) * 4), fB = new Float32Array((ALL + 1) * 4), k = 0;
    fA.set([0, headZ(0, HEAD) + 1.2, HEAD, HEADHALF + 1.2], 0); fB.set([OURS, 3.3, 0, 1], 0);
    fA.set([0, headZ(0, HEAD) + 1.2, HEAD, HEADHALF], 4); fB.set([OURS, 8.8, 0, 2], 4);
    for (k = 0; k < order.length; k++) { var f = order[k]; fA.set([f.lip, f.z, f.H, f.width], (k + 2) * 4); fB.set([f.idx, f.seed, -f.side, 0], (k + 2) * 4); }
    var fallV = gl.createVertexArray(); gl.bindVertexArray(fallV); attrib(stripB, 0, 2); attrib(buffer(fA), 1, 4, 1); attrib(buffer(fB), 2, 4, 1);

    /* spray at the feet, interleaved with the falls by distance: first ours, then the sides far to near */
    var pA = [], pB = [], TH = fallTime(HEAD);
    for (k = 0; k < 16; k++) { var u = (k * 0.618) % 1; pA.push((u * 2 - 1) * 21, 3 + 9 * ((k * 0.37) % 1), 11 + 13 * ((k * 0.73) % 1), 15 + 13 * ((k * 0.51) % 1)); pB.push(OURS, k + 0.5, TH, 0.62); }
    var headPuffs = 16;
    for (k = 0; k < order.length; k++) { var g = order[k], foot = g.lip - g.side * (0.35 + 1.75 * g.T * (1 - 0.055 * g.T)); pA.push(foot - g.side * 0.8, 1.6, g.z, 5.4 + 1.8 * ((k * 0.618) % 1)); pB.push(g.idx, 20 + k * 0.37, g.T, 0.62); }
    var puffV = gl.createVertexArray(); gl.bindVertexArray(puffV); attrib(quadB, 0, 2); attrib(buffer(new Float32Array(pA)), 1, 4, 1); attrib(buffer(new Float32Array(pB)), 2, 4, 1);

    /* a post with a horn and a lamp before every fall, and one before ours */
    var oA = [], oB = [], lampOrder = [OURS];
    oA.push(0, 0, 30, 1.9); oB.push(1, 0, 0, 0);
    for (k = 0; k < order.length; k++) { oA.push(order[k].side * POSTX, 0, order[k].z + 1.2, 1); oB.push(-order[k].side, 0, 0, 0); lampOrder.push(order[k].idx); }
    var lampData = new Float32Array(ALL), lampB = buffer(lampData, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var postV = gl.createVertexArray(); gl.bindVertexArray(postV); attrib(quadB, 0, 2); attrib(buffer(new Float32Array(oA)), 1, 4, 1); attrib(buffer(new Float32Array(oB)), 2, 4, 1); attrib(lampB, 3, 1, 1);

    /* a chair as high as a lifeguard's: four splayed legs, rungs, a seat, two arms, and a board across the back.
       Kinds: 0 bare, 1 with a lantern burning on the seat */
    function chairMesh(kind) {
      var P = [], N = [], U = [];
      function face(a, b, c, d, m, uv) {
        var x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
        [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(function (q) { P.push(q[0][0], q[0][1], q[0][2]); N.push(n[0] / l, n[1] / l, n[2] / l); var t = uv ? uv[q[1]] : [0, 0]; U.push(t[0], t[1], m); });
      }
      /* a beam from a to b: half its width along x, half its depth along the third direction */
      function beam(a, b, w, d, m, board) {
        var up = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(up[0], up[1], up[2]); up = up.map(function (v) { return v / L; });
        var s = Math.abs(up[0]) > 0.7 ? [0, 1, 0] : [1, 0, 0], k = s[0] * up[0] + s[1] * up[1] + s[2] * up[2]; s = [s[0] - k * up[0], s[1] - k * up[1], s[2] - k * up[2]]; L = Math.hypot(s[0], s[1], s[2]); s = s.map(function (v) { return v / L; });
        var t = [s[1] * up[2] - s[2] * up[1], s[2] * up[0] - s[0] * up[2], s[0] * up[1] - s[1] * up[0]];
        var c = function (e, i, j) { return [e[0] + s[0] * w * i + t[0] * d * j, e[1] + s[1] * w * i + t[1] * d * j, e[2] + s[2] * w * i + t[2] * d * j]; };
        face(c(a, -1, 1), c(a, 1, 1), c(b, 1, 1), c(b, -1, 1), board ? 1 : m, board ? [[0, 1], [1, 1], [1, 0], [0, 0]] : null); face(c(a, 1, -1), c(a, -1, -1), c(b, -1, -1), c(b, 1, -1), m);
        face(c(a, 1, 1), c(a, 1, -1), c(b, 1, -1), c(b, 1, 1), m); face(c(a, -1, -1), c(a, -1, 1), c(b, -1, 1), c(b, -1, -1), m);
        face(c(b, -1, 1), c(b, 1, 1), c(b, 1, -1), c(b, -1, -1), m); face(c(a, -1, -1), c(a, 1, -1), c(a, 1, 1), c(a, -1, 1), m);
      }
      var foot = function (x, z, y) { var u = y / 1.85; return [x * (0.90 - 0.26 * u), y, z * (0.68 - 0.27 * u)]; };
      [-1, 1].forEach(function (x) {
        [-1, 1].forEach(function (z) { beam(foot(x, z, -0.8), foot(x, z, 1.85), 0.042, 0.042, 0); });
        beam([x * 0.66, 1.80, 0.40], [x * 0.70, 3.10, 0.52], 0.040, 0.034, 0); beam([x * 0.66, 1.85, -0.38], [x * 0.68, 2.36, -0.38], 0.036, 0.036, 0);
        beam([x * 0.68, 2.38, -0.50], [x * 0.68, 2.38, 0.46], 0.062, 0.022, 0); beam(foot(x, -1, 0.95), foot(x, 1, 0.95), 0.026, 0.026, 0);
      });
      [0.42, 0.90, 1.38].forEach(function (y) { beam(foot(-1, 1, y), foot(1, 1, y), 0.030, 0.026, 0); }); beam(foot(-1, -1, 0.62), foot(1, -1, 0.62), 0.030, 0.026, 0);
      beam([0, 1.82, 0], [0, 1.88, 0], 0.70, 0.45, 0); beam([0, 2.50, 0.500], [0, 3.14, 0.560], 0.80, 0.014, 0, true);
      if (kind) {
        beam([0, 1.88, 0.10], [0, 1.93, 0.10], 0.17, 0.17, 2); beam([0, 1.95, 0.10], [0, 2.27, 0.10], 0.105, 0.105, 3); beam([0, 2.29, 0.10], [0, 2.35, 0.10], 0.18, 0.18, 2); beam([0, 2.35, 0.10], [0, 2.41, 0.10], 0.09, 0.09, 2);
        [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) { beam([x * 0.145, 1.93, 0.10 + z * 0.145], [x * 0.145, 2.29, 0.10 + z * 0.145], 0.016, 0.016, 2); }); });
      }
      var v = gl.createVertexArray(); gl.bindVertexArray(v); attrib(buffer(new Float32Array(P)), 0, 3); attrib(buffer(new Float32Array(N)), 1, 3); attrib(buffer(new Float32Array(U)), 2, 3);
      return { v: v, n: P.length / 3 };
    }
    var chairKinds = [0, 1].map(chairMesh), textTex = null;
    /* what stands on the backs, set in the work's own type: [large, small] for each cell, three across and LINES down */
    function letters(list) {
      var c = document.createElement("canvas"), w = opt.small ? 512 : 682, h = Math.round(w * 0.40); c.width = w * 3; c.height = h * LINES; var g = c.getContext("2d");
      g.fillStyle = "#f0f0ea"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#10181b"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      list.forEach(function (t, i) {
        var x = (i % 3 + 0.5) * w, y = Math.floor(i / 3) * h, put = function (s, size, base, font) { g.font = font + " " + size + "px Cabin, sans-serif"; var m = g.measureText(s).width, k = Math.min(1, w * 0.90 / m); g.font = font + " " + Math.floor(size * k) + "px Cabin, sans-serif"; g.fillText(s, x, y + base - size * (1 - k) * 0.36); };
        if (t[0]) put(t[0], h * 0.60, h * 0.565, "condensed 700"); if (t[1]) put(t[1], h * 0.165, h * 0.885, "normal 500");
      });
      if (textTex) gl.deleteTexture(textTex); textTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, textTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    }
    function seats(cam, st, flip) {
      if (!st.chairs || !textTex) return;
      var u = common(prog.chair, cam, st, flip); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, textTex); gl.uniform1i(u.uText, 2);
      st.chairs.forEach(function (c) { if (c.lift < -4) return; var k = chairKinds[c.kind === 1 ? 1 : 0]; gl.uniform4f(u.uAt, c.x, c.z, c.lift, c.turn || 0); gl.uniform3f(u.uCell, c.cell % 3, Math.floor(c.cell / 3), c.kind || 0); gl.uniform3f(u.uLamp, c.x, 2.64 + c.lift, c.z + 0.12); gl.bindVertexArray(k.v); gl.drawArrays(gl.TRIANGLES, 0, k.n); });
    }

    /* the last eight seconds of every edge */
    var ring = new Float32Array(ALL * ROWS), ringTex = gl.createTexture(), written = 0;
    gl.bindTexture(gl.TEXTURE_2D, ringTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, ALL, ROWS, 0, gl.RED, gl.FLOAT, ring);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); });
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); });
    var dirtyFrom = 0, dirtyTo = 0;
    /* write the edges' strength for the time up to `now`; at(time, row) fills one row of ALL values */
    function pour(now, at) {
      var to = Math.floor(now * RATE) + 1; if (to - written > ROWS) written = to - ROWS;
      if (to <= written) return;
      if (dirtyTo === dirtyFrom) dirtyFrom = written + 1;
      for (var n = written + 1; n <= to; n++) at(n / RATE, ring.subarray((n % ROWS) * ALL, (n % ROWS) * ALL + ALL));
      written = to; dirtyTo = to + 1;
    }
    function upload() {
      if (dirtyTo === dirtyFrom) return;
      gl.bindTexture(gl.TEXTURE_2D, ringTex);
      if (dirtyTo - dirtyFrom >= ROWS) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ALL, ROWS, gl.RED, gl.FLOAT, ring);
      else for (var n = dirtyFrom; n < dirtyTo; n++) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, n % ROWS, ALL, 1, gl.RED, gl.FLOAT, ring, (n % ROWS) * ALL);
      dirtyFrom = dirtyTo = 0;
    }
    function edge(idx, now) { var n = Math.max(0, Math.floor(now * RATE)); return ring[(n % ROWS) * ALL + idx]; }

    /* targets */
    var W = 0, Hh = 0, scene = null, mirror = null, samples = 0;
    function target(w, h, ms, depth) {
      var o = { w: w, h: h, tex: gl.createTexture(), f: gl.createFramebuffer() }, fmt = half ? gl.RGBA16F : gl.RGBA8;
      gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
      if (ms) {
        o.mf = gl.createFramebuffer(); o.mc = gl.createRenderbuffer(); o.md = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, o.mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, w, h);
        gl.bindRenderbuffer(gl.RENDERBUFFER, o.md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, o.mf); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.mc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.md);
      } else { o.md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.md); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.md); }
      return o;
    }
    function drop(o) { if (!o) return; gl.deleteTexture(o.tex); gl.deleteFramebuffer(o.f); if (o.mf) { gl.deleteFramebuffer(o.mf); gl.deleteRenderbuffer(o.mc); } gl.deleteRenderbuffer(o.md); }
    function resize(w, h, scale) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      var a = Math.max(2, Math.round(w * scale)), b = Math.max(2, Math.round(h * scale));
      if (scene && scene.w === a && scene.h === b) return;
      drop(scene); drop(mirror);
      samples = opt.samples === undefined ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES)) : opt.samples;
      scene = target(a, b, samples); mirror = target(Math.max(2, a >> 1), Math.max(2, b >> 1), 0); W = a; Hh = b;
    }

    function common(P, cam, st, flip) {
      var u = P.u; gl.useProgram(P.p);
      if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, st.vp);
      if (u.uCam) gl.uniform3f(u.uCam, cam.x, cam.y, cam.z);
      if (u.uWet) gl.uniform2f(u.uWet, st.wet[0], st.wet[1]);
      if (u.uNow) gl.uniform1f(u.uNow, st.now);
      if (u.uFlip) gl.uniform1f(u.uFlip, flip);
      if (u.uVeil) gl.uniform1f(u.uVeil, st.veil);
      if (u.uN) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(u.uN, 0); }
      if (u.uRing) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ringTex); gl.uniform1i(u.uRing, 1); }
      return u;
    }
    function pass(cam, st, flip) {
      var u;
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      u = common(prog.sky, cam, st, flip); gl.uniformMatrix4fv(u.uInv, false, st.inv); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      u = common(prog.rock, cam, st, flip); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rockTex); gl.uniform1i(u.uRock, 2);
      if (st.bare) gl.uniform4fv(u["uBare[0]"], st.bare);
      gl.uniform1f(u.uHead, 1); gl.bindVertexArray(head.v); gl.drawElements(gl.TRIANGLES, head.n, gl.UNSIGNED_INT, 0);
      gl.uniform1f(u.uHead, 0); walls.forEach(function (m) { gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); });
      seats(cam, st, flip);
      if (flip > 0) {
        u = common(prog.floor, cam, st, 1); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mirror.tex); gl.uniform1i(u.uMirror, 3);
        gl.uniform2f(u.uRes, W, Hh); gl.uniform1f(u.uSideT, falls[0].T); gl.uniform1f(u.uHeadT, TH); gl.bindVertexArray(floor); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      common(prog.fall, cam, st, flip); gl.bindVertexArray(fallV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, 1);
      if (flip > 0) { common(prog.puff, cam, st, 1); gl.bindVertexArray(puffV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, headPuffs); }
      /* the sides, in bands from far to near, water then spray, so that near spray lies over far water */
      common(prog.fall, cam, st, flip); gl.bindVertexArray(fallV);
      var BAND = 12;
      for (var b = 0; b < order.length; b += BAND) {
        var P = common(prog.fall, cam, st, flip); gl.bindVertexArray(fallV); offsetInstances(2 + b);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, Math.min(BAND, order.length - b));
        if (flip > 0) { common(prog.puff, cam, st, 1); gl.bindVertexArray(puffV); offsetPuffs(headPuffs + b); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(BAND, order.length - b)); }
        u = common(prog.post, cam, st, flip); gl.uniform1f(u.uGlow, 0); gl.bindVertexArray(postV); offsetPosts(1 + b); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(BAND, order.length - b));
        if (b === 0) { offsetPosts(0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }
      }
      offsetInstances(0); offsetPuffs(0); offsetPosts(0);
      u = common(prog.post, cam, st, flip); gl.uniform1f(u.uGlow, 1); gl.bindVertexArray(postV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ALL);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    var fallBufs = null, puffBufs = null, postBufs = null;
    function shift(v, bufs, n) { gl.bindVertexArray(v); bufs.forEach(function (q) { gl.bindBuffer(gl.ARRAY_BUFFER, q[0]); gl.vertexAttribPointer(q[1], q[2], gl.FLOAT, false, 0, n * q[2] * 4); }); }
    (function () {
      var a = buffer(fA), b = buffer(fB); gl.bindVertexArray(fallV); attrib(a, 1, 4, 1); attrib(b, 2, 4, 1); fallBufs = [[a, 1, 4], [b, 2, 4]];
      a = buffer(new Float32Array(pA)); b = buffer(new Float32Array(pB)); gl.bindVertexArray(puffV); attrib(a, 1, 4, 1); attrib(b, 2, 4, 1); puffBufs = [[a, 1, 4], [b, 2, 4]];
      a = buffer(new Float32Array(oA)); b = buffer(new Float32Array(oB)); gl.bindVertexArray(postV); attrib(a, 1, 4, 1); attrib(b, 2, 4, 1); postBufs = [[a, 1, 4], [b, 2, 4], [lampB, 3, 1]];
    })();
    function offsetInstances(n) { shift(fallV, fallBufs, n); }
    function offsetPuffs(n) { shift(puffV, puffBufs, n); }
    function offsetPosts(n) { shift(postV, postBufs, n); }

    /* draw one frame. cam {x,y,z,yaw,pitch,fov}; st {now, wet:[l,r], veil, dim, lamps:Float32Array(ALL),
       chairs: [{x, z, lift, turn, kind, cell}] or nothing} */
    function draw(cam, st) {
      upload();
      for (var i = 0; i < ALL; i++) lampData[i] = st.lamps[lampOrder[i]];
      gl.bindBuffer(gl.ARRAY_BUFFER, lampB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lampData);
      st.vp = mul(perspective(cam.fov, W / Hh, 0.3, 1400), view(cam)); st.inv = invert(st.vp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, mirror.f); gl.viewport(0, 0, mirror.w, mirror.h); gl.clear(gl.DEPTH_BUFFER_BIT); pass(cam, st, -1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.mf || scene.f); gl.viewport(0, 0, W, Hh); gl.clear(gl.DEPTH_BUFFER_BIT); pass(cam, st, 1);
      if (scene.mf) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST);
      var u = common(prog.fx, cam, st, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(u.uScene, 2); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uDim, st.dim || 0);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function lost() { return gl.isContextLost(); }
    return { gl: gl, draw: draw, letters: letters, pour: pour, edge: edge, resize: resize, falls: falls, lost: lost, headTime: TH, size: function () { return [W, Hh, samples]; } };
  }

  CRY.gorge = { create: create, SIDE: SIDE, OURS: OURS, ALL: ALL, HEAD: HEAD, HEADHALF: HEADHALF, POSTX: POSTX, HALFGORGE: HALFGORGE,
    fallTime: fallTime, fallZ: fallZ, FAR: fallZ(SIDE) + 12 };
})(typeof self !== "undefined" ? self : globalThis);

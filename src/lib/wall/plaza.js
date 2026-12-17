// The rainy plaza in front of the data-snack diner, as data-snack.com's own front page draws it:
// three picture layers (the city far off, the diner and its wet ground, a matte between them)
// projected for a camera that leans with the pointer, the neon flickering and rain falling in
// front. Taken unchanged from data-snack.com (Frank's own project, its bundled plaza module, read
// 2026-12-17), so the project page shows the diner as the project shows it. WebGL2 only: the
// caller keeps a still picture underneath and gives up when this returns null.
// The layers are served from this site: /projects/data-snack/plaza/.

const S={land:{eye:[-11.125,1.42,5.3],look:[2.375,2.55,4],fov:50,aspect:1.7777777777777777,tilt:0,at:.42},port:{eye:[-14.125,1.42,4.8],look:[2.375,2.75,4.7],fov:73.684,aspect:.5625,tilt:.28,at:.12},plane:2.375,near:{z:[-10.6,16.3],y:[-7.2,7.8]},far:{x:2880,y:376,w:2180,h:960},city:{x:-4.625,z:4.7,r:70,horizon:1.6},pan:{yaw:.03,pitch:.011,side:.5,up:.1}},F=(t,o)=>[t[1]*o[2]-t[2]*o[1],t[2]*o[0]-t[0]*o[2],t[0]*o[1]-t[1]*o[0]],W=t=>{const o=Math.hypot(...t);return[t[0]/o,t[1]/o,t[2]/o]},G=(t,o,l)=>t.map((v,e)=>v*Math.cos(l)+o[e]*Math.sin(l));function H(t,o,l,v=0,e=0){const _=t/Math.max(1,o),i=l?S.port:S.land,h=Math.tan(i.fov*Math.PI/360),d=h*i.aspect;let y;if(_>=i.aspect){const u=2*h*i.aspect/_,R=h-(2*h-u)*i.at;y=[-d,d,R-u,R]}else{const u=d*_/i.aspect;y=[-u,u,-h,h]}const{pan:w,land:P}=S,b=v*(y[1]/(Math.tan(P.fov*Math.PI/360)*P.aspect)),z=[i.eye[0],i.eye[1]+e*w.up,i.eye[2]+b*w.side],N=[i.look[0]-i.eye[0],0,i.look[2]-i.eye[2]],I=Math.atan2(i.look[1]-i.eye[1],Math.hypot(N[0],N[2]))-i.tilt+e*w.pitch,A=W(N),g=G(A,F(A,[0,1,0]),b*w.yaw),E=F(g,[0,1,0]),M=G(g,[0,1,0],I),D=F(E,M);return{eye:z,right:E,up:D,ahead:M,lens:y,frame:[d,h]}}const q=(t,o,l,v)=>t+(o-t)*(1-Math.exp(-5*v)),V=t=>{const o=Math.sin(t*127.1+311.7)*43758.5453;return o-Math.floor(o)};function K(t,o,l){const v=Math.floor(t/o),e=t-v*o-V(v+l)*(o-.4);return e<0||e>=.36?1:V(v*7+Math.floor(e/.06)*1.3+l)<.45?0:1}const Y=[[27,.72],[16,.55],[9,.35]],f=t=>t.toFixed(4),{near:x,far:U,city:T}=S,j=Math.PI*T.r/2,Z=`#version 300 es
uniform vec3 right, up, ahead;
uniform vec4 lens;
out vec3 ray;
out vec2 slope;
void main() {
	vec2 at = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
	slope = mix(lens.xz, lens.yw, at * 0.5 + 0.5);
	ray = ahead + right * slope.x + up * slope.y;
	gl_Position = vec4(at, 0.0, 1.0);
}`,J=`#version 300 es
precision highp float;
uniform sampler2D farMap, nearMap, matteMap;
uniform vec3 eye, signs;
uniform vec2 frame;
uniform float time;
in vec3 ray;
in vec2 slope;
out vec4 color;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 panorama(vec2 px) {
	return texture(farMap, (px - vec2(${f(U.x)}, ${f(U.y)})) / vec2(${f(U.w)}, ${f(U.h)}), -0.4).rgb;
}

// the city stands on a cylinder round the plaza; its two falls run
vec3 behind() {
	vec2 o = eye.xz - vec2(${f(T.x)}, ${f(T.z)});
	float a = dot(ray.xz, ray.xz), b = dot(o, ray.xz), c = dot(o, o) - ${f(T.r*T.r)};
	float s = (sqrt(b * b - a * c) - b) / a;
	vec2 hit = o + ray.xz * s;
	float high = (eye.y + ray.y * s - ${f(T.horizon)}) / ${f(j)};
	vec2 px = vec2(8192.0 * (0.5 + atan(hit.y, hit.x) / 6.2831853), 2048.0 * (0.6 - high));
	vec3 here = panorama(px);
	if (px.x > 2990.0 && px.x < 3637.0 && px.y > 205.0 && px.y < 1229.0) {
		float water = smoothstep(0.2, 0.44, dot(here, vec3(0.2, 0.4, 0.4))) * smoothstep(0.02, 0.1, here.b - here.r);
		// the picture's own streaks slide down, two copies taking turns; over them fine columns and surges of white water
		float turn = time * 0.11, p = fract(turn);
		vec3 run = mix(panorama(px - vec2(0.0, 24.6 * p)), panorama(px - vec2(0.0, 24.6 * fract(turn + 0.5))), abs(0.5 - p) * 2.0);
		vec2 q = vec2(px.x / 5.0, -px.y / 40.0 + time * 1.6), w = vec2(px.x / 16.0, -px.y / 110.0 + time * 0.7);
		float fine = noise(q) * 0.65 + noise(q * vec2(2.1, 1.7) + 17.0) * 0.35;
		here = mix(here, run * (1.0 + 0.2 * (fine - 0.5)) * (1.0 + 0.42 * (noise(w + 41.0) - 0.5)), water);
	}
	return here;
}

// how much of a lit sign is at this place: 1 inside its frame, 0 outside
float within(vec2 p, vec2 middle, vec2 size) {
	vec2 d = smoothstep(size, size * 0.96, abs(p - middle));
	return d.x * d.y;
}

void main() {
	vec3 p = eye + ray * ((${f(S.plane)} - eye.x) / ray.x);
	// the wet ground lies below the car's lower edge: its lights waver as the rain hits it
	float wet = smoothstep(-0.35, -1.1, p.y);
	float drops = noise(vec2(p.z * 2.3, p.y * 1.1 + time * 0.9)) + noise(vec2(p.z * 5.1 + 9.0, p.y * 2.3 - time * 1.3)) - 1.0;
	vec2 at = vec2(p.z + wet * drops * 0.045, p.y);
	at = vec2((at.x - ${f(x.z[0])}) / ${f(x.z[1]-x.z[0])}, (${f(x.y[1])} - at.y) / ${f(x.y[1]-x.y[0])});
	vec3 front = texture(nearMap, at, -0.5).rgb * (1.0 + wet * drops * 0.22);
	float cover = p.y > ${f(x.y[1])} ? 0.0 : smoothstep(0.04, 0.96, texture(matteMap, at).r);
	if (p.y > ${f(x.y[1]-.02)}) front = vec3(0.0);
	front *= smoothstep(-8.2, -1.4, p.y); // upright windows see the ground up to the eye's feet: the reflections run out into the dark
	// the neon: only what shines dims, the scaffolding and the car keep their light; the ground follows the roof sign a little
	float shine = smoothstep(0.1, 0.45, max(front.r, front.b));
	float roof = max(within(p.zy, vec2(4.95, 5.38), vec2(4.9, 1.5)), wet * 0.35), line = within(p.zy, vec2(4.71, 3.41), vec2(2.7, 0.33)), open = within(p.zy, vec2(4.61, 2.72), vec2(0.66, 0.42));
	front *= 1.0 - shine * (1.0 - mix(mix(mix(1.0, signs.x, roof), signs.y, line), signs.z, open));

	vec3 c = behind() * (1.0 - cover) + front;
	vec2 d = slope / frame * 0.5;
	c *= smoothstep(0.85, 0.12, dot(d, d) * 1.55);
	c += (hash(gl_FragCoord.xy + fract(time * 7.31) * 311.0) - 0.5) * 0.02; // a little grain, so the dark sky shows no bands
	color = vec4(c, 1.0);
}`,Q=`#version 300 es
in vec2 corner;
in vec4 drop;
uniform vec3 eye, right, up, ahead;
uniform vec4 lens;
uniform vec2 frame;
uniform float time, pixel;
out vec2 at;
out vec3 tint;
const vec3 A[6] = vec3[6](vec3(3.375, 5.2, -0.2), vec3(3.275, 4.55, 2.7), vec3(2.575, 3.43, 2.04), vec3(0.575, 2.55, 4.7), vec3(2.125, 1.4, -1.9), vec3(6.555, 4.3, -10.25));
const vec3 B[6] = vec3[6](vec3(3.375, 5.2, 10.0), vec3(3.275, 4.55, 9.9), vec3(2.575, 3.43, 7.36), vec3(0.575, 2.55, 4.7), vec3(2.125, 1.4, 11.3), vec3(9.155, 4.3, -5.75));
const vec3 C[6] = vec3[6](vec3(1.5, 0.3, 0.825), vec3(0.135, 0.765, 0.9), vec3(0.9, 0.18, 0.495), vec3(1.2, 0.216, 0.48), vec3(0.8, 0.4, 0.144), vec3(0.16, 0.68, 0.8));
const float R[6] = float[6](4.5, 3.0, 2.6, 2.4, 2.0, 4.0);
void main() {
	const float TOP = 9.0, GROUND = -0.18, FALL = 8.5;
	const vec2 WIND = vec2(-0.8, 0.5);
	float life = (TOP - GROUND) / FALL, age = fract(time / life + drop.z);
	vec3 head = vec3(mix(-11.0, 2.9, drop.x) + WIND.x * age * life, TOP - age * (TOP - GROUND), mix(-9.4, 18.4, drop.y) + WIND.y * (age - 0.5) * life);
	vec3 path = normalize(vec3(-WIND.x, FALL, -WIND.y));
	vec3 foot = head + path * mix(0.2, 0.42, drop.w) * corner.y - eye;
	float depth = dot(foot, ahead);
	bool roofed = abs(head.z - 4.7) < 1.05 && head.x > 0.6 && head.y < 3.1; // under the vestibule's roof
	if (depth < 0.3 || head.x > 2.2 || roofed) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		return;
	}
	float w = max(0.004, pixel * depth * 1.5);
	foot += normalize(cross(foot, path)) * corner.x * w;
	vec2 s = vec2(dot(foot, right), dot(foot, up)) / depth;
	gl_Position = vec4((s - lens.xz) / (lens.yw - lens.xz) * 2.0 - 1.0, 0.0, 1.0);
	at = corner;
	vec3 c = vec3(0.42, 0.5, 0.6);
	for (int i = 0; i < 6; i++) {
		vec3 ab = B[i] - A[i];
		float h = clamp(dot(head - A[i], ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
		float k = 1.0 - smoothstep(0.0, R[i], length(head - A[i] - ab * h));
		c += C[i] * k * k;
	}
	vec2 d = s / frame * 0.5;
	tint = c * (0.004 / w) * smoothstep(0.45, 1.6, depth) * smoothstep(0.85, 0.12, dot(d, d) * 1.55);
}`,ee=`#version 300 es
precision mediump float;
uniform float strength;
in vec2 at;
in vec3 tint;
out vec4 color;
void main() {
	float k = (1.0 - abs(at.x) * 2.0) * smoothstep(0.0, 0.2, at.y) * (1.0 - smoothstep(0.55, 1.0, at.y));
	color = vec4(pow(tint * k * strength, vec3(0.62)), 1.0);
}`;async function te(t,o,{phone:l=!1,upright:v=()=>!1}={}){const e=t.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!e)return null;const _=async a=>{const r=new Image;return r.src=a,await r.decode(),r},i=(a,r)=>{const s=e.createProgram();for(const[p,m]of[[e.VERTEX_SHADER,a],[e.FRAGMENT_SHADER,r]]){const L=e.createShader(p);e.shaderSource(L,m),e.compileShader(L),e.attachShader(s,L)}e.linkProgram(s);const n=new Map;return{p:s,at:p=>(n.has(p)||n.set(p,e.getUniformLocation(s,p)),n.get(p))}},h=i(Z,J),d=i(Q,ee);if(!e.getProgramParameter(h.p,e.LINK_STATUS)||!e.getProgramParameter(d.p,e.LINK_STATUS))return null;try{const a=await Promise.all([o.far,o.near,o.matte].map(_));e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),a.forEach((r,s)=>{e.activeTexture(e.TEXTURE0+s),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.generateMipmap(e.TEXTURE_2D)})}catch{return null}const y=l?2200:4800,w=e.createVertexArray(),P=e.createVertexArray();e.bindVertexArray(P);const b=(a,r,s,n)=>{const c=e.getAttribLocation(d.p,a);e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,r,e.STATIC_DRAW),e.enableVertexAttribArray(c),e.vertexAttribPointer(c,s,e.FLOAT,!1,0,0),e.vertexAttribDivisor(c,n)};b("corner",new Float32Array([-.5,0,.5,0,-.5,1,.5,1]),2,0),b("drop",Float32Array.from({length:y*4},Math.random),4,1);let z=1;const N=()=>{const a=Math.min(window.devicePixelRatio||1,2)*z,r=t.clientWidth*a,s=t.clientHeight*a,n=Math.min(1,Math.sqrt(42e5/Math.max(1,r*s))),[c,p]=[Math.max(1,Math.round(r*n)),Math.max(1,Math.round(s*n))];(t.width!==c||t.height!==p)&&(t.width=c,t.height=p)},I=[0,0],A=[0,0],g=[0,0],E=(a,r=!0)=>{N();const{width:s,height:n}=t,c=H(s,n,v(),g[0],g[1]);e.viewport(0,0,s,n);const p=m=>{e.useProgram(m.p),e.uniform3fv(m.at("eye"),c.eye),e.uniform3fv(m.at("right"),c.right),e.uniform3fv(m.at("up"),c.up),e.uniform3fv(m.at("ahead"),c.ahead),e.uniform4fv(m.at("lens"),c.lens),e.uniform2fv(m.at("frame"),c.frame),e.uniform1f(m.at("time"),a%3600)};p(h),e.uniform1i(h.at("farMap"),0),e.uniform1i(h.at("nearMap"),1),e.uniform1i(h.at("matteMap"),2),e.uniform3fv(h.at("signs"),Y.map(([m,L],X)=>K(a,m,X*17.3)?1:L)),e.bindVertexArray(w),e.disable(e.BLEND),e.drawArrays(e.TRIANGLES,0,3),r&&(p(d),e.uniform1f(d.at("pixel"),(c.lens[3]-c.lens[2])/n),e.uniform1f(d.at("strength"),.5),e.bindVertexArray(P),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_COLOR),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,y))};let M=0,D=0,u=3,R=!1,O=!1,k=[];const B=l?28:11,C=a=>{M=requestAnimationFrame(C);const r=a-D;if(r<B)return;D=a;const s=Math.min(r,100)/1e3;u+=s;for(const n of[0,1])A[n]=q(A[n],I[n],5,s),g[n]=q(g[n],A[n],5,s);E(u),z>.5&&r<500&&k.push(r)===50&&(k.sort((n,c)=>n-c)[25]>(l?45:26)&&(z*=.7),k=[])},$=a=>{O||a===R||(R=a,cancelAnimationFrame(M),R&&(D=performance.now(),M=requestAnimationFrame(C)))};return t.addEventListener("webglcontextlost",()=>{$(!1),O=!0,t.hidden=!0}),E(u),{look:(a,r)=>{I[0]=Math.min(1,Math.max(-1,a)),I[1]=Math.min(1,Math.max(-1,r))},run:$,draw:E}}export{S as P,te as o};

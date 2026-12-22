/* Nana in 3D, versione cartone (tinte piatte e contorno): WebGL2 puro, nessuna libreria. Uso: const n = new Nana3D(canvas, MESH); */
(() => {
const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aA; layout(location=3) in vec4 aB; layout(location=4) in vec3 aR;
uniform mat4 uVP; uniform mat3 uHead,uEarL,uEarR; uniform vec3 uPiv,uLo,uSz; uniform vec2 uZampa; mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);} uniform float uH,uBr,uTail; 
out vec3 vR,vN,vW,vT; out vec4 vA; out float vNose;
void main(){
  vec3 p = uTail>.5 ? aP : uLo+aP*uSz, n = normalize(aN); vR = uTail>.5 ? aR : p;

  p += n*uH;
  vec3 t = vec3(0.,1.,0.);
  if(uTail<.5){
    float b = uBr*smoothstep(.37,.24,p.y)*smoothstep(.0,.16,p.y); p.xz += n.xz*b;
    if(aB.w>.002){ float y0=p.y; vec3 e=vec3(-.056,.074,.083); mat3 W=rx(-uZampa.y*aB.w*smoothstep(.085,.0555,vR.y)); p=e+W*(p-e); n=W*n; t=W*t; vec3 o=vec3(-.057,.244,.033); mat3 S=rx(-uZampa.x*aB.w); p=o+S*(p-o); n=S*n; t=S*t; }
    if(aB.y>.001){ float r = aB.z; vec3 o = vec3(r>.5?.1451:-.1451,.705,.056); mat3 E = r>.5?uEarL:uEarR;
      mat3 I = mat3(1.); mat3 M = I*(1.-aB.y)+E*aB.y; p = o+M*(p-o); n = M*n; t = M*t; }
    mat3 M = mat3(1.)*(1.-aB.x)+uHead*aB.x; p = uPiv+M*(p-uPiv); n = M*n; t = M*t;
  }
  vN=n; vW=p; vT=t; vA=vec4(aA.x,aA.y,aA.z,aB.x); vNose=aA.w; gl_Position = uVP*vec4(p,1.);
}`;
const LUCE = `
uniform vec3 uCam,uBase,uOmbra,uLuce,uBordo;
const vec3 K=normalize(vec3(-.55,.95,.70));`;
const FS = `#version 300 es
precision highp float; in vec3 vR,vN,vW,vT; in vec4 vA; in float vNose; out vec4 o; uniform float uH,uTail; uniform vec3 uContorno; ${LUCE}
float g(float a,float b,float x){float w=fwidth(x)*.9+.004;return smoothstep(a-w,a+w,x);}
void main(){
  if(uH>0.){ o=vec4(uContorno,1.); return; }
  vec3 n=normalize(vN), v=normalize(uCam-vW); float d=dot(n,K), nv=max(dot(n,v),0.);
  // tre tinte piatte: ombra, base, luce
  vec3 c=mix(uOmbra,uBase,smoothstep(-.02,.06,d)); c=mix(c,uLuce,smoothstep(.35,.95,d)*.55);   // luce morbida: pelo opaco, non plastica
 
  float lato=smoothstep(.0,.5,dot(n,normalize(vec3(.8,.35,-.5)))); c=mix(c,uBordo,smoothstep(.55,.90,1.-nv)*lato*.8);
  // orecchie rosa
  c=mix(c,mix(vec3(.56,.33,.38),vec3(.74,.47,.50),smoothstep(.1,.5,d)),smoothstep(.42,.58,vA.z));
  // ciuffo bianco sulla pancia, si vede tra le zampe davanti
  if(uTail<.5&&vR.z>-.05&&vR.z<.062&&vR.y<.30){ vec2 m=(vR.xy-vec2(.002,.150))/vec2(.050,.060); float zig=abs(fract(m.x*1.6+.5)-.5)*2.;
    float e=m.y<0.?length(m)-1.:max(abs(m.x)-1.,m.y-(.55+.75*(1.-abs(m.x)*.7)*(1.-zig*.8))); float w=fwidth(e)*.8+.02; c=mix(c,mix(vec3(.88,.82,.86),vec3(1.,.97,.95),smoothstep(-.2,.3,d)),1.-smoothstep(-w,w,e)); }
  // nasino
  c=mix(c,mix(vec3(.30,.23,.30),vec3(.50,.41,.49),smoothstep(.55,.65,d)),smoothstep(.45,.6,vNose));
  o=vec4(c,1.);
}`;
const VE = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uVP; uniform mat3 uHead; uniform vec3 uPiv,uC; uniform float uRad; out vec3 vL,vW;
void main(){ vL=aP; vec3 p=uPiv+uHead*(uC+aP*uRad-uPiv); vW=p; gl_Position=uVP*vec4(p,1.); }`;
const FE = `#version 300 es
precision highp float; in vec3 vL,vW; out vec4 o; uniform mat3 uHead; uniform vec3 uGaze,uFw,uLinee; uniform float uLid,uPup,uSx,uSmile; ${LUCE}
float g(float a,float x){float w=fwidth(x)*.9+.003;return smoothstep(a-w,a+w,x);}
void main(){
  vec3 l=normalize(vL), n=normalize(uHead*l), v=normalize(uCam-vW);
  vec3 s=normalize(cross(vec3(0,1,0),uFw)), u=cross(uFw,s); float x=dot(l,s)*uSx,y=dot(l,u);
  vec3 q=normalize(uGaze); vec3 gs=normalize(cross(vec3(0,1,0),q)),gu=cross(q,gs); vec2 p=vec2(dot(l,gs),dot(l,gu));
  // occhio piatto: giallo-verde, piu' scuro in alto, pupilla grande e due riflessi
  vec3 c=mix(vec3(.95,.88,.36),vec3(.80,.73,.20),g(.16,p.y+.10*cos(p.x*3.))); 
  float pr=length(p/vec2(.36,.53)*mix(1.25,.88,uPup)); c=mix(vec3(.07,.05,.09),c,g(1.,pr)); 
  c=mix(c,vec3(.10,.07,.12),g(.90,length(p)));
  // il suo occhio destro: la velatura bianco-azzurra sulla pupilla, in basso verso l'esterno
  if(uSx<0.){ vec2 k=p-vec2(-.17,-.13); k=vec2(k.x*.86+k.y*.50,-k.x*.50+k.y*.86); float v1=length(k/vec2(.33,.235)); c=mix(c,vec3(.66,.69,.86),.82*(1.-smoothstep(.80,1.05,v1))); c=mix(c,vec3(.90,.92,.99),.90*(1.-smoothstep(.45,.62,length((k-vec2(.03,.02))/vec2(.33,.235))))); }
  c=mix(c,vec3(1.),1.-g(.150,length(p-vec2(-.20,.27)))); c=mix(c,vec3(1.),1.-g(.075,length(p-vec2(.19,-.22))));
  // palpebre
  // quando è contenta si alza la palpebra di sotto (occhi che ridono), quando dorme scende quella di sopra
  float open=mix(mix(-.12,1.05,uLid),mix(-.02,1.05,smoothstep(0.,.25,uLid)),uSmile), low=mix(mix(-.12,-1.05,smoothstep(0.,.5,uLid)),mix(-.02,-1.05,uLid),uSmile);
  float arc=mix((1.-uLid)*.75,-(1.-uLid*.6),uSmile)*x*x; float dU=y-(open+arc), dL=(low+arc)-y; float e=max(dU,dL);
  float d=dot(n,K); vec3 lc=mix(uOmbra,uBase,smoothstep(-.02,.06,d)); 
  float riga=(1.-g(.075,abs(dU)))*smoothstep(.5,.0,uLid)*(1.-g(.74,abs(x))); 
  c=mix(c,lc,uLid<.06?1.:g(0.,e)); c=mix(c,uLinee,riga); o=vec4(c,1.);
}`;
const VB = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec2 aS; uniform mat4 uVP; uniform mat3 uHead; uniform vec3 uPiv; uniform vec2 uRes; uniform float uW,uDrop; out float vK;
void main(){ vec3 q=aP; q.y+=uDrop*max(aS.y,0.)*aS.y; vec3 p=uPiv+uHead*(q-uPiv); vec4 a=uVP*vec4(p,1.),b=uVP*vec4(p+uHead*aT*.01,1.); vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uRes+1e-5); vK=aS.y;
 a.xy+=vec2(-d.y,d.x)*aS.x*uW*(aS.y<0.?1.25:1.-.6*aS.y)/uRes*a.w; gl_Position=a; }`;
const FB = `#version 300 es
precision highp float; in float vK; out vec4 o; uniform vec3 uCol; void main(){ o=vec4(uCol,1.); }`;
const VO = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; uniform mat4 uVP; out vec2 vP; void main(){ vP=aP; gl_Position=uVP*vec4(aP.x*.62,-.001,aP.y*.62-.06,1.); }`;
const FO = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec3 uSh; void main(){ vec2 p=vP*vec2(.62,.62); float a=.55*exp(-dot(p/vec2(.21,.24),p/vec2(.21,.24))*1.1)+.22*exp(-dot(p/vec2(.34,.34),p/vec2(.34,.34))*2.); a*=smoothstep(1.,.7,length(vP)); o=vec4(uSh,a); }`;

const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const nor=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)}, cro=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], sub=(a,b)=>a.map((x,i)=>x-b[i]);
// rotazione YXZ, matrice 3x3 per colonne
const rot=(y,x,z)=>{const c1=Math.cos(y),s1=Math.sin(y),c2=Math.cos(x),s2=Math.sin(x),c3=Math.cos(z),s3=Math.sin(z);
 return new Float32Array([c1*c3+s1*s2*s3,c2*s3,c1*s2*s3-c3*s1, c3*s1*s2-c1*s3,c2*c3,c1*c3*s2+s1*s3, c2*s1,-s2,c1*c2])};
const ap=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const apT=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const HS=1.86,HC=[0,.655,.040],OF=[0,-.279,-.012],hw=p=>p.map((x,i)=>(x-HC[i])*HS+HC[i]+OF[i]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

class Nana3D{
  constructor(cv,M,opt={}){
    this.cv=cv; const gl=this.gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'}); if(!gl){this.ko=true;return}
    this.o=Object.assign({dpr:2,dist:2.65,centro:.47,ombraT:[.30,.10,.20],contorno:[.075,.055,.09],spess:.0042,base:[.185,.155,.215],scuro:[.120,.095,.145],luce:[.285,.245,.330],bordo:[.46,.36,.50],linee:[.80,.72,.86]},opt);
    this.st={yaw:.32,pitch:.10,sonno:0,sonnoT:0,gx:0,gy:0,tx:0,ty:0,fusa:0,fusaT:0,lid:1,blink:0,hy:0,hx:0,hz:0,next:2,sg:1.5,ear:0,earT:3,side:1,t:0,za:0,zb:0,zt:0,tocco:-1,mangia:0};
    const P=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([k,s])=>{const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
    this.pf=P(VS,FS);this.pe=P(VE,FE);this.pb=P(VB,FB);this.po=P(VO,FO);
    const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
    const att=(i,n,ty,nz,st=0,of=0)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,ty,nz,st,of)};
    // corpo
    const s=atob(M.d),B=new Uint8Array(s.length);for(let i=0;i<s.length;i++)B[i]=s.charCodeAt(i); const nv=M.nv; let k=0; const cut=n=>B.slice(k,k+=n);
    this.M=M; this.va=gl.createVertexArray();gl.bindVertexArray(this.va);
    buf(cut(nv*6));att(0,3,gl.UNSIGNED_SHORT,true); 
    const n3=new Int8Array(cut(nv*3).buffer),n4=new Int8Array(nv*4);for(let i=0;i<nv;i++){n4[i*4]=n3[i*3];n4[i*4+1]=n3[i*3+1];n4[i*4+2]=n3[i*3+2]} buf(n4);att(1,3,gl.BYTE,true,4);
    buf(cut(nv*8));att(2,4,gl.UNSIGNED_BYTE,true,8,0);att(3,4,gl.UNSIGNED_BYTE,true,8,4);
    buf(cut(M.nt*6),gl.ELEMENT_ARRAY_BUFFER);this.nb=M.nt*3;
    // coda: tubo ricalcolato a ogni quadro
    const S=this.S=44,A=this.A=12; this.vt=gl.createVertexArray();gl.bindVertexArray(this.vt); this.tp=new Float32Array((S+1)*(A+1)*9); this.tb=buf(this.tp,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);
    att(0,3,gl.FLOAT,false,36,0);att(1,3,gl.FLOAT,false,36,12);att(4,3,gl.FLOAT,false,36,24); this.tcA=new Uint8Array((S+1)*(A+1)*8);this.tcB=buf(this.tcA,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);att(2,4,gl.UNSIGNED_BYTE,true,8,0);att(3,4,gl.UNSIGNED_BYTE,true,8,4);
    const ti=[];for(let i=0;i<S;i++)for(let j=0;j<A;j++){const a=i*(A+1)+j,b=a+A+1;ti.push(a,a+1,b,b,a+1,b+1)} buf(new Uint16Array(ti),gl.ELEMENT_ARRAY_BUFFER);this.nc=ti.length;
    // occhi
    const ev=[],ei=[];const n=28;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const a=i/n*Math.PI,b=j/n*2*Math.PI;ev.push(Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b));if(i<n&&j<n){const q=i*(n+1)+j;ei.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}}
    this.ve=gl.createVertexArray();gl.bindVertexArray(this.ve);buf(new Float32Array(ev));att(0,3,gl.FLOAT,false);buf(new Uint16Array(ei),gl.ELEMENT_ARRAY_BUFFER);this.ne=ei.length;
    // baffi e sopracciglia
    const wv=[],wi=[];const add=(b,d,L,cu)=>{d=nor(d);b=hw(b);L*=HS;const o=wv.length/8,m=12;for(let i=0;i<=m;i++){const f=i/m,p=[b[0]+d[0]*L*f,b[1]+d[1]*L*f+cu*f*f,b[2]+d[2]*L*f-.05*f*f*L/.2],t=nor([d[0],d[1]+2*cu*f/L,d[2]]);for(const q of[-1,1])wv.push(...p,...t,q,f);if(i<m){const a=o+i*2;wi.push(a,a+1,a+2,a+1,a+3,a+2)}}};
    for(const q of[-1,1])[[.052,.735,.176,1,.16,.10,.115,-.008],[.055,.726,.173,1,-.04,.10,.120,-.012],[.052,.717,.172,1,-.24,.10,.105,-.012]].forEach(w=>add([w[0]*q,w[1],w[2]],[w[3]*q,w[4],w[5]],w[6],w[7]));
    M.bocca.forEach(P=>{const o=wv.length/8;P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],t=nor(sub(b,a));for(const q of[-1,1])wv.push(...p,...t,q,-1);if(i<P.length-1){const k=o+i*2;wi.push(k,k+1,k+2,k+1,k+3,k+2)}})});
    this.vb=gl.createVertexArray();gl.bindVertexArray(this.vb);buf(new Float32Array(wv));att(0,3,gl.FLOAT,false,32,0);att(1,3,gl.FLOAT,false,32,12);att(2,2,gl.FLOAT,false,32,24);buf(new Uint16Array(wi),gl.ELEMENT_ARRAY_BUFFER);this.nw=wi.length;
    this.vo=gl.createVertexArray();gl.bindVertexArray(this.vo);buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));att(0,2,gl.FLOAT,false);gl.bindVertexArray(null);
    this.q=1;this.lento=0;
  }
  coda(t){ // curva dal sedere, gira attorno al fianco e finisce davanti alle zampe
    const s=this.st,S=this.S,A=this.A,viv=1-s.sonno*.85; const w=Math.sin(t*1.1)*.5+Math.sin(t*.47+1)*.5, tip=(Math.sin(t*1.9)*.5+.5)*viv;
    const C=[[0,.069,-.236],[.051,.046,-.319],[.157,.037,-.278],[.205,.036,-.139],[.209+.010*w*viv,.036,.010],[.185+.028*w*viv,.036+.040*tip,.111],[.139+.050*w*viv,.038+.100*tip*(.6+.4*w),.162]];
    const at=u=>{const x=clamp(u,0,1)*(C.length-1),i=Math.min(C.length-2,Math.floor(x)),f=x-i,g=j=>C[clamp(j,0,C.length-1)],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return[0,1,2].map(k=>.5*((2*b[k])+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(-a[k]+3*b[k]-3*c[k]+d[k])*f*f*f))};
    let k=0,c=0; const P=this.tp,Q=this.tcA; for(let i=0;i<=S;i++){const u=i/S,p=at(u),T=nor(sub(at(u+.01),at(u-.01))),X=nor(cro([0,1,0],T)),Y=cro(T,X); let r=.034-.006*u*u; const e=(1-u)*S/3; if(e<1)r*=Math.sqrt(Math.max(0,1-(1-e)*(1-e)))+.001; if(p[1]<r+.004)p[1]=r+.004;
      for(let j=0;j<=A;j++){const a=j/A*2*Math.PI,cx=Math.cos(a),sy=Math.sin(a),n=[X[0]*cx+Y[0]*sy,X[1]*cx+Y[1]*sy,X[2]*cx+Y[2]*sy]; const nn=e<1?nor([n[0]+T[0]*(1-e)*1.5,n[1]+T[1]*(1-e)*1.5,n[2]+T[2]*(1-e)*1.5]):n;
        P[k++]=p[0]+n[0]*r;P[k++]=p[1]+n[1]*r;P[k++]=p[2]+n[2]*r;P[k++]=nn[0];P[k++]=nn[1];P[k++]=nn[2];P[k++]=u*.95;P[k++]=cx*.034;P[k++]=sy*.034;
        Q[c++]=255*(.72+.28*sy);Q[c++]=e<.3?120:150;Q[c++]=0;Q[c++]=0;Q[c++]=(T[0]*.5+.5)*255;Q[c++]=(T[1]*.5+.5)*255;Q[c++]=(T[2]*.5+.5)*255;Q[c++]=0;}}
    const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.tb);gl.bufferSubData(gl.ARRAY_BUFFER,0,P);gl.bindBuffer(gl.ARRAY_BUFFER,this.tcB);gl.bufferSubData(gl.ARRAY_BUFFER,0,Q);
  }
  passo(dt){ const s=this.st; s.t+=dt; const k=r=>1-Math.exp(-dt*r); s.sonno+=(s.sonnoT-s.sonno)*k(1.6); s.fusa+=(s.fusaT-s.fusa)*k(4);
    const sv=1-s.sonno; s.gx+=(s.tx-s.gx)*k(7);s.gy+=(s.ty-s.gy)*k(7);
    s.next-=dt;if(s.next<0){s.blink=.22;s.next=2.2+Math.random()*4.5} s.blink=Math.max(0,s.blink-dt); const bl=s.blink>0?Math.abs(s.blink/.11-1):1;
    s.lid=Math.min(bl,clamp(1-s.sonno*1.15,0,1))*(1-s.fusa); 
    const f=s.fusa,t=s.t; const ty=(clamp(s.gx,-1.1,1.1)*.55)*sv, tx=(-clamp(s.gy,-.8,.9)*.42)*sv+s.sonno*.42-f*.10*sv;
    s.hy+=(ty-s.hy)*k(3.2);s.hx+=(tx-s.hx)*k(3);s.hz+=((.10*Math.sin(t*.45)*sv+f*s.side*.17+s.sonno*.10)-s.hz)*k(3);
    // zampina: tre colpetti; pappa: la testa va su e giu'
    let zg=s.zt; if(s.tocco>=0){s.tocco+=dt;const q=s.tocco*2.1;zg=1.02+.26*Math.sin(q*2*Math.PI);if(q>3){s.tocco=-1;s.zt=0}} s.za+=(zg-s.za)*k(s.tocco>=0?16:6);s.zb+=((s.za>.2?-.55:0)-s.zb)*k(8);
    if(s.mangia>0){s.mangia-=dt;s.hx+=(.10+.07*Math.sin(s.t*17)-s.hx)*k(14);s.lid=Math.min(s.lid,.50)}
    s.earT-=dt;if(s.earT<0){s.ear=.35;s.earT=2.5+Math.random()*5;s.es=Math.random()<.5} s.ear=Math.max(0,s.ear-dt);
  }
  disegna(){ const gl=this.gl,o=this.o,s=this.st,c=this.cv; const r=Math.min(devicePixelRatio||1,o.dpr)*this.q,W=Math.max(1,Math.round(c.clientWidth*r)),H=Math.max(1,Math.round(c.clientHeight*r)); if(c.width!==W||c.height!==H){c.width=W;c.height=H}
    const as=W/H,fov=.42,D=o.dist*Math.max(1,.80/as),cp=Math.cos(s.pitch),E=[Math.sin(s.yaw)*cp*D,o.centro+Math.sin(s.pitch)*D,Math.cos(s.yaw)*cp*D],T=[0,o.centro,0];
    const z=nor(sub(E,T)),x=nor(cro([0,1,0],z)),y=cro(z,x),V=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,E),-dot(y,E),-dot(z,E),1],g=1/Math.tan(fov/2),n=.5,f=12,Pm=[g/as,0,0,0,0,g,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0],VP=this.VP=mul(Pm,V);
    const tr=s.fusa*Math.sin(s.t*62)*.0012; const Hd=this.Hd=rot(s.hy,s.hx,s.hz),pv=[0,.382+tr,.020]; const te=s.ear>0?Math.sin(s.ear/.35*Math.PI*3)*.16:0,bk=s.fusa*.22+s.sonno*.12;
    const EL=rot(bk*.8+(s.es?te:0),-bk*.5,-bk-(s.es?te*.6:0)),ER=rot(-bk*.8+(s.es?0:te),-bk*.5,bk+(s.es?0:te*.6));
    gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(this.po.p);gl.uniformMatrix4fv(this.po.u.uVP,false,VP);gl.uniform3fv(this.po.u.uSh,o.ombraT);gl.bindVertexArray(this.vo);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    const com=u=>{gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3fv(u.uCam,E);gl.uniform3fv(u.uBase,o.base);gl.uniform3fv(u.uOmbra,o.scuro);if(u.uLuce)gl.uniform3fv(u.uLuce,o.luce);if(u.uBordo)gl.uniform3fv(u.uBordo,o.bordo);if(u.uLinee)gl.uniform3fv(u.uLinee,o.linee);if(u.uContorno)gl.uniform3fv(u.uContorno,o.contorno);if(u.uHead)gl.uniformMatrix3fv(u.uHead,false,Hd);if(u.uPiv)gl.uniform3fv(u.uPiv,pv)};
    // occhi
    let u=this.pe.u;gl.useProgram(this.pe.p);com(u);gl.bindVertexArray(this.ve);gl.uniform1f(u.uRad,.0480*HS*(1+.07*(1-s.lid)));gl.uniform1f(u.uLid,s.lid);gl.uniform1f(u.uPup,clamp((o.pupilla||.5)+s.mangia*.3+(s.fusa>.1?.3:0),0,1));gl.uniform1f(u.uSmile,s.sonno>.3?0:clamp(s.fusa*6+(s.mangia>0?1:0),0,1));
    for(const q of[1,-1]){gl.uniform3fv(u.uC,hw([.0680*q,.7640,.1290]));const F=nor([.34*q,.02,1]);gl.uniform3fv(u.uFw,F);gl.uniform1f(u.uSx,q);gl.uniform3fv(u.uGaze,nor([F[0]*.80+clamp(s.gx-s.hy*1.2,-.5,.5)*.45,F[1]+clamp(s.gy*.9+s.hx,-.4,.4)*.45,1]));gl.drawElements(gl.TRIANGLES,this.ne,gl.UNSIGNED_SHORT,0)}
    // pelo a strati
    this.coda(s.t);u=this.pf.u;gl.useProgram(this.pf.p);com(u);gl.uniformMatrix3fv(u.uEarL,false,EL);gl.uniformMatrix3fv(u.uEarR,false,ER);gl.uniform3fv(u.uLo,this.M.lo);gl.uniform3fv(u.uSz,sub(this.M.hi,this.M.lo));gl.uniform1f(u.uBr,(Math.sin(s.t*(s.sonno>.5?1.5:2.3))*.5+.5)*(.0045+.004*s.sonno));gl.uniform2f(u.uZampa,s.za,s.zb);
    // prima il contorno (guscio girato al contrario), poi la gatta
    gl.enable(gl.CULL_FACE);for(const h of[o.spess*o.dist/2.65,0]){gl.cullFace(h>0?gl.FRONT:gl.BACK);gl.uniform1f(u.uH,h);gl.uniform1f(u.uTail,0);gl.bindVertexArray(this.va);gl.drawElements(gl.TRIANGLES,this.nb,gl.UNSIGNED_SHORT,0);gl.uniform1f(u.uTail,1);gl.bindVertexArray(this.vt);gl.drawElements(gl.TRIANGLES,this.nc,gl.UNSIGNED_SHORT,0)}
    if(this.disegnaAccessori)this.disegnaAccessori(VP,Hd,pv,E);
    gl.disable(gl.CULL_FACE);gl.depthMask(false);u=this.pb.u;gl.useProgram(this.pb.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix3fv(u.uHead,false,Hd);gl.uniform3fv(u.uPiv,pv);gl.uniform2f(u.uRes,W,H);gl.uniform1f(u.uW,Math.max(1.3,H/o.dist/150));gl.uniform1f(u.uDrop,-.015*s.sonno+.01*s.fusa);gl.uniform3fv(u.uCol,o.linee);gl.bindVertexArray(this.vb);gl.drawElements(gl.TRIANGLES,this.nw,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.bindVertexArray(null);
  }
  colpetti(){this.st.tocco=0}
  boccone(){this.st.mangia=1.3}
  // dove si trova la testa sullo schermo (px CSS): serve per capire se la stai accarezzando
  testa(){const p=ap(this.Hd,[0,.196,.05]),v=[p[0],p[1]+.382,p[2]+.03,1],m=this.VP,q=[0,1,3].map(r=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r]),w=this.cv.clientWidth,h=this.cv.clientHeight;return{x:(q[0]/q[2]*.5+.5)*w,y:(.5-q[1]/q[2]*.5)*h,r:h*.212/(q[2]*Math.tan(.21))*.5*1.15}}
  guarda(px,py){const t=this.testa(),s=this.st,R=t.r*2.6;let yaw=clamp((px-t.x)/R,-1.2,1.2)+s.yaw;yaw=((yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; if(Math.abs(yaw)>1.9)yaw=0; s.tx=yaw;s.ty=clamp((t.y-py)/R,-.9,.9)+s.pitch*.6}
  via(){let p=0;const giro=t=>{this.raf=requestAnimationFrame(giro);const d=(t-p)/1000;p=t;if(d>.5||d<=0)return;if(d>.030){if(++this.lento>40&&this.q>.55){this.q-=.15;this.lento=0}}else if(this.lento>0)this.lento-=.5;this.passo(Math.min(d,.05));this.disegna()};this.raf=requestAnimationFrame(giro)}
  ferma(){cancelAnimationFrame(this.raf);this.raf=0}
}
window.Nana3D=Nana3D;
})();

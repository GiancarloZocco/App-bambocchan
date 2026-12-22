/* Accessori 3D di Nana: forme semplici costruite qui, colorate piatte come lei.
   Si usano con nana.vesti(['cappello', 'collare-croce']). Le misure sono quelle della gatta (alta circa 1). */
(() => {
const V=`#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC;
uniform mat4 uVP; uniform mat3 uHead; uniform vec3 uPiv; uniform float uTesta,uH; out vec3 vN,vC,vW;
void main(){ vec3 p=aP+aN*uH,n=aN; if(uTesta>.5){p=uPiv+uHead*(p-uPiv);n=uHead*n;} vN=n;vC=aC;vW=p;gl_Position=uVP*vec4(p,1.); }`;
const F=`#version 300 es
precision highp float; in vec3 vN,vC,vW; out vec4 o; uniform float uH,uVera; uniform vec3 uContorno,uCam;
void main(){ if(uH>0.){o=vec4(uContorno,1.);return;} vec3 n=normalize(vN); float d=dot(n,normalize(vec3(-.55,.95,.70)));
 vec3 c=mix(vC*.62,vC,smoothstep(-.02,.06,d)); c=mix(c,min(vC*1.3+.07,1.),smoothstep(.80,.86,d)*.8);
 float r=dot(reflect(-normalize(uCam-vW),n),normalize(vec3(-.35,.75,.60))); c=mix(c,vec3(1.),smoothstep(.95,.965,r)*.55);
 if(uVera>.5){ c=vC*vC*(.30+.95*pow(max(d*.55+.45,0.),1.6)); c+=vec3(.30)*pow(max(r,0.),22.)+.05*pow(1.-max(dot(n,normalize(uCam-vW)),0.),3.); c=pow(min(c,1.),vec3(1./2.1)); } o=vec4(c,1.); }`;
const nor=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cro=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]);
// posto: sposta e ruota (gradi) una forma
const posto=(x,y,z,rx=0,ry=0,rz=0)=>{const g=Math.PI/180,[a,b,c]=[rx*g,ry*g,rz*g];return (p,dir)=>{let[X,Y,Z]=p;[X,Y]=[X*Math.cos(c)-Y*Math.sin(c),X*Math.sin(c)+Y*Math.cos(c)];[Y,Z]=[Y*Math.cos(a)-Z*Math.sin(a),Y*Math.sin(a)+Z*Math.cos(a)];[X,Z]=[X*Math.cos(b)+Z*Math.sin(b),-X*Math.sin(b)+Z*Math.cos(b)];return dir?[X,Y,Z]:[X+x,Y+y,Z+z]}};
class Forma{
  constructor(testa){this.testa=testa;this.v=[];this.i=[]}
  griglia(f,U,W,col,T){const o=this.v.length/9,e=.001;for(let i=0;i<=U;i++)for(let j=0;j<=W;j++){const u=i/U,w=j/W,p=f(u,w);let n=cro(sub(f(u,w+e),f(u,w-e)),sub(f(Math.min(1,u+e),w),f(Math.max(0,u-e),w)));if(Math.hypot(...n)<1e-9){const q=Math.min(.98,Math.max(.02,u));n=cro(sub(f(q,w+e),f(q,w-e)),sub(f(q+e,w),f(q-e,w)))}this.v.push(...T(p),...T(nor(n),1),...col);if(i<U&&j<W){const k=o+i*(W+1)+j;this.i.push(k,k+1,k+W+1,k+1,k+W+2,k+W+1)}}return this}
  tornio(prof,col,T,sx=1,sz=1){const at=u=>{const x=u*(prof.length-1),i=Math.min(prof.length-2,Math.floor(x)),f=x-i;return[0,1,2].map(k=>(prof[i][k]||0)*(1-f)+(prof[i+1][k]||0)*f)};return this.griglia((u,w)=>{const[r,y,dx]=at(u),a=-w*2*Math.PI;return[Math.cos(a)*r*sx+dx,y,Math.sin(a)*r*sz]},(prof.length-1)*4,28,col,T)}
  anello(R,r,col,T,sx=1,sz=1){return this.griglia((u,w)=>{const a=w*2*Math.PI,b=u*2*Math.PI;return[Math.cos(a)*(R*sx-Math.cos(b)*r),Math.sin(b)*r,Math.sin(a)*(R*sz-Math.cos(b)*r)]},10,36,col,T)}
  palla(rx,ry,rz,col,T){return this.griglia((u,w)=>{const a=u*Math.PI,b=-w*2*Math.PI;return[Math.sin(a)*Math.cos(b)*rx,-Math.cos(a)*ry,Math.sin(a)*Math.sin(b)*rz]},12,18,col,T)}
  // sagoma piatta con spessore; il contorno va in senso antiorario, c = un punto interno da cui si vede tutto
  sagoma(P,s,col,T,c=[0,0]){const n=P.length;for(const q of[1,-1]){const o=this.v.length/9;this.v.push(...T([...c,q*s]),...T([0,0,q],1),...col);P.forEach(p=>this.v.push(...T([...p,q*s]),...T([0,0,q],1),...col));for(let i=0;i<n;i++){const a=o+1+i,b=o+1+(i+1)%n;this.i.push(...(q>0?[o,a,b]:[o,b,a]))}}
    for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],m=nor([b[1]-a[1],a[0]-b[0],0]),o=this.v.length/9;for(const[p,z]of[[a,s],[b,s],[a,-s],[b,-s]])this.v.push(...T([...p,z]),...T(m,1),...col);this.i.push(o,o+2,o+1,o+1,o+2,o+3)}return this}
}
const ROSSO=[.80,.17,.32],ORO=[.95,.73,.28],ARGENTO=[.82,.82,.90],NERO=[.13,.10,.16],VIOLA=[.42,.27,.55],NOTTE=[.23,.17,.33];
const arro=(w,h,r)=>{const P=[];[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([x,y,k])=>{for(let i=0;i<=5;i++){const a=(k+i/5)*Math.PI/2;P.push([x*(w-r)+Math.cos(a)*r,y*(h-r)+Math.sin(a)*r])}});return P};
const BIANCO=[.97,.95,.98],GIALLO=[.98,.82,.36];
const astro=r=>Array.from({length:10},(_,i)=>{const a=(90+i*36)*Math.PI/180,k=i%2?r*.48:r;return[Math.cos(a)*k,Math.sin(a)*k]});
window.NanaForme={Forma,posto,arro,astro};
const ACC={
  fiocco(){const f=new Forma(1),b=[-.135,.800,.085];for(const q of[-1,1])f.griglia((u,w)=>{const a=w*2*Math.PI,r=.012+.040*Math.sin(Math.min(1,u*1.25)*Math.PI/2)*(u>.8?Math.sqrt(Math.max(0,1-((u-.8)/.2)**2)):1);return[q*u*.088,Math.cos(a)*r*1.15,q*Math.sin(a)*r*.62]},14,16,ROSSO,posto(...b,-15,-25,18));return f.palla(.019,.023,.021,[.62,.10,.22],posto(...b,-15,-25,18))},
  cappello(){const T=posto(0,.755,.045,-10,0,7);return new Forma(1).tornio([[.0,-.004],[.185,-.012],[.192,-.004],[.185,.004],[.112,.012]],NOTTE,T).tornio([[.114,.004],[.109,.044]],ROSSO,T).tornio([[.106,.040],[.078,.120],[.050,.195,.012],[.026,.255,.040],[.000,.285,.085]],NOTTE,T).sagoma(arro(.026,.021,.004),.006,ORO,posto(-.004,.777,.160,-22,0,7))},
  corona(){const T=posto(0,.772,.050,-8,0,-5),f=new Forma(1).tornio([[.088,0],[.094,.004],[.094,.030],[.088,.034],[.084,.030],[.084,.004],[.088,0]],ORO,T);for(let i=0;i<7;i++){const a=i/7*360+90,g=a*Math.PI/180,Q=posto(Math.cos(g)*.090,.030,Math.sin(g)*.090,0,90-a,0),C=(p,d)=>T(Q(p,d),d);f.sagoma([[-.030,0],[.030,0],[0,.056]],.005,ORO,C,[0,.012]);f.palla(.010,.010,.010,i%2?ROSSO:ARGENTO,(p,d)=>C(d?p:[p[0],p[1]+.060,p[2]],d))}return f},
  occhiali(){const f=new Forma(1);for(const q of[-1,1]){f.sagoma(arro(.100,.084,.036),.009,[.27,.22,.35],posto(q*.110,.604,.263,0,q*17,0));f.sagoma([[-.055,.030],[-.030,-.030],[-.014,-.030],[-.039,.030]],.002,[.55,.52,.66],posto(q*.108,.600,.2725,0,q*17,0),[-.034,0]);f.sagoma(arro(.075,.010,.006),.006,NERO,posto(q*.222,.612,.180,0,q*76,0))}return f.sagoma(arro(.026,.009,.006),.007,NERO,posto(0,.614,.290))},
  'collare-croce'(){const c=[[-.009,-.052],[.009,-.052],[.009,.006],[.032,.006],[.032,.024],[.009,.024],[.009,.044],[-.009,.044],[-.009,.024],[-.032,.024],[-.032,.006],[-.009,.006]];return new Forma(0).anello(.094,.0125,NOTTE,posto(0,.392,.020,14),1,1).sagoma(c,.007,[.62,.62,.74],posto(0,.312,.121,-8),[0,.015])},
  campanellino(){const T=posto(0,.392,.020,14);return new Forma(0).anello(.094,.0135,ROSSO,T,1,1).palla(.029,.029,.029,ORO,posto(0,.342,.126)).palla(.006,.012,.004,NERO,posto(0,.332,.1545))},
  cornini(){const f=new Forma(1);for(const q of[-1,1])f.tornio([[.031,-.02],[.029,.030],[.021,.068,q*.004],[.011,.102,-q*.004],[0,.128,-q*.018]],ROSSO,posto(q*.070,.735,.165,12,0,-q*20));return f},
  rose(){const f=new Forma(1),T=posto(0,.750,.045,-12);f.anello(.136,.010,[.24,.42,.27],T);for(let i=0;i<11;i++){const a=(i/11*360+90)*Math.PI/180,x=Math.cos(a)*.136,z=Math.sin(a)*.136,Q=(p,d)=>T(d?p:[p[0]+x,p[1]+.012,p[2]+z],d),c=i%3==0?[.92,.86,.88]:i%3==1?ROSSO:[.36,.08,.16];f.palla(.031,.024,.031,c,Q);f.palla(.016,.012,.016,c.map(k=>k*.78),(p,d)=>Q(d?p:[p[0],p[1]+.018,p[2]],d))}return f},
  mantello(){const f=new Forma(0);f.griglia((u,w)=>{const a=(1.10-w*1.20)*Math.PI,r=.098+.155*u**.8,y=.400-.335*u,k=1+.05*Math.sin((1-w)*26)*u;return[Math.cos(a)*r*k*1.02,y,.010-Math.sin(a)*r*k*(1.12+.75*Math.sqrt(u)*Math.max(0,Math.sin(a)))]},10,44,[.56,.10,.23],posto(0,0,0));f.griglia((u,w)=>{const a=(-.10+w*1.20)*Math.PI,r=.094+.155*u**.8,y=.400-.335*u,k=1+.05*Math.sin(w*26)*u;return[Math.cos(a)*r*k*1.02,y,.010-Math.sin(a)*r*k*(1.12+.75*Math.sqrt(u)*Math.max(0,Math.sin(a)))]},10,44,[.74,.16,.32],posto(0,0,0));return f.palla(.020,.020,.012,ORO,posto(0,.372,.112))},
  papillon(){const f=new Forma(0),b=[0,.366,.118],N=[.24,.20,.33];for(const q of[-1,1]){f.griglia((u,w)=>{const a=w*2*Math.PI,r=.010+.034*u*(u>.88?Math.sqrt(Math.max(0,1-((u-.88)/.12)**2)):1);return[q*u*.082,Math.cos(a)*r*1.1,q*Math.sin(a)*r*.5]},14,16,N,posto(...b,-12));for(const[x,y]of[[.046,.012],[.062,-.014],[.066,.020]])f.palla(.0065,.0065,.004,BIANCO,posto(q*x,b[1]+y,b[2]+.0175,-12))}return f.palla(.016,.019,.018,ROSSO,posto(...b,-12))},
  coniglio(){const f=new Forma(1);for(const q of[-1,1]){const T=posto(q*.062,.850,.130,-8,0,-q*11);f.palla(.037,.150,.020,BIANCO,T);f.palla(.020,.112,.010,[.97,.62,.71],(p,d)=>T(d?p:[p[0],p[1]-.006,p[2]+.0135],d))}return f},
  sciarpa(){const B=[.30,.38,.72],T=posto(0,.388,.020,12),f=new Forma(0).anello(.108,.027,B,T,1,1);const Q=posto(.052,.285,.128,-10,8,7);f.sagoma([[-.034,-.085],[.034,-.085],[.030,.085],[-.030,.085]],.008,[.36,.45,.82],Q);for(const x of[-.024,-.008,.008,.024])f.sagoma([[-.005,-.022],[.005,-.022],[.005,.004],[-.005,.004]],.005,GIALLO,(p,d)=>Q(d?p:[p[0]+x,p[1]-.090,p[2]],d));for(const y of[-.045,.020])f.sagoma(astro(.021),.003,GIALLO,(p,d)=>Q(d?p:[p[0],p[1]+y,p[2]+.0095],d));return f},
  aureola(){return new Forma(1).anello(.118,.0135,GIALLO,posto(0,.945,.045,14,0,-6))},
  'ali-angelo'(){const f=new Forma(0),P=[[0,0],[.060,-.050],[.075,-.012],[.120,-.055],[.132,-.005],[.185,-.035],[.190,.020],[.245,.005],[.238,.060],[.285,.070],[.255,.150],[.185,.205],[.105,.180],[.040,.110]];for(const q of[-1,1]){f.sagoma(q>0?P:P.map(p=>[-p[0],p[1]]).reverse(),.009,BIANCO,posto(q*.045,.280,-.075,-6,q*18,0),[q*.13,.08]);f.sagoma((q>0?P:P.map(p=>[-p[0],p[1]]).reverse()).map(p=>[p[0]*.62+q*.045,p[1]*.62+.045]),.012,[.90,.86,.97],posto(q*.045,.280,-.075,-6,q*18,0),[q*.125,.095])}return f},
  diadema(){const f=new Forma(1),z=(x,y)=>.0645+.196*Math.sqrt(Math.max(0,1-(x/.249)**2-((y-.5926)/.1926)**2))+.004;
    for(let i=-7;i<=7;i++){if(!i)continue;const x=i*.0175,y=.712+Math.abs(x)*.32;f.palla(.0075,.0075,.0075,ARGENTO,posto(x,y,z(x,y)))}
    const T=posto(0,.700,z(0,.700),-32);f.sagoma([[0,-.036],[.022,0],[0,.030],[-.022,0]],.008,ARGENTO,T);return f.sagoma([[0,-.026],[.015,0],[0,.021],[-.015,0]],.013,ROSSO,T)},
  stelle(){const f=new Forma(1);for(let i=0;i<9;i++){const a=(i/8*200-10)*Math.PI/180;f.sagoma(astro(i%2?.030:.043),.008,i%2?[1,.93,.70]:GIALLO,posto(Math.cos(a)*.375,.640+Math.sin(a)*.375,-.02,0,0,i*17))}return f},
  ali(){const f=new Forma(0),P=[[0,0],[.075,-.035],[.105,.018],[.165,-.030],[.190,.035],[.262,.020],[.245,.110],[.205,.185],[.120,.150],[.050,.105]];for(const q of[-1,1])f.sagoma(q>0?P:P.map(p=>[-p[0],p[1]]).reverse(),.006,VIOLA,posto(q*.045,.290,-.075,-6,q*18,0),[q*.13,.08]);return f}
};
// Sulla gatta realistica (testa piccola, collo alto) le stesse forme vanno spostate: [scala, su, avanti, allungo]
const VERA={fiocco:[.80,.012,.004],cappello:[.86,-.004,.004],corona:[.92,-.002,0],occhiali:[.705,0,.016],cornini:[.92,0,0],rose:[.80,.004,0],coniglio:[.95,-.006,0],aureola:[.90,0,0],diadema:[.72,.022,.034],'collare-croce':[1.05,0,0],campanellino:[1.05,0,0],stelle:[.80,0,0],
  mantello:[1.16,0,0,1.35],'ali-angelo':[1.12,.03,-.045],ali:[1.12,.03,-.045]};
function perLaVera(f,n){
  const[k,su,av,al=1]=VERA[n]||[1.14,0,0];
  for(let i=0;i<f.v.length;i+=9){
    if(f.testa){const cy=n==='occhiali'||n==='diadema'?.605:.700;f.v[i]*=k;f.v[i+1]=(f.v[i+1]-cy)*k+(cy-.41)*.705+.605+su;f.v[i+2]=(f.v[i+2]-.045)*k+.056+av}
    else{f.v[i]*=k;f.v[i+1]=(f.v[i+1]-.392)*k*al+.578+su;f.v[i+2]=(f.v[i+2]-.020)*k+.034+av}
  }
}
function perLaCartone(f){
  for(let i=0;i<f.v.length;i+=9){if(f.testa){const k=1.1205;f.v[i]*=k;f.v[i+1]=(f.v[i+1]-.41)*k+.376;f.v[i+2]=(f.v[i+2]-.028)*k+.028}else{f.v[i]*=.925;f.v[i+1]*=.925;f.v[i+2]*=.925}}
}
// Aggiunge gli accessori a una delle due versioni di Nana
window.vestiNana=function(Classe){
Classe.prototype.vesti=function(lista){
  const gl=this.gl;if(this.ko)return;if(!this.pa){const p=gl.createProgram();[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,F]].forEach(([k,s])=>{const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)});gl.linkProgram(p);this.pa={p,u:{}};for(const n of['uVP','uHead','uPiv','uTesta','uH','uVera','uContorno','uCam'])this.pa.u[n]=gl.getUniformLocation(p,n);this.pronti={}}
  this.addosso=lista.filter(n=>ACC[n]).map(n=>this.pronti[n]||(this.pronti[n]=(()=>{const f=ACC[n]();if(this.o.vera)perLaVera(f,n);else perLaCartone(f);const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(f.v),gl.STATIC_DRAW);[0,1,2].forEach(k=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,36,k*12)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(f.i),gl.STATIC_DRAW);gl.bindVertexArray(null);return{a,n:f.i.length,testa:f.testa}})()));
};
Classe.prototype.disegnaAccessori=function(VP,Hd,pv,E){
  if(!this.addosso||!this.addosso.length)return;const gl=this.gl,u=this.pa.u;gl.useProgram(this.pa.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix3fv(u.uHead,false,Hd);gl.uniform3fv(u.uPiv,pv);gl.uniform3fv(u.uCam,E);gl.uniform3fv(u.uContorno,this.o.contorno);gl.uniform1f(u.uVera,this.o.vera?1:0);gl.enable(gl.CULL_FACE);
  for(const f of this.addosso){gl.uniform1f(u.uTesta,f.testa);gl.bindVertexArray(f.a);for(const h of this.o.vera?[0]:[this.o.spess*this.o.dist/2.65,0]){gl.cullFace(h>0?gl.FRONT:gl.BACK);gl.uniform1f(u.uH,h);gl.drawElements(gl.TRIANGLES,f.n,gl.UNSIGNED_SHORT,0)}}
};
};
if(window.Nana3D)window.vestiNana(window.Nana3D);
if(window.NanaVera)window.vestiNana(window.NanaVera);
})();

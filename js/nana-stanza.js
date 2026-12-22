/* La stanza 3D di Nana realistica: arco gotico sull'acqua, goccia di vetro che cambia forma, decorazioni del negozietto.
   Due strati: "fondo" (cielo, acqua e goccia, un raggio per ogni punto) e gli oggetti, disegnati insieme alla gatta. */
(() => {
const { Forma, posto, arro, astro } = window.NanaForme;
const GIRO = .22, ACQUA = -.075, GOCCIA = [0, 1.43, -.34], RAGGIO = .165;   // GIRO: la scena guarda la telecamera
const gira = p => { const c = Math.cos(GIRO), s = Math.sin(GIRO); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };

/* ---------- Colori dei temi: cielo in alto, cielo all'orizzonte, acqua, luce sulla pietra ---------- */
const TEMI = {
  gotico: { alto: [.10, .06, .19], basso: [.66, .28, .47], acqua: [.13, .06, .17], luce: [.80, .62, .92], notte: 1 },
  rosa: { alto: [.80, .50, .62], basso: [.97, .76, .70], acqua: [.74, .42, .50], luce: [1.28, 1.14, 1.08], notte: 0 },
  lavanda: { alto: [.50, .42, .78], basso: [.88, .76, .92], acqua: [.46, .38, .68], luce: [1.20, 1.14, 1.30], notte: 0 },
  menta: { alto: [.36, .66, .62], basso: [.80, .90, .76], acqua: [.30, .54, .50], luce: [1.18, 1.26, 1.18], notte: 0 }
};

/* ---------- Fondo ---------- */
const FONDO = `#version 300 es
precision highp float; out vec4 col;
uniform vec2 R; uniform vec3 E,X,Y,Z,A,B,C,D; uniform vec4 M; uniform float G,T,Lv,Ln,Nt,Gr; uniform vec3 P[4]; uniform vec4 H[14]; uniform vec3 HC[14];
const vec3 L=vec3(-.36,.40,-.84);
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cono(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=b-a;float h=clamp(dot(p-a,q)/dot(q,q),0.,1.);return length(p-a-q*h)-mix(r,s,h);}
float map(vec3 p){ float d=0.;
  if(M.x>.002){float a=length(p-vec3(0,-.27,0))-.70;a=sm(a,length(p-vec3(0,.40,0))-.26,.75);a=sm(a,length(p-vec3(.02,.86,0))-.07,.45);d+=M.x*a;}
  if(M.y>.002){vec3 q=vec3(p.xy,p.z*1.12);float a=sm(cono(q,vec3(0,-.74,0),vec3(.37,.28,0),.10,.47),cono(q,vec3(0,-.74,0),vec3(-.37,.28,0),.10,.47),.16);d+=M.y*a*.85;}
  if(M.z>.002){vec3 q=vec3(p.xy,p.z*1.7);float a=length(q)-.92,b=length(p.xy-vec2(.38,.16))-.80;float h=max(.12-abs(a+b),0.)/.12;d+=M.z*(max(a,-b)+h*h*.03)*.60;}
  if(M.w>.002){float a=9.,g=atan(p.x,p.y),k=6.28318/5.;g=mod(g+k*.5,k)-k*.5;vec3 q=vec3(sin(g)*length(p.xy),cos(g)*length(p.xy),p.z*1.15);a=cono(q,vec3(0,.05,0),vec3(0,.94,0),.44,.09);d+=M.w*a*.80;}
  return d; }
vec3 loc(vec3 p){ p=(p-D)/${RAGGIO.toFixed(3)}; float c=cos(Gr),s=sin(Gr); return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c); }
vec3 glo(vec3 n){ float c=cos(Gr),s=sin(Gr); return vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); }
vec3 nor(vec3 p){vec2 e=vec2(.006,-.006);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec3 cielo(vec3 d){ float y=max(d.y,0.); vec3 c=mix(B,A,smoothstep(0.,.34,y));
  float an=atan(d.x,-d.z); vec2 q=vec2(an*3.4+T*.006,y*13.); float n=ns(q)*.55+ns(q*2.3+4.)*.30+ns(q*5.1)*.15;
  c=mix(c,mix(B,vec3(1.),mix(.45,.10,Nt)),smoothstep(.50,.80,n)*smoothstep(.0,.05,y)*(1.-smoothstep(.16,.42,y))*mix(.75,.45,Nt));
  c+=B*mix(-.05,.30,Nt)*exp(-y*16.);
  if(Ln>.01){ vec2 g=vec2(an,d.y)*46.; vec2 i=floor(g); float h=hs(i); vec2 f=fract(g)-.5-(vec2(hs(i+3.),hs(i+7.))-.5)*.6; c+=Ln*mix(.8,1.,Nt)*vec3(1.,.95,.82)*smoothstep(.11,.0,length(f))*step(.80,h)*(.55+.45*sin(T*2.+h*60.))*smoothstep(.02,.10,y);
    vec3 l=normalize(vec3(-.306,.108,-.952)); float k=dot(d,l); vec3 o=normalize(l+vec3(.0135,.007,0.)); float disco=smoothstep(.99940,.99945,k); c+=Ln*vec3(1.,.86,.66)*pow(max(k,0.),420.)*.38; c=mix(c,vec3(1.,.95,.82)*(.90+.10*ns((d.xy-l.xy)*120.)),disco*Ln*(1.-smoothstep(.99945,.99952,dot(d,o))*.93)); }
  return c; }
float mn; float marcia(vec3 o,vec3 d,int n){ mn=9.; vec3 q=o-D; float r=${(RAGGIO * 1.08).toFixed(4)},b=dot(q,d),h=b*b-dot(q,q)+r*r; if(h<0.)return -1.; h=sqrt(h); float t=max(0.,-b-h),mx=-b+h;
  for(int i=0;i<64;i++){ if(i>=n||t>mx)break; float e=map(loc(o+d*t))*${RAGGIO.toFixed(3)}; if(e<.0006)return t; mn=min(mn,e); t+=e*.85; } return -1.; }
vec3 vetro(vec3 p,vec3 d){ vec3 q=loc(p),n=glo(nor(q)),l=normalize(L+vec3(0.,.35,1.5)); float f=pow(1.-max(dot(n,-d),0.),3.);
  vec3 r=reflect(d,n); r.y=abs(r.y); vec3 k=refract(d,n,.72); k.y=k.y*.5+.10; k.y=abs(k.y);
  vec3 dietro=cielo(normalize(k))*1.12+.06; float liv=mix(-1.02,.72,Lv)+.025*sin(q.x*5.+T*2.2); float s=smoothstep(liv+.03,liv-.03,q.y)*step(.001,Lv);
  dietro=mix(dietro,mix(vec3(.16,.42,.80),vec3(.42,.80,.98),smoothstep(-1.,.8,q.y)+f*.35),s*.80); dietro+=vec3(.55,.80,1.)*smoothstep(.05,.0,abs(q.y-liv))*step(.001,Lv)*.35;
  float sp=pow(max(dot(reflect(d,n),l),0.),90.),s2=pow(max(dot(n,normalize(vec3(.7,.2,.5))),0.),14.);
  return mix(dietro,cielo(r)*1.15+.10,.12+.70*f)+sp*1.6+s2*.16*(B+.3)+f*f*.30*(B+.35); }
void main(){ vec2 u=(gl_FragCoord.xy*2.-R)/R.y*G; vec3 d=normalize(u.x*X+u.y*Y-Z),c; float tw=d.y<-.0005?(E.y-(${ACQUA}))/-d.y:1e4;
float t=marcia(E,d,64),bordo=mn;
  if(t>0.&&t<tw)c=vetro(E+d*t,d);
  else if(tw<9e3){ vec3 p=E+d*tw; float fa=1./(1.+tw*tw*.010);
    vec2 g=vec2(cos(p.x*5.1+T*.7)+.6*cos(p.x*11.7+p.z*7.1-T),cos(p.z*6.6-T*.6)+.6*cos(p.z*13.3-p.x*5.2+T*.8))*.014;
    for(int i=0;i<4;i++){float a=T-P[i].z;if(a>4.)continue;vec2 q=p.xz-P[i].xy;float r=length(q)+.001;g+=q/r*sin(r*30.-a*13.)*.22*exp(-a*1.0)*exp(-pow(r-a*.45,2.)*14.);}
    vec3 n=normalize(vec3(-g.x*fa,1.,-g.y*fa)),r=reflect(d,n);r.y=abs(r.y)+.001; float h=marcia(p+n*.004,r,34); vec3 rc=h>0.?vetro(p+r*h,r):cielo(normalize(r));
    c=mix(C,rc,.34+.66*pow(1.-max(dot(n,-d),0.),3.)); c=mix(c,cielo(vec3(d.x,.0005,d.z)),smoothstep(5.,48.,tw)*.96);
  } else c=cielo(d);
  if(t<0.){ float px=G*2./R.y*5.3; c=mix(c,cielo(vec3(d.x,abs(d.y)+.12,d.z))*.95,.38*smoothstep(px*1.4,0.,bordo)); }
  for(int i=0;i<14;i++){ if(H[i].w<=0.)continue; vec3 q=H[i].xyz-E; float k=length(q-d*dot(q,d)); c+=HC[i]*H[i].w*exp(-k*k*190.); }
  col=vec4(pow(clamp(c,0.,1.),vec3(.96)),1.); }`;

/* ---------- Oggetti ---------- */
const V = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC;
uniform mat4 uVP; uniform vec3 uOff; uniform float uSpec,uT,uAla; out vec3 vN,vC,vW,vL;
void main(){ vec3 p=aP; if(uAla!=0.){ float a=abs(p.x)*sin(uT*9.)*.55; p.y+=a; } p+=uOff; vL=aP; vec3 n=aN; const float c=${Math.cos(GIRO).toFixed(5)},s=${Math.sin(GIRO).toFixed(5)};
 p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); if(uSpec>.5){p.y=${(2 * ACQUA).toFixed(4)}-p.y;n.y=-n.y;p.x+=sin(p.y*38.+uT*2.)*.007;} vN=n;vC=aC;vW=p;gl_Position=uVP*vec4(p,1.); }`;
const F = `#version 300 es
precision highp float; in vec3 vN,vC,vW,vL; out vec4 o; uniform vec3 uCam,uLuce,uA,uB; uniform float uTipo,uSpec,uAcceso; uniform vec4 uCaldo[4];
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){ vec3 n=normalize(vN),v=normalize(uCam-vW),b=vC*vC; float al=uSpec>.5?.34*smoothstep(-1.5,-.1,vW.y):1.;
 if(uTipo>1.5){ o=vec4(vC*uAcceso*(.78+.30*max(dot(n,v),0.)),al); o.rgb*=1.; return; }
 float gl=.55; if(uTipo>.5){ float a=n3(vL*17.)*.55+n3(vL*43.)*.30+n3(vL*110.)*.15; b*=.52+.95*a; n=normalize(n+(vec3(n3(vL*60.),n3(vL*60.+9.),n3(vL*60.+21.))-.5)*.30); gl=.10; }
 float d=max(dot(n,normalize(vec3(-.55,.85,.75)))*.62+.38,0.); d*=d; vec3 c=b*(mix(uB,uA,.5+.5*n.y)*uA*.0+mix(uB*.42,uA*.55+uLuce*.18,.5+.5*n.y)+uLuce*1.05*d);
 for(int i=0;i<4;i++){ if(uCaldo[i].w<=0.)continue; vec3 q=uCaldo[i].xyz-vW; float r=dot(q,q); c+=b*vec3(1.,.55,.22)*uCaldo[i].w*max(dot(n,normalize(q))*.7+.3,0.)/(1.+r*26.); }
 float f=pow(1.-max(dot(n,v),0.),3.); c+=uB*f*.22*(1.-gl*.4); c+=vec3(1.)*pow(max(dot(reflect(-v,n),normalize(vec3(-.45,.75,.65))),0.),40.)*gl*.55;
 c*=mix(.55,1.,smoothstep(-.10,.10,vW.y)+uSpec); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.05)),al); }`;

/* arco a punta: s da 0 (piede sinistro) a 1 (punta); q = -1 sinistra, 1 destra */
const AW = .66, AH = .95, AC = .20, AR = AW + AC, AZ = -.42, ANG = Math.acos(AC / AR), LUN = AH + ANG * AR;
function arco(s, q, fuori = 0, z = 0) {
  const l = s * LUN; let x, y, nx, ny;
  if (l <= AH) { x = AW; y = l; nx = 1; ny = 0; } else { const a = (l - AH) / AR; nx = Math.cos(a); ny = Math.sin(a); x = nx * AR - AC; y = AH + ny * AR; }
  return { p: [q * (x + nx * fuori), y + ny * fuori, AZ + z], n: [q * nx, ny, 0] };
}
let seme = 1; const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
const nessuno = (p) => p;
function tubo(f, punti, r, col, U = 40) { // tubo lungo una linea di punti
  const at = u => { const x = Math.min(.99999, Math.max(0, u)) * (punti.length - 1), i = Math.floor(x), k = x - i; return [0, 1, 2].map(j => punti[i][j] * (1 - k) + punti[i + 1][j] * k); };
  return f.griglia((u, w) => { const p = at(u), a = at(u - .01), b = at(u + .01), t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, d = t.map(v => v / l); const s = Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1];
    let e = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]; const m = Math.hypot(...e) || 1; e = e.map(v => v / m); const g = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], c = Math.cos(-w * 6.28319) * r, z = Math.sin(-w * 6.28319) * r;
    return [0, 1, 2].map(j => p[j] + e[j] * c + g[j] * z); }, U, 6, col, nessuno);
}
function archi(col, blocchi, vario) {
  const f = new Forma(0); seme = 7;
  for (const q of [-1, 1]) for (let b = 0; b < blocchi; b++) {
    const s0 = .035 + b / blocchi * .965, s1 = .035 + (b + 1) / blocchi * .965, k = 1 - vario / 2 + caso() * vario, c = col.map(v => Math.min(1, v * k)), passi = [0, .07, .5, .93, 1], strette = [.90, 1, 1, 1, .90];
    f.griglia((u, w) => { const i = Math.min(3, Math.floor(u * 4)), t = u * 4 - i, m = passi[i] + (passi[i + 1] - passi[i]) * t, r = strette[i] + (strette[i + 1] - strette[i]) * t, a = q * w * 6.28319, A = Math.cos(a), B = Math.sin(a);
      const fu = Math.sign(A) * Math.abs(A) ** .32 * .060 * r, z = Math.sign(B) * Math.abs(B) ** .32 * .080 * r; return arco(s0 + (s1 - s0) * m, q, fu, z).p; }, 4, 16, c, nessuno);
  }
  f.sagoma([[-.026, -.068], [.026, -.068], [.040, .066], [-.040, .066]], .084, col, posto(0, arco(1, 1).p[1], AZ), [0, 0]);
  return f;
}
const foglia = [[0, -.030], [.020, -.026], [.034, -.004], [.018, .006], [.016, .024], [0, .046], [-.016, .024], [-.018, .006], [-.034, -.004], [-.020, -.026]];
const ALA = [[0, .010], [.012, .034], [.018, .014], [.060, .050], [.130, .040], [.108, .004], [.078, .014], [.060, -.016], [.036, .000], [0, -.034]];
const COSTRUISCI = {
  base() { const p = posto(0, -.010, -.10), f = new Forma(0); f.tornio([[.94, -.14], [.94, -.062], [.925, -.052], [.850, -.048], [.850, -.010], [.835, 0], [.60, 0], [.30, 0], [0, 0]], [.60, .54, .62], p, 1, .66);
    for (const q of [-1, 1]) f.tornio([[.118, -.01], [.118, .030], [.100, .040], [.100, .066], [.086, .080], [.050, .086]], [.66, .60, .68], posto(q * AW, 0, AZ));
    return [{ f, tipo: 1 }]; },
  colonnine(id) { const c = id === 'viola' ? [.70, .54, .86] : id === 'mattoni' ? [.86, .68, .64] : [.80, .74, .82], f = new Forma(0);
    for (const q of [-1, 1]) { tubo(f, Array.from({ length: 40 }, (_, i) => arco(.05 + i / 39 * .95, q, -.072, .040).p), .0155, c, 60); const T = posto(q * (AW - .012), AH, AZ + .01); f.tornio([[.070, -.045], [.078, -.034], [.078, -.022], [.096, .010], [.112, .022], [.112, .040], [.070, .046]], c, T); }
    return [{ f, tipo: 1 }]; },
  arco() { return [{ f: archi([.62, .56, .65], 12, .22), tipo: 1 }]; },
  viola() { return [{ f: archi([.50, .33, .70], 12, .20), tipo: 1 }]; },
  mattoni() { return [{ f: archi([.70, .30, .30], 27, .42), tipo: 1 }]; },
  tetto() { const f = new Forma(0), c = [.25, .18, .32]; for (const q of [-1, 1]) for (let i = 0; i < 8; i++) { const a = arco(.52 + i * .058, q, .058); f.tornio([[.022, -.01], [.026, .012], [.011, .026], [.015, .040], [0, .074]], c, posto(...a.p, 0, 0, -q * (90 - Math.atan2(a.n[1], q * a.n[0]) * 57.3))); }
    const y = arco(1, 1, .05).p[1]; f.tornio([[.040, -.01], [.026, .02], [.034, .032], [.012, .046]], c, posto(0, y, AZ)); f.sagoma([[-.011, 0], [.011, 0], [.011, .070], [.036, .070], [.036, .092], [.011, .092], [.011, .125], [-.011, .125], [-.011, .092], [-.036, .092], [-.036, .070], [-.011, .070]], .010, [.92, .74, .38], posto(0, y + .036, AZ), [0, .08]); return [{ f, tipo: 0 }]; },
  lucine() { const C = [[1, .82, .36], [1, .48, .62], [.52, .92, .78], [.80, .62, 1]], g = [new Forma(0), new Forma(0)], filo = new Forma(0), luci = [];
    for (const q of [-1, 1]) { const punti = []; for (let i = 0; i <= 30; i++) { const s = .42 + i / 30 * .55, a = arco(s, q, -.095, .085); punti.push([a.p[0], a.p[1] - Math.abs(Math.sin(i / 30 * Math.PI * 5)) * .030, a.p[2]]); } tubo(filo, punti, .0035, [.16, .12, .20], 60);
      for (let i = 0; i < 5; i++) { const p = punti[3 + i * 6], c = C[(i + (q > 0 ? 2 : 0)) % 4]; g[i % 2].palla(.017, .023, .017, c, posto(p[0], p[1] - .024, p[2])); luci.push({ p: gira([p[0], p[1] - .024, p[2]]), c: c.map(v => v * .42), g: i % 2 }); } }
    return [{ f: filo, tipo: 0 }, { f: g[0], tipo: 2, batte: 0 }, { f: g[1], tipo: 2, batte: 1, luci }]; },
  edera() { const f = new Forma(0); seme = 21; const P = []; for (let i = 0; i <= 60; i++) { const s = .02 + i / 60 * .66, a = i * .42; P.push(arco(s, -1, Math.cos(a) * .070, .02 + Math.sin(a) * .085).p); } tubo(f, P, .0075, [.36, .27, .20], 90);
    for (let i = 1; i < 60; i++) for (let k = 0; k < 3; k++) { if (P[i][2] < AZ - .05) continue; const c = caso(), m = .62 + caso() * .55; f.sagoma(foglia.map(v => v.map(x => x * m)), .0025, [.17 + c * .16, .38 + c * .26, .21 + c * .10], posto(P[i][0] + (caso() - .5) * .085, P[i][1] + (caso() - .5) * .04, P[i][2] + .016 + caso() * .030, caso() * 60 - 30, caso() * 100 - 50, caso() * 300)); } return [{ f, tipo: 0 }]; },
  ragnatela() { const f = new Forma(0), c = [.95, .92, 1], O = arco(.60, 1, -.055, .03).p, raggi = [], z = O[2]; for (let i = 0; i < 6; i++) { const s = .36 + i * .098, e = i < 6 ? arco(s, 1, -.055, .03).p : O; raggi.push([e[0], e[1]]); }
    const K = [O[0] - .165, O[1] - .060]; raggi.push([K[0] - .10, K[1] - .16], [K[0] - .11, K[1] + .02]); raggi.sort((a, b) => Math.atan2(a[1] - K[1], a[0] - K[0]) - Math.atan2(b[1] - K[1], b[0] - K[0]));
    raggi.forEach((e, i) => { tubo(f, [[...K, z], [...e, z]], .0022, c, 2); const n = raggi[(i + 1) % raggi.length]; for (const k of [.22, .42, .62, .82]) { const a = [K[0] + (e[0] - K[0]) * k, K[1] + (e[1] - K[1]) * k], b = [K[0] + (n[0] - K[0]) * k, K[1] + (n[1] - K[1]) * k], m = [(a[0] + b[0]) / 2 * .93 + K[0] * .07, (a[1] + b[1]) / 2 * .93 + K[1] * .07]; tubo(f, [[...a, z], [...m, z], [...b, z]], .0017, c, 4); } });
    const g = new Forma(0), S = [K[0] - .02, K[1] - .20, z + .02]; tubo(g, [[...K, z], S], .0016, c, 2); g.palla(.021, .025, .019, [.16, .11, .20], posto(...S)); g.palla(.012, .012, .012, [.16, .11, .20], posto(S[0], S[1] - .030, S[2]));
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) tubo(g, [[S[0], S[1] + .012 - i * .010, S[2]], [S[0] + q * .034, S[1] + .030 - i * .014, S[2] + .010], [S[0] + q * .046, S[1] - .004 - i * .018, S[2]]], .0022, [.16, .11, .20], 5);
    return [{ f, tipo: 2 }, { f: g, tipo: 0 }]; },
  tappeto() { const t = posto(0, -.0035, -.08), f = new Forma(0); f.tornio([[.56, -.004], [.56, 0], [.50, 0]], [.48, .13, .27], t, 1, .70); f.tornio([[.50, 0], [.475, 0]], [.93, .72, .32], t, 1, .70); f.tornio([[.475, 0], [.36, 0]], [.66, .20, .38], t, 1, .70); f.tornio([[.36, 0], [.345, 0]], [.93, .72, .32], t, 1, .70); f.tornio([[.345, 0], [0, 0]], [.55, .15, .31], t, 1, .70); return [{ f, tipo: 0, piatto: 1 }]; },
  libri() { const f = new Forma(0); let y = 0; [[.125, .092, .036, [.36, .23, .55], 12], [.112, .084, .032, [.72, .20, .37], -9], [.100, .078, .034, [.18, .42, .35], 20]].forEach(([w, h, s, c, r]) => { const T = posto(-.60, y + s / 2 - .006, .14, -90, r, 0); f.sagoma(arro(w, h, .008), s / 2 - .0005, c, T); f.sagoma(arro(w - .010, h + .0015, .003), s / 2 - .007, [.95, .90, .80], T); for (const q of [-1, 1]) f.sagoma(arro(w * .70, .0035, .003), s / 2 + .0006, [.95, .80, .45], (p, d) => T(d ? p : [p[0], p[1] + q * h * .72, p[2]], d)); y += s; }); return [{ f, tipo: 0 }]; },
  candele() { const f = new Forma(0), g = new Forma(0), luci = []; [[-.46, -.24, .27, [.95, .90, .83]], [-.565, -.13, .17, [.72, .20, .36]], [-.37, -.30, .13, [.40, .33, .50]]].forEach(([x, z, h, c]) => { const T = posto(x, -.010, z); f.tornio([[.062, 0], [.066, .010], [.058, .016]], [.86, .70, .36], T); f.tornio([[.040, .012], [.038, h * .6], [.040, h - .012], [.036, h], [.026, h - .006], [0, h - .010]], c, T); f.palla(.009, .030, .008, c, posto(x + .034, h - .045, z + .020)); f.tornio([[.0025, h - .012], [.0025, h + .014], [0, h + .016]], [.12, .09, .10], T);
      g.griglia((u, w) => { const a = -w * 6.28319, r = .0165 * Math.sin(Math.PI * Math.min(1, u) ** .62) * (1 - u * .25); return [Math.cos(a) * r, u * .064, Math.sin(a) * r]; }, 12, 12, [1, .84, .45], posto(x, h - .002, z)); luci.push({ p: gira([x, h + .035, z]), c: [.85, .44, .16], caldo: 1 }); }); return [{ f, tipo: 0 }, { f: g, tipo: 2, trema: 1, luci }]; },
  zucca() { const f = new Forma(0), x = .55, z = -.24, y = .125; for (let i = 0; i < 9; i++) { const a = i / 9 * 360, g = a / 57.2958; f.palla(.070, .118, .088, [.93, .50, .15], posto(x + Math.sin(g) * .078, y, z + Math.cos(g) * .078, 0, a, 0)); } tubo(f, [[x, y + .09, z], [x + .004, y + .135, z], [x + .030, y + .165, z + .012]], .015, [.36, .50, .25], 8);
    const g = new Forma(0), pelle = (px, py) => { const a = px / .165; return [x + Math.sin(a) * .1615, y + py, z + Math.cos(a) * .1615]; }; const pezzo = (P, c) => { const o = g.v.length / 9, R = [c, ...P]; R.forEach(p => { const q = pelle(...p); g.v.push(...q, q[0] - x, 0, q[2] - z, 1, .72, .28); }); for (let i = 0; i < P.length; i++) g.i.push(o, o + 1 + i, o + 1 + (i + 1) % P.length); };
    for (const q of [-1, 1]) pezzo(q > 0 ? [[.022, .012], [.078, .012], [.052, .056]] : [[-.078, .012], [-.022, .012], [-.052, .056]], [q * .050, .025]); for (let i = 0; i < 6; i++) { const a = -.078 + i * .026, b = a + .026, l = v => -.030 - .022 * (1 - (v / .078) ** 2), k = i % 2 ? .016 : 0; pezzo([[a, l(a) - .020 * (1 - (a / .085) ** 2)], [b, l(b) - .020 * (1 - (b / .085) ** 2)], [b, l(b) + .008], [(a + b) / 2, l((a + b) / 2) + .008 - k], [a, l(a) + .008]], [(a + b) / 2, l((a + b) / 2) - .008]); }
    return [{ f, tipo: 0 }, { f: g, tipo: 2, trema: 1, luci: [{ p: gira([x, y, z + .20]), c: [.40, .20, .06], caldo: 1 }] }]; },
  fantasmino() { const f = new Forma(0), g = new Forma(0), T = posto(.50, .74, -.02, 0, -14, 6); f.griglia((u, w) => { const a = -w * 6.28319; if (u < .06) { const k = u / .06; return [Math.cos(a) * .080 * k, -.105, Math.sin(a) * .070 * k]; } const v = (u - .06) / .94, y = -.125 + v * .245, r = v < .55 ? .092 - .012 * v : .0854 * Math.sqrt(Math.max(0, 1 - ((v - .55) / .45) ** 2)), o = v < .4 ? Math.sin(a * 6) * .014 * (1 - v / .4) : 0; return [Math.cos(a) * (r + o), y + (v < .1 ? Math.sin(a * 6) * .010 : 0), Math.sin(a) * (r + o) * .85]; }, 26, 40, [.97, .95, 1], T);
    for (const q of [-1, 1]) { g.palla(.0125, .017, .008, [.16, .10, .20], (p, d) => T(d ? p : [p[0] + q * .032, p[1] + .030, p[2] + .073], d)); f.palla(.014, .008, .006, [.98, .66, .74], (p, d) => T(d ? p : [p[0] + q * .052, p[1] + .004, p[2] + .064], d)); } g.palla(.009, .011, .006, [.40, .16, .26], (p, d) => T(d ? p : [p[0], p[1] + .002, p[2] + .077], d)); return [{ f, tipo: 0, vola: 1 }, { f: g, tipo: 0, vola: 1 }]; },
  pipistrelli() { return [[-.40, 1.50, 1.05], [.34, 1.62, .80], [-.06, 1.13, .70]].map(([x, y, k], i) => { const f = new Forma(0); for (const q of [-1, 1]) f.sagoma(q > 0 ? ALA.map(p => [p[0] * k, p[1] * k]).reverse() : ALA.map(p => [-p[0] * k, p[1] * k]), .004, [.17, .10, .24], nessuno, [q * .03 * k, .004]); f.palla(.017 * k, .026 * k, .016 * k, [.20, .13, .27], nessuno); return { f, tipo: 0, ala: 1, da: [x * 1.5, y, -1.0], i }; }); }
};
const FISSE = ['base', 'colonnine'], PARETI = ['viola', 'mattoni'];

class Stanza {
  constructor(tela, gatta) {
    const g = this.g = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!g) { throw new Error('niente 3D'); }
    this.tela = tela; this.gatta = gatta; this.pronti = {}; this.attive = []; this.pesi = [1, 0, 0, 0]; this.forma = 0; this.livello = 0; this.meta = 0; this.onde = [0, 0, -99, 0, 0, -99, 0, 0, -99, 0, 0, -99]; this.no = 0; this.t = 0; this.luna = 0; this.tema('rosa');
    this.pf = this.programma(g, '#version 300 es\nlayout(location=0) in vec2 a;void main(){gl_Position=vec4(a,0,1);}', FONDO); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.po = this.programma(gatta.gl, V, F); gatta.scena = this; this.vesti([]);
  }
  programma(gl, v, f) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([k, s]) => { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { throw Error(gl.getShaderInfoLog(h)); } gl.attachShader(p, h); }); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u }; }
  tema(nome) { this.c = TEMI[nome] || TEMI.rosa; }
  // elenco delle decorazioni accese (stessi nomi del negozietto)
  vesti(lista) {
    const muro = PARETI.find(id => lista.includes(id)) || 'arco';
    this.luna = lista.includes('luna') ? 1 : 0; this.pezzi = [];
    [...FISSE.map(id => [id, muro]), [muro], ...Object.keys(COSTRUISCI).filter(id => ![...FISSE, 'arco', ...PARETI].includes(id) && lista.includes(id)).map(id => [id])].forEach(([id, di]) => { const k = id + (id === 'colonnine' ? di : ''); this.pezzi.push(...(this.pronti[k] || (this.pronti[k] = COSTRUISCI[id](di).map(x => Object.assign(x, this.carica(x.f)))))); });
    this.luci = this.pezzi.flatMap(x => x.luci || []);
  }
  carica(f) { const gl = this.gatta.gl, a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f.v), gl.STATIC_DRAW); [0, 1, 2].forEach(k => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(f.i), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: f.i.length, f: null }; }
  cambia(i) { this.forma = i === undefined ? (this.forma + 1) % 4 : i; return this.forma; }
  passo(dt, calmo) { this.t += calmo ? 0 : dt; const k = Math.min(1, dt * 4.2); this.pesi = this.pesi.map((p, i) => { const o = i === this.forma ? 1 : 0; return calmo || Math.abs(o - p) < .002 ? o : p + (o - p) * k; }); this.livello += (this.meta - this.livello) * (calmo ? 1 : Math.min(1, dt * 2)); }
  // punto dello schermo dove sta la goccia, e raggio
  goccia() { const p = gira([GOCCIA[0], GOCCIA[1], GOCCIA[2]]), m = this.gatta.VP, q = [0, 1, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]), c = this.gatta.cv; return { x: (q[0] / q[2] * .5 + .5) * c.clientWidth, y: (.5 - q[1] / q[2] * .5) * c.clientHeight, r: RAGGIO / (q[2] * Math.tan(.21)) * c.clientHeight * .5 }; }
  onda(x, y) { const c = this.gatta.cv, s = this.vista, u = [(x / c.clientWidth * 2 - 1) * c.clientWidth / c.clientHeight * Math.tan(.21), (1 - y / c.clientHeight * 2) * Math.tan(.21)], d = [0, 1, 2].map(i => s.X[i] * u[0] + s.Y[i] * u[1] - s.Z[i]); if (d[1] > -.01) { return false; } const t = (s.E[1] - ACQUA) / -d[1]; this.onde.splice(this.no * 3, 3, s.E[0] + d[0] * t, s.E[2] + d[2] * t, this.t); this.no = (this.no + 1) % 4; return true; }
  disegna(VP, E, V4) {
    const ora = performance.now(); this.passo(Math.min(.05, (ora - (this.prima || ora)) / 1000), this.calma); this.prima = ora;
    const g = this.g, c = this.c, u = this.pf.u, w = this.tela.clientWidth, h = this.tela.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5) * .72 * this.gatta.q, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), t = this.t;
    if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; g.viewport(0, 0, W, H); }
    const s = this.vista = { E, X: [V4[0], V4[4], V4[8]], Y: [V4[1], V4[5], V4[9]], Z: [V4[2], V4[6], V4[10]] }, D = gira([GOCCIA[0], GOCCIA[1] + Math.sin(t * .9) * .014, GOCCIA[2]]);
    g.useProgram(this.pf.p); g.uniform2f(u.R, W, H); g.uniform3fv(u.E, E); g.uniform3fv(u.X, s.X); g.uniform3fv(u.Y, s.Y); g.uniform3fv(u.Z, s.Z); g.uniform3fv(u.A, c.alto); g.uniform3fv(u.B, c.basso); g.uniform3fv(u.C, c.acqua); g.uniform3fv(u.D, D); g.uniform4fv(u.M, this.pesi); g.uniform1f(u.G, Math.tan(.21)); g.uniform1f(u.T, t); g.uniform1f(u.Lv, this.livello); g.uniform1f(u.Ln, this.luna); g.uniform1f(u.Nt, c.notte); g.uniform1f(u.Gr, -GIRO + Math.sin(t * .6) * .42); g.uniform3fv(u.P, this.onde);
    const P = new Float32Array(56), C = new Float32Array(42), fi = .90 + .10 * Math.sin(t * 11) * Math.sin(t * 7.3), batte = i => .88 + .14 * Math.sin(t * 2.4 + i * 3.14); this.luci.slice(0, 14).forEach((l, i) => { P.set([...l.p, l.caldo ? fi : batte(l.g)], i * 4); C.set(l.c, i * 3); }); g.uniform4fv(u.H, P); g.uniform3fv(u.HC, C); g.drawArrays(g.TRIANGLES, 0, 3);
    // oggetti, prima il riflesso nell'acqua e poi quelli veri
    const gl = this.gatta.gl, o = this.po.u; gl.useProgram(this.po.p); gl.uniformMatrix4fv(o.uVP, false, VP); gl.uniform3fv(o.uCam, E); gl.uniform3fv(o.uLuce, c.luce); gl.uniform3fv(o.uA, c.alto); gl.uniform3fv(o.uB, c.basso); gl.uniform1f(o.uT, t); const Q = new Float32Array(16); this.luci.filter(l => l.caldo).slice(0, 4).forEach((l, i) => Q.set([...l.p, 2.2 * fi], i * 4)); gl.uniform4fv(o.uCaldo, Q);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    for (const r of [0, 1]) { gl.uniform1f(o.uSpec, r); for (const x of this.pezzi) { if (r && (x === this.pezzi[0] || x.piatto || x.ala)) { continue; } let q = [0, 0, 0]; if (x.vola) { q = [Math.sin(t * .7) * .02, Math.sin(t * 1.3) * .03, 0]; } if (x.ala) { const a = t * .5 + x.i * 2.1; q = [x.da[0] + Math.sin(a) * .16, x.da[1] + Math.sin(a * 2.3) * .035, x.da[2]]; }
      gl.uniform3fv(o.uOff, q); gl.uniform1f(o.uAla, x.ala || 0); gl.uniform1f(o.uTipo, x.tipo); gl.uniform1f(o.uAcceso, x.trema ? .96 + .10 * fi : x.batte !== undefined ? batte(x.batte) * 1.1 : 1); gl.bindVertexArray(x.a); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_INT, 0); } }
    gl.bindVertexArray(null);
  }
  libera() { const e = this.g.getExtension('WEBGL_lose_context'); if (e) { e.loseContext(); } }
}
window.NanaStanza = Stanza;
})();

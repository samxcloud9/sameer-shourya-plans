/* The craft: one body of black living metal, the light it throws, the worlds it opens, and the void or hull wall behind the page.
   Pass 1 ray-marches the body into its own texture, as sharp as the time allows. Pass 2 draws everything else, full size.
   Every size is CSS pixels; one state object in, no memory made while drawing. */
(function () {
var HERE = document.currentScript ? document.currentScript.src : location.href;

/* ---------- shared pieces of shader ---------- */
var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec4 u[24];\n' +
  ['W 0.x', 'H 0.y', 'TIME 0.z', 'DPR 0.w', 'C 1.xy', 'RAD 1.z', 'FADE 1.w', 'HOLE 2.x', 'HALF 2.y', 'THICK 2.z', 'ARC 2.w', 'RIN 3.x', 'ROUT 3.y', 'SOFT 3.z', 'ORB 3.w',
   'RING 4', 'O 5.xy', 'PX 5.z', 'TS 5.w', 'BOUND 6.x', 'SLAB 6.y', 'STEP 6.z', 'EPS 6.w', 'LIVE 7.x', 'WAVE 7.y', 'GLOW 7.z', 'IRIS 7.w', 'TINY 8.x', 'GONE 8.y', 'LEVEL 8.z', 'HASA 8.w',
   'HASB 9.x', 'OPEN 9.y', 'ZOOM 9.z', 'INSIDE 9.w', 'WARP 10.x', 'FLASH 10.y', 'SCROLL 10.z', 'VH 10.w', 'LAMP 11.xy', 'LP 11.z', 'SHINE 11.w', 'BXY 12.xy', 'BW 12.z', 'BEAM 12.w',
   'BO 13.xy', 'BW0 13.z', 'FRONT 13.w', 'EX 14.xyz', 'EY 15.xyz', 'EZ 16.xyz', 'BEND 16.w', 'MINOR 17.xy', 'SQUASH 17.z', 'ASZ 18.xy', 'BSZ 18.zw', 'APX 19.xy', 'BPX 19.zw', 'TINT 20.xyz', 'CRISP 20.w',
   'EDGE 22.z', 'BOX 21.xy', 'TEXEL 21.zw', 'GUV 22.xy', 'GAL 23'].map(function (d) { d = d.split(' '); var i = d[1].split('.'); return '#define ' + d[0] + ' u[' + i[0] + ']' + (i[1] ? '.' + i[1] : ''); }).join('\n') + '\n';

/* The engraving of the machine. Every cut is a seam that tapers to nothing: a few long arcs, now and then a dense row of gills, wide quiet bands. Each row turns at its own pace.
   r: radius counted in bands, th: angle in turns, fp: one pixel in bands, ft: one pixel in turns.
   Gives x, y: how the walls lean along r and along the turn, z: inside a cut, w: light running in it. fuzz: how much of that lean is too fine for the pixels. */
var CUT = `
vec4 h4(float n){vec4 p=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099));p+=dot(p,p.wzxy+33.33);return fract((p.xxyz+p.yzzw)*p.zywx);}
float fuzz;
vec4 cut(float r,float th,float fp,float ft,float sd){
  float i=floor(r);vec4 g=h4(i*1.7+sd),o=vec4(0.);fuzz=0.;
  if(g.y>.24){
    float n=1.+floor(g.x*g.x*3.3),y=(r-i)*n,j=floor(y),f=y-j-.5,fq=fp*n;
    vec4 k=h4(i*7.3+j*3.1+sd*5.7);
    float a=fract(th+k.y+TIME*(k.z-.5)*.022),run=TIME*(k.w-.5)*.09+k.x*9.;
    if(k.x<.6||n>2.5){
      float N=1.+floor(k.x*k.x*7.),s=(fract(a*N)-.5)*2./mix(.62,.97,k.w),w0=mix(.07,.30,g.w*k.y)*max(1.-s*s,0.),w=max(w0,fq*1.25);
      float c=smoothstep(1.12,.72,abs(f)/w)*min(w0/w*1.15,1.)*step(.001,w0),at=fract(run)*4.-2.;
      o=vec4(-clamp(f/w,-1.,1.)*c,0.,c,c*exp(-7.*f*f/(w*w))*(.10+1.5*exp(-(s-at)*(s-at)*7.)));
    }else{
      float N=floor(mix(30.,132.,k.w)),b=(a+f*.55/N*(k.z<.5?-1.:1.))*N,s=fract(b)-.5,w0=mix(.13,.3,k.y)*max(1.-f*f*5.4,0.),fs=ft*N,w=max(w0,fs*1.1);
      float c=smoothstep(1.12,.72,abs(s)/w)*min(w0/w*1.15,1.)*smoothstep(.42,.24,fs)*smoothstep(4.,12.,1./fq),d=abs(fract(a-run)-.5)*2.;
      o=vec4(0.,-clamp(s/w,-1.,1.)*c,c,c*exp(-4.*s*s/(w*w))*(.05+1.3*smoothstep(.62,1.,d)));
    }
  }
  fuzz=o.z;
  /* every band is a ring of its own: it leans a little, the lean travels round as it turns, and a bevel parts it from the next */
  float wob=th*6.2832+TIME*(g.w-.5)*.4+g.x*40.,lean=.035+.05*g.z;
  o.xy+=(1.-o.z)*vec2((g.w-.5)*.17+lean*cos(wob),-lean*sin(wob));
  float b=floor(r+.5),x=r-b;vec4 e=h4(b*2.9+sd);
  if(e.w>.22){float w=.035+.10*e.x*e.x,v=max(w,fp*1.3),k=smoothstep(1.2,.8,abs(x)/v)*min(w/v*1.1,1.);fuzz=max(fuzz*(1.-k),mix(4.*k*(1.-k)*smoothstep(16.,5.,w/fp),k,smoothstep(3.6,1.6,w/fp)));o=mix(o,vec4((e.z<.5?-1.:1.)*(.45+.5*e.y),0.,0.,0.),k);}
  return o;
}`;

/* ---------- pass 1: the body ---------- */
var BODY = HEAD + CUT + `
uniform mat3 M,M1,M2;uniform sampler2D tA,tB,tS;
float vesica(vec2 k,float a,float d,float r){k=abs(k);return (k.x-a)*d>k.y*a?length(k-vec2(a,0.)):length(k+vec2(0.,d))-r;}
float alive(vec3 q,float rho){
  vec3 p=q*2.7+vec3(0.,0.,TIME*.23);float g=dot(sin(p),cos(p.yzx+TIME*.12));
  p=q.zxy*5.9-vec3(TIME*.19,0.,0.);g+=.36*dot(sin(p),cos(p.yzx));
  return g*LIVE+WAVE*sin(rho*15.-TIME*4.4);
}
float hoop(vec3 q,float r,float w){return vesica(vec2(length(q.xy)-r,q.z),w,1.517*w,1.817*w)-EDGE;}
float body(vec3 q){
  float rho=length(q.xy),d=vesica(vec2(sqrt(rho*rho+SOFT)-HOLE,q.z),HALF,ARC-THICK,ARC)-EDGE;
  if(d<.14)d-=alive(q,rho);return d;
}
float map(vec3 q){
  float d=body(q);
  if(RING.y>0.)d=min(d,hoop(M1*q,RING.x,RING.y));
  if(RING.w>0.)d=min(d,hoop(M2*q,RING.z,RING.w));
  return d;
}
/* light splitting in a thin film over black metal: what each colour keeps after bouncing off both faces of the film */
vec3 film(float c,float nm){
  float t=sqrt(1.-(1.-c*c)/1.96),k=1.-c,k3=k*k*k;
  vec3 ph=17.593*nm*t/vec3(640.,535.,452.);
  float a=.045+.8*k3*k*k,b=.08+.5*k3,m=2.*sqrt(a*b);
  vec3 w=cos(ph)*exp(-ph*ph*.0011)*m;return (a+b+w)/(1.+a*b+w);
}
float lamp(float x,float w){float v=max(w,PX*2.6/ARC);x=max(x+v*.25,0.)/v;return smoothstep(0.,.45,x)*exp(-x*x*.33)*w/v;}
/* the room it hangs in: a few long soft lights in the dark. r: direction, up is +y, the viewer is at +z */
vec3 room(vec3 r,float k){
  vec3 c=vec3(0.);
  c+=vec3(1.,.97,.93)*9.*lamp(dot(r,vec3(0.,.82,-.572)),.05*k)*smoothstep(.45,.98,dot(r,vec3(0.,.572,.82)));
  c+=vec3(1.,.95,.88)*18.*lamp(-dot(r,vec3(.12,.965,-.233)),.016+.034*k)*smoothstep(.72,1.,dot(r,vec3(0.,-.235,-.972)));
  c+=vec3(.92,.96,1.)*15.*lamp(dot(r,vec3(.05,.34,.94)),.055)*smoothstep(.45,1.,dot(r,vec3(0.,.94,-.34)));
  c+=vec3(.9,.95,1.)*14.*lamp(dot(r,vec3(.40,.06,-.914)),.035)*smoothstep(.55,1.,dot(r,vec3(-.914,0.,-.40)));
  c+=vec3(1.,.96,.9)*6.*lamp(dot(r,vec3(-.55,.1,.83)),.04*k)*smoothstep(.6,1.,dot(r,vec3(.83,0.,.55)));
  c+=vec3(.95,.97,1.)*5.*lamp(-dot(r,vec3(-.10,.60,-.794)),.022*k)*smoothstep(.80,1.,dot(r,vec3(0.,-.80,-.60)));
  return c;
}
vec2 spot(vec2 k,vec2 s){vec2 p=C+k*vec2(RAD,-RAD);return clamp(vec2((p.x-W*.5)/s.x+.5,p.y/s.y),0.,1.);}
void main(){
  gl_FragColor=vec4(0.);
  vec3 o=M*vec3(0.,0.,4.),D=M*normalize(vec3((gl_FragCoord.xy-O)*PX,-4.));
  float b=dot(o,D),h=b*b-dot(o,o)+BOUND*BOUND;if(h<=0.)return;
  h=sqrt(h);float t0=-b-h,t1=-b+h;
  if(SLAB>0.){
    float k=abs(D.z)<1e-4?1e4:1./D.z,m=-o.z*k,w=SLAB*abs(k);t0=max(t0,m-w);t1=min(t1,m+w);if(t0>=t1)return;
    if(max(length((o+D*t0).xy),length((o+D*t1).xy))<RIN-.05)return;
  }
  float t=t0,best=9.,tb=t0,d;
  for(int i=0;i<60;i++){d=map(o+D*t);if(d<best){best=d;tb=t;}if(d<EPS||t>t1)break;t+=d*STEP;}
  float cov=1.-smoothstep(0.,PX*1.5,best-EPS);if(cov<=0.)return;
  vec3 q=o+D*tb,v=-D;vec2 e=vec2(1.,-1.)*max(PX*.8,.0012);
  vec3 n=e.xyy*map(q+e.xyy)+e.yyx*map(q+e.yyx)+e.yxy*map(q+e.yxy)+e.xxx*map(q+e.xxx);float blade=length(n)/(4.*e.x*e.x);n=normalize(n);blade=max(1.-smoothstep(.72,.99,blade),smoothstep(EPS,EPS+PX*.3,best));
  /* where on the machine are we: the body or one of its rings */
  float part=0.,db=body(q);vec3 z=q,nz=n;
  if(RING.y>0.&&hoop(M1*q,RING.x,RING.y)<db){part=1.;z=M1*q;nz=M1*n;}
  if(RING.w>0.&&hoop(M2*q,RING.z,RING.w)<db&&(part<.5||hoop(M2*q,RING.z,RING.w)<hoop(M1*q,RING.x,RING.y))){part=2.;z=M2*q;nz=M2*n;}
  float rho=max(length(z.xy),1e-4),side=z.z<0.?-1.:1.,ang=atan(z.y,z.x)*.159155;
  vec3 et=vec3(-z.y,z.x,0.)/rho,em=cross(et,nz)*side,vz=part<.5?v:part<1.5?M1*v:M2*v;
  float fp=PX/max(length(em-vz*dot(em,vz)),.035),ft=PX/(6.2832*rho*max(length(et-vz*dot(et,vz)),.2)),m;vec4 g;
  if(part<.5){
    float wide=ROUT-RIN;m=mix((rho-RIN)/wide,atan(rho,abs(z.z))*.63662,ORB);
    g=cut(m*7.+.35,ang,fp*7.*mix(1./wide,.63662,ORB),ft,side>0.?4.:23.);
    float mk=smoothstep(.0,.02,m-mix(.17,.06,GONE))*smoothstep(.95,.93,m);g*=mk;fuzz*=mk;
  }else{m=(rho-(part<1.5?RING.x-RING.y:RING.z-RING.w))/(2.*(part<1.5?RING.y:RING.w));g=cut(m*1.+.5,ang,fp*.5/RING.y,ft,41.+part*9.);float mk=smoothstep(.05,.2,m)*smoothstep(.95,.8,m);g*=mk;fuzz*=mk;}
  vec3 nc=normalize(nz+(em*g.x+et*g.y)*.85);if(part>1.5)nc=nc*M2;else if(part>.5)nc=nc*M1;
  float c=clamp(dot(nc,v),0.,1.);
  vec3 r=reflect(D,nc),rw=r*M,pw=q*M;
  /* reflections shift as it travels, like lamps passing over a car */
  float dr=(C.x/W-.5)*.5;rw=vec3(rw.x*cos(dr)-rw.z*sin(dr),rw.y,rw.x*sin(dr)+rw.z*cos(dr));
  /* what turns within a pixel mirrors the average of the room: steady lines, no sparkle */
  fuzz=part<.5||blade>0.?max(fuzz,blade):fuzz;
  vec3 L=room(rw,mix(.42,1.,ORB)),mist=vec3(1.,.98,.95)*(.12+1.5*smoothstep(-.1,1.,rw.y)+1.5*pow(max(dot(rw,vec3(0.,-.24,-.97)),0.),5.)+.9*rw.x*rw.x);
  L=mix(L,mist,fuzz);
  if(HASA<1.&&INSIDE<1.){vec3 a=texture2D(tS,clamp(vec2(.5+rw.x*.62,.52+(rw.y+.55)*.8),0.,1.)).rgb;L+=a*a*.13*(1.-INSIDE);}
  L+=TINT*(.03+.5*pow(max(-rw.z,0.),3.));
  float glare=0.;if(IRIS>0.&&part<.5&&side>0.){
    float rr=dot(r.xy,r.xy)+1e-3,s=max(-dot(q.xy,r.xy)/rr,0.),zz=q.z+s*r.z-THICK;
    float near=length(q.xy+s*r.xy);glare=IRIS*1.5*smoothstep(-.02,.1,zz)*exp(-zz*.8)*exp(-near*near/(.004+.02*zz*zz))/(.35+zz);
  }
  if(HASA>0.){vec3 a=texture2D(tA,spot(pw.xy+rw.xy*1.5,ASZ)).rgb;L+=a*a*HASA*mix(.022,1.6,smoothstep(.1,-.8,rw.z));}
  if(HASB>0.&&RIN>0.){vec2 k=pw.xy/max(length(pw.xy),1e-3);vec3 a=texture2D(tB,clamp(.5+.42*(k+rw.xy*.7)*vec2(1.,-1.),0.,1.)).rgb;L+=a*a*HASB*2.2*smoothstep(.35,.95,-dot(k,rw.xy))*exp(-(rho-RIN)*11.);}
  if(LP>0.){vec3 l=normalize(vec3((LAMP-C)*vec2(1.,-1.)/RAD,1.1)-pw);L+=vec3(1.,.97,.92)*LP*3.*pow(max(dot(rw,l),0.),90.);}
  float nm=335.+95.*sin(pw.x*1.7+TIME*.06+1.4*sin(pw.y*1.9-TIME*.05))+55.*sin(q.z*5.+q.x*1.1)+60.*g.z;
  vec3 F=mix(film(c,nm),vec3(.34),blade)*mix(1.,.30+.70*smoothstep(1.,.72,c),1.-g.z);float mean=dot(F,vec3(.34,.42,.24)),lum=mean*dot(L,vec3(.33));
  /* bright light stays white; it only splits where it fades */
  vec3 col=L*mix(F,vec3(mean),max(smoothstep(.12,1.1,lum)*.92,.42*fuzz))*(1.-.5*g.z)+vec3(1.,.97,.94)*glare*mix(mean,.25,.3);
  /* its own light: in the cuts, at the iris, and spilling from the iris over the walls that face it */
  col+=vec3(1.,.97,.9)*g.w*GLOW*1.6*(1.-blade);
  if(part<.5&&side>0.){
    float shut=1.-GONE,ir=mix(.085,.8,TINY),x=(ir-m)/(fp+.004),in1=clamp(x+.5,0.,1.);
    float rimlight=exp(-abs(m-ir)/(.010+fp*.6));
    col*=1.-shut*in1*.96;
    col+=vec3(1.,.985,.95)*shut*(in1*(2.6*IRIS+TINY*2.*GLOW)+rimlight*(.25+1.5*GLOW+.9*IRIS));
    float N=84.,w=ir*6.2832/N,fi=abs(fract(ang*N+TIME*.05)-.5)*2.,y=(m-ir*1.22)/(ir*.62);
    col+=vec3(1.,.96,.88)*shut*(.03+.5*GLOW+.8*IRIS)*smoothstep(1.2,2.8,w/PX)*smoothstep(.12,-.12,fi-.62*(1.-(2.*y-1.)*(2.*y-1.)))*step(0.,y)*step(y,1.)*(1.-y*.7);
    col+=vec3(1.,.97,.92)*shut*(IRIS*1.1+GLOW*.16)*(max(-g.x-.1,0.)+max(abs(g.y)-.1,0.)*.3)/(1.+rho*rho*16.);
    col+=vec3(1.,.97,.9)*shut*IRIS*.012/(.03+rho*rho*16.)*(1.-in1);
  }
  if(part<.5&&GONE>0.){vec3 x=(vec3(rho-RIN)-vec3(.004,.002,0.))/(.0022+PX*.8);col+=GONE*(.10+GLOW*(.35+1.1*pow(.5+.5*sin(ang*6.2832-TIME*.5),3.)))*exp(-x*x);}
  col=pow(1.-exp(-col*1.3),vec3(.4545));
  col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  gl_FragColor=vec4(max(col,0.)*cov,cov);
}`;

/* the light that bleeds round the brightest parts, as it does in a lens */
var BLOOM = HEAD + `
uniform sampler2D t;uniform vec4 k;varying vec2 v;
vec3 g(vec2 o){vec3 a=texture2D(t,clamp(v+o+u[22].zw,vec2(0.),GUV)).rgb,b=texture2D(t,clamp(v+o-u[22].zw,vec2(0.),GUV)).rgb;return (a*a+b*b)*.5;}
void main(){vec2 d=k.xy;vec3 c=g(vec2(0.))*.2;
  c+=(g(d*1.4)+g(-d*1.4))*.17+(g(d*3.3)+g(-d*3.3))*.12+(g(d*5.3)+g(-d*5.3))*.07+(g(d*7.6)+g(-d*7.6))*.04;
  gl_FragColor=vec4(sqrt(c),1.);}`;

/* ---------- pass 2: everything else ---------- */
var VIEW = HEAD + CUT + `
uniform sampler2D tC,tG,tS,tA,tB,tAm,tBm,tN;
vec4 crisp(sampler2D t,vec2 uv,vec2 n){
  vec2 x=uv*n,c=floor(x-.5)+.5,f=x-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c-1.)/n,b=(c+w2/w)/n,d=(c+2.)/n;
  vec4 s=texture2D(t,vec2(b.x,a.y))*(w.x*w0.y)+texture2D(t,vec2(a.x,b.y))*(w0.x*w.y)+texture2D(t,b)*(w.x*w.y)+texture2D(t,vec2(d.x,b.y))*(w3.x*w.y)+texture2D(t,vec2(b.x,d.y))*(w.x*w3.y);
  return max(s/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y),0.);
}
vec2 cover(vec2 p,vec2 s){return vec2((p.x-W*.5)/s.x+.5,p.y/s.y);}
float fall(vec2 d,float r){float k=max(1.-dot(d,d)/(r*r),0.);return k*k;}
/* one light near the wall: the cuts that face it catch it, and the turned metal draws it out into a streak */
float touch(vec2 d,float high,vec2 er,vec4 g){
  vec3 l=normalize(vec3(d,high)),hv=normalize(l+vec3(0.,0.,1.));
  vec2 et=vec2(-er.y,er.x);vec2 t=er*g.x+et*g.y;float x=dot(hv.xy+t*.9*(1.-g.z),et)/.10,lip=max(dot(t,l.xy),0.);
  return (.034+.17*exp(-x*x))*(1.-.85*g.z)+.50*lip*lip+.17*lip;
}
vec3 wall(vec2 p){
  vec2 d1=LAMP-p,d2=C-p,d3=BXY-p;
  float a=LP*fall(d1,400.),b=SHINE*fall(d2,RAD*1.7+230.),c=BEAM*INSIDE*fall(d3*vec2(1.,1.5),BW*1.5+190.);
  if(a+b+c<.002)return vec3(0.);
  float S=max(W*.62,H);vec2 q=vec2(p.x-W*.5,p.y+SCROLL*H*.72)/S;
  float e=floor(q.y/2.5+.5)*2.,o=floor(q.y/2.5)*2.+1.,id=e;vec2 z=q-vec2(.60,e*1.25);
  if(dot(z,z)>1.02){z=q-vec2(-.72,o*1.25);id=o;if(dot(z,z)>1.9){z=q-vec2(.60,e*1.25);}}
  float r=length(z),fp=12./(S*DPR);vec2 er=z/r;
  vec4 g=cut(r*12.,atan(z.y,z.x)*.159155,fp,fp/(75.4*r),id*31.+7.);
  float s=a*touch(d1,130.,er,g)+b*touch(d2,150.,er,g)+c*touch(d3,110.,er,g);
  vec3 hue=.5+.5*cos(6.2832*(vec3(0.,.33,.62)+r*1.6+dot(er,vec2(.35,.2))));
  return min(s*mix(vec3(1.),hue,.10+.42*g.z)+b*g.w*.06*GLOW,.15);
}
vec3 beam(vec2 p){
  vec2 ax=BXY-BO;float len=max(length(ax),1.);ax/=len;vec2 q=p-BO;float y=dot(q,ax)/len;
  vec2 l=(p-BXY)/vec2(BW*1.05,BW*.09+8.);vec3 c=vec3(1.,.98,.94)*.09*exp(-dot(l,l)*1.6);        /* where it lands */
  if(y<-.02||y>1.5)return c;
  float yc=clamp(y,0.,1.),w=mix(BW0,BW,pow(yc,1.12)),x=abs(q.x*ax.y-q.y*ax.x)/w;if(x>2.)return c;
  vec3 s=x*(1.+vec3(-.055,0.,.055)*smoothstep(.02,.4,yc)),pr=.42*exp(-s*s*3.4)+.58*smoothstep(1.07,.72,s)*(.72+.28*s*s);
  float air=texture2D(tN,p/820.+vec2(TIME*.004,-TIME*.010)).r*.6+texture2D(tN,p/310.+vec2(-TIME*.008,-TIME*.016)).g*.4;
  float ray=texture2D(tN,vec2((q.x*ax.y-q.y*ax.x)/w*.21+TIME*.0016,y*.05+TIME*.003)).g;
  float i=pow(BW0/w,.6)*(.66+.5*air)*(.45+1.1*ray)*smoothstep(1.3,.72,y)*smoothstep(-.02,.012,y);
  /* dust: motes hang in the air and only show while the light is on them */
  float m=0.;
  for(int k=0;k<2;k++){float z=k<1?23.:41.;vec2 e=p/z+vec2(TIME*.03,-TIME*.05)*(k<1?1.:.6)+float(k)*7.3,f=floor(e);vec4 h=h4(f.x*1.37+f.y*61.7);
    vec2 o=(fract(e)-.5-(h.xy-.5)*.7-.1*sin(TIME*.5*(h.zw+.4)+h.xy*6.))*z;m+=pow(h.w,4.)*exp(-dot(o,o)/(k<1?.4:.9))*(.6+.4*sin(TIME*(.4+h.x)+h.z*9.));}
  return c+pr*vec3(1.,.985,.95)*(i*.85+m*sqrt(i)*1.5);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,VH-gl_FragCoord.y)/DPR,d=(p-C)/RAD,pb=p;vec3 col=vec3(0.);float bent=0.;
  if(BEND>0.){                                             /* light bends round the craft */
    float mi=dot(d,MINOR),ma=dot(d,vec2(-MINOR.y,MINOR.x)),e=(ma*ma+mi*mi*SQUASH*SQUASH)/(ROUT*ROUT);
    float air=exp(-abs(sqrt(e)-1.)*7.);col+=(vec3(.9,.95,1.)*.022*(1.-HASA)+TINT*.05)*air*(.4+GLOW)*FADE;e=max(e,1.);bent=BEND/(e*e*sqrt(e));pb=C+(p-C)*(1.-bent);
  }
  if(HASA>0.){
    vec2 z=C+(pb-C)/ZOOM,uv=cover(z,ASZ);
    if(bent>.004)col=mix(texture2D(tA,uv).rgb,texture2D(tAm,uv).rgb,min(bent*4.,1.))*(1.-bent*.8);else col=crisp(tA,uv,APX).rgb;
  }else{
    if(INSIDE<1.){
      vec2 g=(pb-GAL.xy)/GAL.z;g=vec2(g.x*.9336-g.y*.3584,(g.x*.3584+g.y*.9336)*2.)+.5;
      if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.)col+=texture2D(tS,g).rgb*GAL.w*(1.-INSIDE);
    }
    if(INSIDE>0.)col+=wall(p)*INSIDE;
  }
  if(HASB>0.&&RIN>0.){                                     /* the other world, through the opening */
    vec2 k=d*vec2(1.,-1.);float t=4.*EZ.z/(4.*EZ.z-dot(k,EZ.xy));vec3 q=vec3(k*t,4.-4.*t);
    vec2 v=vec2(dot(q,EX),dot(q,EY))/RIN;float r=length(v);
    if(t>0.&&r<1.03){
      float q2=min(r*r,1.),f=1.+.46*q2/(1.03-q2),split=(1.-OPEN)*(.006+.07*q2*q2*q2);
      vec2 o=v*vec2(1.,-1.)*f*mix(vec2(length(vec2(W,H))*.42),vec2(W,H)*.56,.55),mid=vec2(W*.5,H*.47);
      vec3 far=vec3(texture2D(tBm,cover(mix(mid+o*(1.+split),p,OPEN),BSZ)).r,texture2D(tBm,cover(mix(mid+o,p,OPEN),BSZ)).g,texture2D(tBm,cover(mix(mid+o*(1.-split),p,OPEN),BSZ)).b);
      if(OPEN>.5)far=mix(far,crisp(tB,cover(mix(mid+o,p,OPEN),BSZ),BPX).rgb,smoothstep(.5,.85,OPEN));
      col=far*(1.-(1.-OPEN)*(.8*smoothstep(.8,1.,r)+.12));
    }
  }
  vec3 ray=vec3(0.);if(BEAM>0.)ray=beam(p)*BEAM;
  if(FADE>0.){
    vec2 k=O+d*vec2(1.,-1.)/PX;
    if(k.x>0.&&k.y>0.&&k.x<BOX.x&&k.y<BOX.y){
      vec2 uv=clamp(k,vec2(.5),BOX-.5)*TEXEL;
      vec4 c=(CRISP>0.?crisp(tC,uv,1./TEXEL):texture2D(tC,uv))*FADE;
      col=col*(1.-min(c.a,1.))+c.rgb;ray*=1.-min(c.a,1.)*(1.-FRONT);
      vec3 g=texture2D(tG,k/BOX*GUV).rgb;col+=g*g*.55*FADE;
    }
  }
  col=1.-(1.-min(col,1.))*(1.-min(ray,1.));
  if(FLASH>0.){float f=FLASH*FLASH*(3.-2.*FLASH);col=mix(col,vec3(.933,.953,.925),clamp(f*(1.25+.5*(1.-length((p-C)/vec2(W,H)))),0.,1.));}
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(col+(n+fract(n*7.13+.37)-1.)/255.,1.);
}`;

/* stars: one small quad each, bent round the craft, and drawn out into split light by speed */
var STAR_V = `
attribute vec4 s;attribute vec2 c;uniform vec4 v[6];varying vec4 q;varying vec3 tone;varying vec2 k;
void main(){
  vec2 S=v[0].xy,p=vec2(s.x,fract(s.y-v[0].w*(.025+.09*s.z)))*1.08*S-.04*S;
  vec2 d=(p-v[1].xy)/v[1].z;float mi=dot(d,v[2].xy),ma=dot(d,vec2(-v[2].y,v[2].x)),e=max(sqrt(ma*ma+mi*mi*v[2].z*v[2].z)/v[1].w,.05);
  p+=(p-v[1].xy)*min(v[2].w/(e*e*e*e+.4),1.6);
  vec2 o=p-S*.5;float l=length(o)+.001,lo=log(10.),hi=log(length(S)*.62),r=lo+mod(log(l)-lo+v[3].y*(.45+s.z),hi-lo);
  vec2 dir=o/l;float head=exp(r),tail=head*exp(-v[3].x*(.25+1.1*s.z));
  float big=s.w*s.w*s.w*s.w,size=(.5+.95*big*s.w)*(1.-.15*v[3].x)*1.25/min(v[0].z,1.5)*(1.+.25*step(1.2,v[0].z)),pad=size*2.6;
  float y=c.y>0.?head+pad:tail-pad;vec2 at=S*.5+dir*y+vec2(-dir.y,dir.x)*c.x*pad;
  q=vec4(c.x*pad/size,y,tail,head);k=vec2(1./size,v[3].x);
  float b=mix(.13,1.,big*s.w)*v[3].z*(1.+.6*v[3].x)*mix(1.,smoothstep(0.,.35,(r-lo)/(hi-lo)),min(v[3].x*3.,1.));
  tone=mix(vec3(1.,.86,.7),vec3(.76,.87,1.),fract(s.w*37.))*b;
  d=(p-v[1].xy)/v[1].z;mi=dot(d,v[2].xy)*v[2].z;ma=dot(d,vec2(-v[2].y,v[2].x));if(sqrt(ma*ma+mi*mi)<v[3].w)tone=vec3(0.);
  gl_Position=vec4(at.x/S.x*2.-1.,1.-at.y/S.y*2.,0.,1.);
}`;
var STAR_F = `
varying vec4 q;varying vec3 tone;varying vec2 k;uniform vec4 m[2];uniform sampler2D tC;
void main(){
  float y=(max(q.z-q.y,0.)+max(q.y-q.w,0.))*k.x,g=exp(-(q.x*q.x+y*y)*1.6);
  float s=clamp((q.y-q.z)/max(q.w-q.z,1.),0.,1.);
  vec3 c=mix(vec3(1.),vec3(smoothstep(0.,.06,s)*smoothstep(.97,.86,s),smoothstep(.04,.14,s)*smoothstep(.99,.93,s),smoothstep(.08,.22,s))*(.12+.88*s*s),min(k.y*4.,1.));
  vec2 t=gl_FragCoord.xy*m[0].xy+m[0].zw;float a=m[1].z>0.&&t.x>0.&&t.y>0.&&t.x<m[1].x&&t.y<m[1].y?texture2D(tC,t).a*m[1].z:0.;
  gl_FragColor=vec4(tone*c*g*(1.-a),0.);
}`;
var FINE = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
var FLAT_V = FINE + 'attribute vec2 p;varying vec2 v;uniform vec4 k;void main(){v=(p*.5+.5)*k.zw;gl_Position=vec4(p,0.,1.);}';
/* stretches a smaller frame without softening it */
var GROW = FINE + `uniform sampler2D t;uniform vec4 k,m[1];varying vec2 v;
void main(){vec2 n=m[0].xy,x=v*n,c=floor(x-.5)+.5,f=x-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c-1.)/n,b=(c+w2/w)/n,d=min((c+2.)/n,k.zw);
  vec3 s=texture2D(t,vec2(b.x,a.y)).rgb*(w.x*w0.y)+texture2D(t,vec2(a.x,b.y)).rgb*(w0.x*w.y)+texture2D(t,b).rgb*(w.x*w.y)+texture2D(t,vec2(d.x,b.y)).rgb*(w3.x*w.y)+texture2D(t,vec2(b.x,d.y)).rgb*(w.x*w3.y);
  gl_FragColor=vec4(s/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y),1.);}`;
var COPY = FINE + 'uniform sampler2D t;uniform vec4 k;varying vec2 v;void main(){gl_FragColor=texture2D(t,v,k.x);}';

window.Craft = function (canvas, pictures) {
  if (/[?&]gl=0\b/.test(location.search)) return null;
  var gl = null;
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) {}
  if (!gl) return null;
  var info = gl.getExtension('WEBGL_debug_renderer_info');
  /* no graphics chip: the page is smoother without us (window.__dt: the test camera) */
  if (!window.__dt && info && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) return null;

  var phone = matchMedia('(pointer: coarse)').matches, U = new Float32Array(96), V = new Float32Array(24), MK = new Float32Array(8);
  var TW = phone ? 1024 : 1664, TH = phone ? 1024 : 1280, STARS = phone ? 150 : 340, REACH = [0, 1.32, 1.62];
  var prog = {}, tex = {}, pics = [], quad, dots, target = {}, par, ready = false, lost = false, late = [];
  var W = 1, H = 1, dpr = 1, last = 0, phase = 0, before = 0, still = 0, mark = 0, lx = 0, ly = 0, lr = 0, warming = null, view = null;
  var M = new Float32Array(9), M1 = new Float32Array(9), M2 = new Float32Array(9);

  /* ---------- building blocks ---------- */
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  function make(name, vs, fs) {
    var p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, vs), b = shader(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, name === 'star' ? 's' : 'p'); if (name === 'star') gl.bindAttribLocation(p, 1, 'c');
    gl.linkProgram(p); prog[name] = { p: p, fs: b, vs: a };
  }
  function locate(o, samplers) {
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error('craft', gl.getProgramInfoLog(o.p), gl.getShaderInfoLog(o.vs), gl.getShaderInfoLog(o.fs)); return false; }
    gl.useProgram(o.p); ['u', 'v', 'm', 'k', 'M', 'M1', 'M2'].forEach(function (n) { o[n] = gl.getUniformLocation(o.p, n); });
    samplers.forEach(function (n, i) { var l = gl.getUniformLocation(o.p, n); if (l) gl.uniform1i(l, i); });
    return true;
  }
  function texture(w, h, data, min, wrap) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
    return t;
  }
  function screen(t) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }
  function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function flat() { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  function copy(from, to, w, h, bias, sx, sy) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.useProgram(prog.copy.p); bind(0, from);
    gl.uniform4f(prog.copy.k, bias || 0, 0, sx || 1, sy || 1); flat(); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms || 0); }); }

  function build() {
    par = gl.getExtension('KHR_parallel_shader_compile');
    make('copy', FLAT_V, COPY); make('grow', FLAT_V, GROW); make('bloom', FLAT_V, BLOOM); make('star', STAR_V, FINE + STAR_F); make('body', FLAT_V, BODY); make('view', FLAT_V, VIEW);
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, a = [], i, j;
    for (i = 0; i < STARS; i++) { var x = rnd(), y = rnd(), z = rnd(), w = rnd(); [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) { a.push(x, y, z, w, c[0], c[1]); }); }
    dots = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW);
    /* soft noise that tiles: the haze in the beam */
    var n = 128, raw = new Uint8Array(n * n * 4), g = new Float32Array(n * n), s;
    for (var ch = 0; ch < 2; ch++) {
      g.fill(0);
      for (s = 8, i = .5; s <= n; s *= 2, i *= .55) { var grid = []; for (j = 0; j < s * s; j++) grid.push(rnd()); for (j = 0; j < n * n; j++) { var fx = (j % n) / n * s, fy = Math.floor(j / n) / n * s, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); var x1 = (x0 + 1) % s, y1 = (y0 + 1) % s; g[j] += i * ((grid[y0 * s + x0] * (1 - tx) + grid[y0 * s + x1] * tx) * (1 - ty) + (grid[y1 * s + x0] * (1 - tx) + grid[y1 * s + x1] * tx) * ty); } }
      for (j = 0; j < n * n; j++) raw[j * 4 + ch] = Math.max(0, Math.min(255, g[j] * 235));
    }
    tex.noise = texture(n, n, raw, 0, gl.REPEAT); tex.blank = texture(1, 1, new Uint8Array([0, 0, 0, 255])); tex.space = tex.blank;
    tex.body = texture(TW, TH); target.body = screen(tex.body);
    tex.ga = texture(256, 256); target.ga = screen(tex.ga); tex.gb = texture(256, 256); target.gb = screen(tex.gb);
    tex.view = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  }

  /* ---------- pictures: full size for when they fill the screen, small with mipmaps for the opening, tiny for the metal to mirror ---------- */
  function seen(img) { return new Promise(function (ok) { if (img.complete && img.naturalWidth) return ok(true); img.addEventListener('load', function () { ok(true); }, { once: true }); img.addEventListener('error', function () { ok(false); }, { once: true }); if (img.complete && img.src && !img.naturalWidth) ok(false); }); }
  function bitmap(img) { return window.createImageBitmap ? createImageBitmap(img).catch(function () { return img; }) : Promise.resolve(img); }
  function upload(src, t) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
  function hang(i, src, w, h) {
    var wide = w > h, mw = wide ? 1024 : 512, mh = wide ? 512 : 1024, o = { w: w, h: h, big: texture(), mid: null, tiny: null };
    gl.activeTexture(gl.TEXTURE0); upload(src, o.big);
    o.mid = texture(mw, mh, null, gl.LINEAR, gl.MIRRORED_REPEAT); var f = screen(o.mid); copy(o.big, f, mw, mh);
    gl.bindTexture(gl.TEXTURE_2D, o.mid); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    o.tiny = texture(32, 32); var g = screen(o.tiny); copy(o.mid, g, 32, 32, 1.5);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteFramebuffer(g); pics[i] = o;
  }

  function resize(w, h) {
    W = Math.max(1, w); H = Math.max(1, h); dpr = Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.5);
    var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; mark = NaN; if (tex.view) { gl.deleteTexture(tex.view); gl.deleteFramebuffer(target.view); tex.view = null; } }
  }

  /* ---------- quality: judged by the time between frames, changed only by drawing into less of the same texture ---------- */
  /* [size of the full frame, how many pixels the body may use] */
  var LEVELS = (phone ? [[1, 700e3], [1, 450e3], [1, 290e3], [.8, 210e3], [.66, 150e3], [.56, 110e3]] : [[1, 1900e3], [1, 1100e3], [1, 680e3], [1, 420e3], [.8, 300e3], [.66, 210e3], [.56, 150e3]]);
  var level = 1, pace = 16, base = 16.8, slow = 0, calm = 0, wait = 400, was = 0, trial = 0;
  function judge(now) {
    var dt = now - last; last = now; if (window.__dt || dt > 200 || dt <= 0) return;
    pace += (dt - pace) * .1; base = Math.min(16.8, Math.max(6.5, Math.min(base + .002, pace)));
    if (trial && !--trial && pace > was * .92) { level--; wait = 7200; calm = 0; slow = -3600; return; }        /* smaller did not help: something else is slow, or the screen saves power */
    if (pace > base * 1.32) { calm = 0; if (++slow > 12 && level < LEVELS.length - 1) { was = pace; level++; slow = 0; trial = 50; wait = Math.min(wait * 2, 7200); } }
    else { slow = Math.min(slow, 0); if (level > 0 && pace < base * 1.08 && ++calm > wait) { level--; calm = 0; } }
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  /* a ring leans over by `lean` round an axis that slowly wanders */
  function lean(m, at, by) { var x = Math.cos(at), y = Math.sin(at), c = Math.cos(by), s = Math.sin(by), t = 1 - c; m[0] = t * x * x + c; m[1] = t * x * y; m[2] = -s * y; m[3] = t * x * y; m[4] = t * y * y + c; m[5] = s * x; m[6] = s * y; m[7] = -s * x; m[8] = c; }
  function set(i, a, b, c, d) { i *= 4; U[i] = a; U[i + 1] = b; U[i + 2] = c; U[i + 3] = d; }

  function draw(S) {
    if (lost || !ready) return;
    var now = performance.now(); judge(now); view = S;
    var dt = Math.min(.1, Math.max(0, S.time - before)); before = S.time; if (S.warp > 0) phase += dt * S.warp * 1.5;
    var q = LEVELS[level][0], budget = LEVELS[level][1], fade = clamp(S.fade), rad = Math.max(S.rad, .5), hole = Math.max(0, S.hole), a = Math.max(.02, S.body), h = Math.max(.004, a * S.thick), i;
    var rin = Math.max(0, hole - a), rout = hole + a, tame = Math.min(h, .34), rip = clamp(S.ripple), glow = clamp(S.glow) * (1 + .5 * (S.level || 0));
    var soft = hole > 0 ? .02 * ease(0, .25, hole) * (1 - ease(.0, .16, rin)) : 0; if (rin > 0) rin = Math.sqrt(Math.max(0, rin * rin - soft));
    /* which way it faces */
    var ct = Math.cos(S.tilt), st = Math.sin(S.tilt), cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cs = Math.cos(S.spin), ss = Math.sin(S.spin);
    var ax = cy, ay = 0, az = -sy, bx = st * sy, by = ct, bz = st * cy, nx = ct * sy, ny = -st, nz = ct * cy;
    M[0] = ax * cs + bx * ss; M[3] = ay * cs + by * ss; M[6] = az * cs + bz * ss; M[1] = -ax * ss + bx * cs; M[4] = -ay * ss + by * cs; M[7] = -az * ss + bz * cs; M[2] = nx; M[5] = ny; M[8] = nz;
    var r1 = ease(0, 1, S.rings), r2 = ease(0, 1, S.rings - 1);
    lean(M1, S.time * .11 + .6, .42 * r1); lean(M2, -S.time * .083 + 2.4, -.6 * r2);
    var o1 = r1 > .002 ? .96 + (REACH[1] - .96) * r1 : 0, o2 = r2 > .002 ? 1.1 + (REACH[2] - 1.1) * r2 : 0;
    /* the smallest box on the screen that holds it */
    var loose = .02 + tame * (.02 + .42 * rip), rb = Math.max(rout, h) + loose, far = o2 ? o2 + .1 : o1 ? o1 + .1 : 0; if (far > rb) rb = far;
    var ball = 4 * rb / Math.sqrt(16 - Math.min(rb * rb, 12)), persp = 4 / (4 - Math.min(rb * Math.sqrt(Math.max(0, 1 - nz * nz)) + (h + loose) * Math.abs(nz), 2.6)), pad = 12 + rad * .16;
    var ex = far ? ball : Math.min(ball, persp * (rb * Math.sqrt(Math.max(0, 1 - nx * nx)) + (h + loose) * Math.abs(nx))), ey = far ? ball : Math.min(ball, persp * (rb * Math.sqrt(Math.max(0, 1 - ny * ny)) + (h + loose) * Math.abs(ny)));
    var x0 = Math.max(0, S.x - ex * rad - pad), x1 = Math.min(W, S.x + ex * rad + pad), y0 = Math.max(0, S.y - ey * rad - pad), y1 = Math.min(H, S.y + ey * rad + pad);
    var show = fade > .002 && x1 > x0 + 1 && y1 > y0 + 1;
    if (show && rin > 0 && !far && nz > .5) {                       /* has the ring passed the edges of the screen? */
      var rx = Math.max(S.x, W - S.x) / rad, ry = Math.max(S.y, H - S.y) / rad; if (Math.sqrt(rx * rx + ry * ry) < rin * nz * .97) show = false;
    }
    var ts = 1, vw = 0, vh = 0, ox = 0, oy = 0;
    if (show) {
      var bw = x1 - x0, bh = y1 - y0; ts = Math.min(dpr * q * 1.7, Math.sqrt(budget / (bw * bh)), (TW - 2) / bw, (TH - 2) / bh);
      ox = Math.floor((S.x - x0) * ts) + .5; oy = Math.floor((y1 - S.y) * ts) + .5; vw = Math.min(TW, Math.ceil(bw * ts) + 1); vh = Math.min(TH, Math.ceil(bh * ts) + 1);   /* the grid is tied to the craft: no crawling edges */
    }
    var pa = S.a >= 0 ? pics[S.a] : null, pb = S.b >= 0 && rin > 0 ? pics[S.b] : null, hasA = S.a >= 0 ? 1 : 0, hasB = pb ? 1 : 0, inside = clamp(S.inside), beam = clamp(S.beam), lp = clamp(S.lp || 0);
    var open = ease(0, 1, S.open), lamp = inside > 0 ? lp : 0, bend = show ? .42 * fade * (1 - ease(.8, 1, S.open)) : 0;
    /* nothing moved: leave the last picture up and let the machine rest */
    var moving = show || beam > .002 || S.warp > .001 || (inside > 0 && lamp > .002) || S.flash > 0;
    var sum = S.a * 3 + S.b * 7 + S.open * 11 + S.zoom * 13 + S.x * .017 + S.y * .019 + rad * .023 + inside * 5 + (hasA ? 0 : S.scroll * 29) + (hasA && !pa ? now : 0) + level;
    if (late.length) {                                              /* a picture that came late goes up when nothing is flying */
      still = Math.abs(S.x - lx) + Math.abs(S.y - ly) + Math.abs(rad - lr) < .8 && (open === 0 || open === 1) && !(S.warp > 0) ? still + 1 : 0; lx = S.x; ly = S.y; lr = rad;
      if (still > 24) { still = 0; late.shift()(); mark = NaN; }
    }
    if (!moving && sum === mark) return;
    mark = sum;

    var minor = Math.sqrt(nx * nx + ny * ny), w0 = rad * .1 * persp, bo = h * 4 / (4 - h * nz);
    set(0, W, H, S.time, dpr); set(1, S.x, S.y, rad, show ? fade : 0); set(2, hole, a, h, (a * a + h * h) / (2 * h)); set(3, rin, rout, soft, ease(.35, 1, S.thick) * (1 - ease(0, .3, hole)));
    set(4, o1, o1 ? .035 + .05 * r1 : 0, o2, o2 ? .03 + .04 * r2 : 0); set(5, ox, oy, 1 / (ts * rad), ts);
    var live = tame * (.019 + .165 * rip), wave = tame * .05 * rip; set(6, rb, far ? 0 : h + loose, 1 / (1.04 + live * 9.5 + wave * 15), Math.max(.0004, .22 / (ts * rad))); set(7, live, wave, glow, beam);
    set(8, ease(44, 9, rad), ease(0, .22, rin), S.level || 0, hasA); set(9, hasB, open, Math.max(.01, S.zoom || 1), inside); set(10, S.warp, clamp(S.flash), S.scroll, canvas.height);
    set(11, S.lx, S.ly, lp, inside * (show ? fade : 0) * (.35 + .65 * glow)); set(12, S.bx, S.by, Math.max(4, S.bw), beam);
    set(13, S.x + nx * bo * rad, S.y - ny * bo * rad, w0, ease(-.12, .06, nz)); set(14, ax, ay, az, 0); set(15, bx, by, bz, 0); set(16, nx, ny, nz, bend);
    var fat = Math.max(Math.abs(nz) * rout + h * .6 * minor, .05) / rout; set(17, minor > .001 ? nx / minor : 0, minor > .001 ? -ny / minor : 1, 1 / fat, 0);
    var ka = pa ? Math.max(W / pa.w, H / pa.h) : 1, kb = pb ? Math.max(W / pb.w, H / pb.h) : 1;
    set(18, pa ? pa.w * ka : W, pa ? pa.h * ka : H, pb ? pb.w * kb : W, pb ? pb.h * kb : H); set(19, pa ? pa.w : 1, pa ? pa.h : 1, pb ? pb.w : 1, pb ? pb.h : 1);
    var tint = S.tint; set(20, tint ? tint[0] * tint[0] : 0, tint ? tint[1] * tint[1] : 0, tint ? tint[2] * tint[2] : 0, ts < dpr * .9 ? 1 : 0); set(21, vw, vh, 1 / TW, 1 / TH);
    var gw = Math.max(8, Math.min(250, Math.round(vw * .2))), gh = Math.max(8, Math.min(250, Math.round(vh * .2)));
    set(22, gw / 256, gh / 256, Math.max(.0045, 1.1 / (ts * rad)), 0); var gs = Math.max(W * .86, H * .98); set(23, W * .77, H * .23 - S.scroll * H * .07, gs, .34);

    flat(); gl.disable(gl.BLEND);
    if (show) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.body); gl.viewport(0, 0, vw, vh); gl.useProgram(prog.body.p);
      gl.uniform4fv(prog.body.u, U); gl.uniformMatrix3fv(prog.body.M, false, M); gl.uniformMatrix3fv(prog.body.M1, false, M1); gl.uniformMatrix3fv(prog.body.M2, false, M2);
      bind(0, pa ? pa.tiny : tex.blank); bind(1, pb ? pb.tiny : tex.blank); bind(2, tex.space); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(prog.bloom.p); gl.viewport(0, 0, gw, gh);
      U[88] = (vw - 1) / TW; U[89] = (vh - 1) / TH; U[90] = 0; U[91] = 1.2 / TH; gl.uniform4fv(prog.bloom.u, U); gl.uniform4f(prog.bloom.k, vw / TW / gw * .9, 0, vw / TW, vh / TH);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.ga); bind(0, tex.body); gl.drawArrays(gl.TRIANGLES, 0, 3);
      U[88] = (gw - 1) / 256; U[89] = (gh - 1) / 256; U[91] = 0; gl.uniform4fv(prog.bloom.u, U); gl.uniform4f(prog.bloom.k, 0, .9 / 256, gw / 256, gh / 256);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.gb); bind(0, tex.ga); gl.drawArrays(gl.TRIANGLES, 0, 3);
      U[88] = gw / 256; U[89] = gh / 256;
    }
    /* a slow machine draws the busy frames smaller and stretches them; a site that fills the screen is always sharp */
    var plain = hasA && !show && !hasB && !beam && !(S.flash > 0), less = q < 1 && !plain, cw = canvas.width, ch = canvas.height;
    if (less) {
      if (!tex.view) { tex.view = texture(Math.ceil(cw * .8), Math.ceil(ch * .8)); target.view = screen(tex.view); }
      cw = Math.round(cw * q); ch = Math.round(ch * q); U[3] = cw / W; U[43] = ch;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, less ? target.view : null); gl.viewport(0, 0, cw, ch); gl.useProgram(prog.view.p); gl.uniform4fv(prog.view.u, U);
    bind(0, tex.body); bind(1, tex.gb); bind(2, tex.space); bind(3, pa ? pa.big : tex.blank); bind(4, pb ? pb.big : tex.blank); bind(5, pa ? pa.mid : tex.blank); bind(6, pb ? pb.mid : tex.blank); bind(7, tex.noise);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!hasA && inside < 1 && !(S.flash >= 1)) {
      V[0] = W; V[1] = H; V[2] = cw / W; V[3] = S.scroll; V[4] = S.x; V[5] = S.y; V[6] = rad; V[7] = rout; V[8] = U[68]; V[9] = U[69]; V[10] = U[70]; V[11] = bend * .8; V[12] = S.warp; V[13] = phase; V[14] = (1 - inside) * (1 - clamp(S.flash)) * .9; V[15] = hasB ? rin * 1.02 : 0;
      var k = ts * W / cw; MK[0] = k / TW; MK[1] = k / TH; MK[2] = (ox - S.x * ts) / TW; MK[3] = (oy - (ch - S.y * ch / H) * k) / TH; MK[4] = vw / TW; MK[5] = vh / TH; MK[6] = show ? fade : 0;
      gl.useProgram(prog.star.p); gl.uniform4fv(prog.star.v, V); gl.uniform4fv(prog.star.m, MK);
      gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); bind(0, tex.body); gl.drawArrays(gl.TRIANGLES, 0, STARS * 6); gl.disable(gl.BLEND);
    }
    if (less) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(prog.grow.p); bind(0, tex.view);
      MK[0] = Math.ceil(canvas.width * .8); MK[1] = Math.ceil(canvas.height * .8); gl.uniform4f(prog.grow.k, 0, 0, cw / MK[0], ch / MK[1]); gl.uniform4f(prog.grow.m, MK[0], MK[1], 0, 0); flat(); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  /* ---------- everything slow happens here, behind the loader ---------- */
  function later(i) { seen(pictures[i]).then(function (ok) { if (ok) bitmap(pictures[i]).then(function (b) { late.push(function () { if (!lost) hang(i, b, pictures[i].naturalWidth, pictures[i].naturalHeight); if (b.close) b.close(); }); setTimeout(idle, 200); }); }); }
  /* the page stops calling draw() while nothing changes: the best moment to put a late picture up */
  function idle() { if (!late.length || lost) return; if (ready && performance.now() - last > 150) { late.shift()(); mark = NaN; if (view) draw(view); } setTimeout(idle, 200); }
  function sky() {
    return new Promise(function (ok) {
      var im = new Image(); im.onerror = function () { ok(); }; setTimeout(ok, 5000);
      im.onload = function () { bitmap(im).then(function (b) { if (!lost) { var t = texture(); upload(b, t); tex.space = t; mark = NaN; } if (b.close) b.close(); ok(); }); };
      im.src = new URL('../img/galaxy.webp', HERE).href;
    });
  }
  async function start() {
    var need = { copy: ['t'], grow: ['t'], bloom: ['t'], star: ['tC'], body: ['tA', 'tB', 'tS'], view: ['tC', 'tG', 'tS', 'tA', 'tB', 'tAm', 'tBm', 'tN'] }, n, i, t = performance.now(), sight = sky();
    build();
    if (par) while (performance.now() - t < 9000 && !Object.keys(prog).every(function (n) { return gl.getProgramParameter(prog[n].p, par.COMPLETION_STATUS_KHR); })) await pause(12);
    for (n in prog) { if (lost || !locate(prog[n], need[n])) return false; await pause(); }
    for (i = 0; i < pictures.length; i++) {
      var img = pictures[i], left = Math.max(300, 7000 - (performance.now() - t));
      if (img.loading === 'lazy' && !(img.complete && img.naturalWidth) || !await Promise.race([seen(img), pause(left)])) { img.loading = 'eager'; later(i); continue; }
      var b = await bitmap(img); if (lost) return false;
      hang(i, b, img.naturalWidth, img.naturalHeight); if (b.close) b.close(); await pause();
    }
    await sight; if (lost) return false;
    /* draw every kind of moment once, a few pixels each, so nothing is prepared for the first time in flight */
    ready = true;
    var S = { W: W, H: H, time: 0, x: W / 2, y: H / 2, rad: Math.min(W, H) * .3, hole: 0, body: 1, thick: .2, tilt: 1.2, yaw: 0, spin: 0, rings: 2, ripple: .5, glow: 1, fade: 1, beam: 1, bx: W / 2, by: H, bw: 200, a: -1, b: -1, open: 0, zoom: 1, inside: 0, lx: 0, ly: 0, lp: 1, scroll: 0, warp: .5, flash: 0, tint: [0, 0, 0], level: 0 };
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 8, 8); draw(S);
    S.inside = 1; S.warp = 0; S.rings = 0; S.thick = 1; draw(S);
    S.inside = 0; S.a = 0; S.b = Math.min(1, pictures.length - 1); S.hole = 1; S.body = .28; S.thick = .2; S.tilt = 0; S.beam = 0; draw(S);
    gl.disable(gl.SCISSOR_TEST);
    if (!window.__dt) {                                             /* how fast is this machine? start where it is smooth */
      var px = new Uint8Array(4), read = function () { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, each = 0;
      draw(S); read();
      for (level = 0; ; level++) {
        await pause(); if (lost) return false; t = performance.now(); for (i = 0; i < 3; i++) { S.time += .016; draw(S); } read(); each = (performance.now() - t) / 3;
        if (each < 8 || level === LEVELS.length - 1) break; if (each > 90) level = Math.max(level, LEVELS.length - 3);
      }
      if (each > 45) { ready = false; return false; }                 /* it could never be smooth here: the page does better without */
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); mark = NaN; phase = 0; last = performance.now(); pace = 16; slow = trial = calm = 0;
    return true;
  }
  function warm() { return warming || (warming = start().catch(function (e) { console.error('craft', e); return false; })); }

  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; ready = false; window.dispatchEvent(new Event('craft-lost')); });
  canvas.addEventListener('webglcontextrestored', function () {
    lost = false; pics = []; late = []; tex = {}; target = {}; prog = {}; warming = null;
    warm().then(function (ok) { if (ok) window.dispatchEvent(new Event('craft-back')); });
  });
  resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  return { draw: draw, resize: resize, warm: warm };
};
})();

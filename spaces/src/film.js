// The short film on the theater's screen: four original ray-marched shots, rendered offline. node film.js outdir [every] [w]
const { chromium } = require('playwright'), fs = require('fs'), [, , out, every = 1, W = 1280] = process.argv, H = Math.round(W / 2.39 / 2) * 2;
const F = `#version 300 es
precision highp float;out vec4 o;uniform vec2 r;uniform float t;uniform int shot;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
const mat2 M=mat2(.8,-.6,.6,.8);
float fbm(vec2 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*n2(p);p=M*p*2.03;a*=.5;}return s;}
float ridge(vec2 p,int n){float a=.5,s=0.,w=1.;for(int i=0;i<n;i++){float v=1.-abs(n2(p)*2.-1.);v*=v*w;w=clamp(v*1.6,0.,1.);s+=a*v;p=M*p*2.07;a*=.48;}return s;}
float wv(vec2 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){vec2 q=p+vec2(t*.7,t*.35)*(1.+float(i)*.35);float v=1.-abs(sin(q.x+n2(q)*2.4))*.6-abs(cos(q.y+n2(q+7.)*2.))*.4;s+=a*v;p=M*p*1.86;a*=.43;}return s;}
vec3 sd;
vec3 sky(vec3 d){float y=max(d.y,0.),s=max(dot(d,sd),0.);vec3 c;
 if(shot==0){c=mix(vec3(1.,.42,.13),vec3(.17,.16,.36),pow(smoothstep(0.,.5,y),.55));c+=vec3(1.,.5,.16)*pow(s,7.)*.55+vec3(6.,3.1,1.1)*smoothstep(.9994,.9998,s)+vec3(1.,.55,.2)*pow(s,260.)*1.2;vec2 q=d.xz/(y+.07);float k=smoothstep(.45,.85,fbm(q*.55+vec2(t*.03,0.),6));c=mix(c,mix(vec3(.22,.11,.17),vec3(1.5,.55,.2),pow(s,5.)),k*.75*smoothstep(0.,.1,y));}
 else if(shot==1){c=mix(vec3(.035,.09,.13),vec3(.004,.012,.04),smoothstep(0.,.5,y));vec2 g=floor(d.xy/abs(d.z)*330.);float st=h1(g);if(d.y>0.)c+=step(.9965,st)*(.3+.7*h1(g+3.))*vec3(.8,.9,1.)*smoothstep(.05,.3,y);
  for(int i=0;i<22;i++){float z=.9+float(i)*.06;vec3 p=d*(z/max(y+.1,.02));float w=n2(vec2(p.x*.85+t*.05,float(i)*.03+t*.06))*4.2+sin(p.x*.9+t*.1)*1.1;float b=exp(-abs(p.z*.32+w-1.+sin(p.x*.5+t*.13)*.8)*5.5);float f=exp(-float(i)*.12);float ray=.55+.45*n2(vec2(p.x*9.+t*.9,1.));c+=b*ray*f*.115*mix(vec3(.10,1.,.45),vec3(.5,.18,.95),float(i)/21.);}c*=1.15;}
 else if(shot==2){c=mix(vec3(1.,.74,.50),vec3(.20,.40,.70),pow(smoothstep(0.,.55,y),.6));c+=vec3(1.,.8,.5)*(pow(s,9.)*.4+pow(s,500.)*3.);float k=smoothstep(.5,.8,fbm(d.xz/(y+.12)*vec2(.35,1.1),6));c=mix(c,vec3(1.,.90,.80),k*.5*smoothstep(0.,.15,y));}
 else{c=mix(vec3(.05,.10,.18),vec3(.015,.03,.07),smoothstep(0.,.4,y));}
 return c;}
float stack(vec3 p){float d=1e4;for(int i=0;i<4;i++){vec3 c=i==0?vec3(-17.,0.,62.):i==1?vec3(-8.5,0.,80.):i==2?vec3(20.,0.,95.):vec3(31.,0.,74.);float H=i==0?17.:i==1?8.:i==2?22.:6.,R=i==0?4.3:i==1?2.4:i==2?6.4:3.;vec3 q=p-c;float y=clamp(q.y/H,0.,1.);float er=(fbm(vec2(atan(q.z,q.x)*2.2+float(i)*9.,q.y*.33),4)-.5)*3.4+(n2(vec2(q.y*2.3,float(i)))-.5)*.7;float rr=R*(1.12-.52*y*y+.22*exp(-y*9.))+er;d=min(d,max(length(q.xz)-rr,q.y-H-(n2(q.xz*.5)-.5)*4.));}return d*.55;}
float land(vec2 p,int n){if(shot==1)return -2.+ridge(p*.017+3.1,n)*46.*smoothstep(38.,110.,p.y)-.5;
 float w=p.x*.055+n2(p*.022)*3.6;float a=abs(fract(w)-.5)*2.;a=pow(a,1.35);float dn=a*7.5+n2(p*.03)*6.;if(n>5)dn+=.035*sin((p.x*.55+p.y*.9+n2(p*.5)*2.2)*6.);return dn-4.;}
void main(){vec2 u=(gl_FragCoord.xy*2.-r)/r.y;vec3 ro,ta;float fl=2.1;
 if(shot==0){ro=vec3(-3.+t*.5,2.1,0.);ta=vec3(2.,4.6,40.);sd=normalize(vec3(.07,.055,1.));}
 else if(shot==1){ro=vec3(0.,2.4,t*.45);ta=vec3(4.,11.,60.);sd=normalize(vec3(-.5,.6,.3));fl=1.6;}
 else if(shot==2){ro=vec3(t*1.5,9.5+t*.12,0.);ta=ro+vec3(.34,-.055,1.);sd=normalize(vec3(.62,.17,.75));fl=1.9;}
 else{ro=vec3(0.);ta=vec3(0.,0.,1.);sd=normalize(vec3(0.,.1,1.));}
 vec3 w=normalize(ta-ro),a=normalize(cross(vec3(0,1,0),w)),b=cross(w,a),d=normalize(u.x*a+u.y*b+fl*w),c=sky(d);
 if(shot==0){float ts=6e2,x=45.;for(int i=0;i<110;i++){float q=stack(ro+d*x);if(q<.03){ts=x;break;}x+=max(q,.05);if(x>150.)break;}
  float tw=d.y<0.?-ro.y/d.y:1e5;
  if(ts<min(tw,500.)){vec3 p=ro+d*ts;vec2 e=vec2(.06,0.);vec3 n=normalize(vec3(stack(p+e.xyy)-stack(p-e.xyy),stack(p+e.yxy)-stack(p-e.yxy),stack(p+e.yyx)-stack(p-e.yyx)));c=vec3(.05,.035,.04)*(.5+.5*n.y)+vec3(1.,.42,.13)*pow(max(dot(n,sd)+.35,0.),2.)*.2;c=mix(c,vec3(1.,.44,.17),1.-exp(-ts*.0019));c+=vec3(.5,.28,.18)*exp(-p.y*1.1)*.5;}
  else if(d.y<0.){vec3 p=ro+d*tw;int N=tw<30.?7:5;vec2 q=p.xz*.34;float e=.01+tw*.0011,h=wv(q,N),am=1./(1.+tw*.035);vec3 n=normalize(vec3((h-wv(q+vec2(e,0),N))/e*am*.55,1.,(h-wv(q+vec2(0,e),N))/e*am*.55));vec3 rd=reflect(d,n);rd.y=abs(rd.y);float f=.03+.97*pow(1.-max(dot(n,-d),0.),5.);vec3 rc=sky(rd);float x2=40.;for(int i=0;i<34;i++){float g=stack(p+rd*x2);if(g<.25){rc=vec3(.10,.055,.06);break;}x2+=max(g,.6);if(x2>140.)break;}
   c=mix(vec3(.012,.035,.05)+vec3(.05,.10,.09)*max(h-.45,0.)*.9*am,rc,f)+vec3(4.,1.9,.6)*pow(max(dot(rd,sd),0.),420.)*1.6;c=mix(c,vec3(1.,.45,.17),1.-exp(-tw*.0021));}}
 else if(shot==1||shot==2){float x=1.,hx=0.;bool hit=false;float mx=shot==1?190.:330.;vec3 D=d;vec3 P=ro;float lk=1.;bool wat=false;
  if(shot==1&&d.y<0.){float tw=-ro.y/d.y;if(tw<48.){P=ro+d*tw;vec2 q=P.xz;float e=.02;vec3 n=normalize(vec3((n2(q*vec2(1.3,2.6)+t*.35)-n2((q+vec2(e,0))*vec2(1.3,2.6)+t*.35))/e*.035,1.,(n2(q*vec2(1.3,2.6)+t*.35)-n2((q+vec2(0,e))*vec2(1.3,2.6)+t*.35))/e*.035));D=reflect(d,n);D.y=abs(D.y)+.002;lk=.35+.6*pow(1.-abs(d.y),6.);wat=true;c=sky(D);}}
  for(int i=0;i<230;i++){vec3 p=P+D*x;float h=p.y-land(p.xz,5);if(h<.004*x){hit=true;break;}x+=max(h*.42,.02*x*.3);if(x>mx||(D.y>0.&&p.y>46.))break;}
  if(hit){vec3 p=P+D*x;float e=.02+x*.0012;int N=shot==1?9:7;float h=land(p.xz,N);vec3 n=normalize(vec3(h-land(p.xz+vec2(e,0),N),e,h-land(p.xz+vec2(0,e),N)));
   if(shot==1){float sn=smoothstep(.42,.72,n.y+(fbm(p.xz*.3,4)-.5)*.5)*smoothstep(1.,7.,p.y);vec3 al=mix(vec3(.035,.04,.05),vec3(.62,.70,.82),sn);c=al*(vec3(.10,.17,.25)*max(dot(n,sd),0.)*1.3+vec3(.05,.34,.20)*(.3+.7*n.y)*.55);c=mix(c,vec3(.03,.10,.12),1.-exp(-x*.007));c=mix(c,vec3(.05,.15,.16),exp(-max(p.y,0.)*.35)*smoothstep(30.,110.,x)*.8);}
   else{float df=max(dot(n,sd),0.),sh=1.,z=.6;for(int i=0;i<36;i++){vec3 q=p+sd*z;float g=q.y-land(q.xz,3);sh=min(sh,9.*g/z);if(g<0.||z>60.)break;z+=max(g*.7,.35);}sh=clamp(sh,0.,1.);vec3 al=vec3(.80,.40,.19)*(.9+.2*n2(p.xz*9.));c=al*(vec3(1.9,1.35,.85)*df*sh+vec3(.20,.26,.42)*(.5+.5*n.y)+vec3(.25,.13,.06));c=mix(c,vec3(1.,.74,.52),1.-exp(-x*.0058));}}
  c*=lk;}
 else{c=vec3(0.);for(int i=0;i<5;i++){float z=fract(float(i)/5.+t*.045),s=mix(5.,.35,z);vec2 q=u*s+float(i)*7.3;float f=fbm(q*1.2+fbm(q*1.5+t*.1,4)*1.8,6);float k=pow(smoothstep(.44,.95,f),2.)*z*(1.-z)*4.;c+=k*mix(vec3(.55,.06,.32),vec3(.08,.35,.95),n2(q*.8+2.))*.62+k*k*vec3(1.,.55,.25)*.5;for(int j=0;j<2;j++){vec2 g=u*s*(9.+float(j)*6.)+float(i)*31.,I=floor(g),G=fract(g)-.5;float e=h1(I+float(j)*3.);if(e>.90){vec2 o2=(vec2(h1(I+1.),h1(I+2.))-.5)*.7;float l=length(G-o2);c+=(.0016/(l*l+.0006))*z*(1.-z)*3.*(e-.9)*10.*mix(vec3(.6,.75,1.),vec3(1.,.8,.6),h1(I+5.));}}}float cr=length(u-vec2(.15,.05));c+=vec3(1.,.66,.40)*(.012/(cr*cr+.012)+.018/(cr*cr+.12));}
 c*=shot==0?.56:shot==2?.5:shot==3?.72:1.;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.35);vec2 v=gl_FragCoord.xy/r;c*=.72+.28*pow(16.*v.x*v.y*(1.-v.x)*(1.-v.y),.22);c+=(h1(gl_FragCoord.xy+t*61.)-.5)*.012;o=vec4(c,1.);}`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); await p.setContent(`<canvas id=c width=${W} height=${H}></canvas>`);
  await p.evaluate((F) => { const g = window.g = c.getContext('webgl2', { preserveDrawingBuffer: true }), P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, F]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(P, h); } g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); window.U = (n) => g.getUniformLocation(P, n); g.uniform2f(U('r'), c.width, c.height); }, F);
  const fps = 24, L = 5.5, n = Math.round(4 * L * fps); for (let i = 0; i < n; i += +every) { const f = `${out}/${String(i).padStart(4, '0')}.jpg`; if (fs.existsSync(f)) continue; const t0 = Date.now(), d = await p.evaluate(([t, s]) => { g.uniform1f(U('t'), t); g.uniform1i(U('shot'), s); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); return c.toDataURL('image/jpeg', .96); }, [i / fps % L + .6, [0, 1, 2, 3][Math.floor(i / fps / L)]]); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); if (i % 24 < +every) console.log(i, Date.now() - t0); }
  await b.close();
})();

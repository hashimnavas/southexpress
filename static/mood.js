// The light on the table follows the real sun and weather in Kerala: soft mornings, golden evenings, a lamp at night, and rain on the wood when it rains.
// Nothing here is rendered beforehand. It is drawn over the pictures of the table, so it costs no extra download.
// Open /?sky=dawn, day, evening, night, cloud, rain, evening-rain or night-rain to see one of them.
import { read, say } from './sky.js';

// The sun differs by only a few minutes between Kerala's districts, so Kochi stands for all.
const LAT = 9.98 * Math.PI / 180, LON = 76.3;
// Minutes after midnight UTC of sunrise and sunset in Kochi, right to about two minutes.
export function sun(now) {
  const day = Math.floor((now - Date.UTC(new Date(now).getUTCFullYear(), 0, 1)) / 864e5) + 1, g = 2 * Math.PI * (day - 1) / 365;
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const half = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(LAT) * Math.cos(dec)) - Math.tan(LAT) * Math.tan(dec)) * 180 / Math.PI;
  return { rise: 720 - 4 * (LON + half) - eq, set: 720 - 4 * (LON - half) - eq };
}

// amb: light from the sky. beam: low sun through the window. lamp: the lamp above the table. shade: shadows of leaves.
const NIGHT = { amb: [0.22, 0.28, 0.46], beam: [0, 0, 0], lamp: 1, shade: 0 }, DAY = { amb: [1, 1, 1], beam: [0, 0, 0], lamp: 0, shade: 1 };
const MORNING = [[-45, NIGHT], [-8, { amb: [0.56, 0.62, 0.84], beam: [0, 0, 0], lamp: 0.35, shade: 0 }], [30, { amb: [0.74, 0.72, 0.78], beam: [0.52, 0.41, 0.24], lamp: 0, shade: 0.5 }], [75, { amb: [0.86, 0.85, 0.86], beam: [0.38, 0.32, 0.22], lamp: 0, shade: 0.9 }], [130, DAY]];
const EVENING = [[-120, DAY], [-60, { amb: [0.80, 0.74, 0.70], beam: [0.62, 0.42, 0.17], lamp: 0, shade: 0.8 }], [-18, { amb: [0.60, 0.54, 0.58], beam: [0.74, 0.42, 0.15], lamp: 0, shade: 0.4 }], [10, { amb: [0.50, 0.44, 0.60], beam: [0.10, 0.03, 0.02], lamp: 0.35, shade: 0 }], [45, NIGHT]];
const mix = (a, b, k) => a + (b - a) * k;
function between(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t <= list[i][0]) {
    const [t0, a] = list[i - 1], [t1, b] = list[i], k = (t - t0) / (t1 - t0);
    return { amb: a.amb.map((v, j) => mix(v, b.amb[j], k)), beam: a.beam.map((v, j) => mix(v, b.beam[j], k)), lamp: mix(a.lamp, b.lamp, k), shade: mix(a.shade, b.shade, k) };
  }
  return list.at(-1)[1];
}
export function mood(now, code = '', mm = 0) {
  const { rise, set } = sun(now), m = (now / 6e4) % 1440, after = (a) => ((m - a + 2160) % 1440) - 720; // minutes from sunrise or sunset, -720 to 720
  const am = Math.abs(after(rise)) < Math.abs(after(set)), l = am ? between(MORNING, after(rise)) : between(EVENING, after(set));
  // A forecast of a drop or two is not rain on the table.
  const rain = /rain|sleet|thunder/.test(code) && mm >= 0.2 ? mm >= 3 || /heavy/.test(code) ? 1 : mm < 0.8 || /light/.test(code) ? 0.45 : 0.7 : 0;
  const cover = rain ? 1 : /^cloudy|fog|rain/.test(code) ? 0.8 : /partly/.test(code) ? 0.3 : 0;
  const grey = (l.amb[0] + l.amb[1] + l.amb[2]) / 3 * (rain ? 0.80 : 0.92);
  return {
    name: after(rise) > -30 && after(rise) < 130 ? 'dawn' : after(set) > -120 && after(set) < 25 ? 'evening' : l.lamp > 0.5 ? 'night' : 'day',
    amb: l.amb.map((v, i) => mix(v, grey * [0.92, 0.99, 1.09][i], cover * 0.9)), beam: l.beam.map((v) => v * (1 - cover)),
    lamp: Math.max(l.lamp, rain && !am && after(set) > -60 ? 0.35 : 0), shade: l.shade * (1 - cover), rain, west: am ? 0 : 1,
  };
}

const SHOW = { dawn: [35, 0], day: [360, 0], evening: [-25, 1], night: [150, 1] };
export function asked(want, now = Date.now()) {
  const p = (want || '').split('-'), wet = p.includes('rain'), t = SHOW[p[0]] || (wet || p[0] === 'cloud' ? SHOW.day : null);
  if (!t) return null;
  const s = sun(now), at = Math.floor(now / 864e5) * 864e5 + ((t[1] ? s.set : s.rise) + t[0]) * 6e4;
  return mood(at, wet ? 'rain' : p[0] === 'cloud' ? 'cloudy' : 'clearsky', wet ? 2 : 0);
}

const KERALA = ['ernakulam', 'thiruvananthapuram', 'kollam', 'pathanamthitta', 'alappuzha', 'kottayam', 'idukki', 'thrissur', 'palakkad', 'malappuram', 'kozhikode', 'wayanad', 'kannur', 'kasaragod'];
const NAMES = { dawn: 'പ്രഭാതം', day: 'പകൽ', evening: 'സായാഹ്നം', night: 'രാത്രി' };
// Watches the clock and the weather. The reader's own district counts if it is in Kerala, otherwise Kochi.
export function follow(root, note) {
  const want = asked(new URLSearchParams(location.search).get('sky'));
  let places = {}, m = want || mood(Date.now());
  const look = () => {
    if (want) return;
    let mine; try { mine = [localStorage.getItem('weather'), localStorage.getItem('district')]; } catch { mine = []; }
    const id = [...mine, ...KERALA].find((p) => KERALA.includes(p) && places[p]), w = id && read(places[id]);
    m = mood(Date.now(), w?.now[2], w?.now[3]);
    if (note && w) { note.textContent = `${note.dataset[id] || ''}: ${NAMES[m.name]}, ${m.rain || !/rain|sleet|thunder/.test(w.now[2]) ? say(w.now[2]) : 'മേഘാവൃതം'}, ${w.now[1]}°`; note.hidden = false; }
  };
  look();
  const load = () => fetch(`${root}weather.json`).then((r) => r.json()).then((p) => { places = p; look(); }).catch(() => {});
  if (!want) { load(); setInterval(look, 6e4); setInterval(load, 36e5); }
  return () => m;
}

// ---------- drawing. Both work on the table itself (in metres), so light and drops stay in place while the camera moves.
const TABLE = 'in vec2 sc;uniform vec4 fit;uniform vec2 lens;uniform mat4 cam;uniform vec3 eye;out vec4 o;vec2 spot(vec2 n){vec3 d=transpose(mat3(cam))*vec3(n/lens,-1.);return eye.xy-d.xy*eye.z/d.z;}\n';
export const FS_LIGHT = `#version 300 es
precision highp float;${TABLE}uniform vec3 amb,beam;uniform float lamp,west,time;
float pane(vec2 q){vec2 a=smoothstep(vec2(0.),vec2(.045),q)*smoothstep(vec2(0.),vec2(.045),vec2(.62,.80)-q);vec2 b=abs(fract(q/vec2(.155,.27))-.5);float bars=smoothstep(.5,.43,b.x)*smoothstep(.5,.455,b.y);return a.x*a.y*bars;}
void main(){vec2 p=spot((sc*2.-1.)/fit.xy-fit.zw);
vec2 q=west>.5?vec2(p.x+.42+p.y*.55,p.y+.40):vec2(p.x+.30-p.y*.45,p.y+.42);
vec3 l=amb+beam*(.30+.95*pane(q));
vec2 c=p-vec2(.10,-.02)-.004*vec2(sin(time*.7),cos(time*.53));float r=dot(c,c);
l+=lamp*(vec3(.82,.68,.40)*exp(-r*7.)+vec3(.16,.10,.03)*exp(-r*1.6));
o=vec4(l*.5,1);}`;
export const FS_RAIN = `#version 300 es
precision highp float;${TABLE}uniform sampler2D frame;uniform float time,rain,show,ratio;uniform vec3 cup;uniform vec4 dish,set,card;uniform vec3 side;
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i).x,h3(i+vec2(1,0)).x,f.x),mix(h3(i+vec2(0,1)).x,h3(i+1.).x,f.x),f.y);}
vec2 see(vec2 p){vec4 q=cam*vec4(p,0,1);return lens*q.xy/-q.z*.5+.5;}
vec3 pic(vec2 f){f=clamp(f,.001,.999);return textureLod(frame,vec2(f.x,(1.-f.y)*2./3.),0.).rgb;}
float paper(vec2 f){f=clamp(f,.001,.999);return textureLod(frame,vec2(f.x*.5,2./3.+(1.-f.y)/3.),0.).r;}
// how far a place on the table is from the glass, the plate and the paper
float dry(vec2 p){vec2 a=cup.xy,b=(cup.xy-eye.xy)*.115/(eye.z-.115),q=p-a;float k=clamp(dot(q,b)/dot(b,b),0.,1.);float d=length(q-b*k)-.040;
d=min(d,min(length(p-dish.xy)-dish.z,length(p-side.xy)-side.z));vec2 s=abs(p-set.xy)-set.zw;d=min(d,length(max(s,0.))+min(max(s.x,s.y),0.));s=abs(p-card.xy)-card.zw;d=min(d,length(max(s,0.))+min(max(s.x,s.y),0.));vec2 e=abs(p-vec2(.17,0.))-vec2(.17,.24);return min(d,length(max(e,0.))+min(max(e.x,e.y),0.)-.006);}
void main(){vec2 nd=(sc*2.-1.)/fit.xy-fit.zw,p=spot(nd);vec3 c=vec3(0);float a=0.;
// measured here, because Windows draws a broken mosaic if it is asked for inside the loop
float fine=.9*length(fwidth(p));
float free=smoothstep(.0,.012,dry(p))*show;
if(free>0.){
// thin water lying on the wood: darker, with a faint shine from the sky
float w=smoothstep(.50,.62,n(p*9.+3.)*.65+n(p*23.)*.35)*rain;a=.34*free*w+.12*free*rain;c=vec3(.75,.85,1.)*.030*free*w;
for(int k=0;k<2;k++){float s=k==0?.034:.0155;vec2 g=p/s+float(k)*7.3,id=floor(g);vec3 r=h3(id+float(k)*51.);
float life=time/(7.+9.*r.z)+r.x*13.,age=fract(life);vec3 q=h3(id+floor(life)*3.7+float(k)*19.);
if(q.z>.30+.62*rain)continue;
vec2 m=(id+.27+.46*q.xy-float(k)*7.3)*s;float R=s*(.075+.155*q.z*q.z+.05*r.y)*smoothstep(0.,.012,age)*(1.-.55*smoothstep(.35,1.,age));
if(dry(m)<R+.002)continue;
vec2 v=p-m;float t=atan(v.y,v.x);float L=length(v)/(R*(1.+.10*sin(t*2.+r.x*6.)+.06*sin(t*3.+r.y*6.)));
float px=fine/R;float body=smoothstep(1.+px,1.-px,L);
// its shadow on the wood
float sh=smoothstep(1.45,.75,length(v-R*vec2(.20,.24))/R)*.42*(1.-body);c*=1.-sh*show;a=a+(1.-a)*sh*show;
if(body>0.){vec2 u=v/R;vec3 t=pic(see(p-u*R*.9*(1.-L*L)));
float rim=smoothstep(.55,1.,L);float lit=dot(u,normalize(vec2(.65,.75)));
t*=mix(.80,1.55,smoothstep(-.7,.9,lit))*(1.-.45*rim);t+=vec3(.95,.98,1.)*smoothstep(.30,.10,length(u-vec2(-.36,-.40)))*.85+vec3(.10,.12,.14)*smoothstep(.4,.9,lit)*(1.-rim);
c=mix(c,t,body*show);a=mix(a,1.,body*show);}
// the splash when it lands
float z=age*(7.+9.*r.z)/.55;if(z<1.){float e=length(v)-s*.42*sqrt(z);float ring=smoothstep(.0011,.0,abs(e))*(1.-z);c+=vec3(.55,.60,.66)*ring*.55*show;a+=(1.-a)*ring*.30*show;}
}}
// drops in the air, seen from above
vec2 f=vec2(sc.x*ratio+sc.y*.10,sc.y);for(int k=0;k<3;k++){float z=float(k),s=16.+z*13.;vec2 g=vec2(f.x*s,f.y*(1.7+z*.5)+time*(3.6-z*.5));g.y+=h3(vec2(floor(g.x),z)).x*9.;vec3 r=h3(floor(g)+z*31.);vec2 u=fract(g);
float x=abs(u.x-.2-.6*r.x)*(1.+z*.0);float line=smoothstep(.040+.012*z,.0,x)*smoothstep(.0,.25,u.y)*smoothstep(.34,.25,u.y)*step(r.z,.12+.38*rain);
float q=line*(.30-.06*z);c=c*(1.-q)+vec3(.80,.86,.92)*q;a=a+(1.-a)*q;}
o=vec4(c,a);}`;

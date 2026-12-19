// Piano Sight-Reading Trainer (side project, specs/free-tools.md "Side project", ADR-012).
// Everything runs in the browser. Settings, per-note stats and best scores stay in this device's
// localStorage (ct-set, ct-stats, ct-best); microphone audio is analysed in memory and never stored or sent.
{
const $=i=>document.getElementById(i);
const LET='CDEFGAB',SEMI=[0,2,4,5,7,9,11],FR=['Do','Ré','Mi','Fa','Sol','La','Si'];
// diatonic index d = octave*7 + letter ; E4=30 is the treble bottom line, G2=18 the bass bottom line
const CLEF={treble:{ref:30,rng:{1:[30,38],2:[26,42],3:[24,44]}},bass:{ref:18,rng:{1:[18,26],2:[14,30],3:[12,32]}}};
const KEYS={C:{t:0,acc:0},G:{t:4,acc:1,l:3},F:{t:3,acc:-1,l:6}};
const PROG={2:[[0,4],[4,0],[3,0],[1,0],[3,4]],4:[[0,4,5,3],[0,3,4,0],[5,3,0,4],[0,5,3,4],[1,4,0,0],[0,3,0,4],[0,5,1,4],[3,4,0,0]]};
const midiOf=(d,a=0)=>12*(Math.floor(d/7)+1)+SEMI[d%7]+a;
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch(e){return f}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const rnd=a=>a[Math.random()*a.length|0];

const S=Object.assign({view:'score',mode:'both',level:'1',names:'en',octave:true,accid:false,hint:true,labels:true,focus:true,key:'C',lh:'roots5',rhythm:'mix',bars:innerWidth<640?'2':'4',kbsize:'full'},load('ct-set',{}));
let stats=load('ct-stats',{}),best=load('ct-best',{});
let sess={n:0,first:0,streak:0,ms:0};
let lastScoreText='',lock=false,ph=null,input='touch',timed=null,last='',curKey='C';
const held=new Set();

const name=(d,a=0)=>(S.names==='fr'?FR[d%7]:LET[d%7])+(a>0?'♯':a<0?'♭':'')+(S.octave&&S.names==='en'?Math.floor(d/7):'');
const nkey=t=>t.clef+':'+t.d+':'+t.a;
const hands=()=>S.mode==='both'||S.mode==='grand'?['treble','bass']:[S.mode];
const grand=()=>hands().length>1;

// ---------- single notes ----------
function pool(clef){const [lo,hi]=CLEF[clef].rng[S.level],p=[];for(let d=lo;d<=hi;d++){p.push({clef,d,a:0});if(S.accid){const l=d%7;if(l!==2&&l!==6)p.push({clef,d,a:1});if(l!==0&&l!==3)p.push({clef,d,a:-1})}}return p}
function weight(t){if(!S.focus)return 1;const s=stats[nkey(t)];if(!s)return 2;return 1+4*(s.miss/s.n)+Math.min(3,(s.ms/s.n)/1500)}
function pick(clef){const p=pool(clef).filter(t=>nkey(t)!==last);let r=Math.random()*p.reduce((a,t)=>a+weight(t),0);for(const t of p){r-=weight(t);if(r<=0)return t}return p[p.length-1]}
function singlePhrase(){
 const m=S.mode,ts=m==='both'?[pick('treble'),pick('bass')]:[pick(m==='grand'?rnd(['treble','bass']):m)];
 last=nkey(ts[0]);
 return ts.map(t=>({...t,show:!!t.a,beat:0,dur:1}));
}

// ---------- sight-reading phrases ----------
function scorePhrase(){
 curKey=S.key==='R'?rnd(['C','G','F']):S.key;
 const K=KEYS[curKey],bars=+S.bars,prog=rnd(PROG[bars]),out=[];
 const acc=d=>K.acc&&d%7===K.l?K.acc:0;
 const isCT=(d,deg)=>[0,2,4].includes(((d-K.t-deg)%7+7)%7);
 const H=S.mode==='grand'?'both':S.mode;
 if(H!=='bass'){ // right-hand melody
  const [lo,hi]=CLEF.treble.rng[S.level];
  const near=(deg,to)=>{let b=null;for(let d=lo;d<=hi;d++)if(isCT(d,deg)&&(b===null||Math.abs(d-to)<Math.abs(b-to)))b=d;return b};
  let prev=near(prog[0],Math.round((lo+hi)/2));
  prog.forEach((deg,bar)=>{
   const end=bar===bars-1;
   const pat=end?rnd(S.rhythm==='q'?[[1,1,2],[2,2]]:[[2,2],[4],[1,1,2]]):S.rhythm==='q'?[1,1,1,1]:rnd([[1,1,1,1],[2,1,1],[1,1,2],[2,2],[1,1,1,1]]);
   let beat=0;
   pat.forEach((dur,i)=>{
    const strong=beat%2===0,fin=end&&i===pat.length-1;let c=[];
    for(let d=Math.max(lo,prev-4);d<=Math.min(hi,prev+4);d++){const ct=isCT(d,deg);if((strong||fin)&&!ct)continue;c.push(d)}
    if(fin){const ton=c.filter(d=>((d-K.t)%7+7)%7===0);if(ton.length)c=ton}
    let d;
    if(!c.length)d=near(deg,prev);
    else{const w=c.map(x=>(1/(1+Math.abs(x-prev)))*(x===prev?.4:1));let r=Math.random()*w.reduce((a,b)=>a+b,0);d=c.find((x,j)=>(r-=w[j])<=0)??c[0]}
    out.push({clef:'treble',d,a:acc(d),beat:bar*4+beat,dur});prev=d;beat+=dur;
   });
  });
 }
 if(H!=='treble'){ // left-hand accompaniment
  const lo=CLEF.bass.rng[S.level][0];let pr=lo+3;
  prog.forEach((deg,bar)=>{
   const L=(K.t+deg)%7;let r=null;for(let d=lo;d<=lo+6;d++)if(d%7===L)r=d;
   if(r-pr>3&&r-7>=lo-2)r-=7;pr=r;
   const b=bar*4,add=(d,beat,dur)=>out.push({clef:'bass',d,a:acc(d),beat:b+beat,dur});
   if(S.lh==='root')add(r,0,4);
   else if(S.lh==='roots5'){add(r,0,2);add(r+4,2,2)}
   else if(S.lh==='block'){[r,r+2,r+4].forEach(d=>add(d,0,4))}
   else{add(r,0,1);add(r+4,1,1);add(r+2,2,1);add(r+4,3,1)}
  });
 }
 out.forEach(n=>n.show=false);
 return out;
}

function newPhrase(){
 const score=S.view==='score';
 const notes=score?scorePhrase():singlePhrase();
 if(!score)curKey='C';
 notes.forEach(n=>{n.midi=midiOf(n.d,n.a);n.done=false});
 const beats=[...new Set(notes.map(n=>n.beat))].sort((a,b)=>a-b);
 ph={score,notes,events:beats.map(b=>({beat:b,notes:notes.filter(n=>n.beat===b),tried:false})),ce:0,t0:performance.now(),start:performance.now(),first:0};
 lock=false;$('phraseBtns').hidden=!score;draw();drawKb();
}
function restart(){if(!ph)return;ph.notes.forEach(n=>n.done=false);ph.events.forEach(e=>e.tried=false);ph.ce=0;ph.first=0;ph.t0=ph.start=performance.now();lock=false;msg('');draw()}

// ---------- drawing ----------
const SP=14,X0=14,BW=34,PAD=16;
const staffY=c=>c==='treble'||!grand()?126:266;
let geo={};
function layout(){
 if(!ph.score)return geo={W:420,x:()=>240};
 const K=KEYS[curKey],pre=48+(K.acc?20:0)+30,bars=+S.bars,barW=4*BW+PAD;
 return geo={W:X0*2+pre+bars*barW,pre,barW,bars,x:b=>X0+pre+Math.floor(b/4)*barW+PAD/2+(b%4)*BW+BW/2}
}
function draw(ghost){
 const g=grand(),H=g?330:200,{W,x}=layout(),svg=$('staff');
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const top=staffY('treble')-4*SP,bot=staffY(g?'bass':hands()[0]);
 let h='';
 if(ph.score&&ph.ce<ph.events.length){const cx=x(ph.events[ph.ce].beat);h+=`<rect class="cur${ph.events[ph.ce].tried?' bad':''}" x="${cx-BW/2+2}" y="${(g?top:bot-4*SP)-40}" width="${BW-4}" height="${(g?bot-top:4*SP)+80}" rx="8"/>`}
 for(const c of hands()){
  const b=staffY(c);
  for(let i=0;i<5;i++)h+=`<line class="l" x1="${X0}" x2="${W-X0}" y1="${b-i*SP}" y2="${b-i*SP}"/>`;
  h+=c==='treble'?`<text class="clef" data-top="${b-5.6*SP}" data-h="${7.4*SP}" x="${X0+6}" y="${b}" font-size="${SP*4}">𝄞</text>`:`<text class="clef" data-top="${b-4.1*SP}" data-h="${3.7*SP}" x="${X0+6}" y="${b}" font-size="${SP*4}">𝄢</text>`;
  if(ph.score){
   const K=KEYS[curKey];let tx=X0+52;
   if(K.acc){const d=c==='treble'?(K.acc>0?38:34):(K.acc>0?24:20);h+=accG(tx+6,yOf(c,d),K.acc);tx+=20}
   h+=`<text class="ts" x="${tx+2}" y="${b-3*SP}" dominant-baseline="central">4</text><text class="ts" x="${tx+2}" y="${b-SP}" dominant-baseline="central">4</text>`;
   for(let i=1;i<=geo.bars;i++){const bx=X0+geo.pre+i*geo.barW;h+=`<line class="l" x1="${bx}" x2="${bx}" y1="${b-4*SP}" y2="${b}"/>`;if(i===geo.bars)h+=`<rect x="${bx-5}" y="${b-4*SP}" width="4" height="${4*SP}" style="fill:var(--ink)"/>`}
  }
 }
 if(g)h+=`<line class="l" x1="${X0}" x2="${X0}" y1="${top}" y2="${bot}"/>`+(ph.score?'':`<line class="l" x1="${W-X0}" x2="${W-X0}" y1="${top}" y2="${bot}"/>`);
 // group simultaneous notes per clef into chords
 const groups={};ph.notes.forEach(n=>{(groups[n.clef+n.beat]??=[]).push(n)});
 Object.values(groups).forEach(gr=>h+=chord(gr,x(gr[0].beat)));
 if(ghost)h+=chord([ghost],x(0)+36,'ghost');
 svg.innerHTML=h;fit();
}
const yOf=(c,d)=>staffY(c)-(d-CLEF[c].ref)*SP/2;
function chord(ns,x,cls){
 const c=ns[0].clef,b=staffY(c),ref=CLEF[c].ref,offs=ns.map(n=>n.d-ref),dur=ns[0].dur;
 const all=ns.every(n=>n.done);let h=`<g class="${cls||(all?'ok':'')}">`;
 const mn=Math.min(...offs),mx=Math.max(...offs);
 for(let o=-2;o>=mn;o-=2)h+=`<line class="l" x1="${x-15}" x2="${x+15}" y1="${b-o*SP/2}" y2="${b-o*SP/2}"/>`;
 for(let o=10;o<=mx;o+=2)h+=`<line class="l" x1="${x-15}" x2="${x+15}" y1="${b-o*SP/2}" y2="${b-o*SP/2}"/>`;
 ns.forEach(n=>{const y=yOf(c,n.d);
  if(n.show)h+=accG(x-24,y,n.a);
  h+=`<g class="${n.done&&!all?'ok':''}"><ellipse class="${dur>=2?'hollow':'nh'}" cx="${x}" cy="${y}" rx="8.5" ry="6.3" transform="rotate(-20 ${x} ${y})"/></g>`});
 if(dur<4){const down=(mn+mx)/2>=4,yl=yOf(c,ref+mn),yh=yOf(c,ref+mx);
  h+=down?`<line class="l st" x1="${x-7.8}" x2="${x-7.8}" y1="${yh+2}" y2="${yl+SP*3.5}"/>`:`<line class="l st" x1="${x+7.8}" x2="${x+7.8}" y1="${yl-2}" y2="${yh-SP*3.5}"/>`}
 return h+'</g>';
}
function accG(x,y,a){const u=SP;return a>0?`<g class="ac"><line x1="${x-3}" x2="${x-3}" y1="${y-1.3*u}" y2="${y+1.5*u}"/><line x1="${x+3}" x2="${x+3}" y1="${y-1.5*u}" y2="${y+1.3*u}"/><line class="th" x1="${x-7}" x2="${x+7}" y1="${y-.3*u}" y2="${y-.6*u}"/><line class="th" x1="${x-7}" x2="${x+7}" y1="${y+.6*u}" y2="${y+.3*u}"/></g>`:`<g class="ac"><line x1="${x-4}" x2="${x-4}" y1="${y-1.9*u}" y2="${y+.55*u}"/><path d="M${x-4} ${y+.55*u}C${x+9} ${y-.2*u} ${x+7} ${y-.95*u} ${x-4} ${y-.25*u}"/></g>`}
function fit(){document.querySelectorAll('#staff text[data-top]').forEach(t=>{const b=t.getBBox();if(!b.height)return;t.setAttribute('font-size',parseFloat(t.getAttribute('font-size'))*(+t.dataset.h/b.height));const b2=t.getBBox();t.setAttribute('y',+t.getAttribute('y')+(+t.dataset.top-b2.y))})}
document.fonts?.ready.then(()=>ph&&draw());

// ---------- keyboard ----------
function drawKb(){
 const ds=[];hands().forEach(c=>ds.push(...CLEF[c].rng[S.level]));ph.notes.forEach(n=>ds.push(n.d));
 const alo=Math.min(...ds),ahi=Math.max(...ds),full=S.kbsize==='full';
 const lo=full?5:Math.floor(alo/7)*7,hi=full?56:Math.ceil((ahi+1)/7)*7-1,whites=[]; // 5 = A0, 56 = C8
 for(let d=lo;d<=hi;d++)whites.push(d);
 const kb=$('kb'),out=d=>full&&(d<alo||d>ahi)?' out':'';kb.style.minWidth=whites.length*(full?22:24)+'px';
 let h=whites.map(d=>`<div class="w${d%7===0?' c':''}${out(d)}" data-m="${midiOf(d)}">${S.labels||d%7===0?name(d).replace(/\d/,'')+(d%7===0?Math.floor(d/7):''):''}</div>`).join('');
 whites.forEach((d,i)=>{const l=d%7;if(l!==2&&l!==6&&d<hi){const w=100/whites.length;h+=`<div class="b${out(d)}" data-m="${midiOf(d)+1}" style="left:${(i+1)*w-w*.3}%;width:${w*.6}%"></div>`}});
 kb.innerHTML=h;
 requestAnimationFrame(()=>follow([midiOf(alo),midiOf(ahi)],true));
}
// keep the notes being read in view on a scrolling keyboard
function follow(ms,center){
 const wrap=$('kb').parentElement,els=ms.map(keyEl).filter(Boolean);if(!els.length||wrap.scrollWidth<=wrap.clientWidth)return;
 const l=Math.min(...els.map(e=>e.offsetLeft)),r=Math.max(...els.map(e=>e.offsetLeft+e.offsetWidth)),v=wrap.scrollLeft,w=wrap.clientWidth;
 if(!center&&l>=v+8&&r<=v+w-8)return;
 wrap.scrollTo({left:(l+r)/2-w/2,behavior:center?'auto':'smooth'});
}
const keyEl=m=>$('kb').querySelector(`[data-m="${m}"]`);
function flash(m,c,ms=500){const e=keyEl(m);if(!e)return;e.classList.add(c);if(ms)setTimeout(()=>e.classList.remove(c),ms)}

// ---------- grading ----------
const match=(n,m)=>input==='mic'||!S.octave?((n.midi-m)%12+12)%12===0:n.midi===m;
function play(m){
 if(!ph||lock||ph.ce>=ph.events.length)return;
 const ev=ph.events[ph.ce],open=ev.notes.filter(n=>!n.done),hit=open.find(n=>match(n,m));
 if(hit){
  hit.done=true;flash(m,'ok');
  if(open.length>1){draw();return}
  const ms=performance.now()-ph.t0;
  ev.notes.forEach(n=>{const s=stats[nkey(n)]??=({n:0,miss:0,ms:0});s.n++;s.ms+=ms;if(ev.tried)s.miss++});
  store('ct-stats',stats);
  sess.n++;sess.ms+=ms;if(!ev.tried){sess.first++;sess.streak++;ph.first++;if(timed)timed.score+=ev.notes.length}else sess.streak=0;
  ph.ce++;ph.t0=performance.now();upd();
  if(ph.ce<ph.events.length){msg('');draw();follow(ph.events[ph.ce].notes.map(n=>n.midi));return}
  lock=true;draw();
  if(ph.score){const t=((performance.now()-ph.start)/1000).toFixed(1);msg(`Phrase done: ${ph.first} of ${ph.events.length} right first time, in ${t} s`,'ok');setTimeout(()=>{if(lock)newPhrase()},2200)}
  else{msg((ev.tried?'Got it: ':'Yes! ')+ev.notes.map(n=>name(n.d,n.a)).join(' + '),'ok');setTimeout(newPhrase,ev.tried?700:350)}
 }else{
  ev.tried=true;sess.streak=0;flash(m,'no');msg(`That was ${nameMidi(m)}`,'no');
  const x=dOf(m);draw(!ph.score&&input!=='mic'?{clef:open[0].clef,d:x.d,a:x.a,show:!!x.a,dur:1}:null);
  if(S.hint)open.forEach(n=>flash(n.midi,'hint',900));
  upd();
 }
}
function dOf(m){const o=Math.floor(m/12)-1,s=m%12,i=SEMI.indexOf(s);return i>=0?{d:o*7+i,a:0}:{d:o*7+SEMI.indexOf(s-1),a:1}}
const nameMidi=m=>{const x=dOf(m);return name(x.d,x.a)};
function msg(t,c){const e=$('msg');e.textContent=t;e.className=c||''}
function upd(){$('streak').textContent=sess.streak;$('acc').textContent=sess.n?Math.round(sess.first/sess.n*100)+'%':'–';$('avg').textContent=sess.n?(sess.ms/sess.n/1000).toFixed(1)+' s':'–'}

// ---------- touch ----------
$('kb').addEventListener('pointerdown',e=>{const k=e.target.closest('[data-m]');if(!k)return;e.preventDefault();play(+k.dataset.m)});

// ---------- MIDI ----------
$('midiBtn').onclick=async()=>{
 if(!navigator.requestMIDIAccess){srcTxt('This browser has no MIDI. On iPhone use Microphone, or a Web MIDI browser app.',false);return}
 try{let acc=navigator.requestMIDIAccess();if(acc&&acc.then)acc=await acc;
  // works with today's Web MIDI and the older draft used by iOS MIDI browser apps
  const ins=()=>{const l=[];if(typeof acc.inputs==='function')l.push(...acc.inputs());else if(acc.inputs&&acc.inputs.forEach)acc.inputs.forEach(i=>l.push(i));return l};
  const bind=()=>{const l=ins();l.forEach(i=>{i.onmidimessage=onMidi});srcTxt(l.length?`MIDI: ${l.map(i=>i.name).join(', ')}`:'MIDI ready: plug in your piano, then tap MIDI again',l.length>0)};
  acc.onstatechange=bind;bind();stopMic();input='midi'}
 catch(e){srcTxt('MIDI access was refused',false)}
};
function onMidi(e){const D=e.data,st=D[0],m=D[1],v=D[2],c=st&0xf0;if(c===0x90&&v>0){held.add(m);input='midi';keyEl(m)?.classList.add('held');play(m)}else if(c===0x80||(c===0x90&&v===0)){held.delete(m);keyEl(m)?.classList.remove('held')}}
function srcTxt(t,on){$('srcTxt').textContent=t;$('srcDot').classList.toggle('on',!!on)}

// ---------- microphone ----------
let ac,an,buf,raf,micOn=false,cand=-1,candN=0,lastM=-1,lastRms=0,armed=true;
$('micBtn').onclick=async()=>{
 if(micOn){stopMic();srcTxt('Microphone off',false);return}
 try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();an=ac.createAnalyser();an.fftSize=4096;ac.createMediaStreamSource(st).connect(an);buf=new Float32Array(an.fftSize);micOn=true;input='mic';an._st=st;
  srcTxt('Listening… one note at a time',true);loop()}
 catch(e){srcTxt('Microphone blocked: allow it in your browser settings',false)}
};
function stopMic(){if(!micOn)return;micOn=false;cancelAnimationFrame(raf);an._st.getTracks().forEach(t=>t.stop());ac.close();if(input==='mic')input='touch'}
function loop(){
 raf=requestAnimationFrame(loop);an.getFloatTimeDomainData(buf);
 let rms=0;for(const v of buf)rms+=v*v;rms=Math.sqrt(rms/buf.length);
 const attack=rms>lastRms*1.6&&rms>0.02;lastRms=rms*.9+lastRms*.1;
 if(rms<0.008){armed=true;cand=-1;return}
 const f=pitch(buf,ac.sampleRate);if(f<0)return;
 const m=Math.round(69+12*Math.log2(f/440));
 if(attack)armed=true;
 if(m===cand)candN++;else{cand=m;candN=1}
 if(candN===3&&(armed||m!==lastM)){armed=false;lastM=m;play(m)}
}
function pitch(b,sr){
 let n=b.length,r1=0,r2=n-1;const th=.2;
 for(let i=0;i<n/2;i++)if(Math.abs(b[i])<th){r1=i;break}
 for(let i=1;i<n/2;i++)if(Math.abs(b[n-i])<th){r2=n-i;break}
 const x=b.slice(r1,r2);n=x.length;if(n<64)return -1;
 const c=new Float32Array(n);for(let i=0;i<n;i++)for(let j=0;j<n-i;j++)c[i]+=x[j]*x[j+i];
 let d=0;while(d<n-1&&c[d]>c[d+1])d++;
 let mx=-1,mp=-1;for(let i=d;i<n;i++)if(c[i]>mx){mx=c[i];mp=i}
 if(mp<1||mp>=n-1)return -1;
 const a=(c[mp-1]+c[mp+1]-2*c[mp])/2,bb=(c[mp+1]-c[mp-1])/2,T=a?mp-bb/(2*a):mp,f=sr/T;
 return f>25&&f<2200?f:-1;
}

// ---------- modes, timer, settings ----------
function apply(){
 if(S.view==='score'&&S.mode==='grand')S.mode='both';
 document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
 $('eitherBtn').hidden=S.view==='score';
 store('ct-set',S);msg('');newPhrase();
}
$('views').onclick=e=>{const b=e.target.closest('button');if(b){S.view=b.dataset.v;apply()}};
$('modes').onclick=e=>{const b=e.target.closest('button');if(b){S.mode=b.dataset.m;apply()}};
$('again').onclick=restart;$('newP').onclick=newPhrase;
$('timer').onclick=()=>{
 if(timed){endTimed();return}
 timed={score:0,end:performance.now()+60000};sess={n:0,first:0,streak:0,ms:0};upd();$('clock').hidden=false;$('timer').textContent='Stop';newPhrase();
 timed.iv=setInterval(()=>{const l=Math.max(0,Math.ceil((timed.end-performance.now())/1000));$('left').textContent=l;if(!l)endTimed(true)},200);
};
function endTimed(show){
 clearInterval(timed.iv);const sc=timed.score,k=S.view+S.mode+S.level+(S.view==='score'?S.lh+S.rhythm:S.accid?'a':'');timed=null;$('clock').hidden=true;$('timer').textContent='60 s challenge';
 if(!show)return;const prev=best[k]||0;if(sc>prev){best[k]=sc;store('ct-best',best)}
 lastScoreText=`I read ${sc} notes right first time in 60 seconds on Clef trainer. Can you beat it?`;$('dScore').textContent=sc;$('dTxt').textContent=`notes right first time in 60 seconds. ${sc>prev?(prev?`New best, up from ${prev}!`:'Your first best score here.'):`Your best here is ${prev}.`}`;$('dMsg').textContent='';$('done').showModal();
}
$('dClose').onclick=()=>$('done').close();
const F=['level','names','key','lh','rhythm','bars','kbsize'],C=['octave','accid','hint','labels','focus'];
$('setBtn').onclick=()=>{F.forEach(i=>$(i).value=S[i]);C.forEach(i=>$(i).checked=S[i]);weak();$('settings').showModal()};
$('close').onclick=()=>{F.forEach(i=>S[i]=$(i).value);C.forEach(i=>S[i]=$(i).checked);$('settings').close();apply()};
$('reset').onclick=()=>{stats={};store('ct-stats',stats);weak()};
function weak(){const w=Object.entries(stats).filter(([,s])=>s.n>=2).map(([k,s])=>{const[c,d,a]=k.split(':');return{t:(c==='treble'?'𝄞 ':'𝄢 ')+name(+d,+a),r:s.miss/s.n+(s.ms/s.n)/10000}}).sort((a,b)=>b.r-a.r).slice(0,8);
 $('weak').innerHTML=w.length?w.map(x=>`<span>${x.t}</span>`).join(''):'<span>Play a few rounds first</span>'}

// ---------- share my score (Instagram and the share bar live in share.js) ----------
$('dShare').onclick=async()=>{
 const url='https://anthonysko.com/projects/piano-reader/',text=lastScoreText+' '+url;
 if(typeof window.gtag==='function')window.gtag('event','share',{method:'score',content_type:'tool',item_id:url});
 if(navigator.share){try{await navigator.share({title:'Piano Sight-Reading Trainer',text:lastScoreText,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text);$('dMsg').textContent='Copied. Paste it into a post or a message.'}catch(e){$('dMsg').textContent=text}
};

// ---------- site header ----------
$('year').textContent=new Date().getFullYear();
$('nav-toggle').addEventListener('click',()=>{const open=$('nav-mobile').classList.toggle('is-open');$('nav-toggle').setAttribute('aria-expanded',String(open))});

apply();
}

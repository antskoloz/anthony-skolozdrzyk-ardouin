// Piano Sight-Reading Trainer (side project, specs/free-tools.md "Side project", ADR-012, ADR-014).
// Everything runs in the browser. Settings, per-note stats and best scores stay in this device's
// localStorage (ct-set, ct-stats, ct-best); microphone audio is analysed in memory and never stored or sent.
{
const $=i=>document.getElementById(i);
const LET='CDEFGAB',SEMI=[0,2,4,5,7,9,11],FR=['Do','Ré','Mi','Fa','Sol','La','Si'];
const TQ=48; // ticks per quarter note (divisible by 3 for triplets and by 4 for sixteenths)
// diatonic index d = octave*7 + letter ; E4=30 is the treble bottom line, G2=18 the bass bottom line
const REF={treble:30,bass:18};
const RNG={treble:{1:[30,38],2:[28,40],3:[26,42],4:[24,44]},bass:{1:[18,26],2:[16,28],3:[14,30],4:[12,32]}};
const SH=[3,0,4,1,5,2,6],FL=[6,2,5,1,4,0,3]; // order of sharps (F C G D A E B) and flats (B E A D G C F) as letter indexes
const sigAcc=(sig,l)=>sig>0&&SH.slice(0,sig).includes(l)?1:sig<0&&FL.slice(0,-sig).includes(l)?-1:0;
const KEYS={C:[0,0],G:[4,1],D:[1,2],A:[5,3],E:[2,4],F:[3,-1],Bb:[6,-2],Eb:[2,-3],Ab:[5,-4]}; // tonic letter, signature
const KNAME=k=>k.replace('b','♭')+' major';
// Random-phrase levels: keys, time signatures, rhythm patterns per bar (in quarter notes), left hand
const LV={
 1:{keys:['C'],ts:['4/4'],lh:'root',step:2,
  pat:{'4/4':[[1,1,1,1],[2,1,1],[1,1,2],[2,2],[1,1,1,1]]},
  end:{'4/4':[[4],[2,2]]},
  txt:'C major · 4/4 · quarter, half and whole notes · on the staff · left hand: roots'},
 2:{keys:['C','G','F'],ts:['4/4','3/4'],lh:'roots5',step:3,
  pat:{'4/4':[[1,1,1,1],[2,1,1],[1,1,2],[.5,.5,1,2],[1,.5,.5,1,1],[3,1],[2,2]],'3/4':[[1,1,1],[2,1],[1,.5,.5,1],[.5,.5,1,1]]},
  end:{'4/4':[[2,2],[4],[3,1]],'3/4':[[3],[2,1]]},
  txt:'C, G or F major · 4/4 or 3/4 · eighth notes · one ledger line · left hand: root and fifth'},
 3:{keys:['C','G','F','D','Bb'],ts:['4/4','3/4','2/4'],lh:'broken',step:4,
  pat:{'4/4':[[1.5,.5,1,1],[1,1,1.5,.5],[.5,.5,.5,.5,2],[1,.5,.5,.5,.5,1],[2,1.5,.5],[.5,.5,1,.5,.5,1]],'3/4':[[1.5,.5,1],[.5,.5,.5,.5,1],[1,.5,.5,1],[2,1]],'2/4':[[1,1],[.5,.5,1],[1.5,.5],[.5,.5,.5,.5]]},
  end:{'4/4':[[2,2],[4],[3,1]],'3/4':[[3],[2,1]],'2/4':[[2],[1,1]]},
  txt:'up to 2 sharps or flats · 2/4, 3/4 or 4/4 · dotted rhythms · two ledger lines · left hand: broken chords'},
 4:{keys:['C','G','F','D','Bb','A','Eb','E','Ab'],ts:['4/4','3/4','6/8'],lh:'mix',step:5,chrom:true,dyad:true,
  pat:{'4/4':[[.25,.25,.5,1.5,.5,1],[1,.25,.25,.25,.25,2],[.75,.25,1,.5,.5,1],[1.5,.5,.5,.5,1],[.5,.5,.25,.25,.25,.25,2],[1,1,.5,.25,.25,1]],'3/4':[[.75,.25,1,1],[.5,.25,.25,1,1],[1.5,.5,.5,.5],[.25,.25,.25,.25,1,1]],'6/8':[[1.5,1.5],[1,.5,1,.5],[.5,.5,.5,1.5],[1.5,.5,.5,.5],[.75,.25,.5,1.5]]},
  end:{'4/4':[[2,2],[4],[3,1]],'3/4':[[3],[2,1]],'6/8':[[3],[1.5,1.5]]},
  txt:'up to 4 sharps or flats · 6/8 too · sixteenths, chromatic notes, two-note chords · left hand: block and broken chords'}
};
const STRONG={'4/4':[0,2],'3/4':[0],'2/4':[0],'6/8':[0,1.5]};
const PROG=[[0,4,5,3],[0,3,4,0],[5,3,0,4],[0,5,3,4],[1,4,0,0],[0,3,0,4],[0,5,1,4],[3,4,0,0]];
const CAD=[[0,3,4,0],[3,4,0,0],[1,4,0,0],[5,3,4,0],[0,1,4,0],[3,0,4,0]];
const PIECES=window.CT_PIECES||[];
const GROUPS={1:'Beginner',2:'Intermediate',3:'Classical piano'};
const midiOf=(d,a=0)=>12*(Math.floor(d/7)+1)+SEMI[d%7]+a;
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch(e){return f}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const rnd=a=>a[Math.random()*a.length|0];

const S=Object.assign({view:'piece',mode:'both',level:'1',names:'en',octave:true,accid:false,hint:true,labels:true,focus:true,lh:'auto',kbsize:'full',piece:PIECES[0]?.id},load('ct-set',{}));
if(S.v!==2){S.v=2;S.lh='auto';if(S.view==='score'&&!load('ct-set',null))S.view='piece'} // settings saved before levels and pieces existed
let stats=load('ct-stats',{}),best=load('ct-best',{});
let sess={n:0,first:0,streak:0,ms:0};
let lastScoreText='',lock=false,ph=null,input='touch',timed=null,last='';
const held=new Map(); // MIDI keys now down -> the port that reported them

const name=(d,a=0)=>(S.names==='fr'?FR[d%7]:LET[d%7])+(a>1?'𝄪':a>0?'♯':a<-1?'𝄫':a<0?'♭':'')+(S.octave&&S.names==='en'?Math.floor(d/7):'');
const nkey=t=>t.clef+':'+t.d+':'+t.a;
const hands=()=>S.mode==='both'||S.mode==='grand'?['treble','bass']:[S.mode];
// staves drawn: one per hand practised, plus the other staff when a hand's notes cross over to it
const staves=()=>ph?.staves||hands();
const grand=()=>staves().length>1;
const curPiece=()=>PIECES.find(p=>p.id===S.piece)||PIECES[0];

// ---------- single notes ----------
function pool(clef){const [lo,hi]=RNG[clef][S.level],p=[];for(let d=lo;d<=hi;d++){p.push({clef,d,a:0});if(S.accid){const l=d%7;if(l!==2&&l!==6)p.push({clef,d,a:1});if(l!==0&&l!==3)p.push({clef,d,a:-1})}}return p}
function weight(t){if(!S.focus)return 1;const s=stats[nkey(t)];if(!s)return 2;return 1+4*(s.miss/s.n)+Math.min(3,(s.ms/s.n)/1500)}
function pick(clef){const p=pool(clef).filter(t=>nkey(t)!==last);let r=Math.random()*p.reduce((a,t)=>a+weight(t),0);for(const t of p){r-=weight(t);if(r<=0)return t}return p[p.length-1]}
function singleScore(){
 const m=S.mode,ts=m==='both'?[pick('treble'),pick('bass')]:[pick(m==='grand'?rnd(['treble','bass']):m)];
 last=nkey(ts[0]);
 return {kind:'single',sig:0,ts:null,BL:TQ*4,nb:1,notes:ts.map(t=>({...t,tk:0,dur:TQ,bar:0})),rests:[]};
}

// ---------- left hand from chords (random phrases and pieces) ----------
const norm=x=>((x%12)+18)%12-6;
function chordOf(sym){ // "Am", "F#", "Bb", "Edim", "G7" -> root letter + accidentals of root, third, fifth
 const m=/^([A-G])([#b]?)(m|dim)?7?$/.exec(sym);if(!m)return null;
 const L=LET.indexOf(m[1]),ra=m[2]==='#'?1:m[2]==='b'?-1:0,pc=SEMI[L]+ra,i3=m[3]?3:4,i5=m[3]==='dim'?6:7;
 return {L,acc:[ra,norm(pc+i3-SEMI[(L+2)%7]),norm(pc+i5-SEMI[(L+4)%7])]};
}
const DUR=[192,144,96,72,48,36,24,12];
function restsFor(clef,tk,len,bar,out){for(const d of DUR)while(len>=d){out.push({clef,tk,dur:d,bar});tk+=d;len-=d}}
// left hand alone: the chord notes [root, third, fifth] placed in the lower or upper half of the staff (st.half), split at
// the middle line. A note that has no place in that half is replaced by another note of the chord.
const MID=22; // D3, middle line of the bass staff
function halfStaff(ch,st,style){
 const up=st.half==='high',inHalf=d=>up?d>MID:d<MID,near=(l,f)=>l.reduce((a,b)=>f(b)<f(a)?b:a),all=[];
 for(let d=st.lo;d<=st.hi;d++){const i=[0,2,4].indexOf(((d-ch.L)%7+7)%7);if(i>=0)all.push({d,a:ch.acc[i],i})}
 if(style==='block'||style==='broken'){ // three neighbouring chord notes, as many as possible in this half
  const v=[];for(let i=0;i+2<all.length;i++)v.push(all.slice(i,i+3));
  const aim=up?(MID+st.hi)/2:(MID+st.lo)/2;
  return near(v,t=>-10*t.filter(n=>inHalf(n.d)).length+Math.abs(t[1].d-aim));
 }
 const half=all.filter(n=>inHalf(n.d)),root=near(half,n=>(n.i===0?0:20)+Math.abs(n.d-MID)),rest=half.filter(n=>n!==root);
 const fifth=rest.length?near(rest,n=>(n.i===2?0:20)+Math.abs(n.d-MID)):root;
 return [root,fifth,fifth];
}
function lhSpan(ch,tk,len,style,comp,st,out,bar){
 if(!ch){restsFor('bass',tk,len,bar,out.rests);return}
 if(style==='mix')style=bar%2?'broken':'block';
 let r=null;for(let d=st.lo;d<=st.lo+6;d++)if(d%7===ch.L)r=d;
 if(st.pr!==null&&r-st.pr>3&&r-7>=st.lo-2)r-=7;st.pr=r;
 const [R,T,F]=st.half?halfStaff(ch,st,style):[{d:r,a:ch.acc[0]},{d:r+2,a:ch.acc[1]},{d:r+4,a:ch.acc[2]}];
 const add=(ns,o,dur)=>ns.forEach(n=>out.notes.push({clef:'bass',d:n.d,a:n.a,tk:tk+o,dur,bar}));
 const q=TQ;
 if(style==='root')add([R],0,len);
 else if(style==='block')add([R,T,F],0,len);
 else if(style==='roots5'){
  const sp=comp&&len===3*q?[1.5*q,1.5*q]:len===4*q?[2*q,2*q]:len===3*q?[2*q,q]:len===2*q?[q,q]:[len];
  add([R],0,sp[0]);if(sp[1])add([F],sp[0],sp[1]);
 }else{ // broken: root, fifth, third, fifth...
  const u=comp||len<2*q?q/2:q,seq=[R,F,T,F];for(let i=0,o=0;o<len;i++,o+=u)add([seq[i%4]],o,Math.min(u,len-o));
 }
}

// ---------- random phrases (levels 1-4, 8 bars) ----------
function phraseScore(){
 const L=LV[S.level],key=rnd(L.keys),[t,sig]=KEYS[key],tsk=rnd(L.ts),[tn,td]=tsk.split('/').map(Number),comp=td===8;
 const BLq=tn*4/td,BL=BLq*TQ,nb=8,prog=[...rnd(PROG),...rnd(CAD)],sc={kind:'phrase',key,sig,ts:[tn,td],BL,nb,notes:[],rests:[]};
 const acc=d=>sigAcc(sig,d%7);
 const isCT=(d,deg)=>[0,2,4].includes(((d-t-deg)%7+7)%7);
 const H=S.mode==='grand'?'both':S.mode;
 const [lo,hi]=RNG.treble[S.level];
 if(H!=='bass'){ // right-hand melody
  const near=(deg,to)=>{let b=null;for(let d=lo;d<=hi;d++)if(isCT(d,deg)&&(b===null||Math.abs(d-to)<Math.abs(b-to)))b=d;return b};
  let prev=near(prog[0],Math.round((lo+hi)/2));const mel=[];
  prog.forEach((deg,bar)=>{
   const end=bar===nb-1,pat=rnd((end?L.end:L.pat)[tsk]);let q=0;
   pat.forEach((dq,i)=>{
    const strong=STRONG[tsk].includes(q)||(dq>=2&&Number.isInteger(q)),fin=end&&i===pat.length-1,lim=dq<1?Math.min(2,L.step):L.step;
    let c=[];for(let d=Math.max(lo,prev-lim);d<=Math.min(hi,prev+lim);d++){if((strong||fin)&&!isCT(d,deg))continue;c.push(d)}
    if(fin){const ton=c.filter(d=>((d-t)%7+7)%7===0);if(ton.length)c=ton}
    let d;
    if(!c.length)d=near(deg,prev);
    else{const w=c.map(x=>(1/(1+Math.abs(x-prev)))*(x===prev?.4:1));let r=Math.random()*w.reduce((a,b)=>a+b,0);d=c.find((x,j)=>(r-=w[j])<=0)??c[0]}
    const tk=bar*BL+q*TQ,dur=dq*TQ,n={clef:'treble',d,a:acc(d),tk,dur,bar,weak:!strong&&!fin};
    sc.notes.push(n);mel.push(n);
    if(L.dyad&&strong&&dq>=1&&d-2>=lo&&isCT(d-2,deg)&&Math.random()<.3)sc.notes.push({clef:'treble',d:d-2,a:acc(d-2),tk,dur,bar});
    prev=d;q+=dq;
   });
  });
  if(L.chrom)for(let i=1;i<mel.length-1;i++){ // chromatic approach notes on weak beats
   const n=mel[i],nx=mel[i+1];if(!n.weak||Math.random()>.4)continue;
   const step=nx.d-n.d,gap=midiOf(nx.d,nx.a)-midiOf(n.d,n.a);
   if(step===1&&gap===2&&n.a<1)n.a++;else if(step===-1&&gap===-2&&n.a>-1)n.a--;
  }
 }
 if(H!=='treble'){ // left hand
  const st={lo:Math.max(14,RNG.bass[S.level][0]),hi:Math.min(30,RNG.bass[S.level][1]),pr:null},style=S.lh==='auto'?L.lh:S.lh,first=Math.random()<.5;
  prog.forEach((deg,bar)=>{if(H==='bass')st.half=(bar%4<2)===first?'low':'high';const Lr=(t+deg)%7;lhSpan({L:Lr,acc:[0,2,4].map(k=>sigAcc(sig,(Lr+k)%7))},bar*BL,BL,style,comp,st,sc,bar)});
 }
 return sc;
}

// ---------- real pieces ----------
const TOK=/^([rx]|(?:[A-G](?:##|#|b)?\d\+?)+)([whqest])(\.?)(~?)$/,GRACE=/^\(([A-G])(##|#|b)?(\d)\)$/,ACC={'##':2,'#':1,b:-1},DT={w:192,h:96,q:48,e:24,s:12,t:16};
// hand: 'treble' = right, 'bass' = left; v: 0 = the hand's first voice, 1 = its second voice
function parseVoice(str,hand,BL,sc,id,v=0){
 let prev=[];
 str.split('|').forEach((bs,bar)=>{
  let tk=0,clef=hand,staff=hand;
  bs.trim().split(/\s+/).filter(Boolean).forEach(tok=>{
   if(tok==='<'||tok==='>'){clef=staff=tok==='<'?'bass':'treble';return}
   if(tok==='^'){clef='treble';staff='bass';sc.up[bar]=true;return}
   const g=GRACE.exec(tok);if(g){sc.notes.push({clef,staff,hand,v,d:+g[3]*7+LET.indexOf(g[1]),a:ACC[g[2]]||0,tk:bar*BL+tk,dur:24,bar,grace:true});return}
   const m=TOK.exec(tok);if(!m){console.warn('piece',id,'bad token',tok);return}
   const dur=DT[m[2]]*(m[3]?1.5:1),at=bar*BL+tk;
   if(m[1]==='x'){tk+=dur;return}
   if(m[1]==='r')sc.rests.push({clef,staff,hand,v,tk:at,dur,bar});
   else{
    const now=[...m[1].matchAll(/([A-G])(##|#|b)?(\d)/g)].map(p=>({clef,staff,hand,v,d:+p[3]*7+LET.indexOf(p[1]),a:ACC[p[2]]||0,tk:at,dur,bar,tri:m[2]==='t'}));
    if(m[4])now.forEach(n=>{const f=prev.find(o=>o.d===n.d&&o.a===n.a&&o.tk+o.dur===n.tk);if(f){n.from=f;f.next=n}else console.warn('piece',id,'bar',bar+1,'tie without a note before it',tok)});
    sc.notes.push(...now);prev=now;
   }
   tk+=dur;
  });
  if(tk!==BL)console.warn('piece',id,clef,'voice',v+1,'bar',bar+1,'has',tk/TQ,'beats, expected',BL/TQ);
 });
 return str.split('|').length;
}
function pieceScore(){
 const P=curPiece(),[tn,td]=P.ts,BL=tn*4/td*TQ,comp=td===8&&tn%3===0,sc={kind:'piece',piece:P,sig:P.sig,ts:P.ts,BL,notes:[],rests:[],up:[]}; // up: bars where the lower staff has a treble clef

 sc.nb=parseVoice(P.rh,'treble',BL,sc,P.id);
 if(P.rh2)parseVoice(P.rh2,'treble',BL,sc,P.id,1);
 if(P.lh2)parseVoice(P.lh2,'bass',BL,sc,P.id,1);
 if(P.lh)parseVoice(P.lh,'bass',BL,sc,P.id);
 else{
  const st={lo:17,pr:null},style=S.lh==='auto'?(tn===3&&!comp?'roots5':'roots5'):S.lh;
  P.ch.split('|').forEach((bs,bar)=>{
   const toks=bs.trim().split(/\s+/),fixed=toks.reduce((a,x)=>a+(x.includes(':')?+x.split(':')[1]*TQ:0),0),free=toks.filter(x=>!x.includes(':')).length;
   let tk=bar*BL;
   toks.forEach(x=>{const [sym,len]=x.split(':'),l=len?+len*TQ:(BL-fixed)/free;lhSpan(sym==='_'?null:chordOf(sym),tk,l,style,comp,st,sc,bar);tk+=l});
  });
 }
 return sc;
}

// ---------- building a score: accidentals, events, lines ----------
function newPhrase(){
 const sc=S.view==='single'?singleScore():S.view==='score'?phraseScore():pieceScore();
 const hs=hands();
 const mine=n=>hs.includes(n.hand||n.clef);
 sc.notes=sc.notes.filter(mine);sc.rests=sc.rests.filter(mine);
 sc.staves=['treble','bass'].filter(c=>hs.includes(c)||sc.notes.some(n=>staffOf(n)===c));
 sc.wide=!!sc.piece?.rh2; // two voices need more room between the staves
 const when=n=>n.grace?n.tk-.5:n.tk; // a grace note is played just before its beat
 sc.notes.sort((a,b)=>when(a)-when(b)||a.d-b.d);
 // two voices on one staff in a bar: the upper one gets its stems up, the others down
 const rank=n=>(n.hand==='bass'?2:0)+(n.v||0),top={},low={};
 sc.notes.forEach(n=>{const k=staffOf(n)+n.bar,r=rank(n);top[k]=Math.min(top[k]??9,r);low[k]=Math.max(low[k]??-1,r)});
 sc.notes.concat(sc.rests).forEach(n=>{const k=staffOf(n)+n.bar,r=rank(n);if(n.hand&&k in top&&(top[k]!==low[k]||r!==top[k]))n.stem=r<=top[k]?'up':'down'});
 // accidentals: shown when a note differs from the key signature or from an earlier note on the same line in the bar
 const state={};
 sc.notes.forEach(n=>{n.midi=midiOf(n.d,n.a);n.done=false;if(n.from)return;const k=staffOf(n)+n.bar+':'+n.d,cur=k in state?state[k]:sigAcc(sc.sig,n.d%7);n.show=sc.kind==='single'?!!n.a:n.a!==cur;state[k]=n.a});
 sc.notes.forEach(n=>n.tri3=n.tri&&n.tk%TQ===TQ/3);
 const struck=sc.notes.filter(n=>!n.from); // tied notes are drawn but not played again
 const tks=[...new Set(struck.map(when))].sort((a,b)=>a-b);
 sc.events=tks.map(tk=>({tk,notes:struck.filter(n=>when(n)===tk),tried:false}));
 ph=Object.assign(sc,{ce:0,t0:performance.now(),start:performance.now(),first:0,line:0});
 lock=false;
 $('phraseBtns').hidden=sc.kind==='single';
 $('again').textContent=sc.kind==='piece'?'Start again':'Repeat this phrase';
 $('newP').textContent=sc.kind==='piece'?'Next piece':'New phrase';
 info();drawKb();layout();draw();
}
function info(){
 const e=$('pieceInfo');
 if(ph.kind==='piece'){const P=ph.piece;e.innerHTML=`<b>${P.t}</b> · ${P.by}${P.note?' · '+P.note:''}${P.lh?'':' · left hand simplified'}`}
 else if(ph.kind==='phrase')e.innerHTML=`<b>Level ${S.level}</b> · ${S.mode==='bass'?LV[S.level].txt.replace(/left hand: .*/,'left hand: chord notes, half low, half high'):LV[S.level].txt} · <b>this phrase:</b> ${KNAME(ph.key)}, ${ph.ts.join('/')}`;
 else e.innerHTML=`<b>Level ${S.level}</b> · ${['','notes on the staff','one ledger line','two ledger lines','three ledger lines'][S.level]}`;
}

// ---------- layout ----------
const SP=14,X0=14;
const staffOf=n=>n.staff||n.clef; // staff a note is written on; n.clef is the clef that names it
const clefAt=(c,b)=>c==='bass'&&ph.up?.[b]?'treble':c;
const staffY=c=>c==='treble'||!grand()?126:ph.wide?308:266;
const hdrW=first=>52+Math.abs(ph.sig)*11+8+(first&&ph.ts?30:0);
// the lower staff changes clef after this bar: a small clef is drawn at the end of the bar
const clefTurn=b=>b+1<ph.nb&&staves().includes('bass')&&clefAt('bass',b)!==clefAt('bass',b+1);
function buildLines(){
 ph.barW=[];ph.barOn=[];ph.lineOf=[];
 if(ph.kind==='single'){ph.lines=[{b0:0,b1:0}];ph.vis=1;ph.lineOf[0]=0;return}
 const BL=ph.BL,items=ph.notes.concat(ph.rests);
 for(let b=0;b<ph.nb;b++){
  const ons=[...new Set(items.filter(n=>n.bar===b).map(n=>n.tk-b*BL))].sort((a,c)=>a-c);if(!ons.length)ons.push(0);
  const acc=new Set(ph.notes.filter(n=>n.bar===b&&n.show).map(n=>n.tk-b*BL)),xs=new Map();let w=14;
  const gr=new Set(ph.notes.filter(n=>n.bar===b&&n.grace).map(n=>n.tk-b*BL));
  ons.forEach((o,i)=>{if(acc.has(o))w+=14;if(gr.has(o))w+=20;xs.set(o,w+10);const gap=(i+1<ons.length?ons[i+1]:BL)-o;w+=22+24*Math.sqrt(gap/TQ)});
  ph.barW[b]=w+6+(clefTurn(b)?30:0);ph.barOn[b]=xs;
 }
 fitLines();
}
// Show as much music as possible: try many line widths and numbers of lines, and keep the one that shows 8 bars at the
// largest size. More than 8 bars only while the notes stay large; fewer only when 8 would be too small to read.
const GOAL=8,WIDE_GOAL=4, // two-voice pieces are dense: fewer bars, larger notes
 MIN_SCALE=.42,BIG_SCALE=.75;
function split(budget){
 const lines=[];let cur=null;
 for(let b=0;b<ph.nb;b++){
  if(!cur||cur.w+ph.barW[b]>budget){cur={b0:b,w:2*X0+hdrW(!lines.length)};lines.push(cur)}
  cur.w+=ph.barW[b];cur.b1=b;
 }
 return lines;
}
function fitLines(){
 const r=$('staff').getBoundingClientRect(),w=r.width||800,h=r.height||300,{y0,y1}=extent(),goal=Math.min(ph.wide?WIDE_GOAL:GOAL,ph.nb),opts=[];
 for(let B=360;B<=3600;B+=40){
  const lines=split(B),W=Math.max(...lines.map(l=>l.w)),n=lines.length;
  for(let k=1;k<=n;k++){
   let bars=ph.nb;for(let i=0;i+k<=n;i++)if(k<n&&i+k<n)bars=Math.min(bars,lines[i+k-1].b1-lines[i].b0+1);
   opts.push({lines,W,k,bars,s:Math.min(w/W,h/(k*(y1-y0)),1.3)});
  }
  if(n===1)break;
 }
 const best=(l,f)=>l.reduce((a,o)=>f(o)>f(a)?o:a),floor=Math.min(MIN_SCALE,Math.max(...opts.map(o=>o.s))*.95);
 const ok=opts.filter(o=>o.s>=floor),most=Math.max(...ok.map(o=>Math.min(o.bars,goal))),big=ok.filter(o=>o.bars>=most&&o.s>=BIG_SCALE);
 const o=big.length?best(big,o=>o.bars*10+o.s):best(ok.filter(o=>o.bars>=most),o=>o.s);
 ph.lines=o.lines;ph.W=o.W;ph.vis=o.k;ph.size=[Math.round(r.width),Math.round(r.height)];
 ph.lines.forEach((l,i)=>{for(let b=l.b0;b<=l.b1;b++)ph.lineOf[b]=i});
}
// (re)build the lines for the space available, staying on the current note
function layout(){
 buildLines();ph.events.forEach(e=>e.line=ph.lineOf[e.notes[0].bar]);
 ph.line=ph.events[Math.min(ph.ce,ph.events.length-1)].line;ph.top=0;
}
// first line shown: moves on when the last line shown is reached, so with several lines the next one is in view
function topLine(){
 const n=ph.lines.length;
 if(ph.line<ph.top||ph.line>=ph.top+ph.vis-1)ph.top=ph.line;
 return ph.top=Math.max(0,Math.min(ph.top,n-ph.vis));
}
function extent(){
 const g=grand(),single=ph.kind==='single',top=staffY(g?'treble':staves()[0])-4*SP,bot=staffY(g?'bass':staves()[0]),ys=ph.notes.map(yOf);
 return {top,bot,y0:single?(g?0:50):Math.min(top-34,...ys.map(y=>y-SP*4.2)),y1:single?(g?340:210):Math.max(bot+34,...ys.map(y=>y+SP*4.2))};
}
function lineGeo(li){
 if(ph.kind==='single')return {W:420,x:()=>240,bars:[]};
 const Ln=ph.lines[li],hdr=hdrW(li===0);
 let sum=0;for(let b=Ln.b0;b<=Ln.b1;b++)sum+=ph.barW[b];
 const room=ph.W-2*X0-hdr,f=room/sum<1.7?room/sum:1;
 const bars=[];let x=X0+hdr;
 for(let b=Ln.b0;b<=Ln.b1;b++){bars.push({b,x0:x,x1:x+ph.barW[b]*f,f});x+=ph.barW[b]*f}
 return {W:ph.W,bars,end:x,x:tk=>{const b=Math.floor(tk/ph.BL),g=bars.find(z=>z.b===b);return g?g.x0+(ph.barOn[b].get(tk-b*ph.BL)??0)*g.f:-99}};
}

// ---------- drawing ----------
function draw(ghost){
 const svg=$('staff'),t=topLine(),{y0,y1}=extent(),H=y1-y0;let h='',W=0;
 for(let i=0;i<ph.vis;i++){h+=`<g transform="translate(0 ${i*H})">${drawLine(t+i,ghost)}</g>`;W=lineGeo(t+i).W}
 svg.setAttribute('viewBox',`0 ${y0} ${W} ${H*ph.vis}`);
 svg.innerHTML=h;fit();lineNav();
}
function drawLine(li,ghost){
 const g=grand(),geo=lineGeo(li),{W,x,bars,end}=geo,single=ph.kind==='single',{top,bot,y0,y1}=extent(),xe=single?W-X0:end;
 let h='';
 const ev=ph.events[ph.ce];
 if(!single&&ev&&ev.line===li){const cx=ev.notes[0].grace?x(ev.notes[0].tk)-GRX:x(ev.tk);h+=`<rect class="cur${ev.tried?' bad':''}" x="${cx-15}" y="${y0+4}" width="30" height="${y1-y0-8}" rx="8"/>`}
 for(const c of staves()){
  const b=staffY(c);
  for(let i=0;i<5;i++)h+=`<line class="l" x1="${X0}" x2="${xe}" y1="${b-i*SP}" y2="${b-i*SP}"/>`;
  const c0=single?c:clefAt(c,bars[0].b);
  h+=c0==='treble'?`<text class="clef" data-top="${b-5.6*SP}" data-h="${7.4*SP}" x="${X0+6}" y="${b}" font-size="${SP*4}">𝄞</text>`:`<text class="clef" data-top="${b-4.1*SP}" data-h="${3.7*SP}" x="${X0+6}" y="${b}" font-size="${SP*4}">𝄢</text>`;
  if(single)continue;
  let tx=X0+54;
  const ks=ph.sig>0?[38,35,39,36,33,37,34]:[34,37,33,36,32,35,31];
  for(let i=0;i<Math.abs(ph.sig);i++){h+=accG(tx+4,yOf({clef:c0,staff:c,d:ks[i]-(c0==='bass'?14:0)}),Math.sign(ph.sig));tx+=11}
  if(li===0&&ph.ts){tx+=8;h+=`<text class="ts" x="${tx+4}" y="${b-3*SP}" dominant-baseline="central" text-anchor="middle">${ph.ts[0]}</text><text class="ts" x="${tx+4}" y="${b-SP}" dominant-baseline="central" text-anchor="middle">${ph.ts[1]}</text>`}
  if(c==='bass')bars.forEach(z=>{if(!clefTurn(z.b))return;const u=.72; // small clef before the bar line
   h+=clefAt(c,z.b+1)==='treble'?`<text class="clef" data-top="${b-SP-4.6*SP*u}" data-h="${7.4*SP*u}" x="${z.x1-29}" y="${b}" font-size="${SP*3}">𝄞</text>`:`<text class="clef" data-top="${b-4.1*SP}" data-h="${3.7*SP*u}" x="${z.x1-30}" y="${b}" font-size="${SP*3}">𝄢</text>`});
  bars.forEach(z=>{h+=`<line class="l" x1="${z.x1}" x2="${z.x1}" y1="${b-4*SP}" y2="${b}"/>`;if(z.b===ph.nb-1)h+=`<rect x="${z.x1-5}" y="${b-4*SP}" width="4" height="${4*SP}" style="fill:var(--ink)"/>`});
 }
 if(g){h+=`<line class="l" x1="${X0}" x2="${X0}" y1="${top}" y2="${bot}"/>`;if(single)h+=`<line class="l" x1="${W-X0}" x2="${W-X0}" y1="${top}" y2="${bot}"/>`;else bars.forEach(z=>h+=`<line class="l" x1="${z.x1}" x2="${z.x1}" y1="${top}" y2="${bot}"/>`)}
 const inLine=n=>single||ph.lineOf[n.bar]===li;
 const groups={};ph.notes.filter(n=>inLine(n)&&!n.grace).forEach(n=>{(groups[staffOf(n)+':'+n.tk+':'+(n.stem||'')+(n.hand||'')+(n.v||0)]??=[]).push(n)});
 // voices meeting on the same or neighbouring lines: move the lower voice aside
 Object.values(groups).forEach(gr=>{const n=gr[0];gr.dx=n.stem==='down'&&ph.notes.some(m=>staffOf(m)===staffOf(n)&&m.tk===n.tk&&!m.grace&&m.stem==='up'&&gr.some(o=>Math.abs(o.d-m.d)===1||(o.d===m.d&&(o.dur>=96)!==(m.dur>=96))))?17:0});
 ph.notes.forEach(n=>{if(!n.from||(!inLine(n)&&!inLine(n.from)))return; // ties, cut at the end of a line
  const a=inLine(n.from)?x(n.from.tk)+11:bars[0].x0-4,b=inLine(n)?x(n.tk)-11:end+4,y=yOf(n),up=n.d-REF[n.clef]>=4&&n.stem!=='down'||n.stem==='up',k=up?-1:1;
  h+=`<path class="tie" d="M${a} ${y+k*8}Q${(a+b)/2} ${y+k*20} ${b} ${y+k*8}"/>`});
 Object.values(groups).forEach(gr=>h+=chord(gr,x(gr[0].tk)+gr.dx,'',gr.dx));
 ph.notes.filter(n=>n.grace&&inLine(n)).forEach(n=>{const gx=x(n.tk)-GRX,y=yOf(n); // small note with a slash through its stem
  h+=`<g transform="translate(${gx} ${y}) scale(.62) translate(${-gx} ${-y})">${chord([{...n,stem:'up'}],gx)}<line class="l st" x1="${gx-1}" x2="${gx+20}" y1="${y-24}" y2="${y-42}"/></g>`});
 ph.rests.filter(inLine).forEach(r=>h+=restG(r,r.dur>=ph.BL?(geo.bars.find(z=>z.b===r.bar).x0+geo.bars.find(z=>z.b===r.bar).x1)/2:x(r.tk)));
 if(ghost)h+=chord([ghost],x(0)+36,'ghost');
 return h;
}
const GRX=26; // distance of a grace note before its beat
const yOf=n=>staffY(staffOf(n))-(n.d-REF[n.clef])*SP/2;
function chord(ns,x,cls,dx=0){
 const c=ns[0].clef,b=staffY(staffOf(ns[0])),ref=REF[c],yd=d=>yOf({...ns[0],d}),offs=ns.map(n=>n.d-ref),dur=ns[0].dur,tri=ns[0].tri,tri3=ns.some(n=>n.tri3);
 const dotted=[36,72,144,288].includes(dur),base=dotted?dur/1.5:dur,flags=tri||base===24?1:base===12?2:0;
 const all=ns.every(n=>n.done);let h=`<g class="${cls||(all?'ok':'')}">`;
 const mn=Math.min(...offs),mx=Math.max(...offs);
 for(let o=-2;o>=mn;o-=2)h+=`<line class="l" x1="${x-15}" x2="${x+15}" y1="${b-o*SP/2}" y2="${b-o*SP/2}"/>`;
 for(let o=10;o<=mx;o+=2)h+=`<line class="l" x1="${x-15}" x2="${x+15}" y1="${b-o*SP/2}" y2="${b-o*SP/2}"/>`;
 ns.forEach((n,i)=>{const y=yOf(n),o=n.d-ref,sec=ns.some(m=>m.d===n.d-1)&&i%2?17:0;
  if(n.show)h+=accG(x-24-dx,y,n.a);
  h+=`<g class="${n.done&&!all?'ok':''}"><ellipse class="${base>=96?'hollow':'nh'}" cx="${x+sec}" cy="${y}" rx="8.5" ry="6.3" transform="rotate(-20 ${x+sec} ${y})"/>${dotted?`<circle class="nh" cx="${x+sec+14}" cy="${o%2===0?y-SP/2:y}" r="2.4"/>`:''}</g>`});
 if(base<192){const down=ns[0].stem?ns[0].stem==='down':(mn+mx)/2>=4,yl=yd(ref+mn),yh=yd(ref+mx);
  if(down){const sx=x-7.8,ye=yl+SP*3.5;h+=`<line class="l st" x1="${sx}" x2="${sx}" y1="${yh+2}" y2="${ye}"/>`;for(let f=0;f<flags;f++)h+=`<path class="fl" d="M${sx} ${ye-f*8}c2 -8 12 -10 9 -22"/>`;if(tri3)h+=`<text class="tri" x="${x}" y="${ye+16}" text-anchor="middle">3</text>`}
  else{const sx=x+7.8,ye=yh-SP*3.5;h+=`<line class="l st" x1="${sx}" x2="${sx}" y1="${yl-2}" y2="${ye}"/>`;for(let f=0;f<flags;f++)h+=`<path class="fl" d="M${sx} ${ye+f*8}c2 8 12 10 9 22"/>`;if(tri3)h+=`<text class="tri" x="${x}" y="${ye-6}" text-anchor="middle">3</text>`}
 }
 return h+'</g>';
}
function restG(r,x){
 const b=staffY(staffOf(r))-(r.stem==='up'||(staffOf(r)==='bass'&&r.hand==='treble')?SP*1.3:r.stem==='down'?-SP*(r.v&&r.hand==='bass'?3:1):0),u=SP,dotted=r.dur<ph.BL&&[36,72,144].includes(r.dur),base=r.dur>=ph.BL?192:dotted?r.dur/1.5:r.dur;
 let h='<g class="rest">';
 if(base>=192)h+=`<rect x="${x-8}" y="${b-3*u}" width="16" height="${u*.55}"/>`;
 else if(base===96)h+=`<rect x="${x-8}" y="${b-2*u-u*.55}" width="16" height="${u*.55}"/>`;
 else if(base===48)h+=`<path class="rq" d="M${x-3} ${b-3.3*u}l7 ${u*.85}l-6 ${u*.75}l7 ${u*.75}c-7 -2 -9 3 -3 ${u*.8}"/>`;
 else{const n=base===12?2:1;for(let i=0;i<n;i++){const y=b-2.6*u+i*u;h+=`<circle cx="${x-3-i*2}" cy="${y}" r="2.8"/><path class="rq" d="M${x-3-i*2} ${y+1}q5 1 8 -3"/>`}h+=`<line class="rl" x1="${x+5}" x2="${x-1-(n-1)*4}" y1="${b-2.9*u}" y2="${b-2.9*u+u*(1.4+n*.9)}"/>`}
 if(dotted)h+=`<circle cx="${x+12}" cy="${b-2.5*u}" r="2.4"/>`;
 return h+'</g>';
}
function accG(x,y,a){const u=SP;
 if(a>1)return `<g class="ac"><line class="th" x1="${x-5}" x2="${x+5}" y1="${y-5}" y2="${y+5}"/><line class="th" x1="${x-5}" x2="${x+5}" y1="${y+5}" y2="${y-5}"/></g>`;
 if(a>0)return `<g class="ac"><line x1="${x-3}" x2="${x-3}" y1="${y-1.3*u}" y2="${y+1.5*u}"/><line x1="${x+3}" x2="${x+3}" y1="${y-1.5*u}" y2="${y+1.3*u}"/><line class="th" x1="${x-7}" x2="${x+7}" y1="${y-.3*u}" y2="${y-.6*u}"/><line class="th" x1="${x-7}" x2="${x+7}" y1="${y+.6*u}" y2="${y+.3*u}"/></g>`;
 if(a<0)return `<g class="ac"><line x1="${x-4}" x2="${x-4}" y1="${y-1.9*u}" y2="${y+.55*u}"/><path d="M${x-4} ${y+.55*u}C${x+9} ${y-.2*u} ${x+7} ${y-.95*u} ${x-4} ${y-.25*u}"/></g>`;
 return `<g class="ac"><line x1="${x-4}" x2="${x-4}" y1="${y-1.5*u}" y2="${y+.45*u}"/><line x1="${x+4}" x2="${x+4}" y1="${y-.45*u}" y2="${y+1.5*u}"/><line class="th" x1="${x-4}" x2="${x+4}" y1="${y-.2*u}" y2="${y-.45*u}"/><line class="th" x1="${x-4}" x2="${x+4}" y1="${y+.45*u}" y2="${y+.2*u}"/></g>`;
}
function fit(){document.querySelectorAll('#staff text[data-top]').forEach(t=>{const b=t.getBBox();if(!b.height)return;t.setAttribute('font-size',parseFloat(t.getAttribute('font-size'))*(+t.dataset.h/b.height));const b2=t.getBBox();t.setAttribute('y',+t.getAttribute('y')+(+t.dataset.top-b2.y))})}
document.fonts?.ready.then(()=>ph&&draw());
function lineNav(){
 const n=ph.lines.length,a=ph.lines[ph.top],z=ph.lines[ph.top+ph.vis-1];
 $('lineNav').hidden=n<2;
 $('lineTxt').textContent=`Bars ${a.b0+1}–${z.b1+1} of ${ph.nb}`;
 $('prevL').disabled=ph.line===0;$('nextL').disabled=ph.line===n-1;
}
function goLine(i){
 if(!ph||i<0||i>=ph.lines.length)return;
 ph.line=i;ph.ce=ph.events.findIndex(e=>e.line===i);
 ph.events.forEach((e,j)=>{if(j>=ph.ce){e.tried=false;e.notes.forEach(n=>setDone(n,false))}});
 ph.t0=performance.now();lock=false;msg('');draw();
 if(ph.events[ph.ce])follow(ph.events[ph.ce].notes.map(n=>n.midi),true);
}
// rotating the device, resizing the window or closing the phone menu changes the room for the music
let rz;new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!ph||ph.kind==='single')return;const r=$('staff').getBoundingClientRect();if(Math.round(r.width)===ph.size[0]&&Math.round(r.height)===ph.size[1])return;const all=ph.ce>=ph.events.length;layout();draw();if(!all)follow(ph.events[ph.ce].notes.map(n=>n.midi))},150)}).observe($('staff'));

// ---------- keyboard ----------
function drawKb(){
 const ds=[];if(ph.kind!=='piece')hands().forEach(c=>ds.push(...RNG[c][S.level]));ph.notes.forEach(n=>ds.push(n.d));
 const alo=Math.min(...ds),ahi=Math.max(...ds),full=S.kbsize==='full';
 const lo=full?5:Math.floor(alo/7)*7,hi=full?56:Math.ceil((ahi+1)/7)*7-1,whites=[]; // 5 = A0, 56 = C8
 for(let d=lo;d<=hi;d++)whites.push(d);
 const kb=$('kb'),out=d=>full&&(d<alo-1||d>ahi+1)?' out':'';kb.style.minWidth=whites.length*(full?22:24)+'px';
 let h=whites.map(d=>`<div class="w${d%7===0?' c':''}${out(d)}" data-m="${midiOf(d)}">${S.labels||d%7===0?name(d).replace(/\d/,'')+(d%7===0?Math.floor(d/7):''):''}</div>`).join('');
 whites.forEach((d,i)=>{const l=d%7;if(l!==2&&l!==6&&d<hi){const w=100/whites.length;h+=`<div class="b${out(d)}" data-m="${midiOf(d)+1}" style="left:${(i+1)*w-w*.3}%;width:${w*.6}%"></div>`}});
 kb.innerHTML=h;
 requestAnimationFrame(()=>follow(ph.events[0]?ph.events[0].notes.map(n=>n.midi):[midiOf(alo),midiOf(ahi)],true));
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
const setDone=(n,v)=>{for(;n;n=n.next)n.done=v}; // a tied note follows the note it is held from
const match=(n,m)=>input==='mic'||!S.octave?((n.midi-m)%12+12)%12===0:n.midi===m;
function play(m){
 if(!ph||lock||ph.ce>=ph.events.length)return;
 const ev=ph.events[ph.ce],open=ev.notes.filter(n=>!n.done),hit=open.find(n=>match(n,m));
 if(hit){
  const same=open.filter(n=>n.midi===hit.midi); // one key can stand for a note in both voices
  same.forEach(n=>setDone(n,true));flash(m,'ok');
  if(open.length>same.length){draw();return}
  const ms=performance.now()-ph.t0;
  ev.notes.forEach(n=>{const s=stats[nkey(n)]??=({n:0,miss:0,ms:0});s.n++;s.ms+=ms;if(ev.tried)s.miss++});
  store('ct-stats',stats);
  sess.n++;sess.ms+=ms;if(!ev.tried){sess.first++;sess.streak++;ph.first++;if(timed)timed.score+=ev.notes.length}else sess.streak=0;
  ph.ce++;ph.t0=performance.now();upd();
  if(ph.ce<ph.events.length){
   const nx=ph.events[ph.ce];msg('');
   if(nx.line!==ph.line){ph.line=nx.line;draw();follow(nx.notes.map(n=>n.midi),true)}else{draw();follow(nx.notes.map(n=>n.midi))}
   return;
  }
  lock=true;draw();
  const t=((performance.now()-ph.start)/1000).toFixed(1);
  if(ph.kind==='piece')msg(`Piece done: ${ph.first} of ${ph.events.length} right first time, in ${t} s`,'ok');
  else if(ph.kind==='phrase'){msg(`Phrase done: ${ph.first} of ${ph.events.length} right first time, in ${t} s`,'ok');setTimeout(()=>{if(lock)newPhrase()},2200)}
  else{msg((ev.tried?'Got it: ':'Yes! ')+ev.notes.map(n=>name(n.d,n.a)).join(' + '),'ok');setTimeout(newPhrase,ev.tried?700:350)}
 }else{
  ev.tried=true;sess.streak=0;flash(m,'no');msg(`That was ${nameMidi(m)}`,'no');
  const x=dOf(m);draw(ph.kind==='single'&&input!=='mic'?{clef:open[0].clef,d:x.d,a:x.a,show:!!x.a,dur:TQ}:null);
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

// ---------- keep the screen on while playing ----------
// Tablets and phones only count touches as activity, so MIDI or microphone playing would let the screen time out.
// Every note (and connecting an input) keeps the screen on for 5 more minutes; after that the device may sleep as usual.
const AWAKE_MS=5*60000;
let wl=null,wlBusy=false,wlTimer=0,awake=false;
function keepAwake(){awake=true;clearTimeout(wlTimer);wlTimer=setTimeout(()=>{awake=false;if(wl)wl.release().catch(()=>{})},AWAKE_MS);lockScreen()}
async function lockScreen(){
 if(wl||wlBusy||!navigator.wakeLock||document.visibilityState!=='visible')return;
 wlBusy=true;
 try{const l=await navigator.wakeLock.request('screen');if(awake){wl=l;l.addEventListener('release',()=>{if(wl===l)wl=null})}else l.release().catch(()=>{})}
 catch(e){} // refused, e.g. battery saver: the next note tries again
 wlBusy=false;
}
// the browser drops the lock whenever the page is hidden
document.addEventListener('visibilitychange',()=>{if(awake)lockScreen()});

// ---------- MIDI ----------
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// One key press must count once: only the latest MIDI connection listens, a key already down on one port is
// ignored on the others (some pianos show up as several ports), and the microphone goes off once MIDI notes arrive.
// The connection is opened inside a hidden frame, because removing the frame is the only way to really end it.
// Android can stop reading the piano when the tablet sleeps and starts again only once every page has let go of it,
// so after a minute out of sight the piano is released, and connected afresh when the page is shown again.
// Connections are scarce: Android gives Chrome 16, and Chrome hands none back until it is closed. So never reconnect
// after a short absence, and never retry in a loop: an open connection notices by itself when a piano turns up.
const AWAY_MS=60000;
let dropMidi=null,midiTxt='',midiOn=false,midiTry=0,midiFreed=-1000,midiFound=false,hiddenAt=0,awayT=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function freeMidi(){midiTry++;if(dropMidi){dropMidi();dropMidi=null;midiFreed=performance.now()}}
const refused=e=>e.name==='NotAllowedError'||e.name==='SecurityError';
let noFrame=false; // the frame failed here once: connect from the page itself, as iOS MIDI browser apps need too
async function openMidi(){
 if(!noFrame){
  const fr=document.createElement('iframe');fr.hidden=true;fr.title='MIDI';
  await new Promise(r=>{fr.onload=r;document.body.append(fr)});
  const nav=fr.contentWindow?.navigator;
  try{if(nav?.requestMIDIAccess)return [await nav.requestMIDIAccess(),()=>fr.remove()]}catch(e){if(refused(e)){fr.remove();throw e}}
  fr.remove();noFrame=true;await wait(300);
 }
 return [await navigator.requestMIDIAccess(),()=>{}];
}
// how: 'tap' = MIDI button, 'back' = page shown again, 'load' = page opened with MIDI already allowed
async function connectMidi(how){
 freeMidi();const me=midiTry;
 if(how==='tap')stopMic();
 if(how!=='load'&&!micOn)srcTxt('Connecting to your piano…',false);
 await wait(Math.max(midiFreed+300-performance.now(),0)); // give the browser time to let go of the last connection
 if(me!==midiTry)return;
 let acc,end;
 try{[acc,end]=await openMidi()}
 catch(e){
  if(me!==midiTry)return;
  midiOn=false;const no=refused(e);
  if(!micOn&&!(no&&how==='load'))srcTxt(no?'MIDI access was refused: allow MIDI for this site in the browser settings':`MIDI could not start (${e.name}): restart your device, then open this page again`,false);
  return;
 }
 if(me!==midiTry){end();midiFreed=performance.now();return}
 // works with today's Web MIDI and the older draft used by iOS MIDI browser apps
 const ins=()=>{const l=[];if(typeof acc.inputs==='function')l.push(...acc.inputs());else if(acc.inputs&&acc.inputs.forEach)acc.inputs.forEach(i=>l.push(i));return l.filter(i=>i.state!=='disconnected')};
 dropMidi=()=>{acc.onstatechange=null;ins().forEach(i=>{i.onmidimessage=null});held.forEach((p,m)=>keyEl(m)?.classList.remove('held'));held.clear();end()};
 let late=how!=='back';const bind=()=>{
  const l=ins();l.forEach(i=>{i.onmidimessage=e=>onMidi(e,i.id??i)});
  if(l.length){midiFound=true;midiTxt=`MIDI: ${l.map(i=>i.name).join(', ')}`;if(!micOn){keepAwake();input='midi';srcTxt(midiTxt,true)}}
  else if(!micOn&&(how!=='load'||midiFound))srcTxt(midiFound?(late?'Piano not found: unplug it and plug it back in':'Looking for your piano…'):'MIDI ready: plug in your piano',false);
 };
 midiOn=true;acc.onstatechange=bind;bind();
 if(!late)setTimeout(()=>{late=true;if(me===midiTry)bind()},5000);
}
$('midiBtn').onclick=()=>{
 if(!navigator.requestMIDIAccess){srcTxt(IOS?'Safari has no MIDI: use Microphone, or open this page in the free MIDIWeb Browser app (see “MIDI on iPhone” below).':'This browser has no MIDI: use Chrome or Edge, or the Microphone.',false);return}
 connectMidi('tap');
};
document.addEventListener('visibilitychange',()=>{
 clearTimeout(awayT);if(!midiOn)return;
 if(document.visibilityState!=='visible'){hiddenAt=Date.now();awayT=setTimeout(freeMidi,AWAY_MS)}
 else if(!dropMidi||Date.now()-hiddenAt>=AWAY_MS)connectMidi('back');
});
// MIDI allowed on an earlier visit: connect without a tap, so a refresh is enough
if(navigator.requestMIDIAccess)navigator.permissions?.query({name:'midi'}).then(p=>{if(p.state==='granted'&&!midiOn&&!midiTry&&document.visibilityState==='visible')connectMidi('load')}).catch(()=>{});
function onMidi(e,port){const D=e.data,st=D[0],m=D[1],v=D[2],c=st&0xf0;if(c===0x90&&v>0){if(held.has(m)&&held.get(m)!==port)return;if(micOn){stopMic();srcTxt(midiTxt,true)}keepAwake();held.set(m,port);input='midi';keyEl(m)?.classList.add('held');play(m)}else if(c===0x80||(c===0x90&&v===0)){held.delete(m);keyEl(m)?.classList.remove('held')}}
function srcTxt(t,on){$('srcTxt').textContent=t;$('srcDot').classList.toggle('on',!!on)}

// ---------- microphone ----------
let ac,an,buf,raf,micOn=false,cand=-1,candN=0,lastM=-1,lastRms=0,armed=true;
$('micBtn').onclick=async()=>{
 if(micOn){stopMic();srcTxt('Microphone off',false);return}
 try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();an=ac.createAnalyser();an.fftSize=4096;ac.createMediaStreamSource(st).connect(an);buf=new Float32Array(an.fftSize);micOn=true;input='mic';an._st=st;
  srcTxt('Listening… one note at a time',true);keepAwake();loop()}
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
 if(candN===3)keepAwake();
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

// ---------- modes, levels, pieces, timer, settings ----------
$('pieceSel').innerHTML=Object.entries(GROUPS).map(([g,l])=>`<optgroup label="${l}">${PIECES.filter(p=>p.g==g).map(p=>`<option value="${p.id}">${p.t}</option>`).join('')}</optgroup>`).join('');
function apply(){
 if(S.view!=='single'&&S.mode==='grand')S.mode='both';
 if(timed&&S.view==='piece')endTimed();
 document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
 document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===S.level));
 $('eitherBtn').hidden=S.view!=='single';
 $('levels').hidden=S.view==='piece';$('pieceSel').hidden=S.view!=='piece';$('timer').hidden=S.view==='piece';
 $('pieceSel').value=curPiece()?.id;
 $('menuSum').textContent=S.view==='piece'?curPiece()?.t:`${S.view==='score'?'Random phrases':'Single notes'} · Level ${S.level}`;
 store('ct-set',S);msg('');newPhrase();
}
const seg=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(b){f(b);apply()}};
seg('views',b=>S.view=b.dataset.v);seg('modes',b=>S.mode=b.dataset.m);seg('levels',b=>S.level=b.dataset.l);
$('pieceSel').onchange=e=>{S.piece=e.target.value;apply()};
$('again').onclick=()=>goLine(0);
$('newP').onclick=()=>{if(ph.kind==='piece'){const i=PIECES.findIndex(p=>p.id===S.piece);S.piece=PIECES[(i+1)%PIECES.length].id;apply()}else newPhrase()};
$('prevL').onclick=()=>goLine(ph.line-1);$('nextL').onclick=()=>goLine(ph.line+1);
$('menuBtn').onclick=()=>{const o=$('head').classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',o)};
$('ctrls').addEventListener('click',e=>{if(e.target.closest('#views button,#levels button,#modes button,#timer,#setBtn,#shareBtn')){$('head').classList.remove('open');$('menuBtn').setAttribute('aria-expanded',false)}});
$('timer').onclick=()=>{
 if(timed){endTimed();return}
 timed={score:0,end:performance.now()+60000};sess={n:0,first:0,streak:0,ms:0};upd();$('clock').hidden=false;$('timer').textContent='Stop';newPhrase();
 timed.iv=setInterval(()=>{const l=Math.max(0,Math.ceil((timed.end-performance.now())/1000));$('left').textContent=l;if(!l)endTimed(true)},200);
};
function endTimed(show){
 clearInterval(timed.iv);const sc=timed.score,k=S.view+S.mode+'L'+S.level+(S.view==='score'?S.lh:S.accid?'a':'');timed=null;$('clock').hidden=true;$('timer').textContent='60 s challenge';
 if(!show)return;const prev=best[k]||0;if(sc>prev){best[k]=sc;store('ct-best',best)}
 lastScoreText=`I read ${sc} notes right first time in 60 seconds on Clef trainer (level ${S.level}). Can you beat it?`;$('dScore').textContent=sc;$('dTxt').textContent=`notes right first time in 60 seconds. ${sc>prev?(prev?`New best, up from ${prev}!`:'Your first best score here.'):`Your best here is ${prev}.`}`;$('dMsg').textContent='';
 $('dWa').href='https://wa.me/?text='+encodeURIComponent(lastScoreText+' https://anthonysko.com/projects/piano-reader/');
 $('done').showModal();
}
$('dClose').onclick=()=>$('done').close();
const F=['names','lh','kbsize'],C=['octave','accid','hint','labels','focus'];
$('setBtn').onclick=()=>{F.forEach(i=>$(i).value=S[i]);C.forEach(i=>$(i).checked=S[i]);weak();$('settings').showModal()};
$('close').onclick=()=>{F.forEach(i=>S[i]=$(i).value);C.forEach(i=>S[i]=$(i).checked);$('settings').close();apply()};
$('reset').onclick=()=>{stats={};store('ct-stats',stats);weak()};
function weak(){const w=Object.entries(stats).filter(([,s])=>s.n>=2).map(([k,s])=>{const[c,d,a]=k.split(':');return{t:(c==='treble'?'𝄞 ':'𝄢 ')+name(+d,+a),r:s.miss/s.n+(s.ms/s.n)/10000}}).sort((a,b)=>b.r-a.r).slice(0,8);
 $('weak').innerHTML=w.length?w.map(x=>`<span>${x.t}</span>`).join(''):'<span>Play a few rounds first</span>'}

// ---------- share my score (the share bar lives in share.js) ----------
$('dShare').onclick=async()=>{
 const url='https://anthonysko.com/projects/piano-reader/',text=lastScoreText+' '+url;
 if(typeof window.gtag==='function')window.gtag('event','share',{method:'score',content_type:'tool',item_id:url});
 if(navigator.share){try{await navigator.share({title:'Piano Sight-Reading Trainer',text:lastScoreText,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text);$('dMsg').textContent='Copied. Paste it into a post or a message.'}catch(e){$('dMsg').textContent=text}
};
$('dWa').onclick=()=>{if(typeof window.gtag==='function')window.gtag('event','share',{method:'whatsapp-score',content_type:'tool',item_id:'https://anthonysko.com/projects/piano-reader/'})};

// ---------- share dialog and footer ----------
$('shareBtn').onclick=()=>$('shareDlg').showModal();
$('shClose').onclick=()=>$('shareDlg').close();
$('year').textContent=new Date().getFullYear();

apply();
}

/* Step 11: exact worn-model geometry reused from the separate 3D catalogue.
   Geometry is illustrative and loaded lazily, independent of the clutch animation. */
(()=>{'use strict';
const makeGear=()=>{const wornPinion=(()=>{
/* Approximate visual reconstruction. All dimensions in mm. */
const PI=Math.PI,TAU=2*PI,Z=16,H=44.45,HOLE_Y=30.6,HOLE_R=1.55;
const STEEL=[.57,.59,.61],BRONZE=[.54,.34,.17],STEEL_HOLE=[.31,.33,.35],BRONZE_HOLE=[.39,.23,.10];
const steel=[],bronze=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{let m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,colour,nA=null,nB=nA,nC=nA){
 let n=unit(cross(sub(b,a),sub(c,a)));
 for(const [p,q] of [[a,nA||n],[b,nB||n],[c,nC||n]])buf.push(...p,...q,...colour);
}
function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
function cylinder(buf,r0,r1,y0,y1,col,inner=false,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),sign=inner?-1:1;
 const slope=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){let a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N;let n=unit([Math.cos(a)*sign,slope*sign,Math.sin(a)*sign]),nn=unit([Math.cos(b)*sign,slope*sign,Math.sin(b)*sign]);quad(buf,pos(r0,a,y0),pos(r0,b,y0),pos(r1,b,y1),pos(r1,a,y1),col,n,nn,nn,n)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),n=[0,top?1:-1,0];
 for(let j=0;j<N;j++){let a=a0+(a1-a0)*j/N,b=a0+(a1-a0)*(j+1)/N;quad(buf,pos(ri,a,y),pos(ro,a,y),pos(ro,b,y),pos(ri,b,y),col,n)}
}
/* Continuous round bore, with two real cross-drilled holes. */
function cylWithHoles(buf,r,y0,y1,col,inner=false){
 const delta=Math.asin(HOLE_R/r),ly=HOLE_Y-HOLE_R,hy=HOLE_Y+HOLE_R;
 cylinder(buf,r,r,y0,ly,col,inner);cylinder(buf,r,r,hy,y1,col,inner);
 cylinder(buf,r,r,ly,hy,col,inner,delta,PI-delta);cylinder(buf,r,r,ly,hy,col,inner,PI+delta,TAU-delta);
 for(const h of [0,PI]){
  const N=64;
  function points(t){
   const u=Math.cos(t),v=Math.sin(t),s=1/Math.max(Math.abs(u),Math.abs(v));
   const a=h+Math.asin(HOLE_R*u/r),b=h+Math.asin(HOLE_R*u*s/r);
   return {i:pos(r,a,HOLE_Y+HOLE_R*v),o:pos(r,b,HOLE_Y+HOLE_R*v*s),ni:rad(a,inner?-1:1),no:rad(b,inner?-1:1)}
  }
  for(let j=0;j<N;j++){let a=points(j*TAU/N),b=points((j+1)*TAU/N);quad(buf,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
 }
}
function holeWalls(buf,rOuter,rInner,col){
 for(const h of [0,PI]){
  function point(r,t){return pos(r,h+Math.asin(HOLE_R*Math.cos(t)/r),HOLE_Y+HOLE_R*Math.sin(t))}
  function norm(t){return unit([-Math.sin(h)*-Math.cos(t),-Math.sin(t),-Math.cos(h)*Math.cos(t)])}
  for(let j=0;j<64;j++){let a=j*TAU/64,b=(j+1)*TAU/64;quad(buf,point(rOuter,a),point(rInner,a),point(rInner,b),point(rOuter,b),col,norm(a),norm(a),norm(b),norm(b))}
 }
}
const R=13.8,BR=11.14,BORE=9.55;
const toothProfile=[[-.5,15.4],[-.34,15.4],[-.285,15.65],[-.245,16.3],[-.2,17.55],[-.16,19.05],[.16,19.05],[.2,17.55],[.245,16.3],[.285,15.65],[.34,15.4]];
const edge=[];
for(let k=0;k<Z;k++)for(const [f,r] of toothProfile)edge.push({a:(k+f)*TAU/Z,r,k});
// The timing tooth has a square machined step at the end facing the keyed nose.
// The other fifteen teeth retain the normal tooth profile.
function gearRing(y,inset,cut=0){return edge.map(e=>pos(e.r-inset-(e.k===0?cut*Math.max(0,(e.r-17.55)/(19.05-17.55)):0),e.a,y))}
const gearLayers=[gearRing(1.35,.35),gearRing(1.95,0),gearRing(13.9,0),gearRing(13.9,0,1.2),gearRing(15.35,0,1.2),gearRing(15.95,.35,1.2)];
for(let j=0;j<gearLayers.length-1;j++)for(let i=0;i<edge.length;i++){
 const n=(i+1)%edge.length,a=gearLayers[j][i],b=gearLayers[j][n],c=gearLayers[j+1][n],d=gearLayers[j+1][i];
 if(j===2){
  // Identical axial height on both rings makes the timing cut a flat
  // shoulder. Emit only the changed strip, perpendicular to the tooth axis.
  if(Math.hypot(...sub(a,d))+Math.hypot(...sub(b,c))>1e-9){
   if(Math.hypot(...sub(a,d))>1e-9)tri(steel,a,c,d,STEEL,[0,1,0]);
   if(Math.hypot(...sub(b,c))>1e-9)tri(steel,a,b,c,STEEL,[0,1,0]);
  }
 }else{
  let nn=unit(cross(sub(b,a),sub(d,a)));if(dot(nn,[a[0],0,a[2]])<0)nn=nn.map(x=>-x);quad(steel,a,b,c,d,STEEL,nn);
 }
}
for(let i=0;i<edge.length;i++){
 const n=(i+1)%edge.length,a=edge[i].a,b=n?edge[n].a:edge[0].a+TAU;
 quad(steel,pos(BR,a,1.35),gearLayers[0][i],gearLayers[0][n],pos(BR,b,1.35),STEEL,[0,-1,0]);
 quad(steel,pos(R,a,15.95),gearLayers.at(-1)[i],gearLayers.at(-1)[n],pos(R,b,15.95),STEEL,[0,1,0]);
}
cylWithHoles(steel,R,15.95,42.40,STEEL,false);holeWalls(steel,R,BR,STEEL_HOLE);
// The final keyed nose is formed separately in the assembly coordinate
// system, matching the central punched opening instead of a generic notch.
const notchBase=42.4;
annulus(steel,R,BR,notchBase,STEEL,true);
// Inner wall of steel housing (visible when the bushing is exploded).
cylWithHoles(steel,BR,1.35,notchBase,STEEL,true);
const flange=13.65,linerOuter=BR-.055;

/* Illustrative plastic flow at the washer-contact face. All undamaged geometry stays intact. */
const N=384;
const wave=(a,k)=>.5+.5*Math.sin(k*a+.8*Math.sin(3*a));
const bump=(a,centre,w)=>Math.exp(-Math.pow(Math.atan2(Math.sin(a-centre),Math.cos(a-centre))/w,2));
const out=a=>.19+.085*wave(a,9)+.032*wave(a,27)+.17*bump(a,1.22,.18)+.13*bump(a,4.8,.24);
const inn=a=>.12+.065*wave(a,14)+.025*wave(a,29)+.13*bump(a,2.18,.20)+.11*bump(a,5.4,.13);
const lift=a=>.025+.020*wave(a,14)+.045*bump(a,1.22,.18);
const face=(r,y,a)=>pos(typeof r==='function'?r(a):r,a,typeof y==='function'?y(a):y);
const profile=[
 [flange-.22,1.35],[flange,1.10],[a=>flange+out(a)*.12,.36],
 [a=>flange+out(a)*.76,a=>.04-lift(a)],[a=>flange+out(a),a=>-.19-lift(a)],
 [a=>flange+out(a)*.49,a=>-.31-lift(a)],[a=>flange-.30,a=>.035-.025*wave(a,23)],
 [12.85,.035],[12.62,.045],[12.42,.035],[12.15,.055],[11.96,.035],[11.60,.048],
 [11.35,.030],[11.09,.046],[10.80,.032],[10.45,.052],[10.23,.035],[9.90,.04],
 [a=>BORE+.09,a=>-.07-lift(a)],[a=>BORE-inn(a)*.58,a=>-.26-lift(a)],
 [a=>BORE-inn(a),a=>-.12-lift(a)],[a=>BORE-inn(a)*.80,.14],
 [a=>BORE-inn(a)*.29,.48],[BORE,1.1]
];
for(let j=0;j<profile.length-1;j++) for(let i=0;i<N;i++){
 const a=i*TAU/N,b=(i+1)*TAU/N,[r,y]=profile[j],[s,z]=profile[j+1];
 let col=j>=6&&j<=18?(j%2?[.64,.42,.207]:[.61,.39,.185]):[.58,.36,.17];
 const p=face(r,y,a),q=face(r,y,b),u=face(s,z,b),v=face(s,z,a);
 let n=unit(cross(sub(q,p),sub(v,p)));quad(bronze,p,q,u,v,col,n);
}

annulus(bronze,flange-.22,linerOuter,1.35,BRONZE,true);
cylWithHoles(bronze,linerOuter,1.35,42.16-.25,BRONZE);
cylinder(bronze,linerOuter,linerOuter,41.91,42.38,BRONZE);
// Cold-flowed lip at rear: folds over the steel bore edge only past its end.
const rearOut=a=>.095+.065*wave(a,11)+.022*wave(a,31)+.095*bump(a,3.3,.17);
const rearIn=a=>.095+.050*wave(a,15)+.022*wave(a,33)+.10*bump(a,.65,.18);
const rearLift=a=>.030+.022*wave(a,13)+.040*bump(a,3.3,.17);
const rearProfile=[
 [linerOuter,42.38],[a=>linerOuter+.06,42.43],
 [a=>linerOuter+rearOut(a),a=>42.53+rearLift(a)],
 [a=>linerOuter+rearOut(a)*.63,a=>42.66+rearLift(a)],
 [a=>linerOuter-.22,a=>42.35+rearLift(a)*.2],[10.50,42.30],[10.31,42.32],[10.13,42.29],[9.92,42.31],
 [a=>BORE+.08,a=>42.43+rearLift(a)],
 [a=>BORE-rearIn(a)*.68,a=>42.58+rearLift(a)],
 [a=>BORE-rearIn(a),a=>42.39+rearLift(a)],
 [a=>BORE-rearIn(a)*.62,41.99],[BORE,41.12]
];
for(let j=0;j<rearProfile.length-1;j++)for(let i=0;i<N;i++){
 const a=i*TAU/N,b=(i+1)*TAU/N,[r,y]=rearProfile[j],[s,z]=rearProfile[j+1];
 let col=j>=4&&j<=8?(j%2?[.63,.41,.20]:[.60,.38,.18]):[.58,.36,.17];
 const p=face(r,y,a),q=face(r,y,b),u=face(s,z,b),v=face(s,z,a);
 let n=unit(cross(sub(v,p),sub(q,p)));quad(bronze,p,v,u,q,col,n);
}
// Circumferential wear from relative rotation: fine, irregular rings, not axial slots.
// The bore remains circular and the two cross-drilled holes are left intact.
const grooves=[[3.60,.17,.055],[4.27,.13,.067],[5.18,.19,.049],[8.92,.25,.071],[12.42,.14,.044],[18.62,.24,.088],[19.47,.15,.061],[22.08,.18,.046],[26.10,.22,.070],[33.72,.19,.073],[34.58,.14,.055],[36.24,.23,.082],[38.60,.17,.059]];
const envelope=(y,lo,hi)=>Math.max(0,Math.min(1,(y-lo)/1.0,(hi-y)/1.0));
const depthAt=(a,y,lo,hi)=>envelope(y,lo,hi)*grooves.reduce((sum,[c,w,d],i)=>sum+d*Math.exp(-Math.pow((y-c-.014*Math.sin(a+i*.62))/w,2)),0);
const boreR=(a,y,lo,hi)=>BORE+depthAt(a,y,lo,hi);
function ringsY(lo,hi){
 let out=[lo,hi];const n=Math.ceil((hi-lo)/.62);
 for(let k=1;k<n;k++)out.push(lo+(hi-lo)*k/n);
 for(const [c,w] of grooves)for(let q=-5;q<=5;q++){let v=c+q*w*.60;if(v>lo&&v<hi)out.push(v)}
 return out.sort((a,b)=>a-b).filter((v,i,a)=>i===0||v-a[i-1]>.008);
}
function wornBore(lo,hi){
 const Y=ringsY(lo,hi),S=144;
 function normal(a,y){
  const p=Math.max(lo,y-.012),q=Math.min(hi,y+.012),s=(boreR(a,q,lo,hi)-boreR(a,p,lo,hi))/Math.max(1e-6,q-p);
  return unit([-Math.cos(a),s,-Math.sin(a)]);
 }
 for(let j=0;j<Y.length-1;j++){
  const y=Y[j],z=Y[j+1];
  for(let i=0;i<S;i++){
   const a=i*TAU/S,b=(i+1)*TAU/S,ra=boreR(a,y,lo,hi),rb=boreR(b,y,lo,hi),rc=boreR(b,z,lo,hi),rd=boreR(a,z,lo,hi);
   const p=pos(ra,a,y),q=pos(rb,b,y),u=pos(rc,b,z),v=pos(rd,a,z);
   const f=Math.min(1,((ra+rb+rc+rd)/4-BORE)/.10);
   const col=[.59-.095*f,.37-.070*f,.17-.027*f];
   quad(bronze,p,q,u,v,col,normal(a,y),normal(b,y),normal(b,z),normal(a,z));
  }
 }
}
wornBore(1.1,HOLE_Y-HOLE_R);
cylWithHoles(bronze,BORE,HOLE_Y-HOLE_R,HOLE_Y+HOLE_R,BRONZE,true);
wornBore(HOLE_Y+HOLE_R,41.12);
holeWalls(bronze,linerOuter,BORE,BRONZE_HOLE);

// Flat section faces corresponding to the two solid lands at x=0.
const section=[];
function capBand(y0,y1,r0,r1,R0,R1,side,col){
 const p=(r,y)=>[0,y,side*r];
 quad(section,p(r0,y0),p(R0,y0),p(R1,y1),p(r1,y1),col,[1,0,0]);
}
function capPolygon(input,side,col){
 let pts=input.filter((p,i)=>!i||Math.hypot(p[0]-input[i-1][0],p[1]-input[i-1][1])>1e-6);
 const area=pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p[0]*q[1]-q[0]*p[1]},0);if(area<0)pts.reverse();
 const ids=pts.map((_,i)=>i),turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),P=p=>[0,p[1],side*p[0]];
 let guard=0;
 while(ids.length>2&&guard++<pts.length*pts.length){
  let made=false;
  for(let i=0;i<ids.length;i++){
   let ai=ids[(i+ids.length-1)%ids.length],bi=ids[i],ci=ids[(i+1)%ids.length],a=pts[ai],b=pts[bi],c=pts[ci];if(turn(a,b,c)<=1e-9)continue;
   if(ids.some(k=>k!==ai&&k!==bi&&k!==ci&&turn(a,b,pts[k])>1e-8&&turn(b,c,pts[k])>1e-8&&turn(c,a,pts[k])>1e-8))continue;
   tri(section,P(a),P(b),P(c),col,[1,0,0]);ids.splice(i,1);made=true;break;
  }
  if(!made){let k=ids.findIndex((_,i)=>Math.abs(turn(pts[ids[(i+ids.length-1)%ids.length]],pts[ids[i]],pts[ids[(i+1)%ids.length]]))<1e-8);if(k<0)break;ids.splice(k,1)}
 }
}
function capSteel(side){const c=[.53,.55,.57];capPolygon([[BR,1.35],[18.7,1.35],[19.05,1.95],[19.05,15.35],[18.7,15.95],[R,15.95],[R,42.40],[BR,42.40]],side,c)}
for(const side of [-1,1]){
 const a=side*Math.PI/2,rr=p=>[typeof p[0]==='function'?p[0](a):p[0],typeof p[1]==='function'?p[1](a):p[1]],col=[.59,.37,.16];
 capSteel(side);capPolygon([...profile.map(rr),[BORE,1.35],[linerOuter,1.35]],side,col);
 const yy=[1.35,...ringsY(1.1,HOLE_Y-HOLE_R).filter(y=>y>1.35),HOLE_Y+HOLE_R,...ringsY(HOLE_Y+HOLE_R,41.12).filter(y=>y>HOLE_Y+HOLE_R)];
 const br=y=>y<HOLE_Y-HOLE_R?boreR(a,y,1.1,HOLE_Y-HOLE_R):y>HOLE_Y+HOLE_R?boreR(a,y,HOLE_Y+HOLE_R,41.12):BORE;
 for(let j=0;j<yy.length-1;j++)capBand(yy[j],yy[j+1],br(yy[j]),br(yy[j+1]),linerOuter,linerOuter,side,col);
 capPolygon([...rearProfile.map(rr),[linerOuter,41.12]],side,col);
}
return {steel,bronze,section};
})();

return wornPinion};
const makeSteelSleeve=()=>{// 070-006-676 Distributor Drive Sleeve; dimensions retained from the working assembly.
// Damage is illustrative, not a measured wear specification.
const makeSleeve=(worn)=>{
 const TAU=2*Math.PI,R=6.90,B=5.79,H=33.387,bev=.17,steel=[],section=[],N=worn?176:128;
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{let m=Math.hypot(...v)||1;return v.map(x=>x/m)};
 const pos=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
 function tri(buf,a,b,c,col,na=null,nb=na,nc=na){let n=unit(cross(sub(b,a),sub(c,a)));for(const [p,v] of [[a,na||n],[b,nb||n],[c,nc||n]])buf.push(...p,...v,...col)}
 function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),g=(v,w)=>Math.exp(-Math.pow(v/w,2)),ad=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 // Circular scoring from circumferential sliding; no longitudinal scratches.
 const rings=[[2.6,.12,.035],[3.38,.18,.064],[4.15,.10,.031],[6.85,.23,.074],[8.20,.13,.040],[12.0,.15,.046],[12.66,.10,.030],[15.95,.26,.070],[21.25,.17,.060],[24.55,.10,.035],[25.18,.16,.051],[29.35,.22,.083],[30.24,.11,.046]];
 function scratch(a,y){if(!worn)return 0;let s=0;for(let i=0;i<rings.length;i++){const [c,w,d]=rings[i];s+=d*g(y-c,w)}return Math.min(.105,s)}
 // Sparse cold-flowed patches at different angular positions and sizes.
 const burr0=a=>worn?(.006+.27*g(ad(a,.48),.105)+.15*g(ad(a,2.34),.065)+.22*g(ad(a,4.70),.125)+.08*g(ad(a,5.03),.050)):0;
 const burr1=a=>worn?(.004+.20*g(ad(a,1.15),.10)+.10*g(ad(a,2.92),.075)+.28*g(ad(a,4.03),.085)+.11*g(ad(a,5.52),.15)):0;
 const endLow=a=>worn?(.27+.075*g(ad(a,1.7),.44)+.042*g(ad(a,4.1),.28)) : 0;
 const endHigh=a=>worn?(.32+.061*g(ad(a,.80),.32)+.088*g(ad(a,3.7),.40)) : 0;
 const radiusLoss=y=>worn?.105+.028*g(y-4.5,3.0)+.022*g(y-28,3.4):0;
 const edgeRaise=(a,y)=>worn?-.80*burr0(a)*g(y,.115)+.78*burr1(a)*g(H-y,.12):0;
 const outerR=(a,y)=>R-bev*Math.max(0,1-y/bev,1-(H-y)/bev)-radiusLoss(y)-scratch(a,y);
 const innerScuff=(a,y)=>0;
 const innerR=(a,y)=>B+bev*Math.max(0,1-y/bev,1-(H-y)/bev)-burr0(a)*g(y,.22)-burr1(a)*g(H-y,.22);
 const outerY=(a,y)=>worn?y+.27*(1-y/H)-.32*y/H+(endLow(a)-.27)*g(y,.72)-(endHigh(a)-.32)*g(H-y,.72):y;
 const innerY=(a,y)=>outerY(a,y)+edgeRaise(a,y);
 function vertex(inside,a,y){return pos((inside?innerR:outerR)(a,y),a,(inside?innerY:outerY)(a,y))}
 function normal(inside,a,y){const d=.003,lo=Math.max(0,y-d),hi=Math.min(H,y+d),da=sub(vertex(inside,a+d,y),vertex(inside,a-d,y)),dy=sub(vertex(inside,a,hi),vertex(inside,a,lo));const n=unit(cross(dy,da));return inside?n.map(v=>-v):n}
 function rows(){let v=[0,.04,.10,bev,.25,.40,.60,H-.60,H-.40,H-.25,H-bev,H-.10,H-.04,H];if(worn){const count=53;for(let i=1;i<count;i++)v.push(H*i/count);for(const [c,w] of rings)for(let j=-4;j<=4;j++)v.push(c+j*w*.65);}return v.sort((a,b)=>a-b).filter((x,i,a)=>x>=0&&x<=H&&(!i||x-a[i-1]>.005))}
 const Y=rows(),base=[.25,.28,.31],inner=[.22,.24,.26];
 for(const inside of [false,true])for(let k=0;k<Y.length-1;k++)for(let i=0;i<N;i++){
  const a=i*TAU/N,b=(i+1)*TAU/N,y=Y[k],z=Y[k+1],A=vertex(inside,a,y),Bv=vertex(inside,b,y),C=vertex(inside,b,z),D=vertex(inside,a,z);
  const midA=(a+b)/2,midY=(y+z)/2,dep=inside?0:scratch(midA,midY);
  const f=Math.min(1,dep/.087),c=(inside?inner:base).map((x,i)=>x+f*[.16,.16,.15][i]);
  if(worn&&!inside){const polish=.05*(g(midY-2.2,2.7)+g(midY-(H-2.2),2.7));for(let i=0;i<3;i++)c[i]+=polish}
  if(Math.min(y,H-z)<bev){for(let i=0;i<3;i++)c[i]+=.08;const burr=(midY<H/2?burr0(midA):burr1(midA));if(worn&&inside&&burr>.055){const bright=Math.min(1,(burr-.055)/.12)*g(Math.min(midY,H-midY),.19);for(let i=0;i<3;i++)c[i]+=.36*bright}}
  quad(steel,A,Bv,C,D,c,normal(inside,a,y),normal(inside,b,y),normal(inside,b,z),normal(inside,a,z));
 }
 // End annuli form physical rolled inner-edge burrs, rather than texture marks.
 for(const y of [0,H])for(let i=0;i<N;i++){
  const a=i*TAU/N,b=(i+1)*TAU/N,ri=innerR(a,y),rj=innerR(b,y),ro=outerR(a,y),r2=outerR(b,y),A=vertex(true,a,y),Bv=vertex(true,b,y),C=vertex(false,b,y),D=vertex(false,a,y);
  const t=.32,AM=pos(ri+(ro-ri)*t,a,outerY(a,y)+edgeRaise(a,y)*.18),BM=pos(rj+(r2-rj)*t,b,outerY(b,y)+edgeRaise(b,y)*.18),n=[0,y===0?-1:1,0];
  const burr=y===0?(burr0(a)+burr0(b))/2:(burr1(a)+burr1(b))/2,shine=worn?Math.min(1,burr/.22):0;
  const lip=worn?[.49+.23*shine,.51+.22*shine,.53+.22*shine]:[.42,.44,.46];
  const wear=worn?[.49,.51,.53]:[.36,.38,.40];
  quad(steel,A,AM,BM,Bv,lip,n);quad(steel,AM,D,C,BM,wear,n);
 }
 return {steel,bronze:[],section}
};

return makeSleeve(true)};
const makeFit=()=>{const source=(()=>{
'use strict';
// Append geometry without creating unbounded argument lists (iOS Safari).
function appendMeshValues(target,values){for(let i=0,n=values.length;i<n;i++)target.push(values[i]);return target.length;}
/* 088-000-192, reconstructed visually from the exact part photo and drawing.
   Coordinates are proportional model units, not measured engineering dimensions. */
const PI=Math.PI,TAU=2*PI,H=33,R=50;
const METAL=[.69,.70,.71],EDGE=[.43,.45,.47],BLUE=[.065,.255,.61],FASTENER=[.69,.72,.74],DARK=[.19,.21,.24];
let plate=[],bracket=[],screws=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y,x=0,z=0)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,col,na=null,nb=na,nc=na){const n=na&&nb&&nc?null:unit(cross(sub(b,a),sub(c,a)));na=na||n;nb=nb||n;nc=nc||n;buf.push(a[0],a[1],a[2],na[0],na[1],na[2],col[0],col[1],col[2],b[0],b[1],b[2],nb[0],nb[1],nb[2],col[0],col[1],col[2],c[0],c[1],c[2],nc[0],nc[1],nc[2],col[0],col[1],col[2])}
function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
function cylinder(buf,r0,r1,y0,y1,col,inner=false,a0=0,a1=TAU,x=0,z=0){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),sg=inner?-1:1,s=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N,na=unit([Math.cos(a)*sg,s*sg,Math.sin(a)*sg]),nb=unit([Math.cos(b)*sg,s*sg,Math.sin(b)*sg]);quad(buf,pos(r0,a,y0,x,z),pos(r0,b,y0,x,z),pos(r1,b,y1,x,z),pos(r1,a,y1,x,z),col,na,nb,nb,na)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU,x=0,z=0){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),n=[0,top?1:-1,0];
 for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N;quad(buf,pos(ri,a,y,x,z),pos(ro,a,y,x,z),pos(ro,b,y,x,z),pos(ri,b,y,x,z),col,n)}
}
function solidBox(buf,x0,x1,y0,y1,z0,z1,col,angle=0,cx=0,cz=0){
 const P=(x,y,z)=>[cx+x*Math.cos(angle)-z*Math.sin(angle),y,cz+x*Math.sin(angle)+z*Math.cos(angle)];
 const vertices=[P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1),P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)];
 for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])quad(buf,...f.map(i=>vertices[i]),col);
}
/* Stamped steel disc: keyed centre and the shaped punch opening.
   The real opening has a sloping upper edge and two narrow rounded reliefs
   wrapping around the root of the formed tongue (not a simple rectangle). */
const outer=48.15,ax=-14.8,bx=13.15,ex=15.6,bz=38.4;
const topZ=x=>27.2-.137*(x-ax),relief=2.15;
const az=topZ(bx),topTip=topZ(ex),roundR=relief/2;
const corners=[[ax,topZ(ax)],[ex,topTip]];
for(let i=1;i<=12;i++){const a=-PI/2+PI*i/12;corners.push([ex+roundR*Math.cos(a),topTip+roundR+roundR*Math.sin(a)])}
corners.push([bx,topZ(bx)+relief],[bx,bz-relief],[ex,bz-relief]);
for(let i=1;i<=12;i++){const a=-PI/2+PI*i/12;corners.push([ex+roundR*Math.cos(a),bz-roundR+roundR*Math.sin(a)])}
corners.push([ax,bz]);
// Exact visual profile: round centre with two opposed key extensions.
// The shoulders are straight, while both outer ends follow a circular arc.
const centerRadius=8.30,keyRadius=10.45,keyHalfWidth=5.10;
// Key extensions are deliberately NOT 180 degrees apart. From the rear
// reference, relative to the rectangular opening and opposite rivet,
// one key is shifted toward its partner. Both mating profiles use this
// same asymmetric angular layout; the surrounding wear marks are omitted.
const keys=[95*PI/180,288*PI/180];
function keyedRadius(a,core,outer,half){
 let r=core;
 for(const c of keys){
  const d=Math.abs(Math.atan2(Math.sin(a-c),Math.cos(a-c)));
  if(d<PI/2)r=Math.max(r,Math.min(outer,half/Math.max(Math.sin(d),1e-9)));
 }
 return r;
}
const rho=a=>keyedRadius(a,centerRadius,keyRadius,keyHalfWidth);
const wrap=a=>(a%TAU+TAU)%TAU;
let angles=Array.from({length:257},(_,i)=>i*TAU/256);
for(const [x,z] of corners)angles.push(wrap(Math.atan2(z,x)));
for(const r of [centerRadius,keyRadius])for(const c of keys){const d=Math.asin(keyHalfWidth/r);angles.push(wrap(c-d),wrap(c+d))}
angles=angles.sort((a,b)=>a-b).filter((a,i,arr)=>!i||a-arr[i-1]>1e-7);
// Intersect each angular wedge with the actual concave punch contour.
// At an angular vertex the boundary is evaluated using the same edge on
// both ends of the wedge, so even the narrow relief slots remain open.
const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
function edgeRadius(a,i){
 const d=[Math.cos(a),Math.sin(a)],p=corners[i],q=corners[(i+1)%corners.length],e=[q[0]-p[0],q[1]-p[1]];
 return cross2(p,e)/cross2(d,e);
}
function hitEdges(a){
 const d=[Math.cos(a),Math.sin(a)],hits=[];
 for(let i=0;i<corners.length;i++){
  const p=corners[i],q=corners[(i+1)%corners.length],e=[q[0]-p[0],q[1]-p[1]],den=cross2(d,e);
  if(Math.abs(den)<1e-9)continue;
  const r=cross2(p,e)/den,u=cross2(p,d)/den;
  if(r>0&&u>=0&&u<1)hits.push({i,r});
 }
 return hits.sort((a,b)=>a.r-b.r).map(h=>h.i);
}
function patch(a,b,ra,rb,sa,sb,y,top,col){quad(plate,pos(ra,a,y),pos(sa,a,y),pos(sb,b,y),pos(rb,b,y),col,[0,top?1:-1,0])}
for(let j=0;j<angles.length-1;j++){
 const a=angles[j],b=angles[j+1],hits=hitEdges((a+b)/2);
 for(const [y,top] of [[0,false],[2.1,true]]){
  let ra=rho(a),rb=rho(b);
  for(let i=0;i+1<hits.length;i+=2){
   const sa=edgeRadius(a,hits[i]),sb=edgeRadius(b,hits[i]);
   patch(a,b,ra,rb,sa,sb,y,top,METAL);
   ra=edgeRadius(a,hits[i+1]);rb=edgeRadius(b,hits[i+1]);
  }
  patch(a,b,ra,rb,outer,outer,y,top,METAL);
 }
 quad(plate,pos(rho(a),a,0),pos(rho(b),b,0),pos(rho(b),b,2.1),pos(rho(a),a,2.1),EDGE,rad(a,-1),rad(b,-1),rad(b,-1),rad(a,-1))
}
for(let j=0;j<corners.length;j++){
 const [x,z]=corners[j],[x2,z2]=corners[(j+1)%corners.length];
 quad(plate,[x,0,z],[x2,0,z2],[x2,2.1,z2],[x,2.1,z],EDGE)
}
// Stamped outer rim: modest raised flange on the opposite face
// (blue retaining bracket facing down), with a rounded rolled edge.
const rimBottom=-1.75,rimInner=48.35;
cylinder(plate,49.25,49.84,rimBottom,-1.20,EDGE);
cylinder(plate,49.84,50,-1.20,.4,EDGE);
cylinder(plate,50,50,.4,1.30,EDGE);
// Front face slopes DOWN toward the outer edge, with no raised lip.
cylinder(plate,50,49.65,1.30,1.60,METAL);
cylinder(plate,49.65,outer,1.60,2.1,METAL);
cylinder(plate,rimInner,outer,rimBottom,0,METAL,true);
annulus(plate,49.25,rimInner,rimBottom,METAL,false);
// Tongue profile traced from the supplied side-view sketch: short low
// slope (62:26), long horizontal shelf (73), then the raised end
// leaning slightly left (6:36 slope). Sketch is scaled to the opening; the tip rises just above the blue casting.
const midY=1.425,t=1.35,rootX=bx-.05,sketchScale=.09,cornerR=.7;
const profile=[
 [bx+.9,midY],
 [rootX,midY],
 [rootX-62*sketchScale,midY+26*sketchScale],
 [rootX-135*sketchScale,midY+26*sketchScale],
 [rootX-135*sketchScale-(11.75-midY-26*sketchScale)/6,11.75]
];
const tipY=profile.at(-1)[1],fold=[];
const angle=(dx,dy)=>Math.atan2(dy,-dx);
const add=(x,y,a)=>fold.push({x,y,a});
add(...profile[0],0);
for(let j=1;j<profile.length-1;j++){
 const p=profile[j],a=profile[j-1],b=profile[j+1];
 const L=Math.hypot(p[0]-a[0],p[1]-a[1]),M=Math.hypot(b[0]-p[0],b[1]-p[1]);
 const u=[(p[0]-a[0])/L,(p[1]-a[1])/L],v=[(b[0]-p[0])/M,(b[1]-p[1])/M];
 const delta=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])));
 const trim=Math.min(.93*Math.tan(delta/2),L*.35,M*.35);
 const A=[p[0]-u[0]*trim,p[1]-u[1]*trim],B=[p[0]+v[0]*trim,p[1]+v[1]*trim];
 add(...A,angle(...u));
 for(let k=1;k<=18;k++){
  const w=k/18,q=1-w;
  const x=q*q*A[0]+2*q*w*p[0]+w*w*B[0],y=q*q*A[1]+2*q*w*p[1]+w*w*B[1];
  const dx=q*(p[0]-A[0])+w*(B[0]-p[0]),dy=q*(p[1]-A[1])+w*(B[1]-p[1]);
  add(x,y,angle(dx,dy));
 }
}
const q=fold.at(-1),p=profile.at(-1),a=angle(p[0]-q.x,p[1]-q.y);
for(let i=1;i<=16;i++)add(q.x+(p[0]-q.x)*i/16,q.y+(p[1]-q.y)*i/16,a);
const sheetPoint=(p,side,u)=>{
 const k=Math.max(0,p.y-(tipY-cornerR)),inset=cornerR-Math.sqrt(Math.max(0,cornerR**2-k**2));
 const slope=Math.max(0,Math.min(1,(rootX-p.x)/(141*sketchScale)));
 const zlo=topZ(p.x)+relief-.18+inset,zhi=bz-relief+.12-inset;
 // Free edge is subtly swept at the lower end as on the reference.
 const skew=1.5*u*slope;
 return [p.x+skew+side*(t/2)*Math.sin(p.a),p.y+side*(t/2)*Math.cos(p.a),zlo+(zhi-zlo)*u];
};
const sheetNormal=(p,side)=>[side*Math.sin(p.a),side*Math.cos(p.a),0];
for(let j=0;j<fold.length-1;j++){
 const a=fold[j],b=fold[j+1];
 for(const side of [1,-1]){
  const na=sheetNormal(a,side),nb=sheetNormal(b,side);
  quad(plate,sheetPoint(a,side,0),sheetPoint(b,side,0),sheetPoint(b,side,1),sheetPoint(a,side,1),side>0?METAL:EDGE,na,nb,nb,na);
 }
 for(const u of [0,1])quad(plate,sheetPoint(a,-1,u),sheetPoint(b,-1,u),sheetPoint(b,1,u),sheetPoint(a,1,u),METAL,[0,0,u===0?-1:1]);
}
const tip=fold[fold.length-1];quad(plate,sheetPoint(tip,-1,0),sheetPoint(tip,1,0),sheetPoint(tip,1,1),sheetPoint(tip,-1,1),METAL,[0,1,0]);
// Blue retainer traced from the supplied photograph, in the x/z plane.
// The integral lobes have flat shoulders and angled inside walls, with the
// square left heel and rounded, swept-back right heel of the actual casting.
const yL=2.2,yH=11.1,centers=[-PI/2,PI/6,5*PI/6];
function arc(r,a,b,N){return Array.from({length:N+1},(_,i)=>{const t=a+(b-a)*i/N;return [r*Math.cos(t),r*Math.sin(t)]})}
const blueTrace=[
 ...arc(25.1,2.10,TAU+1.00,130),
 [13.2,21.3],[11.4,20.1],[9.8,18.1],[8.0,15.0],[7.1,11.4],
 [8.6,9.0],[10.1,6.2],[11.3,2.25],[19.15,2.25],[19.85,1.5],
 ...arc(19.9,.075,-1.283,43),
 [5.65,-19.10],[5.55,-10.6],[4.9,-10.5],[3,-10.84],[0,-11.0],[-3,-10.84],[-4.9,-10.5],[-5.55,-10.6],[-5.65,-19.10],
 ...arc(19.9,-1.859,-PI-.075,43),
 [-19.15,2.25],[-10.1,2.25],[-10.2,4.0],[-9.0,6.3],[-6.85,8.7],
 [-7.5,11.6],[-9.5,16.8],[-9.2,18.25],[-7.9,18.55],[-4.1,18.55],
 [-4.1,22.0],[-11.7,22.0]
];
function dist2(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function roundContour(P,r=.53){
 P=P.filter((p,i)=>!i||dist2(p,P[i-1])>.045);
 const out=[];
 for(let i=0;i<P.length;i++){
  const p=P[i],a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],da=dist2(p,a),db=dist2(p,b);
  if(da<1e-8||db<1e-8)continue;
  const t=Math.min(r,da*.32,db*.32),A=p.map((x,j)=>x+(a[j]-x)*t/da),B=p.map((x,j)=>x+(b[j]-x)*t/db);
  for(let k=0;k<=3;k++){let u=k/3,v=1-u;out.push([v*v*A[0]+2*u*v*p[0]+u*u*B[0],v*v*A[1]+2*u*v*p[1]+u*u*B[1]])}
 }
 return out;
}
const blueOuter=roundContour(blueTrace);
function arcSlot(c,r,half,w){
 const A=c-half,B=c+half;
 const out=arc(r+w,A,B,28);
 const end=[r*Math.cos(B),r*Math.sin(B)];
 for(let i=1;i<=12;i++){const a=B+PI*i/12;out.push([end[0]+w*Math.cos(a),end[1]+w*Math.sin(a)])}
 appendMeshValues(out,arc(r-w,B,A,28).slice(1));
 const beg=[r*Math.cos(A),r*Math.sin(A)];
 for(let i=1;i<12;i++){const a=A+PI+PI*i/12;out.push([beg[0]+w*Math.cos(a),beg[1]+w*Math.sin(a)])}
 return out;
}
const topSlot=roundContour([[-3.15,-23.25],[3.15,-23.25],[3.15,-21.55],[-3.15,-21.55]],.52);
const holes=[topSlot,arcSlot(.55,22.55,.19,.9),arcSlot(PI-.55,22.55,.19,.9)];
const area=p=>p.reduce((s,a,i)=>s+cross2(a,p[(i+1)%p.length]),0)/2;
function insetContour(P,d){
 const sign=Math.sign(area(P));
 return P.map((p,i)=>{
  const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length];
  const l=dist2(p,a),r=dist2(p,b),n0=[-(p[1]-a[1])*sign/l,(p[0]-a[0])*sign/l],n1=[-(b[1]-p[1])*sign/r,(b[0]-p[0])*sign/r];
  const K=d/Math.max(.35,1+n0[0]*n1[0]+n0[1]*n1[1]);
  return [p[0]+(n0[0]+n1[0])*K,p[1]+(n0[1]+n1[1])*K];
 });
}
function planarFace(buf,contours,y,col,top){
 const edges=contours.flatMap(P=>P.map((p,i)=>[p,P[(i+1)%P.length]])).filter(([a,b])=>Math.abs(a[0]-b[0])>1e-9);
 const xs=contours.flatMap(P=>P.map(p=>p[0])).sort((a,b)=>a-b).filter((x,i,v)=>!i||x-v[i-1]>1e-7);
 const at=([a,b],x)=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 for(let i=0;i<xs.length-1;i++){
  const x=xs[i],X=xs[i+1],m=(x+X)/2;
  const H=edges.filter(([a,b])=>m>Math.min(a[0],b[0])&&m<Math.max(a[0],b[0])).sort((a,b)=>at(a,m)-at(b,m));
  for(let k=0;k+1<H.length;k+=2){
   const a=H[k],b=H[k+1];
   quad(buf,[x,y,at(a,x)],[X,y,at(a,X)],[X,y,at(b,X)],[x,y,at(b,x)],col,[0,top?1:-1,0]);
  }
 }
}
const outlines=[blueOuter,...holes];
const bevelTop=outlines.map((P,i)=>insetContour(P,i?-.13:.24));
const bevelBottom=outlines.map((P,i)=>insetContour(P,i?-.10:.22));
planarFace(bracket,bevelTop,yH,BLUE,true);
planarFace(bracket,bevelBottom,yL,BLUE,false);
for(let h=0;h<outlines.length;h++){
 const P=outlines[h],sign=Math.sign(area(P))*(h?-1:1),layers=[[bevelBottom[h],yL],[P,yL+.3],[P,yH-.45],[bevelTop[h],yH]];
 for(let l=0;l<layers.length-1;l++){
  const [A,ya]=layers[l],[B,yb]=layers[l+1];
  for(let j=0;j<P.length;j++){
   const k=(j+1)%P.length,p=A[j],q=A[k],r=B[k],s=B[j],v=(p,y)=>[p[0],y,p[1]];
   const n=unit(cross(sub(v(s,yb),v(p,ya)),sub(v(q,ya),v(p,ya)))).map(v=>v*sign);
   quad(bracket,v(p,ya),v(q,ya),v(r,yb),v(s,yb),BLUE,n);
  }
 }
}
for(const h of holes)planarFace(plate,[h],2.115,[.055,.068,.09],true);
// Fasteners sit flush in the solid integral lugs.
for(const angle of centers){
 const rr=16.6,x=rr*Math.cos(angle),z=rr*Math.sin(angle);
 cylinder(screws,2.65,3.5,yH-.6,yH-.17,FASTENER,false,0,TAU,x,z);
 cylinder(screws,3.5,3.15,yH-.17,yH+.48,FASTENER,false,0,TAU,x,z);
 // Real six-flat recessed socket.
 for(let j=0;j<6;j++){
   const a=j*TAU/6,b=(j+1)*TAU/6;const ia=pos(1.25,a,yH+.48,x,z),ib=pos(1.25,b,yH+.48,x,z);
   const na=pos(3.15,a,yH+.48,x,z),nb=pos(3.15,b,yH+.48,x,z); 
   // subdivide the outer arc for the round cap, with a hexagonal inner edge.
   for(let k=0;k<12;k++){let u=k/12,v=(k+1)/12,A=a+(b-a)*u,B=a+(b-a)*v,lia=ia.map((q,i)=>q+(ib[i]-q)*u),lib=ia.map((q,i)=>q+(ib[i]-q)*v);quad(screws,lia,pos(3.15,A,yH+.48,x,z),pos(3.15,B,yH+.48,x,z),lib,FASTENER,[0,1,0])}
   quad(screws,ia,ib,pos(1.25,b,yH+.07,x,z),pos(1.25,a,yH+.07,x,z),DARK);
   tri(screws,[x,yH+.07,z],pos(1.25,a,yH+.07,x,z),pos(1.25,b,yH+.07,x,z),DARK,[0,1,0]);
 }
 // Hollow formed rivet tail on the back, matching the photograph.
 const rivetR=2.55,rivetHole=1.17;
 cylinder(plate,rivetR-.2,rivetR,-.68,-.1,EDGE,false,0,TAU,x,z);
 annulus(plate,rivetR-.2,rivetHole,-.68,FASTENER,false,0,TAU,x,z);
 cylinder(plate,rivetHole,rivetHole,-.68,-.04,DARK,true,0,TAU,x,z);
 annulus(plate,rivetHole,0,-.035,DARK,false,0,TAU,x,z)
}
// Assembly 070-006-686 in 088-000-192: preserve both source parts.
// The pinion's geared head is on the blue side; its keyed sleeve end seats
// in the punched disc, with the bronze bore visible from behind.
const sourcePinion=(()=>{
/* Approximate visual reconstruction. All dimensions in mm. */
const PI=Math.PI,TAU=2*PI,Z=16,H=44.45,HOLE_Y=30.6,HOLE_R=1.55;
const STEEL=[.57,.59,.61],BRONZE=[.54,.34,.17],STEEL_HOLE=[.31,.33,.35],BRONZE_HOLE=[.39,.23,.10];
const steel=[],bronze=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{let m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,colour,nA=null,nB=nA,nC=nA){
 let n=unit(cross(sub(b,a),sub(c,a)));
 for(const [p,q] of [[a,nA||n],[b,nB||n],[c,nC||n]])buf.push(...p,...q,...colour);
}
function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
function cylinder(buf,r0,r1,y0,y1,col,inner=false,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),sign=inner?-1:1;
 const slope=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){let a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N;let n=unit([Math.cos(a)*sign,slope*sign,Math.sin(a)*sign]),nn=unit([Math.cos(b)*sign,slope*sign,Math.sin(b)*sign]);quad(buf,pos(r0,a,y0),pos(r0,b,y0),pos(r1,b,y1),pos(r1,a,y1),col,n,nn,nn,n)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*96)),n=[0,top?1:-1,0];
 for(let j=0;j<N;j++){let a=a0+(a1-a0)*j/N,b=a0+(a1-a0)*(j+1)/N;quad(buf,pos(ri,a,y),pos(ro,a,y),pos(ro,b,y),pos(ri,b,y),col,n)}
}
/* Continuous round bore, with two real cross-drilled holes. */
function cylWithHoles(buf,r,y0,y1,col,inner=false){
 const delta=Math.asin(HOLE_R/r),ly=HOLE_Y-HOLE_R,hy=HOLE_Y+HOLE_R;
 cylinder(buf,r,r,y0,ly,col,inner);cylinder(buf,r,r,hy,y1,col,inner);
 cylinder(buf,r,r,ly,hy,col,inner,delta,PI-delta);cylinder(buf,r,r,ly,hy,col,inner,PI+delta,TAU-delta);
 for(const h of [0,PI]){
  const N=64;
  function points(t){
   const u=Math.cos(t),v=Math.sin(t),s=1/Math.max(Math.abs(u),Math.abs(v));
   const a=h+Math.asin(HOLE_R*u/r),b=h+Math.asin(HOLE_R*u*s/r);
   return {i:pos(r,a,HOLE_Y+HOLE_R*v),o:pos(r,b,HOLE_Y+HOLE_R*v*s),ni:rad(a,inner?-1:1),no:rad(b,inner?-1:1)}
  }
  for(let j=0;j<N;j++){let a=points(j*TAU/N),b=points((j+1)*TAU/N);quad(buf,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
 }
}
function holeWalls(buf,rOuter,rInner,col){
 for(const h of [0,PI]){
  function point(r,t){return pos(r,h+Math.asin(HOLE_R*Math.cos(t)/r),HOLE_Y+HOLE_R*Math.sin(t))}
  function norm(t){return unit([-Math.sin(h)*-Math.cos(t),-Math.sin(t),-Math.cos(h)*Math.cos(t)])}
  for(let j=0;j<64;j++){let a=j*TAU/64,b=(j+1)*TAU/64;quad(buf,point(rOuter,a),point(rInner,a),point(rInner,b),point(rOuter,b),col,norm(a),norm(a),norm(b),norm(b))}
 }
}
const R=13.8,BR=11.14,BORE=9.55;
const toothProfile=[[-.5,15.4],[-.34,15.4],[-.285,15.65],[-.245,16.3],[-.2,17.55],[-.16,19.05],[.16,19.05],[.2,17.55],[.245,16.3],[.285,15.65],[.34,15.4]];
const edge=[];
for(let k=0;k<Z;k++)for(const [f,r] of toothProfile)edge.push({a:(k+f)*TAU/Z,r,k});
// The timing tooth has a square machined step at the end facing the keyed nose.
// The other fifteen teeth retain the normal tooth profile.
function gearRing(y,inset,cut=0){return edge.map(e=>pos(e.r-inset-(e.k===0?cut*Math.max(0,(e.r-17.55)/(19.05-17.55)):0),e.a,y))}
const gearLayers=[gearRing(1.35,.35),gearRing(1.95,0),gearRing(13.9,0),gearRing(13.9,0,1.2),gearRing(15.35,0,1.2),gearRing(15.95,.35,1.2)];
for(let j=0;j<gearLayers.length-1;j++)for(let i=0;i<edge.length;i++){
 const n=(i+1)%edge.length,a=gearLayers[j][i],b=gearLayers[j][n],c=gearLayers[j+1][n],d=gearLayers[j+1][i];
 if(j===2){
  // Identical axial height on both rings makes the timing cut a flat
  // shoulder. Emit only the changed strip, perpendicular to the tooth axis.
  if(Math.hypot(...sub(a,d))+Math.hypot(...sub(b,c))>1e-9){
   if(Math.hypot(...sub(a,d))>1e-9)tri(steel,a,c,d,STEEL,[0,1,0]);
   if(Math.hypot(...sub(b,c))>1e-9)tri(steel,a,b,c,STEEL,[0,1,0]);
  }
 }else{
  let nn=unit(cross(sub(b,a),sub(d,a)));if(dot(nn,[a[0],0,a[2]])<0)nn=nn.map(x=>-x);quad(steel,a,b,c,d,STEEL,nn);
 }
}
for(let i=0;i<edge.length;i++){
 const n=(i+1)%edge.length,a=edge[i].a,b=n?edge[n].a:edge[0].a+TAU;
 quad(steel,pos(BR,a,1.35),gearLayers[0][i],gearLayers[0][n],pos(BR,b,1.35),STEEL,[0,-1,0]);
 quad(steel,pos(R,a,15.95),gearLayers.at(-1)[i],gearLayers.at(-1)[n],pos(R,b,15.95),STEEL,[0,1,0]);
}
cylWithHoles(steel,R,15.95,42.40,STEEL,false);holeWalls(steel,R,BR,STEEL_HOLE);
// The final keyed nose is formed separately in the assembly coordinate
// system, matching the central punched opening instead of a generic notch.
const notchBase=42.4;
annulus(steel,R,BR,notchBase,STEEL,true);
// Inner wall of steel housing (visible when the bushing is exploded).
cylWithHoles(steel,BR,1.35,notchBase,STEEL,true);
const flange=13.65,linerOuter=BR-.055;
annulus(bronze,flange-.2,BORE,0,BRONZE,false);
cylinder(bronze,flange-.2,flange,0,.25,BRONZE);
cylinder(bronze,flange,flange,.25,1.1,BRONZE);
cylinder(bronze,flange,flange-.22,1.1,1.35,BRONZE);
annulus(bronze,flange-.22,linerOuter,1.35,BRONZE,true);
cylWithHoles(bronze,linerOuter,1.35,42.16-.25,BRONZE);
cylinder(bronze,linerOuter,linerOuter-.25,42.16-.25,42.16,BRONZE);
annulus(bronze,linerOuter-.25,BORE+.14,42.16,BRONZE,true);
cylinder(bronze,BORE,BORE+.14,42.16-.25,42.16,BRONZE,true);
cylWithHoles(bronze,BORE,0,42.16-.25,BRONZE,true);
holeWalls(bronze,linerOuter,BORE,BRONZE_HOLE);
return {steel,bronze};
})();
let pinionSteel=[],pinionBronze=[];
const gearScale=.73,gearSeat=2.135,gearEnd=42.4;
function seatPinion(src,dst){
 for(let i=0;i<src.length;i+=9){
  dst.push(src[i]*gearScale,gearSeat+(gearEnd-src[i+1])*gearScale,src[i+2]*gearScale,
   src[i+3],-src[i+4],src[i+5],src[i+6],src[i+7],src[i+8]);
 }
}
seatPinion(sourcePinion.steel,pinionSteel);
seatPinion(sourcePinion.bronze,pinionBronze);
// A small shoulder on the sleeve remains on the blue side. The final
// keyed end matches the disc outline, with two opposing extensions.
const noseSteel=[.57,.59,.61],noseBronze=[.54,.34,.17];
// Only the two raised castellations extend from the sleeve end. The
// continuous cylindrical collar stops at the shoulder, leaving two open
// sectors between the teeth, as in the original pinion photograph.
const noseTop=gearSeat,noseBottom=noseTop-2.10-gearScale,noseBore=7.94,noseOuter=a=>keyedRadius(a,8.16,13.8*gearScale,4.97);
const keySpan=Math.asin(4.97/8.16);
for(const centre of keys){
 const a0=centre-keySpan,a1=centre+keySpan;
 const angles=Array.from({length:81},(_,i)=>a0+(a1-a0)*i/80);
 for(const sign of [-1,1])angles.push(centre+sign*Math.asin(4.97/(13.8*gearScale)));
 angles.sort((a,b)=>a-b);
 for(let j=0;j<angles.length-1;j++){
  const a=angles[j],b=angles[j+1],ra=noseOuter(a),rb=noseOuter(b);
  quad(pinionSteel,pos(ra,a,noseBottom),pos(rb,b,noseBottom),pos(rb,b,noseTop),pos(ra,a,noseTop),noseSteel,rad(a),rad(b),rad(b),rad(a));
  quad(pinionSteel,pos(noseBore,a,noseBottom),pos(ra,a,noseBottom),pos(rb,b,noseBottom),pos(noseBore,b,noseBottom),noseSteel,[0,-1,0]);
  quad(pinionSteel,pos(noseBore,a,noseTop),pos(noseBore,b,noseTop),pos(noseBore,b,noseBottom),pos(noseBore,a,noseBottom),noseSteel,rad(a,-1),rad(b,-1),rad(b,-1),rad(a,-1));
 }
 for(const a of [a0,a1]){
  const n=[Math.sin(a),0,-Math.cos(a)].map(x=>a===a0?x:-x);
  quad(pinionSteel,pos(noseBore,a,noseBottom),pos(noseOuter(a),a,noseBottom),pos(noseOuter(a),a,noseTop),pos(noseBore,a,noseTop),noseSteel,n);
 }
}
// The original bronze sleeve ends recessed INSIDE the steel shoulder.
 // No bronze lip is added on the castellated end: only the steel teeth
 // protrude there. The flange at the toothed gear end remains unchanged.
/* 070-006-676 Distributor Drive Sleeve: plain dark steel hollow tube.
   Profile inferred from catalog photograph; dimensions are proportional.
   It seats coaxially through the 070-006-679 bore, not part of 070-006-686. */
let driveSleeve=[],sleeveMetal=[.26,.28,.30],sleeveEnd=[.38,.40,.42],sleeveInner=[.22,.24,.26];
const sleeveR=6.90,sleeveBore=5.79,sleeveLow=-.30,sleeveHigh=gearSeat+gearEnd*gearScale,sleeveBevel=.17;
cylinder(driveSleeve,sleeveR-sleeveBevel,sleeveR,sleeveLow,sleeveLow+sleeveBevel,sleeveMetal);
cylinder(driveSleeve,sleeveR,sleeveR,sleeveLow+sleeveBevel,sleeveHigh-sleeveBevel,sleeveMetal);
cylinder(driveSleeve,sleeveR,sleeveR-sleeveBevel,sleeveHigh-sleeveBevel,sleeveHigh,sleeveMetal);
cylinder(driveSleeve,sleeveBore,sleeveBore,sleeveLow+sleeveBevel,sleeveHigh-sleeveBevel,sleeveInner,true);
cylinder(driveSleeve,sleeveBore+sleeveBevel,sleeveBore,sleeveLow,sleeveLow+sleeveBevel,sleeveEnd,true);
cylinder(driveSleeve,sleeveBore,sleeveBore+sleeveBevel,sleeveHigh-sleeveBevel,sleeveHigh,sleeveEnd,true);
annulus(driveSleeve,sleeveR-sleeveBevel,sleeveBore+sleeveBevel,sleeveLow,sleeveEnd,false);
annulus(driveSleeve,sleeveR-sleeveBevel,sleeveBore+sleeveBevel,sleeveHigh,sleeveEnd,true);

return {pinionSteel,pinionBronze,driveSleeve};})()
 const orient=(a)=>{for(let i=0;i<a.length;i+=9){a[i+1]=33.087-a[i+1];a[i+2]=-a[i+2];a[i+4]=-a[i+4];a[i+5]=-a[i+5]}return a};return {steel:orient(source.pinionSteel),bronze:orient(source.pinionBronze),sleeve:orient(source.driveSleeve),section:[]};};
const VERTEX=`attribute vec3 p,n,c;uniform mat3 basis;uniform vec3 focus,offset;uniform vec2 scale;varying vec3 normal,color,worldPos;void main(){vec3 v=basis*(p-focus);gl_Position=vec4(v.x*scale.x+offset.x,v.y*scale.y+offset.y,-v.z/100.,1.);normal=normalize(basis*n);color=c;worldPos=p;}`;
const fragmentShader=`precision mediump float;
uniform vec3 surface;uniform bool cut;varying vec3 normal,color,worldPos;
void main(){if(cut&&worldPos.x>0.)discard;
 vec3 n=normalize(normal),v=vec3(0.,0.,1.);
 vec3 l1=normalize(vec3(-.55,.8,.8)),l2=normalize(vec3(.7,.18,.7)),l3=normalize(vec3(.1,.9,-.65));
 float metal=surface.x,gloss=surface.y,rough=surface.z;
 float d=max(dot(n,l1),0.),f=max(dot(n,l2),0.),r=max(dot(n,l3),0.);
 vec3 h1=normalize(l1+v),h2=normalize(l2+v),ref=reflect(-v,n);
 float power=mix(74.,15.,rough);
 float s1=pow(max(dot(n,h1),0.),power),s2=pow(max(dot(n,h2),0.),power*.50);
 // Broad softbox strips in the reflected direction produce a believable
 // sheen on the polished black cover, sleeve, and silver machined faces.
 float band=1.-smoothstep(.08,.44,abs(ref.y-.36));
 float softbox=band*(.40+.60*smoothstep(-.8,.2,ref.x));
 float strip=(1.-smoothstep(.06,.23,abs(ref.x+.38)))*(.45+.55*smoothstep(-.7,.4,ref.y));
 float fres=pow(1.-max(n.z,0.),3.);
 vec3 diffuse=color*(.34+.57*d+.21*f+.13*r);
 vec3 tint=mix(vec3(.94,.96,1.),mix(color,vec3(.93,.95,.98),.55),metal);
 vec3 metallic=color*(.32+.36*d+.14*f+.12*r+.26*softbox)+tint*metal*(.11+.15*softbox);
 vec3 outc=mix(diffuse,metallic,metal)+tint*(.10+.48*gloss)*s1+tint*(.04+.23*gloss)*s2
  +vec3(gloss*(.11*softbox+.10*strip)+.035*fres);
 gl_FragColor=vec4(clamp(outc,0.,1.),1.);
}`;

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const m=Math.hypot(...v)||1;return v.map(a=>a/m)},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function matMul(A,B){
 const C=new Array(9).fill(0);
 for(let col=0;col<3;col++)for(let row=0;row<3;row++)for(let k=0;k<3;k++)C[col*3+row]+=A[k*3+row]*B[col*3+k];
 return C;
}
function axisRot(axis,angle){
 const [x,y,z]=unit(axis),c=Math.cos(angle),s=Math.sin(angle),t=1-c;
 return [t*x*x+c,t*x*y+s*z,t*x*z-s*y,t*x*y-s*z,t*y*y+c,t*y*z+s*x,t*x*z+s*y,t*y*z-s*x,t*z*z+c];
}
function ortho(M){
 const x=unit(M.slice(0,3)),z=unit(cross(x,M.slice(3,6))),y=unit(cross(z,x));return [...x,...y,...z];
}
function viewToWorld(M,v){return [dot(M.slice(0,3),v),dot(M.slice(3,6),v),dot(M.slice(6,9),v)]}
function arcballPoint(px,py,rect){
 const radius=Math.max(24,Math.min(rect.width,rect.height)*.44);
 const x=(px-rect.left-rect.width/2)/radius,y=-(py-rect.top-rect.height/2)/radius,r=x*x+y*y;
 if(r<=1)return [x,y,Math.sqrt(Math.max(0,1-r))];
 const d=Math.sqrt(r);return [x/d,y/d,0];
}
function arcballDelta(a,b){
 const n=cross(a,b),m=Math.hypot(...n);
 return m<1e-8?null:axisRot(n,Math.atan2(m,clamp(dot(a,b),-1,1)));
}
const fallbackImages={"gear":"data:image/jpeg;base64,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","sleeve":"data:image/jpeg;base64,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"};
function fallback(root,kind,options){
 const img=document.createElement('img');img.src=kind==='fit'?'data:image/jpeg;base64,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':fallbackImages[kind];img.alt=kind==='fit'?'Шестерня со вставленной стальной гильзой':kind==='gear'?'Шестерня в разрезе с изношенной втулкой':'Изношенная стальная втулка';img.style.cssText='width:100%;height:100%;object-fit:contain;cursor:zoom-in;';img.onclick=()=>options.onTap?.();root.replaceChildren(img);let zoom=1;const draw=()=>img.style.transform='scale('+zoom+')';return {resume:draw,zoomIn(){zoom=clamp(zoom*1.25,1,5);draw()},zoomOut(){zoom=clamp(zoom/1.25,1,5);draw()},setPanMode(){return false},reset(){zoom=1;draw()},destroy(){img.remove()}};
}
function mount(root,options={}){
 const kind=options.kind==='fit'?'fit':options.kind==='sleeve'?'sleeve':'gear',cut=kind==='gear',cv=document.createElement('canvas');cv.className='instruction-clutch-canvas';cv.tabIndex=0;
 cv.setAttribute('aria-label',kind==='fit'?'Шестерня со вставленной стальной гильзой. Вращение пальцем.':kind==='gear'?'Шестерня с изношенной запрессованной втулкой, разрез. Вращение пальцем.':'Изношенная стальная втулка. Вращение пальцем.');root.replaceChildren(cv);
 const gl=cv.getContext('webgl',{antialias:true,alpha:false})||cv.getContext('experimental-webgl',{antialias:true,alpha:false});if(!gl)return fallback(root,kind,options);
 function shader(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VERTEX),fs=shader(gl.FRAGMENT_SHADER,fragmentShader);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const U=k=>gl.getUniformLocation(program,k),ap=gl.getAttribLocation(program,'p'),an=gl.getAttribLocation(program,'n'),ac=gl.getAttribLocation(program,'c');
 const uniforms=Object.fromEntries(['basis','focus','offset','scale','cut','surface'].map(k=>[k,U(k)]));
 function pack(data){const count=data.length/9,buf=new ArrayBuffer(count*20),p=new Float32Array(buf),n=new Int8Array(buf),color=new Uint8Array(buf);for(let i=0,j=0;i<count;i++,j+=9){let k=i*5,b=i*20;p[k]=data[j];p[k+1]=data[j+1];p[k+2]=data[j+2];for(let x=0;x<3;x++){n[b+12+x]=Math.round(clamp(data[j+3+x],-1,1)*127);color[b+16+x]=Math.round(clamp(data[j+6+x],0,1)*255)}}return new Uint8Array(buf)}
 function mesh(data,surface){if(!data?.length)return null;const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,pack(data),gl.STATIC_DRAW);return {b,count:data.length/9,surface}}
 const geo=kind==='fit'?makeFit():kind==='gear'?makeGear():makeSteelSleeve(),meshes=[mesh(geo.steel,kind==='gear'||kind==='fit'?[.94,.78,.26]:[.70,.89,.26]),mesh(geo.bronze,[.92,.78,.29]),mesh(geo.sleeve,[.70,.89,.26]),cut?mesh(geo.section,[.65,.55,.40]):null].filter(Boolean);
 for(const key of ['steel','bronze','section','sleeve'])if(geo[key])geo[key].length=0;
 // The initial gear cut has the front bronze flange to the lower left and
// its shaft axis rising to the right, matching the owner's reference frame.
function initial(){if(kind==='fit'){const d=unit([.982,.185,.045]),r=unit(cross([0,1,0],d)),u=unit(cross(d,r));return [r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]]}const yaw=kind==='gear'?-.50:-.78,pitch=kind==='gear'?.26:.40,d=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)],r=unit(cross([0,0,1],d)),u=unit(cross(d,r));const basis=[r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]];return kind==='gear'?ortho(matMul(axisRot([0,0,1],.35),basis)):basis}
 let orientation=initial(),zoom=1,pan=[0,0],panMode=false,disposed=false,frame=0;
 const focus=kind==='fit'?[0,16.89,0]:kind==='gear'?[0,21,0]:[0,16.6935,0],diam=kind==='fit'?42:kind==='gear'?53:40;
 function rect(){const r=cv.getBoundingClientRect();return {left:r.left,top:r.top,width:Math.max(1,r.width),height:Math.max(1,r.height)}}
 function panBy(dx,dy){const r=rect();pan[0]+=2*dx/r.width;pan[1]-=2*dy/r.height;render()}
 function zoomTo(z,x,y){let next=clamp(z,.4,12);if(next===zoom)return;const r=rect();x=Number.isFinite(x)?x:r.left+r.width/2;y=Number.isFinite(y)?y:r.top+r.height/2;const nx=2*(x-r.left)/r.width-1,ny=1-2*(y-r.top)/r.height,ratio=next/zoom;pan=[nx+(pan[0]-nx)*ratio,ny+(pan[1]-ny)*ratio];zoom=next;render()}
 function rollBy(a){orientation=ortho(matMul(axisRot([0,0,1],a),orientation))}
 function render(){if(disposed||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(disposed||!cv.isConnected)return;const r=rect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(w<2||h<2)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(.953,.959,.966,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 const s=2/diam*zoom*Math.min(1,w/h);gl.uniformMatrix3fv(uniforms.basis,false,new Float32Array(orientation));gl.uniform3f(uniforms.focus,...focus);gl.uniform3f(uniforms.offset,pan[0],pan[1],0);gl.uniform2f(uniforms.scale,s*h/w,s);gl.uniform1i(uniforms.cut,cut?1:0);
 for(const m of meshes){gl.uniform3f(uniforms.surface,...m.surface);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [a,type,norm,o] of [[ap,gl.FLOAT,false,0],[an,gl.BYTE,true,12],[ac,gl.UNSIGNED_BYTE,true,16]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,type,norm,20,o)}gl.drawArrays(gl.TRIANGLES,0,m.count)}
 })}
 const points=new Map();let previousGesture=null;
 const gesture=()=>{const [a,b]=points.values();if(!a||!b)return null;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(-(b.y-a.y),b.x-a.x)}};
 cv.addEventListener('pointerdown',e=>{if(points.size>=2)return;cv.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,button:e.button,time:Date.now(),multi:points.size>0});if(points.size===2){for(const p of points.values())p.multi=true;previousGesture=gesture()}});
 cv.addEventListener('pointermove',e=>{const p=points.get(e.pointerId);if(!p)return;const old={x:p.x,y:p.y};p.x=e.clientX;p.y=e.clientY;if(points.size===1){if(panMode||p.button===1||p.button===2||e.shiftKey)panBy(p.x-old.x,p.y-old.y);else{const r=rect(),d=arcballDelta(arcballPoint(old.x,old.y,r),arcballPoint(p.x,p.y,r));if(d)orientation=ortho(matMul(d,orientation))}}else{const g=gesture(),oldG=previousGesture;if(g&&oldG){panBy(g.x-oldG.x,g.y-oldG.y);if(g.d>10&&oldG.d>10){let a=g.angle-oldG.angle;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>.001)rollBy(a);zoomTo(zoom*g.d/oldG.d,g.x,g.y)}}previousGesture=g}render()});
 const end=e=>{const p=points.get(e.pointerId);points.delete(e.pointerId);previousGesture=points.size===2?gesture():null;if(e.type==='pointerup'&&p&&!p.multi&&!panMode&&(p.button===0||p.button===undefined)&&Math.hypot(p.x-p.sx,p.y-p.sy)<6&&Date.now()-p.time<350)options.onTap?.()};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,end);
 cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
 cv.addEventListener('keydown',e=>{const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(k))return;e.preventDefault();if(k==='+'||k==='=')zoomTo(zoom*1.15);else if(k==='-')zoomTo(zoom/1.15);else{const axis=k==='ArrowLeft'||k==='ArrowRight'?[0,1,0]:[1,0,0],a=(k==='ArrowLeft'||k==='ArrowDown')?-.12:.12;orientation=ortho(matMul(axisRot(axis,a),orientation));render()}});
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(render):null;observer?.observe(cv);window.addEventListener('resize',render);render();
 return {resume:render,zoomIn:()=>zoomTo(zoom*1.25),zoomOut:()=>zoomTo(zoom/1.25),setPanMode(v){panMode=!!v;cv.style.cursor=panMode?'move':'grab';return panMode},reset(){orientation=initial();pan=[0,0];zoom=1;render()},destroy(){if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',render);for(const m of meshes)gl.deleteBuffer(m.b);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);gl.getExtension('WEBGL_lose_context')?.loseContext();cv.remove()}};
}
window.smbInstructionWear={mount};
})();
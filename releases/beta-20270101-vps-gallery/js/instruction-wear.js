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
 const TAU=2*Math.PI,R=6.90,B=5.79,H=34.382,bev=.17,steel=[],section=[],N=worn?176:128;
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
let driveSleeve=[],sleeveMetal=[.26,.28,.30],sleeveEnd=[.49,.51,.53],sleeveInner=[.22,.24,.26];
// AMF 400-088-121 Rev A 4.1.1 item 11: sleeve longer than pinion. This fit teaching view visually exaggerates the unspecified protrusion; not a factory tolerance or catalog dimension.
const sleeveR=6.90,sleeveBore=5.79,sleeveLow=noseBottom-.85,sleeveHigh=gearSeat+gearEnd*gearScale+.85,sleeveBevel=.17;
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
const fallbackImages={"gear":"data:image/jpeg;base64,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","sleeve":"data:image/jpeg;base64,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RRQAUUUUAflJ+3WhP7RnjacE4zYREbTwRp1q2SfcP0/2TXyy39a+p/223ST9pjx1aTH9282mkHj5W/sy1Geenp9CelfL17bPaTtBIOQeD6j1rRbEPcrNTT0pzU09KYhtOSR4zlHKn2NNooDqWft0rf65Ul/31yfzp0c9mzfNabf9xv8AGqlOj+8KBm1bx2rp8l1JEf8AaTI/SpzbOUJi1GAn0bctUbf7v4VK33TQBVuI9RVsfaoCO22U/wCFQbdS7Tx/9/qjuvvVBk+tAty1s1HvcxD/ALbU029yxzJf26/VyarHpTaBllraAH97qikf7CE/zo26TGcs11P+Sf41UakoAt/b7aLAttOhUj+J8ufyPH6VBNqN5MPLachP7i/Kv5CoKaetADqKKKBijrTqaOtOoAmhVnkVFGSxwB71+yX7DCCP9lnwTEGDeV/aUeR326jcjP6V+PukxLbBtVnA2w/6oH+J+35dfwr9fP2DmLfso+BmY5J/tMk/9xK6qZbDR79RRRUDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAPyd/bl/5OW8e4OOdO/8ATba188CWDV7byZ22XMf3W/vf/X/n7V9D/ty/8nLePvrp3/ptta+YSzIdynBBrRbGfUS4hlt5DFKuGU49j9KiPStRL6C7jEGoJuxwrjqKgudJnRfNtiJojzweR9RTAoUUH5TtYEH0NFAMKdH94U2nR/eFAzTt/u/hUrfdNRW/3fwqVvumgDJuvv1BU919+oKAQjdKSlbpSUAhrUh6UrdaQ9KBjKaetOpp60AOooHSrEFlcXBGyM4Pc0AQDkir9pZJgT3j+XEOenJ/CnhLWwwXxJL146Cqk9zLcNlzx2HpQBZur03UipGuyFOET09z6mv2E/YM/wCTT/Av01L/ANOV1X45R/eFfsb+wZ/yaf4F+mpf+nK6qZbDR79RRRUDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAPyd/bl/5OW8ffXTv/Tba18wN/Wvp/wDbl/5OW8ffXTv/AE22tfMDf1rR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7xD4t1eDw/4V0LUdZ1O63eRZafavcTy7VLNtjQFjhVZjgcAE9BX2H8Jv+CYvxN1+5stS+LviHT/C2lt89xp9jKLzUvllAMRZR9nj3xhmEgeXblMxk7gv6O+FvBvhDwPp8mk+CvCmj+H7GWY3D2ul2MVpE8pVVLlI1ALFVUZxnCgdhWxUuQ7HHfDP4PfDL4O6Q+ifDTwZp+hW82PPeFS9xc4Z2Xzp3LSzbTI+3ezbQ2FwOK7GiipGFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAHDaj8CPgfrGoXWrat8GvA17fXsz3Nzc3Ph2zklnldizyO7RkszMSSSSSSSar/8ADO/7P/8A0Qz4ff8AhMWX/wAar0GigDz7/hnf9n//AKIZ8Pv/AAmbL/41XU+FvBng/wADafJpPgrwpo/h+xmmNxJbaXYxWkTylVUyFI1UFiqKM4zhQOwrYooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD/2Q=="};
function fallback(root,kind,options){
 const img=document.createElement('img');img.src=kind==='fit'?'data:image/jpeg;base64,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/H5J9a+vP22P+PrwR/uap/7a18h6l/x+SfWrWxLKtKvWkpV60IB1A60UDrTYEi1Ivao1qRe1NAPXrT160xetPXrSAcOtOpo606mBNb/eFblr9ysO3+8K3LX7lAE1U73pVyqd70oAx2+8acOtNb7xpw60ASJ1qePtUCdanj7UAWou1W4qqRdqtxUAW4+1TL0qGPtUy9KBCP3qpP0NW371Un6GgEZ1z3rIu+prXue9ZF31NAzIue9Zc/U1qXPesufqalgZ81VT1q1NVU9aQD17VPH2qBe1Tx9qALkH3hX6/wBfkBB94V+v9JjQUUUUhhRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAHy7+2x/x9eCP9zVP/bWvkPUv+PyT619eftsf8fXgj/c1T/21r5D1L/j8k+tWtiWVaVetJSr1oQDqB1ooHWmwJFqRe1RrUi9qaAevWnr1pi9aevWkA4dadTR1p1MCa3+8K3LX7lYdv8AeFblr9ygCaqd70q5VO96UAY7feNOHWmt9404daAJE61PH2qBOtTx9qALUXarcVVIu1W4qALcfapl6VDH2qZelAhH71Un6Grb96qT9DQCM6571kXfU1r3Pesi76mgZkXPesufqa1LnvWXP1NSwM+aqp61amqqetIB69qnj7VAvap4+1AFyD7wr9f6/ICD7wr9f6TGgooopDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAPl39tj/j68Ef7mqf8AtrXyHqX/AB+SfWvrz9tj/j68Ef7mqf8AtrXyFqX/AB+SfWqWxLK1KvWkpV600A6gdaKB1psCRakXtUa1IvamgHr1p69aYvWnr1pAOHWnU0dadTAmt/vCty1+5WHb/eFblr9ygCaqd70q5VO96UAY7feNOHWmt9404daAJE61PH2qBOtTx9qALUXarcVVIu1W4qALcfapl6VDH2qZelAhH71Un6Grb96qT9DQCM6571kXfU1r3Pesi76mgZkXPesufqa1LnvWXP1NSwM+aqp61amqqetIB69qnj7VAvap4+1AFyD7wr9f6/ICD7wr9f6TGgooopDCiiigAooooAKKKKACiiigAooooAKKKKACiiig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W4qALcfapl6VDH2qZelAhH71Un6Grb96qT9DQCM6571kXfU1r3Pesi76mgZkXPesufqa1LnvWXP1NSwM+aqp61amqqetIB69qnj7VAvap4+1AFyD7wr9f6/ICD7wr9f6TGgooopDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAPl39tj/j68Ef7mqf+2tfIepf8fkn1r68/bY/4+vBH+5qn/trXyHqX/H5J9atbEsq0q9aSlXrQgHUDrRQOtNgSLUi9qjWpF7U0A9etPXrTF609etIBw606mjrTqYE1v8AeFblr9ysO3+8K3LX7lAE1U73pVyqd70oAx2+8acOtNb7xpw60ASJ1qePtUCdanj7UAWou1W4qqRdqtxUAW4+1TL0qGPtUy9KBCP3qpP0NW371Un6GgEZ1z3rIu+prXue9ZF31NAzIue9Zc/U1qXPesufqalgZ81VT1q1NVU9aQD17VPH2qBe1Tx9qALkH3hX6/1+QEH3hX6/0mNBRRRSGFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAfLv7bH/AB9eCP8Ac1T/ANta+Q9S/wCPyT619eftsf8AH14I/wBzVP8A21r5D1L/AI/JPrVrYllWlXrSUq9aEA6gdaKB1psCRakXtUa1IvamgHr1p69aYvWnr1pAOHWnU0dadTAmt/vCty1+5WHb/eFblr9ygCaqd70q5VO96UAY7feNOHWmt9404daAJE61PH2qBOtTx9qALUXarcVVIu1W4qALcfapl6VDH2qZelAhH71Un6Grb96qT9DQCM6571kXfU1r3Pesi76mgZkXPesufqa1LnvWXP1NSwM+aqp61amqqetIB69qnj7VAvap4+1AFyD7wr9f6/ICD7wr9f6TGgooopDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAPl39tj/j68Ef7mqf+2tfIepf8fkn1r68/bY/4+vBH+5qn/trXyHqX/H5J9atbEsq0q9aSlXrQgHUDrRQOtNgSLUi9qjWpF7U0A9etPXrTF609etIBw606mjrTqYE1v94VuWv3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':fallbackImages[kind];img.alt=kind==='fit'?'Шестерня со вставленной стальной гильзой':kind==='gear'?'Шестерня в разрезе с изношенной втулкой':'Изношенная стальная втулка';img.style.cssText='width:100%;height:100%;object-fit:contain;cursor:zoom-in;';img.onclick=()=>options.onTap?.();root.replaceChildren(img);let zoom=1;const draw=()=>img.style.transform='scale('+zoom+')';return {resume:draw,zoomIn(){zoom=clamp(zoom*1.25,1,5);draw()},zoomOut(){zoom=clamp(zoom/1.25,1,5);draw()},setPanMode(){return false},reset(){zoom=1;draw()},destroy(){img.remove()}};
}
function mount(root,options={}){
 const kind=options.kind==='fit'?'fit':options.kind==='sleeve'?'sleeve':'gear',cut=kind==='gear',cv=document.createElement('canvas');cv.className='instruction-clutch-canvas';cv.tabIndex=0;
 cv.setAttribute('aria-label',kind==='fit'?'Шестерня со стальной гильзой, которая немного длиннее шестерни. Выступ увеличен для наглядности, точный допуск AMF не указан. Вращение пальцем.':kind==='gear'?'Шестерня с изношенной запрессованной втулкой, разрез. Вращение пальцем.':'Изношенная стальная втулка. Вращение пальцем.');root.replaceChildren(cv);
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
function initial(){if(kind==='fit'){const d=unit([.994,.085,.045]),r=unit(cross([0,1,0],d)),u=unit(cross(d,r));return [r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]]}const yaw=kind==='gear'?-.50:-.78,pitch=kind==='gear'?.26:.40,d=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)],r=unit(cross([0,0,1],d)),u=unit(cross(d,r));const basis=[r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]];return kind==='gear'?ortho(matMul(axisRot([0,0,1],.35),basis)):basis}
 let orientation=initial(),zoom=1,pan=[0,0],panMode=false,disposed=false,frame=0;
 const focus=kind==='fit'?[0,16.891,0]:kind==='gear'?[0,21,0]:[0,17.191,0],diam=kind==='fit'?39.5:kind==='gear'?53:40;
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
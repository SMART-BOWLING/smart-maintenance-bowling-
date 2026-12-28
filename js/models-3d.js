(function(){
'use strict';
/* 088-000-192, reconstructed visually from the exact part photo and drawing.
   Coordinates are proportional model units, not measured engineering dimensions. */
const PI=Math.PI,TAU=2*PI,H=33,R=50;
const METAL=[.69,.70,.71],EDGE=[.43,.45,.47],BLUE=[.065,.255,.61],FASTENER=[.69,.72,.74],DARK=[.19,.21,.24];
let plate=[],bracket=[],screws=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y,x=0,z=0)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,col,na=null,nb=na,nc=na){const n=unit(cross(sub(b,a),sub(c,a)));for(const [p,q] of [[a,na||n],[b,nb||n],[c,nc||n]])buf.push(...p,...q,...col)}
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
 out.push(...arc(r-w,B,A,28).slice(1));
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
/* 070-006-126 friction disc (catalog item 5 on XLi EDGE manual p. 6-3).
   A plain dark friction annulus, seated on the back of the clutch plate.
   Photo gives approximately 0.78 inner/outer diameter; thickness 4 mm measured by the owner. */
let frictionDisc=[],frictionR=47.9,frictionBore=37.5,frictionTop=-.02,frictionBottom=frictionTop-4*gearScale,frictionBevel=.13;
const frictionColour=[.275,.285,.29],frictionEdge=[.22,.23,.24];
cylinder(frictionDisc,frictionR-frictionBevel,frictionR,frictionBottom,frictionBottom+frictionBevel,frictionEdge);
cylinder(frictionDisc,frictionR,frictionR,frictionBottom+frictionBevel,frictionTop-frictionBevel,frictionEdge);
cylinder(frictionDisc,frictionR,frictionR-frictionBevel,frictionTop-frictionBevel,frictionTop,frictionEdge);
cylinder(frictionDisc,frictionBore+frictionBevel,frictionBore,frictionBottom,frictionBottom+frictionBevel,frictionEdge,true);
cylinder(frictionDisc,frictionBore,frictionBore,frictionBottom+frictionBevel,frictionTop-frictionBevel,frictionEdge,true);
cylinder(frictionDisc,frictionBore,frictionBore+frictionBevel,frictionTop-frictionBevel,frictionTop,frictionEdge,true);
annulus(frictionDisc,frictionR-frictionBevel,frictionBore+frictionBevel,frictionTop,frictionColour,true);
annulus(frictionDisc,frictionR-frictionBevel,frictionBore+frictionBevel,frictionBottom,frictionColour,false);
/* 070-006-121: original flat clutch washer, black oxide.
   Manufacturer lists 0.64 in ID x 1.06 in OD x 0.05 in thick.
   First washer (item 8) is on rear of clutch plate; second instance
   is on the OUT side of adjusting worm. */
let clutchWasher=[],washerR=1.06*25.4*gearScale/2,washerBore=.64*25.4*gearScale/2,washerTop=noseBottom-.02,washerBottom=washerTop-.05*25.4*gearScale,washerBevel=.07;
const washerMetal=[.23,.245,.26],washerEdge=[.29,.30,.31];
cylinder(clutchWasher,washerR-washerBevel,washerR,washerBottom,washerBottom+washerBevel,washerEdge);
cylinder(clutchWasher,washerR,washerR,washerBottom+washerBevel,washerTop-washerBevel,washerMetal);
cylinder(clutchWasher,washerR,washerR-washerBevel,washerTop-washerBevel,washerTop,washerEdge);
cylinder(clutchWasher,washerBore+washerBevel,washerBore,washerBottom,washerBottom+washerBevel,washerEdge,true);
cylinder(clutchWasher,washerBore,washerBore,washerBottom+washerBevel,washerTop-washerBevel,washerMetal,true);
cylinder(clutchWasher,washerBore,washerBore+washerBevel,washerTop-washerBevel,washerTop,washerEdge,true);
annulus(clutchWasher,washerR-washerBevel,washerBore+washerBevel,washerTop,washerMetal,true);
annulus(clutchWasher,washerR-washerBevel,washerBore+washerBevel,washerBottom,washerMetal,false);
/* 070-006-130: pressed steel drive plate; original photos show a keyhole
   and two rounded oblong holes. The raised center faces the adjusting worm
   (away from the friction disc); unmeasured depth is a visual estimate. */
let drivePlate=[],dpR=49.0,dpTop=frictionBottom-.02,dpThickness=1.45,dpDepth=6.6,dpFloor=26.0,dpRim=38.7;
const dpMetal=[.37,.39,.40],dpEdge=[.27,.29,.30];
// The slit is a real split in a shallow formed screw surface.
// Preserve the flat outer friction rim. Near the bore the sheet follows the
// worm's helical flange; one edge is lifted, and the rise tapers out at the slit tip.
const screwPitch=5.1,screwGap=.045,screwStart=-PI/2+screwGap,screwTravel=TAU-2*screwGap;
const dpBase=r=>{const u=Math.min(1,Math.max(0,(r-dpFloor)/(dpRim-dpFloor)));return dpTop-dpDepth*(1-u*u*(3-2*u))};
const dpPhase=a=>((a+PI/2)%TAU+TAU)%TAU;
const dpThreadRise=a=>screwPitch*Math.min(1,Math.max(0,(dpPhase(a)-screwGap)/screwTravel));
const dpFade=r=>{const t=Math.min(1,Math.max(0,(r-14.2)/(25.35-14.2)));return 1-t*t*(3-2*t)};
// Direction follows the owner's correction. Each radial section remains
// flat; the rise is angular only, and the other end reaches the hub end.
// Threaded position: the split lip rotates past the plate slit. The
// inner formed plate follows the helical contact on the main overlap;
// outer friction face is unchanged.
const wormAssemblyAngle=PI,dpMateDrop=screwPitch*wormAssemblyAngle/screwTravel;
const wormH=.75*25.4*gearScale,wormTop=washerBottom-.02,wormBottom=wormTop-wormH,wormFlangeT=2.36;
const dpBottom=dpTop-dpDepth-dpThickness;
const wormShift=wormBottom+.9+wormFlangeT-(dpBottom-.025);
const plateEntryY=wormShift-wormFlangeT-dpThickness-.05,plateFinalY=plateEntryY+dpMateDrop;
const dpY=(r,a)=>dpBase(r)+(dpThreadRise(a)+plateFinalY)*dpFade(r);
const dpP=(r,a,top)=>pos(r,a,dpY(r,a)-(top?0:dpThickness));
const dpN=(r,a,top)=>{
 const dr=.015,da=.0008,sg=top?1:-1,dyR=(dpY(r+dr,a)-dpY(r-dr,a))/(2*dr);
 const dyA=dpFade(r)===0?0:(dpY(r,a+da)-dpY(r,a-da))/(2*da*Math.max(r,.1));
 return unit([(-dyR*Math.cos(a)+dyA*Math.sin(a))*sg,sg,(-dyR*Math.sin(a)-dyA*Math.cos(a))*sg])
};
const dpKeyR=8.22,dpKeyHalf=1.72,dpKeyTip=25.4;
const dpKeyStart=-PI/2+Math.asin(dpKeyHalf/dpKeyR),dpKeyEnd=3*PI/2-Math.asin(dpKeyHalf/dpKeyR);
const dpKey=arc(dpKeyR,dpKeyStart,dpKeyEnd,100);
dpKey.push([-dpKeyHalf,-dpKeyTip+dpKeyHalf]);
for(let j=1;j<=20;j++){let a=PI+PI*j/20;dpKey.push([dpKeyHalf*Math.cos(a),-dpKeyTip+dpKeyHalf+dpKeyHalf*Math.sin(a)])}
const dpSlot=(x0,x1)=>roundContour([[x0,26.5],[x1,26.5],[x1,29.75],[x0,29.75]],1.5);
const dpHoles=[dpKey,dpSlot(-18.5,-3.25),dpSlot(3.25,18.5)];
// Conforming polar grid: both neighbors and every cutout wall share
// identical edge vertices. Split rays where a contour crosses a grid ring,
// eliminating the T-junction cracks visible beside the raised slit.
const dpEdges=dpHoles.flatMap(P=>P.map((p,i)=>{const e=[p,P[(i+1)%P.length]];e.sign=Math.sign(area(P));return e}));
const dpAngle=(x,z)=>(Math.atan2(z,x)+TAU)%TAU;
const dpGrid=[...Array.from({length:33},(_,i)=>i*dpR/32),14.2,25.35,dpFloor,dpRim];
for(const P of dpHoles)for(let i=0;i<P.length;i++){
 const p=P[i],a=dpAngle(...p),before=dpAngle(...P[(i+P.length-1)%P.length]),after=dpAngle(...P[(i+1)%P.length]);
 const d=x=>Math.atan2(Math.sin(x-a),Math.cos(x-a));
 if(d(before)*d(after)>0)dpGrid.push(Math.hypot(...p));
}
dpGrid.sort((a,b)=>a-b);
const dpRings=dpGrid.filter((r,i,v)=>!i||r-v[i-1]>1e-7);
const rayAngles=[...Array.from({length:257},(_,i)=>i*TAU/256),...dpHoles.flatMap(P=>P.map(p=>dpAngle(...p)))];
for(const [p,q] of dpEdges){
 const dx=q[0]-p[0],dz=q[1]-p[1],aa=dx*dx+dz*dz,bb=2*(p[0]*dx+p[1]*dz);
 if(aa<1e-12)continue;
 for(const r of dpRings){
  const cc=p[0]*p[0]+p[1]*p[1]-r*r,dis=bb*bb-4*aa*cc;
  if(dis<0)continue;
  for(const u of [(-bb-Math.sqrt(dis))/(2*aa),(-bb+Math.sqrt(dis))/(2*aa)])if(u>1e-8&&u<1-1e-8)rayAngles.push(dpAngle(p[0]+dx*u,p[1]+dz*u));
 }
}
const dpAngles=rayAngles.sort((a,b)=>a-b).filter((a,i,v)=>!i||a-v[i-1]>1e-9);
function dpHit(e,a){const [p,q]=e,d=[Math.cos(a),Math.sin(a)],v=[q[0]-p[0],q[1]-p[1]],den=cross2(d,v);if(Math.abs(den)<1e-11)return null;return {r:cross2(p,v)/den,u:cross2(p,d)/den}}
function dpRAt(e,a){if(!e)return dpR;const hit=dpHit(e,a);if(hit&&Number.isFinite(hit.r))return Math.max(0,Math.min(dpR,hit.r));const [p,q]=e;return Math.min(Math.hypot(...p),Math.hypot(...q))}
for(let j=0;j<dpAngles.length-1;j++){
 const a=dpAngles[j],b=dpAngles[j+1],m=(a+b)/2,H=dpEdges.map(e=>({e,h:dpHit(e,m)})).filter(o=>o.h&&o.h.r>1e-7&&o.h.u>=0&&o.h.u<1).sort((x,y)=>x.h.r-y.h.r);
 for(let k=0;k<H.length;k+=2){
  const e=H[k].e,f=H[k+1]?.e,A=dpRAt(e,a),B=dpRAt(e,b),C=dpRAt(f,a),D=dpRAt(f,b),lo=H[k].h.r,hi=H[k+1]?.h.r??dpR;
  const bands=[[A,B],...dpRings.filter(r=>r>lo+1e-8&&r<hi-1e-8).map(r=>[Math.min(C,Math.max(A,r)),Math.min(D,Math.max(B,r))]),[C,D]];
  for(let i=0;i<bands.length-1;i++){
   const [ra,rb]=bands[i],[sa,sb]=bands[i+1];
   for(const top of [true,false])quad(drivePlate,dpP(ra,a,top),dpP(sa,a,top),dpP(sb,b,top),dpP(rb,b,top),dpMetal,dpN(ra,a,top),dpN(sa,a,top),dpN(sb,b,top),dpN(rb,b,top));
  }
 }
 // Build each real through-cut wall from the very same ray vertices.
 for(const {e} of H){
  const ra=dpRAt(e,a),rb=dpRAt(e,b),[p,q]=e,v=[q[0]-p[0],q[1]-p[1]],n=unit([-v[1]*e.sign,0,v[0]*e.sign]);
  quad(drivePlate,dpP(ra,a,true),dpP(rb,b,true),dpP(rb,b,false),dpP(ra,a,false),dpEdge,n);
 }
 // The exterior wall uses the identical angular divisions as both faces.
 quad(drivePlate,dpP(dpR,a,true),dpP(dpR,b,true),dpP(dpR,b,false),dpP(dpR,a,false),dpEdge,rad(a),rad(b),rad(b),rad(a));
}
/* 070-006-125 adjusting worm, front and OUT side from manufacturer photos.
   Dimensions from AMF: 0.75 x 1.5 x 1.5 in. The split helical flange
   is the thread that mates with the radial slit of 070-006-130.
   Long hub toward the gold plate; short OUT hub toward the spring. */
let worm=[],wormR=1.5*25.4*gearScale/2;
const wormHub=8.08,wormBore=5.98,wormColour=[.185,.195,.205],wormEdge=[.15,.16,.17],wormFace=[.225,.235,.245];
const wormA0=screwStart,wormA1=wormA0+screwTravel,wormPitch=screwPitch;
const wormFlangeY=(a,r=wormR)=>wormBottom+.9+wormFlangeT+wormPitch*(a-wormA0)/(wormA1-wormA0);
// The Dynamic catalogue's side photo shows two long parallel flats
// and rounded ends, not a circular bore with four arbitrary notches.
const wormFlat=4.72,wormFlatAngle=0,wormRelief=.56;
const wormReliefAngle=Math.atan2(wormRelief,wormFlat);
const wormIsRelief=a=>Math.abs(Math.tan(a-wormFlatAngle))<wormRelief/wormFlat;
const wormHoleAt=a=>{
 const ph=a-wormFlatAngle,c=Math.abs(Math.cos(ph)),sn=Math.sin(ph),base=Math.min(wormBore,wormFlat/Math.max(c,1e-10));
 // The original training animation shows an axial rounded relief in
 // the middle of each flat. It is a small recess, not a third flat.
 if(wormIsRelief(a))return Math.min(wormBore,wormFlat*c+Math.sqrt(Math.max(0,wormRelief**2-wormFlat**2*sn**2)));
 return base;
};
function wormHoleNormal(a,mid){
 if(wormIsRelief(mid)){
  const side=Math.cos(mid-wormFlatAngle)>0?1:-1,r=wormHoleAt(a);
  return unit([side*wormFlat*Math.cos(wormFlatAngle)-r*Math.cos(a),0,side*wormFlat*Math.sin(wormFlatAngle)-r*Math.sin(a)]);
 }
 return Math.abs(Math.cos(mid-wormFlatAngle))>wormFlat/wormBore?rad(wormFlatAngle,Math.cos(mid-wormFlatAngle)>0?-1:1):rad(a,-1);
}
const whAngles=[...Array.from({length:257},(_,i)=>i*TAU/256)];
for(const a of [wormFlatAngle,wormFlatAngle+PI])for(const b of [-1,1]){whAngles.push((a+b*Math.acos(wormFlat/wormBore)+TAU)%TAU);whAngles.push((a+b*wormReliefAngle+TAU)%TAU);}
whAngles.sort((a,b)=>a-b);
const whA=whAngles.filter((a,i,v)=>!i||a-v[i-1]>1e-8);
// Continuous hollow molded hub with a double-D inner bore.
cylinder(worm,wormHub-.23,wormHub,wormBottom,wormBottom+.23,wormEdge);
cylinder(worm,wormHub,wormHub,wormBottom+.23,wormTop-.23,wormColour);
cylinder(worm,wormHub,wormHub-.23,wormTop-.23,wormTop,wormEdge);
for(let j=0;j<whA.length-1;j++){
 const a=whA[j],b=whA[j+1],ra=wormHoleAt(a),rb=wormHoleAt(b);
 const mid=(a+b)/2,na=wormHoleNormal(a,mid),nb=wormHoleNormal(b,mid);
 quad(worm,pos(ra,a,wormBottom),pos(rb,b,wormBottom),pos(rb,b,wormTop),pos(ra,a,wormTop),wormEdge,na,nb,nb,na);
 for(const y of [wormTop,wormBottom])quad(worm,pos(ra,a,y),pos(wormHub-.23,a,y),pos(wormHub-.23,b,y),pos(rb,b,y),wormFace,[0,y===wormTop?1:-1,0])
}
// A continuous C-shaped helicoid, not a solid circular flange.
// Slot center coincides with the open split in the drive plate.
const WN=192,wr=wormR-.20;
const wormSurface=(r,a,d)=>pos(r,a,wormFlangeY(a,r)+d);
const wormSurfNormal=(r,a,sg)=>{
 const dr=.012,da=.0005,slopeR=(wormFlangeY(a,r+dr)-wormFlangeY(a,r-dr))/(2*dr),slopeA=(wormFlangeY(a+da,r)-wormFlangeY(a-da,r))/(2*da*r);
 return unit([(-slopeR*Math.cos(a)+slopeA*Math.sin(a))*sg,sg,(-slopeR*Math.sin(a)-slopeA*Math.cos(a))*sg]);
};
for(let j=0;j<WN;j++){
 const a=wormA0+(wormA1-wormA0)*j/WN,b=wormA0+(wormA1-wormA0)*(j+1)/WN;
 for(const d of [0,-wormFlangeT]){const sg=d===0?1:-1;quad(worm,wormSurface(wormHub-.01,a,d),wormSurface(wr,a,d),wormSurface(wr,b,d),wormSurface(wormHub-.01,b,d),wormFace,wormSurfNormal(wormHub,a,sg),wormSurfNormal(wr,a,sg),wormSurfNormal(wr,b,sg),wormSurfNormal(wormHub,b,sg))}
 const layers=[[wr,0],[wormR,-.20],[wormR,-wormFlangeT+.20],[wr,-wormFlangeT]];
 for(let k=0;k<layers.length-1;k++){const [r,d]=layers[k],[s,e]=layers[k+1];quad(worm,wormSurface(r,a,d),wormSurface(r,b,d),wormSurface(s,b,e),wormSurface(s,a,e),wormColour,rad(a),rad(b),rad(b),rad(a))}
}
for(const a of [wormA0,wormA1]){
 const sg=a===wormA0?-1:1,n=[-Math.sin(a)*sg,0,Math.cos(a)*sg];
 quad(worm,wormSurface(wormHub,a,0),wormSurface(wr,a,0),wormSurface(wr,a,-wormFlangeT),wormSurface(wormHub,a,-wormFlangeT),wormEdge,n);
}
// Two shallow mold impressions visible on the tall-hub side.


// Marking on the outward (short hub) face, in the same area as the manual.
const markColor=[.085,.09,.095],markA=wormA0+.64,markR=11.2;
function markP(u,v){
 const r=markR+v,a=markA-u/r;return pos(r,a,wormFlangeY(a,r)-wormFlangeT-.025);
}
function markLine(u,v,x,y){
 const l=Math.hypot(x-u,y-v)||1,w=.095,du=-(y-v)*w/l,dv=(x-u)*w/l;
 quad(worm,markP(u+du,v+dv),markP(x+du,y+dv),markP(x-du,y-dv),markP(u-du,v-dv),markColor,[0,-1,0]);
}
const glyphs=[
 [[0,0,0,1.65],[0,1.65,1.0,1.65],[1.0,1.65,1.0,0],[1.0,0,0,0]],
 [[0,1.65,0,0],[0,0,1.0,0],[1.0,0,1.0,1.65]],
 [[0,1.65,1.0,1.65],[.5,1.65,.5,0]]
];
for(let j=0;j<3;j++)for(const [x,y,X,Y] of glyphs[j]){
 const u=-2.0+j*1.42;markLine(u+x,y-.7,u+X,Y-.7);
}

function clutchThreadPose(spread){
 const threadEnd=.29,t=Math.max(0,Math.min(1,spread/threadEnd));
 const angle=wormAssemblyAngle*(1-t);
 const relative=spread<=threadEnd?-dpMateDrop*t:-dpMateDrop-(27-dpMateDrop)*(spread-threadEnd)/(1-threadEnd);
 return {angle,relative};
}
const washer2Seat=wormBottom-.02-washerTop,assemblyBottom=washerBottom+washer2Seat;

/* 070-006-128: original distributor torsion spring assembly.
   QubicaAMF lists a 4 x 4 x .5 in envelope. The two photos show
   a cylindrical ~5-turn coil, straight chord hook, and square 12-point key.
   This is a visual reconstruction, not a calibrated spring simulation. */
const springOD=4*25.4*gearScale,springH=.5*25.4*gearScale,springWire=.64,springFreeR=springOD/2-springWire;
const springKeyHalf=11.8,springKeyT=1.15,springKeyOuter=10.15,springKeyInner=9.12;
const springSteel=[.57,.59,.61],springKeyMetal=[.26,.28,.29],springKeyEdge=[.20,.22,.23];
const springHookZ=28.05,springHookY=dpY(springHookZ,PI/2)-dpThickness-springWire-.04;
const springReleaseEnd=.18;
const springCl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function springMotion(spread){
 // First pull the centre key off the nut, then let it unwind by 3/4 turn.
 // The chord stays anchored until the spring has relaxed.
 const relaxed=springCl((spread-.035)/.095);
 const detach=springCl((spread-.13)/.05);
 // Lift the key completely past the OUT end of the shaft before it
 // unwinds or moves sideways. It cannot pass through the spindle tip.
 const liftDistance=Math.max(0,springHookY-(springH-2*springWire)-shaftTip+4.5);
 const lift=liftDistance*springCl(spread/.035)*(1-springCl((detach-.72)/.28));
 const nutQ=springCl((spread-springReleaseEnd)/.14);
 const core=springCl((spread-.32)/.68);
 const extract=springCl(detach/.72),clear=springCl((detach-.72)/.28);
 const slide=-38.8*extract*(1-clear);
 // No axial movement until the tip has exited BOTH slots.
 return {lift,relaxed,detach,core,extract,clear,slide,nutQ,offset:-24*clear-20*nutQ-180*core};
}
function springWireTube(buf,pts,r,col){
 const sides=12,rs=[];
 for(let i=0;i<pts.length;i++){
  const p=pts[i],d=unit(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));
  let u=unit(cross(d,Math.abs(d[1])<.96?[0,1,0]:[1,0,0])),v=unit(cross(d,u));
  const ring=[];
  for(let j=0;j<sides;j++){const a=j*TAU/sides,n=u.map((x,k)=>x*Math.cos(a)+v[k]*Math.sin(a));ring.push({p:p.map((x,k)=>x+r*n[k]),n})}
  rs.push(ring);
 }
 for(let i=0;i<rs.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides,a=rs[i][j],b=rs[i][k],c=rs[i+1][k],d=rs[i+1][j];quad(buf,a.p,b.p,c.p,d.p,col,a.n,b.n,c.n,d.n)}
 for(const i of [0,rs.length-1])for(let j=0;j<sides;j++){const a=rs[i][j],b=rs[i][(j+1)%sides];tri(buf,pts[i],a.p,b.p,col)}
}
// The actual bent chord threads behind the bridge separating the two
// plate slots. Positive axial direction is toward the inner face.
const springBridgeY=Math.max(...[-4,-2,0,2,4].map(x=>dpY(Math.hypot(x,springHookZ),Math.atan2(springHookZ,x))))+springWire+.17;
function springHookYAt(x){
 const t=springCl((12-Math.abs(x))/(12-6));
 const eased=t*t*(3-2*t);
 return springHookY+(springBridgeY-springHookY)*eased;
}
// Keyframes of a rigid hook withdrawal through the two oblong holes.
// Translation and tilt are interpolated; the physical bent wire is unchanged.
const hookRigidPath=[[0,0,0],[-2,0,0],[-4,0,10],[-5,0,10],[-6,0,15],[-16,0,15],[-17,-.5,15],[-18,-.5,15],[-19,-1,15],[-20,-1,15],[-21,-1.5,15],[-22,-2,15],[-22,-2.6,15],[-22,-3.0,5]];
const hookRigidDist=hookRigidPath.slice(1).map((p,i)=>Math.hypot(p[0]-hookRigidPath[i][0],p[1]-hookRigidPath[i][1],(p[2]-hookRigidPath[i][2])*.20));
const hookRigidTotal=hookRigidDist.reduce((sum,d)=>sum+d,0);
function hookRigidMotion(detach){
 const extract=springCl(detach/.72),clear=springCl((detach-.72)/.28);
 let dist=extract*hookRigidTotal,idx=0;
 while(idx<hookRigidDist.length-1&&dist>hookRigidDist[idx]){dist-=hookRigidDist[idx];idx++}
 const t=springCl(dist/hookRigidDist[idx]),a=hookRigidPath[idx],b=hookRigidPath[idx+1];
 const hold=springCl((clear-.45)/.55);
 const v=a.map((x,k)=>(x+(b[k]-x)*t)*(1-hold));
 return {dx:v[0],dy:v[1],theta:v[2]*PI/180,clear};
}
function springGeometry(relaxed=1,lift=0,detach=1){
 // Stretch the helix axially rather than lengthening or deforming its hook.
 // The first coil has constant radius and the bent terminal is moved rigidly.
 const turns=5.75-.75*relaxed,R=springFreeR;
 const ax=-Math.sqrt(Math.max(0,R*R-springHookZ*springHookZ)),a0=Math.atan2(springHookZ,ax);
 const a1=a0+turns*TAU,hy=springHookY,travel=springH-2*springWire;
 const pose=hookRigidMotion(detach),co=Math.cos(pose.theta),si=Math.sin(pose.theta);
 const rigid=(x,y)=>[pose.dx+x*co-(y-hy)*si,hy+pose.dy+x*si+(y-hy)*co,springHookZ];
 const anchor=rigid(ax,hy),slide=anchor[0]-ax,liftBase=anchor[1]-hy,tip=rigid(18.3,springHookYAt(18.3))[0];
 const pts=[],out=[];
 const add=(p)=>{if(!pts.length||Math.hypot(...sub(p,pts.at(-1)))>1e-7)pts.push(p)};
 const hookTrace=[],nHook=106;
 for(let i=0;i<=nHook;i++){
  const x=18.3+(ax-18.3)*i/nHook;
  const q=rigid(x,springHookYAt(x));hookTrace.push(q);add(q);
 }
 const N=540;
 // The base follows the terminal, while the remaining turns elongate
 // smoothly along the shaft. The hook never becomes a hanging tail.
 for(let i=0;i<=N;i++){const t=i/N,a=a0+turns*TAU*t;add(pos(R,a,hy+liftBase-(travel+lift)*t,slide,0))}
 const clipY=hy+liftBase-travel-lift,ca=Math.cos(a1),sa=Math.sin(a1),h=springKeyHalf;
 const local=(x,z,y=clipY)=>[slide+x*ca-z*sa,y,x*sa+z*ca];
 // Tangential exit and two 90-degree bends through the rolled key edges.
 // Smooth the first elbow and bend around the key corner.
 const bez=(p0,p1,p2,p3,n=14)=>{for(let i=1;i<=n;i++){const t=i/n,u=1-t;add(local(u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]))}};
 const l=h+.55;
 bez([R,0],[R,7],[R-3,l],[R-8,l]);
 add(local(-h+1.6,l));
 bez([-h+1.6,l],[-h-.4,l],[-l,h+.45],[-l,h-1.7],9);
 add(local(-l,-h+.7));
 springWireTube(out,pts,springWire,springSteel);
 // The sprung centre key has a double-hex socket, not a solid square.
 const K=48,outer=[],inner=[];
 for(let i=0;i<K;i++){
  const a=i*TAU/K,ro=h/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
  const f=(i%4)/4,ri=i%4===0?springKeyOuter:i%4===2?springKeyInner:(springKeyOuter+springKeyInner)/2;
  outer.push([ro*Math.cos(a),ro*Math.sin(a)]);inner.push([ri*Math.cos(a),ri*Math.sin(a)]);
 }
 const top=clipY+springKeyT/2,bottom=clipY-springKeyT/2;
 for(let i=0;i<K;i++){
  const j=(i+1)%K,oa=outer[i],ob=outer[j],ia=inner[i],ib=inner[j];
  const L=(q,y)=>local(q[0],q[1],y);
  for(const y of [top,bottom])quad(out,L(ia,y),L(oa,y),L(ob,y),L(ib,y),springKeyMetal,[0,y===top?1:-1,0]);
  quad(out,L(oa,bottom),L(ob,bottom),L(ob,top),L(oa,top),springKeyEdge);
  quad(out,L(ia,top),L(ib,top),L(ib,bottom),L(ia,bottom),springKeyEdge);
 }
 // Rolled retaining channels along two adjacent sides of stamped key.
 springWireTube(out,[local(-h+.9,l),local(h-.9,l)],1.30,springKeyMetal);
 springWireTube(out,[local(-l,-h+.9),local(-l,h-.9)],1.30,springKeyMetal);
 return {vertices:out,clipY,hookY:hy,radius:R,turns,angle:a1,hookTrace,slide,tip};
}

/* Remaining XLi EDGE clutch parts. Dimensions taken from the product
   specifications where available, other profiles visually reconstructed.
   835-582-002 = 5/8-18 hex jam nut.
   088-005-119 = double-D thrust washer.
   070-006-841 = 070-006-077 shaft with pin and retaining ring (manual 6-12). */
let nut=[],thrustWasher=[],mainShaft=[];
const finishMetal=[.60,.63,.65],finishEdge=[.42,.45,.48],finishDark=[.28,.30,.32];
const shaftR=5.74,shaftFlat=4.62,shaftTip=-32,shaftEnd=155.3;
const nutPitch=25.4/18*gearScale,nutAF=15/16*25.4*gearScale,nutH=.34*25.4*gearScale;
const nutTop=assemblyBottom-.025,nutBottom=nutTop-nutH,nutR=nutAF/Math.sqrt(3);
const shaftThreadLow=shaftTip+6.6,shaftThreadHigh=nutTop+.28;
const shaftFlatTop=sleeveHigh+2.1;
const loadedR=springFreeR,loadedA=Math.atan2(springHookZ,-Math.sqrt(loadedR*loadedR-springHookZ*springHookZ));
const nutInitialAngle=loadedA+5.75*TAU+PI;
const nutTravel=nutTop-shaftThreadLow+.12;
function threadRadius(y,a){
 const q=((y/nutPitch+a/TAU)%1+1)%1;
 const tri=1-Math.abs(2*q-1);
 return 5.10+.64*Math.min(1,Math.max(0,(tri-.08)/.84));
}
function polyR(a,r,n){
 const step=TAU/n,d=((a+step/2)%step+step)%step-step/2;
 return r*Math.cos(step/2)/Math.cos(step/2-Math.abs(d));
}
function ringSurface(buf,lo,hi,fn,col,rows=1,N=144,inside=false){
 // Cap dense surface samples for mobile GPU memory; retain knurl patterns.
 if(N<=192)N=Math.min(N,72);if(rows>4)rows=Math.ceil(rows*.67);
 for(let i=0;i<rows;i++){
  const y0=lo+(hi-lo)*i/rows,y1=lo+(hi-lo)*(i+1)/rows;
  for(let j=0;j<N;j++){
   const a=j*TAU/N,b=(j+1)*TAU/N;
   const A=pos(fn(y0,a),a,y0),B=pos(fn(y0,b),b,y0),C=pos(fn(y1,b),b,y1),D=pos(fn(y1,a),a,y1);let n=unit(cross(sub(B,A),sub(D,A)));if((dot(n,rad((a+b)/2))<0)!==inside)n=n.map(v=>-v);quad(buf,A,B,C,D,col,n);
  }
 }
}
function radialFace(buf,y,inFn,outFn,col,N=192,top=true){
 for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;quad(buf,pos(inFn(a),a,y),pos(outFn(a),a,y),pos(outFn(b),b,y),pos(inFn(b),b,y),col,[0,top?1:-1,0])}
}
// Parametric machined hex nut: the crown is a circular chamfer over six
// flats, the vertical corners have a small true radius, and the through
// bore is one continuous helical surface (not a cylinder hiding a ridge).
// Dimensions are in the same model units as the corresponding bolt.
function hexNutMesh({bottom,height,acrossFlats,pitch,minorRadius,majorRadius,
 threadOrigin=bottom,hand=1,crownDepth=height*.23,bottomDepth=height*.07,
 crownRadius=acrossFlats*.45,bottomRadius=acrossFlats*.49,
 cornerRadius=acrossFlats*.018,metal=[.61,.63,.65],boreMetal=[.55,.57,.59]}){
 const buf=[],top=bottom+height,R=acrossFlats/Math.sqrt(3),step=TAU/6,
  center=R-cornerRadius/Math.sin(PI/3),
  limit=Math.atan2(cornerRadius*.5,center+cornerRadius*Math.cos(PI/6));
 function roundedHex(a){
  const d=Math.abs(((a+step/2)%step+step)%step-step/2);
  return d<limit?center*Math.cos(d)+Math.sqrt(Math.max(0,cornerRadius*cornerRadius-center*center*Math.sin(d)**2)):polyR(a,R,6);
 }
 const outer=(y,a)=>Math.min(roundedHex(a),
  crownRadius+(R-crownRadius)*Math.min(1,Math.max(0,(top-y)/crownDepth)),
  bottomRadius+(R-bottomRadius)*Math.min(1,Math.max(0,(y-bottom)/bottomDepth)));
 const bore=(y,a)=>{
  const q=(y-threadOrigin)/pitch-hand*a/TAU,d=Math.abs(q-Math.round(q)),
   profile=majorRadius-(majorRadius-minorRadius)*Math.min(1,Math.max(0,(d-.035)/.285)),
   lead=majorRadius+pitch*.12-Math.min(y-bottom,top-y)*1.9;
  return Math.max(profile,lead);
 };
 // Include exact rounded corner tangencies as well as regularly sampled
 // angles; outer chamfer, end rings and thread share every angular seam.
 const angles=Array.from({length:73},(_,i)=>i*TAU/72);
 for(let i=0;i<6;i++)for(const d of [-limit,0,limit]){
  const a=i*step+d;
  angles.push((a+TAU)%TAU);
 }
 angles.sort((a,b)=>a-b);
 const A=angles.filter((a,i)=>i===0||a-angles[i-1]>1e-8);
 function sample(fn,y,a,inside,normalY=y){
  const r=fn(y,a),e=1e-5,ar=(fn(normalY,a+e)-fn(normalY,a-e))/(2*e),
   yr=(fn(normalY+e,a)-fn(normalY-e,a))/(2*e),
   rr=fn(normalY,a),n=unit([Math.cos(a)+ar/rr*Math.sin(a),-yr,Math.sin(a)-ar/rr*Math.cos(a)]);
  return [pos(r,a,y),inside?n.map(v=>-v):n];
 }
 function wall(fn,rows,col,inside){
  for(let i=0;i<rows.length-1;i++){
   const lo=rows[i],hi=rows[i+1],mid=(lo+hi)/2;
   // One-sided normals at end faces keep the annulus crisp, and at
   // slope transitions maintain a clean machined chamfer.
   const l=lo+(mid-lo)*1e-4,h=hi+(mid-hi)*1e-4;
   for(let j=0;j<A.length-1;j++){
    const a=A[j],b=A[j+1],v0=sample(fn,lo,a,inside,l),v1=sample(fn,lo,b,inside,l),
     v2=sample(fn,hi,b,inside,h),v3=sample(fn,hi,a,inside,h);
    quad(buf,v0[0],v1[0],v2[0],v3[0],col,v0[1],v1[1],v2[1],v3[1]);
   }
  }
 }
 const rows=[bottom];
 for(let i=1;i<=6;i++)rows.push(bottom+bottomDepth*i/6);
 rows.push(top-crownDepth);
 for(let i=1;i<=12;i++)rows.push(top-crownDepth+crownDepth*i/12);
 wall(outer,rows,metal,false);
 const count=Math.ceil(height/pitch*14);
 wall(bore,Array.from({length:count+1},(_,i)=>bottom+height*i/count),boreMetal,true);
 for(const y of [bottom,top]){
  const n=[0,y===top?1:-1,0];
  for(let j=0;j<A.length-1;j++){const a=A[j],b=A[j+1];
   quad(buf,pos(bore(y,a),a,y),pos(outer(y,a),a,y),pos(outer(y,b),b,y),pos(bore(y,b),b,y),metal,n);
  }
 }
 return buf;
}
const hexOuter=a=>polyR(a,nutR,6);
const nutOuter=(y,a)=>Math.min(hexOuter(a),nutR-.92+Math.min(1,Math.min(y-nutBottom,nutTop-y)/.68)*.92);
ringSurface(nut,nutBottom,nutBottom+.68,nutOuter,finishMetal,4,144);
ringSurface(nut,nutBottom+.68,nutTop-.68,nutOuter,finishMetal,1,144);
ringSurface(nut,nutTop-.68,nutTop,nutOuter,finishMetal,4,144);
const nutBoreFn=(y,a)=>Math.max(threadRadius(y,a+nutInitialAngle)+.11,5.8-Math.min(y-nutBottom,nutTop-y)*1.25);
ringSurface(nut,nutBottom,nutTop,nutBoreFn,finishEdge,Math.ceil(nutH/nutPitch*22),144,true);
for(const y of [nutBottom,nutTop])radialFace(nut,y,a=>nutBoreFn(y,a),a=>nutOuter(y,a),finishMetal,144,y===nutTop);
// The photographed washer is a thin, flat double-D ring, not a round bore.
const thrustR=25.4*gearScale/2,thrustT=1.25,thrustLow=sleeveHigh+.025,thrustHigh=thrustLow+thrustT,thrustBore=5.86,thrustFlat=4.81;
const thrustColour=[.255,.27,.28],thrustEdge=[.20,.22,.23];
const thrustInner=a=>Math.min(thrustBore,thrustFlat/Math.max(Math.abs(Math.cos(a)),1e-9));
ringSurface(thrustWasher,thrustLow,thrustHigh,(_,a)=>thrustInner(a),thrustEdge,1,192,true);
cylinder(thrustWasher,thrustR-.07,thrustR,thrustLow,thrustLow+.07,thrustEdge);
cylinder(thrustWasher,thrustR,thrustR,thrustLow+.07,thrustHigh-.07,thrustColour);
cylinder(thrustWasher,thrustR,thrustR-.07,thrustHigh-.07,thrustHigh,thrustEdge);
for(const y of [thrustLow,thrustHigh])radialFace(thrustWasher,y,thrustInner,()=>thrustR-.07,thrustColour,192,y===thrustHigh);
const shaftCol=[.52,.55,.57],shaftCut=[.41,.44,.46];
const flatShaft=a=>Math.min(shaftR,shaftFlat/Math.max(Math.abs(Math.cos(a)),1e-9));
ringSurface(mainShaft,shaftThreadHigh,shaftFlatTop,(_,a)=>flatShaft(a),shaftCol,1,192);
radialFace(mainShaft,shaftFlatTop,flatShaft,()=>shaftR,shaftCut);
const shaftThreadRadius=(y,a)=>Math.min(threadRadius(y,a),shaftFlat/Math.max(Math.abs(Math.cos(a)),1e-9));
ringSurface(mainShaft,shaftThreadLow,shaftThreadHigh,shaftThreadRadius,shaftCut,Math.ceil((shaftThreadHigh-shaftThreadLow)/nutPitch*22),144);
// Through-drilled round sections, including a real hole wall through the shaft.
function shaftHoleSection(y0,y1,hy,hr,r){
 const lo=hy-hr,hi=hy+hr,ang=Math.asin(hr/r);
 cylinder(mainShaft,r,r,y0,lo,shaftCol);cylinder(mainShaft,r,r,hi,y1,shaftCol);
 cylinder(mainShaft,r,r,lo,hi,shaftCol,false,ang,PI-ang);
 cylinder(mainShaft,r,r,lo,hi,shaftCol,false,PI+ang,TAU-ang);
 for(const a0 of [0,PI]){
  const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),b=a0+Math.asin(hr*u*q/r);return {i:pos(r,a,hy+hr*v),o:pos(r,b,hy+hr*v*q),ni:rad(a),no:rad(b)}};
  for(let j=0;j<48;j++){const a=point(j*TAU/48),b=point((j+1)*TAU/48);quad(mainShaft,a.i,a.o,b.o,b.i,shaftCol,a.ni,a.no,b.no,b.ni)}
 }
 for(let j=0;j<48;j++){
  const a=j*TAU/48,b=(j+1)*TAU/48;
  const H=(t,sign)=>{const z=hr*Math.cos(t);return [sign*Math.sqrt(r*r-z*z),hy+hr*Math.sin(t),z]};
  quad(mainShaft,H(a,1),H(b,1),H(b,-1),H(a,-1),finishDark);
 }
}
const tipR=5.22,tipAt=mainShaft.length;
shaftHoleSection(shaftTip+.35,shaftThreadLow,shaftTip+3.1,1.47,tipR);
cylinder(mainShaft,tipR-.26,tipR,shaftTip,shaftTip+.35,shaftCol);
annulus(mainShaft,tipR-.26,0,shaftTip,shaftCol,false);
radialFace(mainShaft,shaftThreadLow,()=>tipR,a=>shaftThreadRadius(shaftThreadLow,a),shaftCut,144);
radialFace(mainShaft,shaftThreadHigh,a=>flatShaft(a),a=>shaftThreadRadius(shaftThreadHigh,a),shaftCut,144);
// OEM 070-006-077 has two continuous flats through the threaded nose.
// The keyed washer passes over the tip without cutting through the thread.
for(let i=tipAt;i<mainShaft.length;i+=9)if(Math.abs(mainShaft[i])>shaftFlat){const sign=Math.sign(mainShaft[i]);mainShaft[i]=sign*shaftFlat;if(Math.abs(mainShaft[i+3])>.3&&Math.abs(mainShaft[i+4])<.8){mainShaft[i+3]=sign;mainShaft[i+4]=mainShaft[i+5]=0}}
const shaftBackShoulder=shaftEnd-9;
shaftHoleSection(shaftFlatTop,shaftFlatTop+90,96,1.85,shaftR);
shaftHoleSection(shaftFlatTop+90,shaftBackShoulder,130.5,1.58,shaftR);
// 070-006-077 shaft: the two rear fittings are individually catalogued.
// SH-62 (Waldes 5100-62): actual 5/8" shaft groove, with a .035" ring.
const rearR=shaftR,grooveY=shaftBackShoulder+1.1,shaftGrooveR=.588*25.4*gearScale/2,
 shaftGrooveW=.041*25.4*gearScale,shaftRingT=.035*25.4*gearScale,shaftRingY=grooveY+shaftGrooveW/2,
 shaftRingInner=shaftGrooveR+.025,shaftRingOuter=shaftRingInner+.080*25.4*gearScale;
let shaftRollPin=[],shaftRing=[],shaftPieceIds=['shaftbody','shaftrollpin','shaftring'];
const pinLen=.875*25.4*gearScale,pinNomR=.1875*25.4*gearScale/2,pinR=pinNomR-.04,pinY=shaftEnd-3.15;
cylinder(mainShaft,shaftR,rearR,shaftBackShoulder,grooveY,shaftCol);
cylinder(mainShaft,shaftGrooveR,shaftGrooveR,grooveY,grooveY+shaftGrooveW,shaftCut);
annulus(mainShaft,rearR,shaftGrooveR,grooveY,shaftCut,true);annulus(mainShaft,rearR,shaftGrooveR,grooveY+shaftGrooveW,shaftCut,false);
shaftHoleSection(grooveY+shaftGrooveW,shaftEnd-.35,pinY,pinR+.025,rearR);
cylinder(mainShaft,rearR,rearR-.25,shaftEnd-.35,shaftEnd,shaftCol);
annulus(mainShaft,rearR-.25,0,shaftEnd,shaftCol,true);
// Reusable slotted spring pin: end chamfers and both slit walls are
// actual geometry. Use the same profile family for both catalogue sizes.
function slottedPinMesh(length,r,wall,bevel,metal=[.22,.24,.26],edge=[.33,.35,.36]){
 const b=[],ri=r-wall,lo=-length/2,hi=length/2,
  a=.13+PI/2,A=TAU-.13+PI/2,prof=[[r-bevel,lo],[r,lo+bevel],[r,hi-bevel],[r-bevel,hi]];
 for(let j=0;j<prof.length-1;j++)cylinder(b,prof[j][0],prof[j+1][0],prof[j][1],prof[j+1][1],metal,false,a,A);
 cylinder(b,ri,ri,lo,hi,edge,true,a,A);
 annulus(b,r-bevel,ri,lo,edge,false,a,A);annulus(b,r-bevel,ri,hi,edge,true,a,A);
 for(const ang of [a,A])for(let j=0;j<prof.length-1;j++){
  const [r,y]=prof[j],[R,Y]=prof[j+1],sg=ang===a?1:-1;
  quad(b,pos(ri,ang,y),pos(r,ang,y),pos(R,ang,Y),pos(ri,ang,Y),edge,[sg*Math.sin(ang),0,-sg*Math.cos(ang)]);
 }
 return b;
}
// 913-437-140: 3/16 x 7/8, installed across the actual end hole.
{
 const b=slottedPinMesh(pinLen,pinR,.51,.22);
 for(let i=0;i<b.length;i+=9)shaftRollPin.push(b[i+1],pinY+b[i],b[i+2],b[i+4],b[i+3],b[i+5],b[i+6],b[i+7],b[i+8]);
}
/* 088-000-184: zinc hitch spring pin, 5/32 x 2-11/16 in.
   The straight leg goes through the cross-hole in the threaded-end tip;
   the bent leg rides outside the shaft, as in the manufacturer's photo. */
let hitchPin=[],hitchR=.148*25.4*gearScale/2,hitchY=shaftTip+3.1;
const hitchPath=[],hitchCol=[.64,.67,.69];
const hp=(x,z)=>[x,hitchY,z];
const pushH=(x,z)=>{hitchPath.push(hp(x,z))};
function hitchBezier(a,b,c,d,n=18){
 for(let i=1;i<=n;i++){const t=i/n,u=1-t;pushH(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1])}
}
pushH(-29,0);pushH(10.1,0);
// Large rounded pull-loop at the head.
hitchBezier([10.1,0],[16.2,0],[19.0,2.0],[19.0,5.9]);
hitchBezier([19.0,5.9],[19.0,9.6],[14.6,11.8],[9.0,11.8]);
hitchBezier([9,11.8],[5.1,11.8],[3.3,8.0],[-.1,7.0]);
hitchBezier([-.1,7.0],[-3.0,6.7],[-5.4,8.5],[-9.0,8.3]);
hitchBezier([-9.0,8.3],[-12.0,8.2],[-15.4,6.8],[-18.7,6.9]);
hitchBezier([-18.7,6.9],[-21.0,7.0],[-23.5,8.9],[-26.0,9.2]);
springWireTube(hitchPin,hitchPath,hitchR,hitchCol);
const hitchReleaseEnd=.07;
function fullClutchMotion(spread){
 const pull=springCl(spread/hitchReleaseEnd);
 const local=springCl((spread-hitchReleaseEnd)/(1-hitchReleaseEnd));
 const pose=springMotion(local);
 return {...pose,hitchPull:pull,hitchX:36.5*pull+51*springCl(local/.055),hitchYoffset:-18*springCl(local/.045)-465*pose.core,local};
}

// 070-007-138 Main Casting Assembly (XLi EDGE, drawing 6-11/6-12).
// Related OEM 070-006-136 photo and distributor video confirm the cast fork,
// reinforcement ribs, three parallel bearing axes, and vertical pivot.
// Proportions are visual, aligned to the existing 5/8-inch shaft model.
const castPieceIds=['basecast','castopen','castclosed','castthrust','castwasher','castspacer','castball','castringlarge','castringmed','castringsmall','castpin','castsleeve'],castPieces=Object.fromEntries(castPieceIds.map(id=>[id,[]]));
let mainCasting=[],castCol=[.67,.69,.70],castEdge=[.59,.61,.62],castMach=[.78,.79,.80],castSeal=[.20,.22,.23],castSteel=[.54,.57,.59];
// Orthographic video frame 2:00: main hub (72,162), cam (127,195),
// lower arm (170,247), pivot collar (73,236). Main bearing 1.375 in
// OD provides a local scale near .55 px/model unit. The front view at
// 2:32 and exposed shaft at 6:00/7:10 place both lower bearing housings
// toward the clutch side (not the opposite side).
const castNear=63,castFar=143,castCam=[100,-60],castArm=[178,-155],castCamNear=63,castCamFar=121;
function castCircle(x,z,r,N=48){return Array.from({length:N},(_,i)=>[x+r*Math.cos(i*TAU/N),z+r*Math.sin(i*TAU/N)])}
function castRoundSeam(P,r,z){
 P=P.filter((p,i)=>!i||dist2(p,P[i-1])>.045);
 if(dist2(P[0],P[P.length-1])<.045)P.pop();
 const out=[];
 for(let i=0;i<P.length;i++){
  const p=P[i],a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length];
  if(Math.abs(p[1]-z)<1e-8){out.push(p);continue}
  const da=dist2(p,a),db=dist2(p,b),t=Math.min(r,da*.32,db*.32),A=p.map((x,j)=>x+(a[j]-x)*t/da),B=p.map((x,j)=>x+(b[j]-x)*t/db);
  for(let k=0;k<=4;k++){const u=k/4,v=1-u;out.push([v*v*A[0]+2*u*v*p[0]+u*u*B[0],v*v*A[1]+2*u*v*p[1]+u*u*B[1]])}
 }
 return out;
}
function castFace(contours,lo,hi,col=castCol,bevel=.65,seam=null){
 // Swept rounded plate with genuine through holes and subtly beveled edges.
 const isSeam=p=>seam!==null&&Math.abs(p[1]-seam)<1e-8;
 const B=contours.map((P,i)=>insetContour(P,i?-bevel:bevel).map((q,k)=>i===0&&isSeam(P[k])?P[k]:q));
 planarFace(mainCasting,B,lo,col,false);planarFace(mainCasting,B,hi,col,true);
 for(let h=0;h<contours.length;h++){
  const P=contours[h],sign=Math.sign(area(P))*(h?-1:1),layers=[[B[h],lo],[P,lo+bevel],[P,hi-bevel],[B[h],hi]];
  for(let k=0;k<3;k++){const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let i=0;i<P.length;i++){const j=(i+1)%P.length,a=[...A[i]],b=[...A[j]],c=D[j],d=D[i],v=(p,t)=>[p[0],t,p[1]];
    if(h===0&&isSeam(P[i])&&isSeam(P[j]))continue;
    const n=unit(cross(sub(v(d,Y),v(a,y)),sub(v(b,y),v(a,y)))).map(t=>t*sign);
    quad(mainCasting,v(a,y),v(b,y),v(c,Y),v(d,Y),col,n);
   }
  }
 }
}
function castTube(cx,cz,lo,hi,ro,ri,col=castCol,axis='y',bevel=.45){
 // Local axis is y; rotate for the carriage tube and the vertical pivot.
 const map=(p)=>axis==='z'?[cx+p[0],cz+p[2],p[1]]:axis==='x'?[p[1],cx+p[0],cz+p[2]]:[cx+p[0],p[1],cz+p[2]];
 const norm=(p)=>axis==='z'?[p[0],p[2],p[1]]:axis==='x'?[p[1],p[0],p[2]]:p;
 const q=(a,b,c,d,m,na=null,nb=na,nc=na,nd=na)=>quad(mainCasting,map(a),map(b),map(c),map(d),m,na&&norm(na),nb&&norm(nb),nc&&norm(nc),nd&&norm(nd));
 const N=ro<1?16:ro<3?36:96;bevel=Math.min(bevel,(hi-lo)/3,(ro-ri)/3);
 const rings=[[ro-bevel,lo],[ro,lo+bevel],[ro,hi-bevel],[ro-bevel,hi]];
 for(let i=0;i<N;i++){
  const a=i*TAU/N,b=(i+1)*TAU/N,na=rad(a),nb=rad(b);
  for(let k=0;k<3;k++){const [r,y]=rings[k],[R,Y]=rings[k+1],s=(r-R)/(Y-y||1);q(pos(r,a,y),pos(r,b,y),pos(R,b,Y),pos(R,a,Y),col,unit([na[0],s,na[2]]),unit([nb[0],s,nb[2]]),unit([nb[0],s,nb[2]]),unit([na[0],s,na[2]]))}
  if(ri>0)q(pos(ri,a,lo),pos(ri,b,lo),pos(ri,b,hi),pos(ri,a,hi),col,rad(a,-1),rad(b,-1),rad(b,-1),rad(a,-1));
  for(const [y,sg] of [[lo,-1],[hi,1]])q(pos(ri,a,y),pos(ro-bevel,a,y),pos(ro-bevel,b,y),pos(ri,b,y),col,[0,sg,0]);
 }
}
// Keep actual mounting axis, independent mesh and removal path for every physical part.
function castPiece(id,dir,travel,stage,make){
 const at=mainCasting.length;make();const geo=mainCasting.splice(at);
 castPieces[id].push({geo,dir,travel,stage});
}
// Revolve a closed material cross-section. This creates a continuous
// cast/machined seat: a visible groove is an actual enlarged bore
// bounded by two axial shoulders, not an overlaid dark torus.
function castSeatProfile(cx,cz,P,axis='y',color=castCol,innerColor=castMach,innerFrom=Infinity){
 const N=112,map=(r,a,t)=>axis==='z'?[cx+r*Math.cos(a),cz+r*Math.sin(a),t]:[cx+r*Math.cos(a),t,cz+r*Math.sin(a)];
 const norm=(a,r,z)=>{const l=Math.hypot(r,z)||1;return axis==='z'?[r*Math.cos(a)/l,r*Math.sin(a)/l,z/l]:[r*Math.cos(a)/l,z/l,r*Math.sin(a)/l]};
 for(let j=0;j<P.length;j++){
  const A=P[j],B=P[(j+1)%P.length],dr=B[0]-A[0],dz=B[1]-A[1],c=j>=innerFrom?innerColor:color;
  if(Math.abs(dr)+Math.abs(dz)<1e-8)continue;
  for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;
   quad(mainCasting,map(A[0],a,A[1]),map(A[0],b,A[1]),map(B[0],b,B[1]),map(B[0],a,B[1]),c,norm(a,dz,-dr),norm(b,dz,-dr),norm(b,dz,-dr),norm(a,dz,-dr));
  }
 }
}
// Bore and groove dimensions retain installed HO-137 ring radius.
const castMedSeat={throat:12.75,groove:13.54,ringOuter:13.49,ringInner:11.91,width:1.10,ringT:1.00};
// OEM cross-reference 5008-212 (HOI-212): nominal 2.125" bore,
 // 2.251" groove, .086" groove width, .078" ring thickness.
const castLargeSeat={throat:2.125*25.4*gearScale/2,groove:2.251*25.4*gearScale/2,
 ringOuter:2.251*25.4*gearScale/2-.05,ringInner:17.10,width:.086*25.4*gearScale,ringT:.078*25.4*gearScale};
function castGroovedHousing(x,z,lo,hi,ro,bore,grooves,bevel=.60,axis='y'){
 const [r0,r1]=Array.isArray(bore)?bore:[bore,bore],inner=[[r0+.26,lo],[r0,lo+.26]];
 for(const {t,r,w} of grooves.slice().sort((a,b)=>a.t-b.t)){
  const a=t-w/2,b=t+w/2;
  inner.push([r0,a-.08],[r0+.08,a],[r,a],[r,b],[r0+.08,b],[r0,b+.08]);
 }
 inner.push([r1,hi-.26],[r1+.26,hi]);
 const P=[[ro-bevel,lo],[ro,lo+bevel],[ro,hi-bevel],[ro-bevel,hi],...inner.reverse()];
 castSeatProfile(x,z,P,axis,castCol,castMach,4);
}
function castBearing(x,z,y,thick=8.4,outer=12.65,inner=shaftR+.10,side=1){
 const a=y-thick/2,b=y+thick/2;
 castPiece('castball',[0,side,0],120,[.18,.50],()=>{
  castTube(x,z,a,b,outer,outer-1.4,castMach);
  castTube(x,z,a+.25,b-.25,inner+2.0,inner,castMach);
  castTube(x,z,a+.55,b-.55,outer-1.4,inner+2.0,castSeal,'y',.06);
 });
}
// Open-ended retaining ring: interrupted steel annulus with inward plier lugs
// and real pierced ends; no full ring masquerading as a circlip.
function castClip(x,z,y,ro,ri,id,axis,dir,travel,stage,out=null){
 // Actual standard parts: 5000-137 internal (HO), 5008-212 internal
 // inverted (HOI), 5100-37 external (SH). The OEM image of the last
 // two is explicitly generic; use the manufacturer's matching profiles.
 // Keep assembly seating radii. Rounded compact plier ears and small
 // as-mounted gap, not radial spikes with holes outside the contour.
 const small=id==='castringsmall'||id==='shaftring',medium=id==='castringmed',large=!small&&!medium,w=ro-ri,g=(large?.40:.18)*w,
  dark=[.17,.175,.18],P=[],outside=a=>small?ri+w*(.68+.32*(1-Math.cos(a))/2):ro,
  inside=a=>large?ro-w*(.95+.05*(1-Math.cos(a))/2):medium?ro-w*(.70+.30*(1-Math.cos(a))/2):ri;
 const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
 const a0=medium?Math.asin(g/ro):Math.asin(Math.min(.72,1.52*w/outside(0))),
  b0=medium?Math.asin(Math.min(.72,1.52*w/inside(0))):Math.asin(g/ri),
  O=polar(outside(a0),a0),I=polar(inside(b0),b0),
  Cx=small?ro+.12*w:medium?ri-.20*w:ro-.47*w,
  Cz=g+.68*w,hole=large?.10*25.4*gearScale/2:.30*w;
 function arc(from,to,radius){const arr=[];for(let j=0;j<=144;j++){const a=from+(to-from)*j/144;arr.push(polar(radius(a),a))}return arr}
 function bez(to,c1,c2,c3){const from=to[to.length-1];for(let j=1;j<=12;j++){const t=j/12,u=1-t;to.push([u*u*u*from[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*c3[0],u*u*u*from[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*c3[1]])}}
 // The facing ends are short, smooth punch profiles joined to the
 // tapered ring section. Keep the lug-hole centre in solid steel.
 const sign=medium?-1:1,A=medium?I:O,B=medium?O:I,upper=[A];
 bez(upper,[A[0]+sign*.28*w,A[1]],[Cx+sign*.45*w,large?Math.min(A[1]-.05*w,Cz+.70*w):Cz+.70*w],[Cx+sign*.52*w,large?Math.min(A[1]-.12*w,Cz+.40*w):Cz+.40*w]);
 bez(upper,[Cx+sign*.70*w,Cz+.12*w],[Cx+sign*.65*w,Cz-.33*w],[Cx+sign*.39*w,g+.10*w]);
 bez(upper,[Cx+sign*.25*w,g],[Cx-sign*.18*w,g],[Cx-sign*.36*w,g]);
 bez(upper,[B[0]+sign*.14*w,g],[B[0],g],B);
 // Upper path O -> I, mirrored lower path O -> I. Curves include
 // true small fillets; no generated outline self-intersects the bores.
 const U=medium?upper.slice().reverse():upper,L=U.map(([a,b])=>[a,-b]);
 P.push(...arc(a0,TAU-a0,outside),...L.slice(1),...arc(TAU-b0,b0,inside).slice(1),...U.slice().reverse().slice(1,-1));
 // HOI inverted tips may not project outside the installed bore groove.
 if(large)for(let i=0;i<P.length;i++){const r=Math.hypot(...P[i]);if(r>ro)P[i]=P[i].map(v=>v*ro/r)}
 const holes=[castCircle(Cx,Cz,hole,36),castCircle(Cx,-Cz,hole,36)];
 const make=()=>{
  const at=mainCasting.length,bevel=Math.min(.055,w*.045),half=id==='shaftring'?shaftRingT/2:small?.23:large?castLargeSeat.ringT/2:.5;
  castFace([P,...holes],y-half,y+half,dark,bevel);
  for(let i=at;i<mainCasting.length;i+=9){
   let p=mainCasting.slice(i,i+3),n=mainCasting.slice(i+3,i+6);
   if(axis==='z'){p=[x+p[0],z+p[2],p[1]];n=[n[0],n[2],n[1]]}
   else p=[x+p[0],p[1],z+p[2]];
   for(let k=0;k<3;k++){mainCasting[i+k]=p[k];mainCasting[i+3+k]=n[k]}
  }
 };
 if(out){const at=mainCasting.length;make();for(const v of mainCasting.splice(at))out.push(v)}
 else castPiece(id,dir,travel,stage,make);
}
// 919-005-600 external SH-62; same pierced, tapered profile family as
// the smaller retaining ring, but the 5/8" shaft groove and thickness.
castClip(0,0,shaftRingY,shaftRingOuter,shaftRingInner,'shaftring','y',[0,1,0],0,[0,1],shaftRing);
// Main-shaft, cam and arm axes were fitted against both isometric views
// on pages 6-11 and 6-12, at the same physical scale as the shaft bearings.
const forkJoin=-41;
const forkTop=[[-16.5,-41],[-16.5,-34],[-17,-19],[-17,-4],[-27,10],[-42,24],[-54,32],[-55,37],[-50,41],[-39,40],[-29,40],[-23,40],[-18,36],[-13,25],[-5,18],[5,17],[15,21],[32,41],[36,51],[46,53],[51,46],[45,39],[35,29],[22,10],[16,0],[15,-19],[16.5,-34],[16.5,-41],[-16.5,-41]];
const forkHoles=[castCircle(0,0,13.64),castCircle(-49,34,3.3,28),castCircle(-25,35,3.3,28),castCircle(40,46,3.3,28)];
for(const y of [castNear,castFar]){
 castFace([castRoundSeam(forkTop,2.5,forkJoin),...forkHoles],y-4.6,y+4.6,castCol,.9,forkJoin);
 castGroovedHousing(0,0,y-7.8,y+7.8,16.2,castMedSeat.throat,[-1,1].map(side=>({t:y+side*4.75,r:castMedSeat.groove,w:castMedSeat.width})),.45);
 castBearing(0,0,y,8.4,12.65,shaftR+.10,y===castNear?-1:1);
 for(const side of [-1,1])castClip(0,0,y+side*4.75,castMedSeat.ringOuter,castMedSeat.ringInner,'castringmed','y',[0,side,0],side===(y===castNear?-1:1)?170:27,[0,.22]);
 for(const [x,z] of [[-49,34],[-25,35],[40,46]]){
  // The forward eye supports the inner flange of the rear belt
  // runner as well as the outer guide/funnel. Its inside machined
  // collar seats against that flange; the Keps nut goes beyond it.
  const trayEye=x===40;
  const lo=trayEye&&y===castFar?135.5:y-5.6,hi=trayEye&&y===castNear?70.5:y+5.6;
  castTube(x,z,lo,hi,5.6,3.3,castCol,'y',.48);
 }
 for(const side of [-1,1]){
  const ribs=[
   [[-13.8,-36],[-13.8,-13],[-9.5,-14],[-9.5,-34],[-8,-37],[-12,-39]],
   [[10,-36],[10,-14],[13,-9],[14,-36],[12,-39]],
   [[-17,7],[-23,12],[-45,32],[-46,28],[-25,7],[-18,1]],
   [[13,7],[18,12],[36,42],[39,39],[25,16],[18,4]],
   [[-40,38],[-32,38],[-28,36],[-30,41],[-39,42]]
  ];
  for(const r of ribs)castFace([roundContour(r,1.4)],y+side*4.45-(side<0?2.6:0),y+side*4.45+(side>0?2.6:0),castCol,.55);
 }
}
// A single rounded U-shaped casting joins the two forks. Its bottom is
// continuous, with no rectangular slab or artificial separate legs.
const uNear=castNear-4.6,uFar=castFar+4.6;
const uProfile=castRoundSeam([[uNear,forkJoin],[uNear,-54],[uNear+2,-64],[uNear+7,-72],[uNear+15,-76],[uNear+25,-78],[uFar-25,-78],[uFar-15,-76],[uFar-7,-72],[uFar-2,-64],[uFar,-54],[uFar,forkJoin],[castFar-4.6,forkJoin],[castFar-4.6,-53],[castFar-7,-59],[castFar-12,-62],[castFar-20,-63],[castNear+20,-63],[castNear+12,-62],[castNear+7,-59],[castNear+4.6,-53],[castNear+4.6,forkJoin]],4.0,forkJoin);
{
 const at=mainCasting.length;
 castFace([uProfile],-16.5,16.5,castCol,1.4,forkJoin);
 // Profile coordinates are (shaft axis, vertical); thickness is x.
 for(let i=at;i<mainCasting.length;i+=9){[mainCasting[i],mainCasting[i+1]]=[mainCasting[i+1],mainCasting[i]];[mainCasting[i+3],mainCasting[i+4]]=[mainCasting[i+4],mainCasting[i+3]]}
}
// I-section cast ribs: tapered flanges and a central structural web rather
// than solid extruded slabs. The section axis follows each diagonal.
function castBeam(A,B,ya,yb,da,db,wa,wb,webA=8,webB=8,flange=4.7,trimA=0,trimB=0){
 const dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
 // Stop in the outer bearing boss, not inside the machined through-bore.
 const ring=(p,y,d,w,t,end)=>{
  const h=(end?Math.min(d,30):d)/2,b=w/2,c=t/2,f=Math.min(flange,h*.4);
  return roundContour([[-b,-h],[b,-h],[b,-h+f],[c,-h+f],[c,h-f],[b,h-f],[b,h],[-b,h],[-b,h-f],[-c,h-f],[-c,-h+f],[-b,-h+f]],1.25).map(([v,u])=>{
   const inset=end*Math.sqrt(Math.max(1,15.9*15.9-u*u));
   return [p[0]+nx*u+dx/len*inset,y+v,p[1]+nz*u+dz/len*inset]
  })
 };
 const p=ring(A,ya,da,wa,webA,trimA?1:0),q=ring(B,yb,db,wb,webB,trimB?-1:0);
 const center=[(A[0]+B[0])/2,(ya+yb)/2,(A[1]+B[1])/2];
 for(let i=0;i<p.length;i++){const j=(i+1)%p.length,a=p[i],b=p[j],c=q[j],d=q[i],n=unit(cross(sub(b,a),sub(d,a)));quad(mainCasting,a,b,c,d,castCol,n)}
 // End caps are buried in the bearing bosses/other webs. Only the exposed
 // I-profile side surfaces should be visible.
}
// Horizontal spring-post tab uses the same casting plane.
function castHorizontal(contours,z0,z1,col=castCol){
 const at=mainCasting.length;castFace(contours,z0,z1,col,.8);
 for(let i=at;i<mainCasting.length;i+=9){[mainCasting[i+1],mainCasting[i+2]]=[mainCasting[i+2],mainCasting[i+1]];[mainCasting[i+4],mainCasting[i+5]]=[mainCasting[i+5],mainCasting[i+4]]}
}
const pivotY=(castNear+castFar)/2;
// The diagonal reinforcement starts on the CLUTCH-side fork (video 7:00).
// The lower web meets the central pivot below the U, then the cam boss.
castBeam([6,-73],castCam,pivotY,(castCamNear+castCamFar)/2,27,27,62,60,9,10,5,0,14.7);
// The upper rib stays flush to the clutch-side fork until it has
// passed the rim of the newly added drive pulley; only then widens
// toward the lower bearing. This leaves the pulley clearance seen
// in the front view at 2:32.
const upperRibK=[13+(castCam[0]-13)*.64,-10+(castCam[1]+10)*.64];
castBeam([13,-10],upperRibK,castNear,castNear+1,23,28,12,16,8,8,4.4);
castBeam(upperRibK,castCam,castNear+1,(castCamNear+castCamFar)/2,28,31,16,62,8,11,4.4,0,14.7);
// Cam bearing seats share the axis but sit closer together than the pulley
// forks, exactly as shown by the two spacer/bearing stacks in drawing 6-12.
function castBearingHousing(x,z,lo,hi){
 castGroovedHousing(x,z,lo-6.35,hi+6.35,17.0,castMedSeat.throat,[{t:lo-4.75,r:castMedSeat.groove,w:castMedSeat.width},{t:hi+4.75,r:castMedSeat.groove,w:castMedSeat.width}],.85);
 castBearing(x,z,lo,8.4,12.65,shaftR+.10,-1);castBearing(x,z,hi,8.4,12.65,shaftR+.10,1);
 castClip(x,z,lo-4.75,castMedSeat.ringOuter,castMedSeat.ringInner,'castringmed','y',[0,-1,0],170,[0,.22]);
 castClip(x,z,hi+4.75,castMedSeat.ringOuter,castMedSeat.ringInner,'castringmed','y',[0,1,0],170,[0,.22]);
 castPiece('castspacer',[0,-1,0],78,[.48,.85],()=>castTube(x,z,lo+4.2,hi-4.2,8.7,shaftR+.22,castSteel,'y',.28));
}
castBearingHousing(...castCam,castCamNear,castCamFar);
// The lower projecting arm is the long, slightly tapered I-beam with full
// cylindrical hubs at both ends (not a broad solid block).
castBeam(castCam,castArm,(castCamNear+castCamFar)/2,(castCamNear+castCamFar)/2,35,31,62,59,8.8,8.8,5.4,14.6,14.6);
castBearingHousing(...castArm,castCamNear,castCamFar);
// Shared mounting axis for the carriage support tube and cast receiver.
// The 2:00 orthographic frame places the tube at roughly 19 degrees
// above horizontal; its mounting holes are transverse to that axis.
const carriageAngle=19*PI/180,carriageCos=Math.cos(carriageAngle),carriageSin=Math.sin(carriageAngle),
 carriageRootX=castCam[0]+2,carriageRootY=castCamFar-1,carriageRootZ=castCam[1]-40,
 carriageReceiverLength=66,carriageStart=2.5,carriageLength=19.5*25.4*gearScale,
 carriageOD=25.4*gearScale,carriageR=carriageOD/2,carriageBore=carriageR-1.42,
 carriageHoleR=3/8*25.4*gearScale/2+.06,
 carriageRootHoles=[16,58];
function carriageMap(p){return [carriageRootX+p[1]*carriageCos-p[2]*carriageSin,carriageRootY-p[0],carriageRootZ+p[1]*carriageSin+p[2]*carriageCos]}
function carriageNormal(p){return [p[1]*carriageCos-p[2]*carriageSin,-p[0],p[1]*carriageSin+p[2]*carriageCos]}
// Make real round holes through both opposite walls, not painted circles.
function carriageDrilled(buf,ro,ri,lo,hi,holes,hr,col,edge,blind=false){
 const base=buf.length;
 for(const r of [ro,ri]){
  const inside=r===ri,sg=inside?-1:1,da=Math.asin(hr/r);let y=lo;
  for(const h of holes){
   cylinder(buf,r,r,y,h-hr,col,inside);
   cylinder(buf,r,r,h-hr,h+hr,col,inside,da,PI-da);
   cylinder(buf,r,r,h-hr,h+hr,col,inside,PI+da,TAU-da);
   for(const a0 of [0,PI]){
    const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),b=a0+Math.asin(hr*u*q/r);return {i:pos(r,a,h+hr*v),o:pos(r,b,h+hr*v*q),ni:rad(a,sg),no:rad(b,sg)}};
    for(let j=0;j<48;j++){const a=point(j*TAU/48),b=point((j+1)*TAU/48);quad(buf,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
   }
   y=h+hr;
  }
  cylinder(buf,r,r,y,hi,col,inside);
 }
 for(const h of holes)for(const side of [-1,1])for(let j=0;j<48;j++){
  const a=j*TAU/48,b=(j+1)*TAU/48,p=(r,t)=>{const z=hr*Math.cos(t);return [side*Math.sqrt(r*r-z*z),h+hr*Math.sin(t),z]};
  quad(buf,p(ro,a),p(ri,a),p(ri,b),p(ro,b),edge);
 }
 annulus(buf,ro,blind?0:ri,lo,edge,false);annulus(buf,ro,ri,hi,edge,true);
 if(blind)annulus(buf,ri,0,lo+.85,col,true);
 for(let i=base;i<buf.length;i+=9){const p=carriageMap(buf.slice(i,i+3)),n=carriageNormal(buf.slice(i+3,i+6));for(let k=0;k<3;k++){buf[i+k]=p[k];buf[i+3+k]=n[k]}}
}
// The rounded root physically joins the angled receiver to the arm;
// the receiver is drilled along the exact same two transverse axes
// as its matching inserted tube.
castFace([roundContour([[94,-75],[109,-74],[124,-81],[125,-95],[116,-106],[100,-101],[93,-88]],3)],castCamFar-16,castCamFar+5,castCol,1.2);
carriageDrilled(mainCasting,16.0,carriageR+.12,0,carriageReceiverLength,carriageRootHoles,carriageHoleR+.10,castCol,castMach,true);
// Central pivot: OEM 400-088-121-01 p49 lists the two identical
// 1.25 x 1.50 x 1.00 inch drawn cups and 1.25 x 1.92 x .08 thrust.
const pivotIn=25.4*gearScale,pivotCupOD=1.50*pivotIn/2,pivotCupID=1.25*pivotIn/2,pivotCupL=1.00*pivotIn,
 pivotCupSeat=pivotCupOD+.055,pivotShaftClear=pivotCupID+.30,
 pivotThrustRi=1.252*pivotIn/2,pivotThrustRo=1.917*pivotIn/2,pivotThrustT=.08*pivotIn,
 pivotWasherT=1.40,pivotRingZ=-145.4,
 pivotStackBottom=pivotRingZ+castLargeSeat.ringT/2+.03,
 pivotStackTop=pivotStackBottom+2*pivotWasherT+pivotThrustT,
 pivotPocketFloor=pivotStackTop+.03,
 pivotLowerLo=pivotPocketFloor+.03,pivotLowerHi=pivotLowerLo+pivotCupL,
 pivotUpperHi=-62.55,pivotUpperLo=pivotUpperHi-pivotCupL;
// Machine a genuine stepped pivot passage through the cast U-shaped web
// and the start of the diagonal rib. Earlier the web was a solid slab
// intersecting the closed cup. Clip triangles against the convex bore
// prism, retaining and triangulating all exterior pieces; do not delete
// whole intersected triangles. The integral sleeve below supplies its
// actual bore wall and counterbored seat surfaces.
function clipPivotPassage(buf,rad,z0,z1){
 const N=96,cx=-2,cy=pivotY,m=rad*Math.cos(PI/N),eps=1e-7,
  mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function split(P,f){
  const a=[],b=[];
  for(let i=0;i<P.length;i++){
   const A=P[i],B=P[(i+1)%P.length],u=f(A),v=f(B);
   if(u>=-eps)a.push(A);if(u<=eps)b.push(A);
   if((u>eps&&v<-eps)||(u<-eps&&v>eps)){const Q=mix(A,B,u/(u-v));a.push(Q);b.push(Q)}
  }
  return [a,b];
 }
 const out=[];
 const put=P=>{for(let k=1;k+1<P.length;k++){
  const a=P[0],b=P[k],c=P[k+1],dx=b.slice(0,3).map((x,j)=>x-a[j]),dy=c.slice(0,3).map((x,j)=>x-a[j]);
  if(Math.hypot(...cross(dx,dy))<1e-8)continue;
  for(const v of [a,b,c])out.push(...v.slice(0,3),...unit(v.slice(3,6)),...v.slice(6,9));
 }};
 for(let i=0;i<buf.length;i+=27){
  const P=[buf.slice(i,i+9),buf.slice(i+9,i+18),buf.slice(i+18,i+27)],
   x=P.map(p=>p[0]),y=P.map(p=>p[1]),z=P.map(p=>p[2]);
  if(Math.max(...x)<cx-rad||Math.min(...x)>cx+rad||Math.max(...y)<cy-rad||Math.min(...y)>cy+rad||Math.max(...z)<z0||Math.min(...z)>z1){out.push(...P.flat());continue}
  let p=P,o;
  [p,o]=split(p,v=>v[2]-z0);put(o);if(p.length<3)continue;
  [p,o]=split(p,v=>z1-v[2]);put(o);if(p.length<3)continue;
  for(let j=0;j<N&&p.length>=3;j++){
   const a=(j+.5)*TAU/N,cs=Math.cos(a),sn=Math.sin(a);
   [p,o]=split(p,v=>m-(v[0]-cx)*cs-(v[1]-cy)*sn);put(o);
  }
 }
 buf.length=0;for(const v of out)buf.push(v);
}
clipPivotPassage(mainCasting,pivotCupSeat,pivotUpperLo-.05,-54.5);
clipPivotPassage(mainCasting,pivotShaftClear,pivotLowerHi,pivotUpperLo-.05);
clipPivotPassage(mainCasting,pivotCupSeat,pivotPocketFloor,pivotLowerHi);
{
 const lo=-137,hi=pivotUpperHi+.10,bore=pivotCupSeat,k=pivotShaftClear;
 // Same exterior diameter/axis; extend the upper seat into the U.
 const P=[[18.3,lo],[19.3,lo+1.0],[19.3,-74],[19.3,hi-.72],[18.58,hi],
  [bore+.20,hi],[bore,hi-.20],[bore,pivotUpperLo-.04],
  [k,pivotUpperLo-.22],[k,pivotLowerHi+.20],[bore,pivotLowerHi+.03],
  [bore,lo+.16],[bore+.16,lo]];
 castSeatProfile(-2,pivotY,P,'z',castCol,castMach,5);
}
// The thrust cavity accepts the real 5008-212 retaining ring. Its
// machined counterbore and shoulder register the floating thrust stack
// on the 1.25" pivot shaft; the ring actually overlaps the lower washer.
{
 const {throat:r,groove:g,width:w}=castLargeSeat,c=pivotRingZ,a=c-w/2,b=c+w/2,
  inner=[[r+.23,-146.9],[r,-146.67],[r,a-.08],[r+.08,a],[g,a],[g,b],[r+.08,b],[r,b+.08],
   [r,pivotPocketFloor-.06],[r-.06,pivotPocketFloor],[pivotCupSeat,pivotPocketFloor],
   [pivotCupSeat,-134.75],[pivotCupSeat+.20,-134.5]],
  P=[[22.65,-146.9],[23.2,-146.35],[23.2,-135.10],[22.60,-134.5],...inner.reverse()];
 castSeatProfile(-2,pivotY,P,'z',castCol,castMach,4);
}
// Open and closed needle cups have thin steel shells and visible internal
// cylindrical rollers, rather than the earlier generic solid sleeves.
function castNeedleCup(id,lo,hi,closed,dir){
 castPiece(id,dir,closed?55:30,[.52,.88],()=>{
  // OEM 070006075/76 and Torrington B/M full-complement construction:
  // the bearing is a single thin drawn steel shell with inward formed
  // retaining lips, not a thick machined ring plus a fictitious cage.
  // Keep the installed diameter & axial envelope from the assembly.
  const R=pivotCupOD,track=R-.495,needleR=(track-pivotCupID-.018)/2,needlePitchR=track-needleR-.012,
   rmap=r=>r===0?0:r<8.15?r/8.15*(R-(9.26-8.15)*1.15):R-(9.26-r)*1.15,
   wall=[.49,.51,.53],polish=[.69,.71,.72],inner=[.30,.31,.32],rollers=[.66,.68,.70],
   lip=[[track,lo+.64],[8.81,lo+.52],[8.70,lo+.42],[8.56,lo+.36],[8.33,lo+.31],[8.17,lo+.25],[8.15,lo+.15],[8.25,lo+.07],[8.60,lo],[8.88,lo+.025],[9.04,lo+.09],[9.16,lo+.20],[9.23,lo+.34],[R,lo+.52]];
  let P=lip.slice();
  if(!closed){
   P=P.concat(lip.slice().reverse().map(([r,z])=>[r,hi-(z-lo)]));
  }else{
   // The floor and curved heel are integral with the drawn cup.
   // The inner bottom has a shallow concentric pressed relief, as
   // visible behind the needles in the original product photograph.
   P.push([R,hi-.74],[9.24,hi-.56],[9.16,hi-.36],[9.02,hi-.18],[8.80,hi-.07],
    [8.50,hi],[7.52,hi],[6.90,hi-.03],[6.60,hi-.13],[6.40,hi-.15],[0,hi-.15],
    [0,hi-.61],[6.40,hi-.61],[6.60,hi-.59],[6.90,hi-.49],[7.52,hi-.44],
    [8.39,hi-.47],[8.62,hi-.57],[8.76,hi-.72],[track,hi-.89]);
  }
  // Sweep the full formed cross-section with continuous surface normals.
  // The end lips and heel are metal geometry, not separate painted lines.
  // Convert the detailed pressed-lip section into the measured diameter.
  // Profile helpers above use the original normalized radial coordinates.
  P=P.map(([r,z])=>[rmap(r===R?9.26:r===track?8.83:r),z]);
  const N=144,norm=(k,a)=>{
   const A=P[(k+P.length-1)%P.length],B=P[(k+1)%P.length],r=B[0]-A[0],z=B[1]-A[1],
    L=Math.hypot(r,z)||1;
   return [z/L*Math.cos(a),z/L*Math.sin(a),-r/L];
  };
  const v=([r,z],a)=>[-2+r*Math.cos(a),pivotY+r*Math.sin(a),z];
  for(let j=0;j<P.length;j++){
   const k=(j+1)%P.length,A=P[j],B=P[k],z=(A[1]+B[1])/2,r=(A[0]+B[0])/2;
   const end=z<lo+.66||z>hi-.9,c=end?polish:r>9.15?wall:inner;
   for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;
    quad(mainCasting,v(A,a),v(A,b),v(B,b),v(B,a),c,norm(j,a),norm(j,b),norm(k,b),norm(k,a));
   }
  }
  // Full complement: 40 nearly tangent needles, with small running
  // clearance and flat crowned ends held behind the formed shell lips.
  // No fictitious broad washer or cage; OEM photos show no separate cage.
  const n=43,needleLo=lo+.77,needleHi=hi-(closed?.96:.77);
  for(let j=0;j<n;j++){
   const a=j*TAU/n,cx=-2+needlePitchR*Math.cos(a),cy=pivotY+needlePitchR*Math.sin(a);
   castTube(cx,cy,needleLo,needleHi,needleR,0,rollers,'z',.10);
  }
 });
}
castNeedleCup('castopen',pivotLowerLo,pivotLowerHi,false,[0,0,-1]);
castNeedleCup('castclosed',pivotUpperLo,pivotUpperHi,true,[0,0,1]);
// Hardened thrust washers match the measured raceway proportions in the
// OEM 073 photograph. Their thickness remains a visual estimate.
const pivotBearingLo=pivotStackBottom+pivotWasherT,pivotBearingHi=pivotBearingLo+pivotThrustT;
castPiece('castwasher',[0,0,-1],62,[.27,.55],()=>castTube(-2,pivotY,pivotBearingHi,pivotStackTop,pivotThrustRo+.10,pivotThrustRi,castSteel,'z',.09));
castPiece('castthrust',[0,0,-1],105,[.20,.48],()=>{
 const lo=pivotBearingLo,hi=pivotBearingHi,ri=pivotThrustRi,ro=pivotThrustRo,
  inner=ri+.72,outer=ro-.72,r=.5*pivotThrustT-.025,mid=(lo+hi)/2,n=37;
 for(const [R,I] of [[ro,outer],[inner,ri]])castTube(-2,pivotY,lo+.26,hi-.26,R,I,castSeal,'z',.08);
 // Radial needle rollers with a real stamped separator web between
 // neighbouring pockets, as plainly visible on OEM 070-006-074.
 for(let j=0;j<n;j++){
  const a=j*TAU/n,cs=Math.cos(a),sn=Math.sin(a),at=mainCasting.length;
  castTube(0,0,inner+.03,outer-.03,r,0,castMach,'y',.06);
  for(let i=at;i<mainCasting.length;i+=9){const [x,y,z,nx,ny,nz]=mainCasting.slice(i,i+6);
   const p=[-2+y*cs+x*sn,pivotY+y*sn-x*cs,mid+z],v=[ny*cs+nx*sn,ny*sn-nx*cs,nz];
   for(let k=0;k<3;k++){mainCasting[i+k]=p[k];mainCasting[i+3+k]=v[k]}
  }
  const b=a+PI/n,c=Math.cos(b),d=Math.sin(b),q=(r,t,z)=>[-2+r*c+t*d,pivotY+r*d-t*c,z],
   A=q(inner-.03,-.24,mid-.24),B=q(outer+.03,-.24,mid-.24),C=q(outer+.03,.24,mid-.24),D=q(inner-.03,.24,mid-.24),
   E=q(inner-.03,-.24,mid+.24),F=q(outer+.03,-.24,mid+.24),G=q(outer+.03,.24,mid+.24),H=q(inner-.03,.24,mid+.24);
  for(const face of [[A,B,C,D],[E,H,G,F],[A,E,F,B],[B,F,G,C],[C,G,H,D],[D,H,E,A]])quad(mainCasting,...face,castSeal);
 }
});
castPiece('castwasher',[0,0,-1],150,[.09,.38],()=>castTube(-2,pivotY,pivotStackBottom,pivotBearingLo,pivotThrustRo+.10,pivotThrustRi,castSteel,'z',.09));
castClip(-2,pivotY,pivotRingZ,castLargeSeat.ringOuter,castLargeSeat.ringInner,'castringlarge','z',[0,0,-1],190,[0,.19]);
// Lateral support boss at the lower pivot, facing the clutch side.
castTube(-7,-128,pivotY-48,pivotY-15,9.0,5.87,castCol,'y',.55);
// Spring post 070-006-082 with sleeve 000-026-081 and retaining rings.
// The owner's highlighted side view and figure 6-12 show a thin tab
// extending toward the far side of the shaft; its roller sits ON TOP.
const springPostX=-2,springPostY=pivotY+33,postBottom=-106.5,postTop=-85.5;
{
 const at=mainCasting.length;
 castHorizontal([roundContour([[-10,pivotY+11],[7,pivotY+11],[8,pivotY+23],[6,pivotY+35],[3,pivotY+39],[-6,pivotY+39],[-10,pivotY+32],[-11,pivotY+21]],2.2),castCircle(springPostX,springPostY,3.55,32)],-103,-99.4);
 const postTab=mainCasting.splice(at);
 clipPivotPassage(postTab,pivotShaftClear,-104,-98.5);
 for(const v of postTab)mainCasting.push(v);
}
castPiece('castpin',[0,0,-1],55,[.48,.82],()=>{
 const r=3.48,g=3.13,half=.30;
 const P=[[3.32,postBottom],[r,postBottom+.16]];
 for(const c of [-104.1,-86.4])P.push([r,c-half-.04],[r-.04,c-half],[g,c-half],[g,c+half],[r-.04,c+half],[r,c+half+.04]);
 P.push([r,postTop-.16],[3.32,postTop],[0,postTop],[0,postBottom]);
 castSeatProfile(springPostX,springPostY,P,'z',castSteel,castSteel);

 // Narrow grooves at both ends accept the two retaining rings.
});
castPiece('castsleeve',[0,0,1],35,[.22,.50],()=>{
 const black=[.24,.25,.26];
 castTube(springPostX,springPostY,-99.25,-87.5,5.25,3.56,black,'z',.4);
 castTube(springPostX,springPostY,-88.6,-86.9,5.8,3.56,black,'z',.18);
 castTube(springPostX,springPostY,-90,-88.6,5.5,3.56,black,'z',.12);
});
castClip(springPostX,springPostY,-86.4,4.45,3.15,'castringsmall','z',[0,0,1],64,[0,.18]);
castClip(springPostX,springPostY,-104.1,4.45,3.15,'castringsmall','z',[0,0,-1],64,[0,.18]);

// The video is decisive about handedness: with the clutch facing the viewer
// on the right, the long distributor arm projects LEFT and the pair of
// mounting ears is on the opposite side from its single ear. Orient the
// casting in the existing shaft coordinate system accordingly.
castPieces.basecast.push({geo:mainCasting,dir:[0,0,0],travel:0,stage:[0,1]});
for(const list of Object.values(castPieces))for(const {geo} of list)for(let i=0;i<geo.length;i+=9){geo[i]=-geo[i];geo[i+3]=-geo[i+3]}


// 070-006-061 Cam Support Shaft / 070-006-049 Arm Shaft.
// Both journals mount in the two 000-024-679 bearings and 070-006-064
// spacer. The shoulder clamps the far INNER ring, and the 5/16-18
// tapped blind hole takes the separate 809-857-080 screw and washer
// at the near end (figure 6-11). Pull toward +y once those are removed.
// Axes are already in the reflected world coordinate system.
let camShaft=[],armShaft=[],camArmShaftFace=castCamNear-3.95,
 camArmShaftShoulder=castCamFar+3.95,camArmShaftR=shaftR+.04,
 camArmShaftAxes={camshaft:[-castCam[0],castCam[1]],armshaft:[-castArm[0],castArm[1]]};
function buildCamArmShaft(buf,axis,isCam){
 const [X,Z]=axis,lo=camArmShaftFace,shoulder=camArmShaftShoulder,journal=camArmShaftR,
  collarStart=shoulder+.85,collarLength=isCam?20.5:7.9,collarEnd=collarStart+collarLength,
  maleR=.5*25.4*gearScale/2,malePitch=25.4*gearScale/13,neck=isCam?15.3:11.2,
  th0=collarEnd+neck,th1=th0+(isCam?12.8:10.8),major=maleR,minor=major-.64*malePitch,
  boreR=5/16*25.4*gearScale/2,borePitch=25.4*gearScale/18,boreMinor=boreR-.61*borePitch,boreOrigin=lo-25.4*gearScale/16,
  boreDepth=10.2,mouthR=boreR+.24,
  dark=[.235,.245,.25],bright=[.33,.345,.355],threadSteel=[.27,.28,.29],N=96;
 const p=(r,a,y)=>[X+r*Math.cos(a),y,Z+r*Math.sin(a)];
 const n=(a,dr,dy,sign=1)=>unit([Math.cos(a)*dy*sign,-dr*sign,Math.sin(a)*dy*sign]);
 function skin(r0,y0,r1,y1,col=dark){
  if(Math.abs(y1-y0)+Math.abs(r1-r0)<1e-8)return;
  for(let j=0;j<N;j++){const a=j*TAU/N,b=(j+1)*TAU/N;
   quad(buf,p(r0,a,y0),p(r0,b,y0),p(r1,b,y1),p(r1,a,y1),col,n(a,r1-r0,y1-y0),n(b,r1-r0,y1-y0),n(b,r1-r0,y1-y0),n(a,r1-r0,y1-y0));
  }
 }
 function ring(y,ro,ri,col,sign){
  for(let j=0;j<N;j++){const a=j*TAU/N,b=(j+1)*TAU/N;quad(buf,p(ri,a,y),p(ro,a,y),p(ro,b,y),p(ri,b,y),col,[0,sign,0])}
 }
 // Polished ground journal and shallow relief shoulder, not a shaft
 // paint strip or cylinder through the bearings' smaller tapped hole.
 skin(journal-.28,lo,journal,lo+.28,bright);skin(journal,lo+.28,journal,shoulder-.10,dark);
 skin(journal,shoulder-.10,journal-.12,shoulder,dark);
 ring(lo,journal-.28,mouthR,bright,-1);
 skin(journal-.12,shoulder,7.05,shoulder,bright);
 skin(7.05,shoulder,7.05,collarStart,bright);
 // Cam collar is an elongated round wrench body with two milled
 // flats. Arm collar is a short true six-sided hex, as in OEM photos.
 const C=isCam?9.05:8.75,fl=isCam?7.24:0,
  shape=(a,r)=>isCam?Math.min(r,fl*r/C/Math.max(Math.abs(Math.sin(a)),1e-8)):
   r*Math.cos(PI/6)/Math.cos(((a+PI/6)% (PI/3))-PI/6),
  contour=(a,y,r)=>p(shape(a,r),a,y);
 const levels=[[collarStart, C-.46],[collarStart+.58,C],[collarEnd-.52,C],[collarEnd,C-.40]];
 for(let k=0;k<levels.length-1;k++)for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N,[y,r]=levels[k],[Y,R]=levels[k+1],A=contour(a,y,r),B=contour(b,y,r),D=contour(b,Y,R),E=contour(a,Y,R);
  let v=unit(cross(sub(B,A),sub(E,A)));if(v[0]*Math.cos(a)+v[2]*Math.sin(a)<0)v=v.map(x=>-x);
  // Cylindrical portions of the broad D-flat body stay visibly smooth,
  // and actual wrench faces remain flat planes.
  if(isCam&&k===1){const normal=(P)=>Math.abs(Math.abs(P[2]-Z)-fl)<.04?[0,0,Math.sign(P[2]-Z)]:unit([P[0]-X,0,P[2]-Z]);quad(buf,A,B,D,E,dark,normal(A),normal(B),normal(D),normal(E))}
  else quad(buf,A,B,D,E,dark,v);
 }
 for(const [y,r,ri,sign] of [[collarStart,C-.46,7.05,-1],[collarEnd,C-.40,major,1]])for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N;
  quad(buf,p(Math.min(ri,shape(a,r)),a,y),contour(a,y,r),contour(b,y,r),p(Math.min(ri,shape(b,r)),b,y),bright,[0,sign,0]);
 }
 skin(major,collarEnd,major,th0-.22,dark);
 // Continuous geometric threads: external 1/2"-13 visual estimate
 // (the documented mating locknut is 1/2-13); internal 5/16"-18
 // is verified by 809-857-080 in the parts list.
 const frac=x=>x-Math.floor(x),
 triProfile=t=>Math.max(0,Math.min(1,1.13-Math.abs(t-.5)/.365)),
 outside=(a,y)=>{
  const u=(y-th0)/malePitch-a/TAU,t=frac(u),base=minor+(major-minor)*triProfile(t),
   head=Math.min(1,Math.max(0,(y-(th0-.22))/.75)),tail=Math.min(1,Math.max(0,(th1-y)/.65));
  return major+(base-major)*head-(1-tail)*.42;
 },
 inside=(a,y)=>{
  const q=(y-boreOrigin)/borePitch-a/TAU,d=Math.abs(q-Math.round(q)),
   r=boreR-(boreR-boreMinor)*Math.max(0,Math.min(1,(d-.045)/.255))+.075,
   k=Math.min(1,Math.max(0,(y-lo)/.42));return mouthR+(r-mouthR)*k;
 };
 function threaded(field,y0,y1,pitch,inward=false){
  const steps=Math.ceil((y1-y0)/pitch*11),nseg=72;
  for(let i=0;i<steps;i++){
   const y=y0+(y1-y0)*i/steps,Y=y0+(y1-y0)*(i+1)/steps;
   for(let j=0;j<nseg;j++){
    const a=j*TAU/nseg,b=(j+1)*TAU/nseg,A=p(field(a,y),a,y),B=p(field(b,y),b,y),D=p(field(b,Y),b,Y),E=p(field(a,Y),a,Y);
    let v=unit(cross(sub(B,A),sub(E,A))),sg=v[0]*Math.cos(a)+v[2]*Math.sin(a)>0;
    if(sg===inward)v=v.map(q=>-q);quad(buf,A,B,D,E,threadSteel,v);
   }
  }
 }
 threaded(outside,th0-.22,th1,malePitch);
 // Face is solid at external end, with the manufactured lead chamfer.
 // Use the last actual thread boundary so there is no tip gap.
 for(let j=0;j<72;j++){const a=j*TAU/72,b=(j+1)*TAU/72;tri(buf,p(0,a,th1),p(outside(a,th1),a,th1),p(outside(b,th1),b,th1),bright,[0,1,0]);}
 threaded(inside,lo,lo+boreDepth,borePitch,true);
 // A blind drill's conical end closes the screw hole only after the tap.
 for(let j=0;j<72;j++){const a=j*TAU/72,b=(j+1)*TAU/72,A=p(inside(a,lo+boreDepth),a,lo+boreDepth),B=p(inside(b,lo+boreDepth),b,lo+boreDepth),C=p(0,a,lo+boreDepth+1.55);tri(buf,A,C,B,[.17,.18,.19]);}
 return {axis,from:lo,shoulder,collarEnd,to:th1,boreDepth,journalR:journal,extract:[0,1,0]};
}
const camShaftInfo=buildCamArmShaft(camShaft,camArmShaftAxes.camshaft,true),armShaftInfo=buildCamArmShaft(armShaft,camArmShaftAxes.armshaft,false);

// 070-006-666: rear distributor belt-drive pulley. The exact AMF product
// photo and another face-on photo show four radial ribs, a recessed web,
// black molded body and a metal-lined hub. Video 2:32 confirms the width
// relative to the fork opening, including the crown at the belt surface.
let beltPulley=[],pulleyMid=(castNear+castFar)/2,pulleyR=54.7,pulleyWidth=57,
 pulleyLo=pulleyMid-pulleyWidth/2,pulleyHi=pulleyMid+pulleyWidth/2,
 pulleyInner=51.6,pulleyBore=shaftR+.11,pulleyHubRo=11.0,pulleyHubLo=castNear+8.05,pulleyHubHi=castFar-8.05,
 pulleyPlastic=[.145,.15,.158],pulleyInside=[.125,.13,.138],pulleyEdge=[.19,.195,.20],pulleyMetal=[.49,.51,.53];
// Crown is shallow and continuous, with a very fine molding line at center.
const pulleyProfile=[[pulleyLo,pulleyR-1.20],[pulleyLo+.55,pulleyR-.62],
 [pulleyMid-17,pulleyR-.26],[pulleyMid-.30,pulleyR],[pulleyMid,pulleyR+.06],
 [pulleyMid+.30,pulleyR],[pulleyMid+17,pulleyR-.26],[pulleyHi-.55,pulleyR-.62],[pulleyHi,pulleyR-1.20]];
for(let j=0;j<pulleyProfile.length-1;j++){const [y,r]=pulleyProfile[j],[Y,R]=pulleyProfile[j+1];cylinder(beltPulley,r,R,y,Y,pulleyPlastic)}
cylinder(beltPulley,pulleyInner,pulleyInner,pulleyLo,pulleyHi,pulleyInside,true);
for(const y of [pulleyLo,pulleyHi])annulus(beltPulley,pulleyR-1.2,pulleyInner,y,pulleyEdge,y===pulleyHi);
// Solid recessed center web leaves deep, ribbed recesses on either face.
const pulleyWebT=3.4,webLo=pulleyMid-pulleyWebT/2,webHi=pulleyMid+pulleyWebT/2;
annulus(beltPulley,pulleyInner,pulleyHubRo,webLo,pulleyInside,false);
annulus(beltPulley,pulleyInner,pulleyHubRo,webHi,pulleyInside,true);
// Hub with a real radial fixing hole aligned to the existing shaft cross-hole.
// The central web is offset axially from that hole; four ribs are clocked
// diagonally so the independent fixing screw can enter the bore.
function pulleyDrilledTube(ro,ri,lo,hi,col,h=96,hr=1.85){
 for(const r of [ro,ri]){
  const inner=r===ri,sg=inner?-1:1,da=Math.asin(hr/r);
  cylinder(beltPulley,r,r,lo,h-hr,col,inner);cylinder(beltPulley,r,r,h+hr,hi,col,inner);
  cylinder(beltPulley,r,r,h-hr,h+hr,col,inner,da,PI-da);cylinder(beltPulley,r,r,h-hr,h+hr,col,inner,PI+da,TAU-da);
  for(const a0 of [0,PI]){
   const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),b=a0+Math.asin(hr*u*q/r);return {i:pos(r,a,h+hr*v),o:pos(r,b,h+hr*v*q),ni:rad(a,sg),no:rad(b,sg)}};
   for(let j=0;j<48;j++){const a=point(j*TAU/48),b=point((j+1)*TAU/48);quad(beltPulley,a.i,a.o,b.o,b.i,col,a.ni,a.no,b.no,b.ni)}
  }
 }
 for(const sign of [-1,1])for(let j=0;j<48;j++){
  const a=j*TAU/48,b=(j+1)*TAU/48,p=(r,t)=>{const z=hr*Math.cos(t);return [sign*Math.sqrt(r*r-z*z),h+hr*Math.sin(t),z]};
  quad(beltPulley,p(ro,a),p(ri,a),p(ri,b),p(ro,b),col);
 }
 for(const y of [lo,hi])annulus(beltPulley,ro,ri,y,col,y===hi);
}
const pulleySleeveR=8.2;
pulleyDrilledTube(pulleyHubRo,pulleySleeveR,pulleyHubLo+2.8,pulleyHubHi-2.8,pulleyPlastic);
pulleyDrilledTube(pulleySleeveR,pulleyBore,pulleyHubLo,pulleyHubHi,pulleyMetal);
// Thin stepped ring on both ends of the integral hub.
for(const side of [-1,1]){
 const end=side<0?pulleyHubLo:pulleyHubHi,inside=end-side*2.8;
 const a=Math.min(end,inside),b=Math.max(end,inside);
 cylinder(beltPulley,side<0?pulleySleeveR:9.0,side<0?9.0:pulleySleeveR,a,b,pulleyMetal);
 annulus(beltPulley,9.0,pulleySleeveR,inside,pulleyMetal,side>0);
}
// Four rectangular molded radial reinforcing fins per recessed face.
// This is the four-spoke cross seen in the independent AMF Turkey photo,
// not a spoked wheel with through openings or a six-spoke substitute.
function pulleyRib(angle,side){
 const y0=side<0?webLo:webHi,yTop=side<0?pulleyLo+1.5:pulleyHi-1.5;
 const local=(r,t,y)=>[r*Math.cos(angle)-t*Math.sin(angle),y,r*Math.sin(angle)+t*Math.cos(angle)];
 const A=[local(pulleyHubRo-.2,-1.35,y0),local(pulleyInner+.12,-1.06,y0),local(pulleyInner+.12,1.06,y0),local(pulleyHubRo-.2,1.35,y0)];
 const B=[local(pulleyHubRo-.2,-1.0,yTop+side*-2.0),local(pulleyInner+.12,-.75,yTop),local(pulleyInner+.12,.75,yTop),local(pulleyHubRo-.2,1.0,yTop+side*-2.0)];
 for(let j=0;j<4;j++){let k=(j+1)%4;quad(beltPulley,A[j],A[k],B[k],B[j],pulleyPlastic)}
 quad(beltPulley,B[0],B[1],B[2],B[3],pulleyEdge,[0,side,0]);
}
for(let i=0;i<4;i++)for(const side of [-1,1])pulleyRib(PI/4+i*PI/2,side);

// Fig. 6-11 hardware. Dimensions in inches converted to gearScale;
// thread geometry has distinct crests, roots and flanks on one helical
// surface, and the cap socket is an actual recessed six-sided hole.
const fastIn=25.4*gearScale,fastSteel=[.60,.62,.64],fastMach=[.66,.68,.70],
 fastBlack=[.26,.28,.30],fastBlackCut=[.32,.34,.36];
function fastMap(b,p,n){
 for(let i=0;i<b.length;i+=9){const P=p(b.slice(i,i+3)),N=n(b.slice(i+3,i+6));for(let j=0;j<3;j++){b[i+j]=P[j];b[i+j+3]=N[j]}}
 return b;
}
function fastRoundWash(id,od,t,col=fastSteel){
 const B=[],ri=id*fastIn/2,ro=od*fastIn/2,H=t*fastIn,e=Math.min(.095,H*.1);
 cylinder(B,ro-e,ro,0,e,col);cylinder(B,ro,ro,e,H-e,col);cylinder(B,ro,ro-e,H-e,H,col);
 cylinder(B,ri+e,ri,0,e,col,true);cylinder(B,ri,ri,e,H-e,col,true);cylinder(B,ri,ri+e,H-e,H,col,true);
 annulus(B,ro-e,ri+e,0,fastMach,false);annulus(B,ro-e,ri+e,H,fastMach,true);
 return B;
}
function fastThreadRadius(y,a,pitch,origin,root,major){
 const q=(y-origin)/pitch-a/TAU,d=Math.abs(q-Math.round(q));
 return major-(major-root)*Math.min(1,Math.max(0,(d-.045)/.255));
}
// Helically aligned strip tessellation: each crease follows the thread,
// rather than diagonal approximations across horizontal ring grids.
function fastMaleThread(buf,lo,hi,root,major,pitch,origin,col){
 const N=48,tip=Math.min(.32,pitch*.42);
 const radius=(y,a)=>Math.min(fastThreadRadius(y,a,pitch,origin,root,major),root+(major-root)*Math.min(1,Math.max(0,(hi-y)/tip)),root+(major-root)*Math.min(1,Math.max(0,(y-lo)/(.6*pitch))));
 const qmin=Math.floor((lo-origin)/pitch)-2,qmax=Math.ceil((hi-origin)/pitch)+1;
 const levels=[];
 for(let i=qmin;i<=qmax;i++)for(const d of [-.5,-.30,-.045,.045,.30])levels.push(i+d);
 levels.push(qmax+.5);
 const vertex=(q,a)=>{const y=Math.max(lo,Math.min(hi,origin+pitch*(q+a/TAU)));return pos(radius(y,a),a,y)};
 for(let j=0;j<N;j++){
  const a=j*TAU/N,b=(j+1)*TAU/N;
  for(let k=0;k<levels.length-1;k++){
   const A=vertex(levels[k],a),B=vertex(levels[k],b),C=vertex(levels[k+1],b),D=vertex(levels[k+1],a);
   if(Math.abs(A[1]-D[1])+Math.abs(B[1]-C[1])<1e-7)continue;
   let n=unit(cross(sub(B,A),sub(D,A)));if(dot(n,rad((a+b)/2))<0)n=n.map(v=>-v);
   quad(buf,A,B,C,D,col,n);
  }
 }
 annulus(buf,root,0,hi,col,true);
}
function fastSocketScrew(){
 const B=[],r=.190*fastIn/2,root=r-.61*(fastIn/24),pitch=fastIn/24,
  length=1.5*fastIn,threadLen=1.125*fastIn,origin=length-threadLen,
  headR=.3125*fastIn/2,headH=.190*fastIn,keyR=(5/32*fastIn)/Math.sqrt(3),socketDepth=.115*fastIn,e=.20;
 cylinder(B,r,r,0,origin-.25,fastBlack);cylinder(B,r,root,origin-.25,origin,fastBlackCut);
 fastMaleThread(B,origin,length,root,r,pitch,origin,fastBlackCut);
 cylinder(B,headR-e,headR,-headH,-headH+e,fastBlackCut);
 ringSurface(B,-headH+e,-e,(_,a)=>headR-.022*(1-Math.cos(72*a)),fastBlack,1,288);
 cylinder(B,headR,headR-e,-e,0,fastBlackCut);annulus(B,headR-e,r,0,fastBlackCut,true);
 const inner=a=>polyR(a,keyR,6),mouth=a=>polyR(a,keyR+.11,6);
 ringSurface(B,-headH,-headH+.16,(y,a)=>mouth(a)+(inner(a)-mouth(a))*(y+headH)/.16,fastBlackCut,1,144,true);
 ringSurface(B,-headH+.16,-headH+socketDepth,(_,a)=>inner(a),fastBlackCut,1,144,true);
 radialFace(B,-headH,mouth,()=>headR-e,fastBlackCut,144,false);
 radialFace(B,-headH+socketDepth,()=>0,inner,fastBlack,144,false);
 return {mesh:B,root,major:r,pitch,origin,length};
}
function fastFlexNut(root,major,pitch,origin){
 // 840039002BG OEM: broad hex base, a circular bevel into a six-slotted
 // flexible locking crown. THLH #10-24, .376 AF max, .188 total height.
 const B=[],R=.375*fastIn/Math.sqrt(3),H=.188*fastIn,foot=.091*fastIn,
  neck=.282*fastIn/2,topR=.262*fastIn/2,slot=.08,baseTop=foot+.42;
 const bore=(y,a)=>Math.max(fastThreadRadius(y,a,pitch,origin,root+.075,major+.075),major+.12-Math.min(y,H-y)*1.7);
 const outer=(y,a)=>Math.min(polyR(a,R,6),R-.22+Math.max(0,y)*2,
  R+(neck-R)*Math.max(0,Math.min(1,(y-foot)/.42)));
 ringSurface(B,0,.15,outer,fastSteel,3,144);
 ringSurface(B,.15,foot,outer,fastSteel,1,144);
 ringSurface(B,foot,baseTop,outer,fastMach,12,144);
 ringSurface(B,0,baseTop,bore,fastSteel,Math.ceil(baseTop/pitch*24),144,true);
 radialFace(B,0,a=>bore(0,a),a=>outer(0,a),fastMach,144,false);
 // The slots are genuinely open to the threaded bore, not painted marks.
 const collar=y=>neck+(topR-neck)*Math.max(0,Math.min(1,(y-baseTop)/(H-baseTop)));
 for(let k=0;k<6;k++){
  const mid=k*TAU/6,a=mid+slot/2,b=mid+TAU/6-slot/2;
  cylinder(B,collar(baseTop),collar(H-.24),baseTop,H-.24,fastSteel,false,a,b);
  cylinder(B,collar(H-.24),topR,H-.24,H,fastMach,false,a,b);
  const rows=Math.ceil((H-baseTop)/pitch*16),N=18;
  for(let i=0;i<rows;i++)for(let j=0;j<N;j++){
   const y=baseTop+(H-baseTop)*i/rows,Y=baseTop+(H-baseTop)*(i+1)/rows,u=a+(b-a)*j/N,v=a+(b-a)*(j+1)/N;
   const p=pos(bore(y,u),u,y),q=pos(bore(y,v),v,y),P=pos(bore(Y,u),u,Y),Q=pos(bore(Y,v),v,Y);
   let n=unit(cross(sub(q,p),sub(P,p)));if(dot(n,rad((u+v)/2))>0)n=n.map(x=>-x);quad(B,p,q,Q,P,fastMach,n);
  }
  for(const [u,sign] of [[a,-1],[b,1]])for(let i=0;i<rows;i++){
   const y=baseTop+(H-baseTop)*i/rows,Y=baseTop+(H-baseTop)*(i+1)/rows,n=[-sign*Math.sin(u),0,sign*Math.cos(u)];
   quad(B,pos(bore(y,u),u,y),pos(collar(y),u,y),pos(collar(Y),u,Y),pos(bore(Y,u),u,Y),fastMach,n);
  }
  for(let j=0;j<N;j++){
   const u=a+(b-a)*j/N,v=a+(b-a)*(j+1)/N;
   quad(B,pos(bore(H,u),u,H),pos(topR,u,H),pos(topR,v,H),pos(bore(H,v),v,H),fastMach,[0,1,0]);
  }
  // Floor of each locking slot, attached to the solid threaded base.
  const c=mid-slot/2,d=mid+slot/2;
  for(let j=0;j<8;j++){
   const u=c+(d-c)*j/8,v=c+(d-c)*(j+1)/8;
   quad(B,pos(bore(baseTop,u),u,baseTop),pos(neck,u,baseTop),pos(neck,v,baseTop),pos(bore(baseTop,v),v,baseTop),fastMach,[0,1,0]);
  }
 }
 return B;
}
function fastHexScrew(){
 const B=[],r=(5/16)*fastIn/2,pitch=fastIn/18,root=r-.61*pitch,L=.5*fastIn,
  R=.5*fastIn/Math.sqrt(3),h=.211*fastIn,edge=.25;
 fastMaleThread(B,0,L,root,r,pitch,0,fastBlack);
 const outer=(y,a)=>Math.min(polyR(a,R,6),R-.64+Math.min(1,(y+h)/(.55))* .64,R-.28+Math.min(1,-y/edge)*.28);
 ringSurface(B,-h,-h+.55,outer,fastBlackCut,14,144);
 ringSurface(B,-h+.55,-edge,outer,fastBlack,1,144);
 ringSurface(B,-edge,0,outer,fastBlack,5,144);
 radialFace(B,-h,()=>0,a=>outer(-h,a),fastBlackCut,144,false);
 radialFace(B,0,()=>root,a=>outer(0,a),fastBlackCut,144,true);
 return B;
}
// Pulley #9/10/11: cross-hole is x, y=96, z=0. Washers sit on each
// side of 22-unit hub; under-head length 1.5" spans both washers + nut.
const pulleyFixY=96,pulleyWashT=fastIn/16,pulleyHeadSeat=-pulleyHubRo-pulleyWashT,
 pulleyNutSeat=pulleyHubRo+pulleyWashT,pulleyFastAxis=p=>[pulleyHeadSeat+p[1],pulleyFixY+p[0],-p[2]],
 pulleyFastNormal=n=>[n[1],n[0],-n[2]];
const pulleyBoltData=fastSocketScrew();
let pulleyBolt=fastMap(pulleyBoltData.mesh,pulleyFastAxis,pulleyFastNormal);
let pulleyNut=fastMap(fastFlexNut(pulleyBoltData.root,pulleyBoltData.major,pulleyBoltData.pitch,
 pulleyHeadSeat+pulleyBoltData.origin-pulleyNutSeat),
 p=>[pulleyNutSeat+p[1],pulleyFixY+p[0],-p[2]],pulleyFastNormal);
const pulleyWashers=[-pulleyHubRo-pulleyWashT,pulleyHubRo].map(x=>fastMap(fastRoundWash(7/32,.5,1/16),
 p=>[x+p[1],pulleyFixY+p[0],-p[2]],pulleyFastNormal));
// #12/#13: two identical 5/16-18 × 1/2 hex cap screws and two flat
// 11/32 × 11/16 × 1/16 washers against the near inner bearing races.
const castFastFace=castCamNear-3.95,castFastSeat=castFastFace-fastIn/16;
const castShaftBolts=[castCam,castArm].map(([x,z])=>fastMap(fastHexScrew(),
 p=>[-x+p[0],castFastSeat+p[1],z+p[2]],n=>n));
const castShaftWashers=[castCam,castArm].map(([x,z])=>fastMap(fastRoundWash(11/32,11/16,1/16),
 p=>[-x+p[0],castFastSeat+p[1],z+p[2]],n=>n));

// Figure 6-9 / 6-10 detached hardware. All 1/4-20 bolts share a
// true helical thread profile and the same physical inch-to-model scale.
const runThreadMajor=fastIn/8,runThreadPitch=fastIn/20,
 runThreadRoot=runThreadMajor-.61*runThreadPitch;
function runScrew(length,threadLen,button=false){
 const B=[],L=length*fastIn,th=L-threadLen*fastIn,root=runThreadRoot,r=runThreadMajor;
 if(th>0){cylinder(B,r,r,0,Math.max(.01,th-.20),fastBlack);cylinder(B,r,root,Math.max(.01,th-.20),th,fastBlackCut)}
 fastMaleThread(B,th,L,root,r,runThreadPitch,th,fastBlackCut);
 if(button){
  // ASME low-profile round button head: .437 inch max diameter, .132
  // height, 5/32 internal hex. Rounded shoulder, real recessed socket.
  const R=.437*fastIn/2,H=.132*fastIn,KR=5/32*fastIn/Math.sqrt(3),key=a=>polyR(a,KR,6);
  const out=y=>{const f=Math.min(1,Math.max(0,(y+H)/H));return R*(.59+.41*Math.sin(f*PI/2))-.08*(f**14)};
  ringSurface(B,-H,0,(y)=>out(y),fastBlack,24,144);
  radialFace(B,-H,a=>key(a)+.11,()=>out(-H),fastBlackCut,144,false);
  ringSurface(B,-H,-H+.16,(y,a)=>key(a)+.11*(1-(y+H)/.16),fastBlackCut,1,144,true);
  ringSurface(B,-H+.16,-H+H*.67,(_,a)=>key(a),fastBlackCut,1,144,true);
  radialFace(B,-H+H*.67,()=>0,key,fastBlackCut,144,false);
  annulus(B,out(0),r,0,fastBlackCut,true);
 } else {
  // Standard 7/16-inch hex across flats, .163 inch head height.
  const R=(7/16)*fastIn/Math.sqrt(3),h=.163*fastIn,edge=.20,
   outer=(y,a)=>Math.min(polyR(a,R,6),R-.58+Math.min(1,(y+h)/.52)*.58,R-.22+Math.min(1,-y/edge)*.22);
  ringSurface(B,-h,-h+.52,outer,fastBlackCut,14,144);
  ringSurface(B,-h+.52,-edge,outer,fastBlack,1,144);
  ringSurface(B,-edge,0,outer,fastBlack,5,144);
  radialFace(B,-h,()=>0,a=>outer(-h,a),fastBlackCut,144,false);
  radialFace(B,0,()=>th>0?r:root,a=>outer(0,a),fastBlackCut,144,true);
 }
 return {geo:B,L,origin:th};
}
// 843149002BG zinc plated Keps: captive external tooth lock washer with
// alternating raised/twisted teeth; this washer is part of the nut mesh.
function runKeps(origin){
 const h=.203*fastIn,t=.040*fastIn,AF=7/16*fastIn,
  B=hexNutMesh({bottom:t,height:h-t,acrossFlats:AF,pitch:runThreadPitch,
    minorRadius:runThreadRoot+.075,majorRadius:runThreadMajor+.075,threadOrigin:origin,
    crownDepth:.38,bottomDepth:.19,crownRadius:AF*.48,bottomRadius:AF*.48,
    metal:[.65,.68,.72],boreMetal:[.55,.58,.61]});
 const ri=runThreadMajor+.13,base=AF*.51,ro=.29*fastIn,
  col=[.62,.65,.68],n=12;
 cylinder(B,base,base,.12,t,col);cylinder(B,ri,ri,.12,t,col,true);
 annulus(B,base,ri,.12,col,false);annulus(B,base,ri,t,col,true);
 for(let i=0;i<n;i++){
  const a=(i-.33)*TAU/n,b=(i+.33)*TAU/n;
  const P=[pos(base,a,.12),pos(ro,a+.04,0),pos(ro,b-.04,.24),pos(base,b,.12),
           pos(base,a,t),pos(ro,a+.04,t-.12),pos(ro,b-.04,t+.12),pos(base,b,t)];
  for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])quad(B,...f.map(k=>P[k]),col);
 }
 return B;
}
// 070006116: machined side relief on a round pin, not a notch in its end.
function clampStudMesh(col=fastSteel){
 const B=[],r=runThreadMajor,L=18.542,lo=-6.5,join=3.5,hi=lo+L,
  chord=y=>{const q=(y-(lo+4.8))/4.7;return r-1.12*Math.sqrt(Math.max(0,1-q*q))},
  outer=(y,a)=>Math.min(r,chord(y)/Math.max(.00001,Math.cos(a)));
 const profile=(y,a)=>Math.min(outer(y,a),r-.18+Math.max(0,y-lo)*1.8);
 ringSurface(B,lo,join,profile,col,60,96);
 radialFace(B,lo,()=>0,a=>profile(lo,a),fastMach,96,false);
 fastMaleThread(B,join,hi,runThreadRoot,r,runThreadPitch,join,col);
 annulus(B,runThreadRoot,0,hi,fastMach,true);
 return B;
}
function runStover(origin){
 return hexNutMesh({bottom:0,height:.219*fastIn,acrossFlats:7/16*fastIn,
  pitch:runThreadPitch,minorRadius:runThreadRoot+.075,majorRadius:runThreadMajor+.075,
  threadOrigin:origin,crownDepth:1.02,bottomDepth:.27,metal:[.61,.63,.65],boreMetal:[.55,.57,.59]});
}
function runAxis(b,x,y,z,dir=1){return fastMap(b,p=>[x+dir*p[0],y+dir*p[1],z+p[2]],n=>[dir*n[0],dir*n[1],n[2]])}
// 070006142 push-in rubber bumper: molded short cylindrical head,
// narrow waisted stem and rounded retaining shoulder. Rubber black.
// local y=0 is the seating underside and the barbed stem extends +y.
function runBumper(){
 const B=[],rub=[.18,.185,.19],r=2.36,cap=4.8,H=1.45;
 // OEM narrow retaining stem above the broad, thin molded head.
 const P=[[0,-H],[cap-.42,-H],[cap-.12,-H+.18],[cap,-H+.45],
   [cap,-.24],[cap-.24,0],[r+.20,0],[r,.55],[r,4.9],
   [r+.58,5.25],[r+.63,5.65],[r+.35,6.25],
   [r-.12,8.8],[r-.35,9.3],[r-.62,9.5],[0,9.5]];
 for(let j=0;j<P.length-1;j++){const [R,y]=P[j],[S,Y]=P[j+1];
  if(Math.abs(y-Y)<1e-8)annulus(B,Math.max(R,S),Math.min(R,S),y,rub,j>5);
  else cylinder(B,R,S,y,Y,rub)}
 return B;
}
// Thin sheet helper: exact hole contours and lightly rounded edges.
// Use the existing plate triangulator by capturing its output immediately;
// no vertices are retained in mainCasting.
function runPlate(P,holes,a,b,col=[.24,.245,.25]){
 const at=mainCasting.length;castFace([roundContour(P,1.5),...holes.map(h=>castCircle(...h,48))],a,b,col,.10);
 return mainCasting.splice(at);
}
function runCapsule(x1,z1,x2,z2,w){
 const a=Math.atan2(z2-z1,x2-x1),r=w/2,pts=[];
 for(let i=0;i<=18;i++){const t=a+PI/2+i*PI/18;pts.push([x1+r*Math.cos(t),z1+r*Math.sin(t)])}
 for(let i=0;i<=18;i++){const t=a-PI/2+i*PI/18;pts.push([x2+r*Math.cos(t),z2+r*Math.sin(t)])}
 return pts;
}
// 088001548 drawing shows a thin double-eye spacer, not a tube. The
// two real through holes share the actual rear mount bolt centers.
function runTripSpacer(x1,z1,x2,z2,lo,hi){
 return runPlate(runCapsule(x1,z1,x2,z2,10.8),[[x1,z1,3.0],[x2,z2,3.0]],lo,hi,[.55,.57,.59]);
}
// 070006084, Fig. 6-9 and the enlarged original product photograph.
// L-shaped stamped base: both mounting holes lie along one edge;
// only one half extends downward to form the two adjacent bent tabs.
// The LONG tab is perpendicular to the mounting-hole row, while the
// SHORT tab is parallel to that row and carries the push-in bumper.
// This is not a wide rectangular mounting plate with interchangeable ears.
const runBracketInner=150.1,runBracketOuter=151.6,runStopX=46.4,runStopY=165.5,runStopZ=19.5;
function tripMirror(B){return fastMap(B,p=>[p[0],206-p[1],p[2]],n=>[n[0],-n[1],n[2]])}
const tripArmSpacers=[tripMirror(runTripSpacer(49,34,25,35,148.6,runBracketInner))];
let tripStopBracket=(()=>{
 const col=[.22,.225,.23],B=runPlate([[18.4,35.1],[20.6,40.1],[25,41.2],[50,40.1],
 [54.2,38.6],[55.8,35.0],[55.8,19.9],[35.6,19.9],[35.6,27.9],[32.7,28.3],
 [22.8,28.3],[18.4,31.3]],[[49,34,3.0],[25,35,3.0]],runBracketInner,runBracketOuter,col);
 // The narrow, pronounced long return is bent from the inner edge
 // of the L. Its real round eye faces sideways, for the trip linkage.
 const long=runPlate([[152.0,19.9],[169.8,19.9],[174.5,20.3],[177.9,22.0],
 [178.3,25.2],[176.6,28.0],[173.1,29.0],[152.0,29.0]],
 [[172.3,24.5,2.65]],33.7,35.2,col);
 fastMap(long,p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]]);
 for(const v of long)B.push(v);
 // A much shorter return on the adjacent lower edge; the bumper
 // installs vertically through its hole, not through the long ear.
 const short=runPlate([[37.7,152.0],[55.8,152.0],[55.8,165.4],[53.8,169.6],
 [49.1,171.6],[44.0,171.6],[39.7,169.7],[37.7,165.5]],
 [[runStopX,runStopY,2.8]],18.0,runStopZ,col);
 fastMap(short,p=>[p[0],p[2],p[1]],n=>[n[0],n[2],n[1]]);
 for(const v of short)B.push(v);
 // Real bent sheet: two 90-degree radius returns with constant
 // 1.5-unit wall, not overlapping sharp blocks at the fold.
 const bendBand=(lo,hi,make)=>{
  const N=20,R=1.9,r=.4;
  const point=(radius,j,s)=>{const a=-PI/2-PI/2*j/N;return make(radius*Math.cos(a),radius*Math.sin(a),s)};
  for(let j=0;j<N;j++){
   const a=point(R,j,lo),b=point(R,j+1,lo),c=point(R,j+1,hi),d=point(R,j,hi);
   quad(B,a,b,c,d,col);
   const A=point(r,j,lo),E=point(r,j+1,lo),C=point(r,j+1,hi),D=point(r,j,hi);
   quad(B,A,D,C,E,col);quad(B,a,A,E,b,col);quad(B,d,c,C,D,col);
  }
 };
 bendBand(19.9,27.9,(a,b,z)=>[35.6+a,152+b,z]);
 bendBand(37.7,55.8,(a,b,x)=>[x,152+b,19.9+a]);
 return tripMirror(B);
})();
let tripBumper=tripMirror(fastMap(runBumper(),
 p=>[runStopX+p[0],runStopY+p[2],runStopZ-p[1]],n=>[n[0],n[2],-n[1]]));
// #4 and #5: button head Ø1/4 fastening both distributor funnels,
// along the front fork eye at x=-40, z=46. Head and washer outward.
const runWasherT=fastIn/16,runFunnelSeats=[{x:-40,z:46,out:54.4,inside:72,d:1},
 {x:-40,z:46,out:151.6,inside:134,d:-1}];
const funnelBolts=[],funnelWashers=[],funnelNuts=[];
for(const {x,z,out,inside,d} of runFunnelSeats){
 const seat=out-d*runWasherT,S=runScrew(1.25,1.25,true);
 funnelBolts.push(runAxis(S.geo,x,seat,z,d));
 funnelWashers.push(runAxis(fastRoundWash(9/32,5/8,1/16),x,seat,z,d));
 funnelNuts.push(runAxis(runKeps(S.origin-d*(inside-seat)),x,inside,z,d));
}
// #11, #9: two original bracket bolts through the rear mounting pair.
// Spacer is between bracket and its support, not a floating extra washer.
const tripBracketBolts=[],tripBumperNuts=[];
for(const [x,z] of [[49,34],[25,35]]){
 // Figure 6-9 shows the two hex screws inserted from INSIDE the fork;
 // their threaded ends and the Stover nuts are outside the bracket.
 // The flat washers #5 belong to the two button screws #4.
 const seat=136.2,outside=runBracketOuter,d=1,S=runScrew(1.25,.875);
 tripBracketBolts.push(tripMirror(runAxis(S.geo,x,seat,z,d)));
 tripBumperNuts.push(tripMirror(runAxis(runStover(S.origin-d*(outside-seat)),x,outside,z,d)));
}
// Figure 6-10 central cross-fastener: upper guide flanges are the outer
// planes; washers sit INSIDE the guides adjacent to the outer spacers.
const runCrossX=-315,runCrossZ=34+(49-runCrossX)*(12/89)+7.4,
 runCrossHead=151.6,runCrossNutFace=54.4,runCrossD=-1,runCrossScrew=runScrew(5.5,1.0);
const runnerBolts=[runAxis(runCrossScrew.geo,runCrossX,runCrossHead,runCrossZ,runCrossD)];
const runnerNuts=[runAxis(runStover(runCrossScrew.origin-runCrossD*(runCrossNutFace-runCrossHead)),
 runCrossX,runCrossNutFace,runCrossZ,runCrossD)];
const runnerWashers=[runAxis(fastRoundWash(.26,.875,1/16,[.61,.62,.60]),runCrossX,57.4,runCrossZ,1),
 runAxis(fastRoundWash(.26,.875,1/16,[.61,.62,.60]),runCrossX,148.6,runCrossZ,-1)];

// 070-006-120 Carriage Support Tube, black steel, open-ended, four
// transverse holes, unevenly spaced as on the exact manufacturer photo.
// 19.5-inch nominal length, .375-inch roll pins (figure 6-11).
let carriageTube=[],carriageEnd=carriageStart+carriageLength,
 carriageTubeHoles=[...carriageRootHoles,carriageEnd-30.0,carriageEnd-7.6],
 carriageMetal=[.205,.22,.234],carriageCut=[.39,.405,.42];
carriageDrilled(carriageTube,carriageR,carriageBore,carriageStart,carriageEnd,carriageTubeHoles,carriageHoleR,carriageMetal,carriageCut);
// 913-464-280, 3/8 x 1-3/4: four hollow spring pins, precisely
// registered to the two receiver holes and two carriage support holes.
const carriagePinLength=1.75*25.4*gearScale,carriagePinR=.375*25.4*gearScale/2,
 carriagePins=carriageTubeHoles.map(h=>{
  const b=slottedPinMesh(carriagePinLength,carriagePinR,1.02,.38,[.52,.54,.56],[.44,.46,.48]),out=[];
  for(let i=0;i<b.length;i+=9){
   const P=carriageMap([b[i+1],h+b[i],b[i+2]]),N=carriageNormal([b[i+4],b[i+3],b[i+5]]);
   out.push(-P[0],P[1],P[2],-N[0],N[1],N[2],b[i+6],b[i+7],b[i+8]);
  }
  return out;
 });

// Same handedness and shared axis as the assembled casting.
for(let i=0;i<carriageTube.length;i+=9){carriageTube[i]=-carriageTube[i];carriageTube[i+3]=-carriageTube[i+3]}

// 6-9 and 6-10: EDGE funnels and rear belt runner, actual handed
// support guide rails. OEM 511BX/512BX, 103/104, 042, 578, 139.
// World coordinates follow the reflected rear casting. Rails begin
// on the single forward Y ear, NOT above the rear two bracket bosses.
// The funnels locate INSIDE the guide rails (EDGE upgrade Fig.21).
let funnel10=[],funnel7=[],runnerGuideL=[],runnerGuideR=[],beltRunner=[],
 runnerOuterSpacers=[[],[]],runnerInnerSpacers=[[]],
 runnerGuideY7=150.85,runnerGuideY10=55.15,
 runnerCrossX=-315,runnerHeight=x=>34+(49-x)*(12/89),
 runnerCrossZ=runnerHeight(runnerCrossX)+7.4,
 runnerGuideStart=-33,runnerGuideEnd=-557,
 runnerCrossAxis=[0,1,0],runnerRearHole=[-40,46],
 runnerGeometryInfo={guide7:[150.1,151.6],guide10:[54.4,55.9],funnel7:[148.6,150.1],funnel10:[55.9,57.4],innerWasher7:[147.4,148.6],innerWasher10:[57.4,58.6],
  tray7:[134,135.5],tray10:[70.5,72],outerSpacer7:[135.5,147.4],outerSpacer10:[58.6,70.5],innerSpacer:[72,134],cross:[runnerCrossX,runnerCrossZ]};
// The three mounting ears in 6-9/6-10 line up with the upper
// bores of the fixed 070-006-688 carriage support, not free-floating.
const fixedFrontStations=[
 {s:carriageEnd-19,h:77,side:1,kind:'concentric',eye:true,U:carriageRootY-47.9},
 {s:carriageEnd+86,h:61,side:1,kind:'eccentric',eye:false,U:carriageRootY-47.9},
 {s:carriageEnd+33.5,h:69,side:-1,kind:'steel',eye:false,U:158.1-carriageRootY}
];
const runnerEarStations=fixedFrontStations.map(a=>{
 const S=a.s+Math.max(0,a.h-21)*4.5/31.2,p=carriageMap([a.side*a.U,S,a.h]);
 return {x:-p[0],y:a.side>0?54.4:151.6,z:p[2],isRight:a.side>0};
});
const runnerDark=[.205,.22,.235],funnelDark=[.285,.30,.315],runnerSteel=[.72,.73,.735],runnerCut=[.57,.58,.59];
function runnerWorldContour(p){return [p[0],runnerHeight(p[0])+p[1]]}
// Actual perforated sheet, including round fastener holes and independent
// downturned mounting ears. Thickness and pressed edges remain geometric.
function runnerSheetXZ(buf,P,holes,y0,y1,col,bev=.16){
 const contours=[P,...holes],B=contours.map((p,i)=>insetContour(p,i?-bev:bev));
 planarFace(buf,B,y0,col,false);planarFace(buf,B,y1,col,true);
 for(let h=0;h<contours.length;h++){
  const points=contours[h],sg=Math.sign(area(points))*(h?-1:1),layers=[[B[h],y0],[points,y0+bev],[points,y1-bev],[B[h],y1]];
  for(let k=0;k<3;k++){
   const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length,v=(p,t)=>[p[0],t,p[1]],a=v(A[i],y),b=v(A[j],y),c=v(D[j],Y),d=v(D[i],Y);
    const n=unit(cross(sub(d,a),sub(b,a))).map(t=>t*sg);quad(buf,a,b,c,d,col,n);
   }
  }
 }
}
// Sweep closed thin sheet cross-section along the incline.
// Cross-section coordinates are [worldY, height above runnerHeight].
function runnerSweep(buf,x0,x1,P,col){
 const v=(p,x)=>[x,p[0],runnerHeight(x)+p[1]];
 for(let i=0;i<P.length;i++){
  const j=(i+1)%P.length,p=v(P[i],x0),q=v(P[j],x0),r=v(P[j],x1),t=v(P[i],x1);
  quad(buf,p,q,r,t,col);
 }
 // Flat end caps of the actual thin profile (folded sheet section).
 const b=[];planarFace(b,[P],0,col,true);
 for(const x of [x0,x1])for(let i=0;i<b.length;i+=9){const [y,_,z]=b.slice(i,i+3);buf.push(x,y,runnerHeight(x)+z,x===x0?1:-1,0,0,...b.slice(i+6,i+9))}
}
function makeRunnerGuide(buf,isRight){
 // 104 RH (10 PS) serves BOTH cast arms; 103 LH (7 PS) the
 // single central arm. The lip is outward on each physical side.
 const y0=isRight?54.4:150.1,y1=y0+1.5,side=isRight?-1:1,
  t=runnerGuideStart,e=runnerGuideEnd,c=runnerCrossX,
  ears=runnerEarStations.filter(a=>a.isRight===isRight).sort((a,b)=>b.x-a.x),
  lower=[[t,-4.4],[-49,-4.4],[-92,-4.9],[-165,-7.0],[-245,-9.2],[c+9,-11],[c-10,-10.8],[c-73,3.2]];
 for(const {x,z} of ears){
  const h=z-runnerHeight(x),b=Math.min(-9.5,h-4.85);
  lower.push([x+15,3.2],[x+8,h-1.0],[x+4,b],[x-4,b],[Math.max(x-12,e),3.2]);
 }
 if(lower[lower.length-1][0]>e)lower.push([e,3.2]); const outline=[[t,15.0],[e,15.0],...lower.slice().reverse()];
 const P=roundContour(outline,1.25).map(runnerWorldContour),
  holes=[castCircle(...runnerRearHole,2.50,52),castCircle(runnerCrossX,runnerCrossZ,2.50,52),...ears.map(({x,z})=>castCircle(x,z,2.50,44))];
 runnerSheetXZ(buf,P,holes,y0,y1,runnerDark,.13);
 // One narrow rolled upper return follows the entire stamped guide.
 const outer=side>0?y1:y0,inner=side>0?y0:y1;
 const lip=[[inner,14.25],[inner+side*.12,15.1],[inner+side*.48,15.72],[inner+side*1.03,16.0],[outer+side*2.95,16.0],[outer+side*3.1,15.75],[outer+side*3.1,14.55],[outer+side*.20,14.55],[outer,14.30]];
 runnerSweep(buf,t,e,lip,runnerDark);
}
makeRunnerGuide(runnerGuideL,false);makeRunnerGuide(runnerGuideR,true);
// Rear belt runner is a longitudinal, shallow formed metal trough. The
// running floor is broad and low; thin folded side flanges are perforated
// underneath the belt and support the transverse spacer, not a solid slab.
{
 const t=-34,e=-549,c=runnerCrossX,
  // OEM 042 is a continuous longitudinal channel: both side returns
  // have the two plain pierced bores shown in drawing 6-10.
  // The end hole is NOT decorative: Fig. 6-9 shows it aligned
  // with the common rear support screw at (-40,46). Lower the flange
  // smoothly into the mounting boss, then continue its high lower
  // edge to clear the moving carriage.
  contour=roundContour([[t,14.5],[e,14.5],[e,4.2],[-63,4.2],[-50,-3.8],
   [-44,-4.5],[-38,-3.7],[t,-1.2]],.55).map(runnerWorldContour),
  holes=[castCircle(...runnerRearHole,2.55,48),castCircle(c,runnerCrossZ,2.55,48)];
 for(const y of [70.5,134])runnerSheetXZ(beltRunner,contour,holes,y,y+1.5,runnerSteel,.13);
 // Cross section observed in 042 photo: flanged shallow U with
 // smooth oblique faces rising from a flat central belt support.
 const trayProfile=[[72,14.5],[74.25,14.50],[82.0,12.9],[124.0,12.9],[131.75,14.5],[134,14.5],
  [134,13.00],[131.96,13.00],[124.20,11.40],[81.80,11.40],[74.04,13.00],[72,13.00]];
 runnerSweep(beltRunner,t,e,trayProfile,runnerSteel);
}
// All spacing pieces have real open 1/4" bores on the same transverse
// bolt line (not painted circles). Their physical count is 2+1.
function runnerSpacer(buf,y0,y1,ro){
 const ri=2.42,c=runnerCrossX,z=runnerCrossZ,w=.22,N=72;
 const P=[[ro-w,y0],[ro,y0+w],[ro,y1-w],[ro-w,y1],[ri+w*.4,y1],[ri,y1-w*.4],[ri,y0+w*.4],[ri+w*.4,y0]];
 const v=([r,y],a)=>[c+r*Math.cos(a),y,z+r*Math.sin(a)];
 for(let k=0;k<P.length;k++){const j=(k+1)%P.length,A=P[k],B=P[j],dr=B[0]-A[0],dy=B[1]-A[1],norm=a=>unit([dy*Math.cos(a),-dr,dy*Math.sin(a)]);
  for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N;quad(buf,v(A,a),v(A,b),v(B,b),v(B,a),runnerDark,norm(a),norm(b),norm(b),norm(a))}
 }
}
runnerSpacer(runnerOuterSpacers[0],58.6,70.5,4.65);
runnerSpacer(runnerOuterSpacers[1],135.5,147.4,4.65);
runnerSpacer(runnerInnerSpacers[0],72,134,3.55);
// EDGE funnel (OEM 088001511BX and 512BX): broad tapered guide wing,
// narrow folded mounting flange. Broad end round screw hole, slim
// end open locating slot; the 7-pin side is mirrored and slightly lower.
// The wide panel slopes UP and OUT, feeding pins toward the central belt.
function makeEdgeFunnel(buf,is10){
 const side=is10?-1:1,y0=is10?55.9:148.6,y1=y0+1.5,y=(y0+y1)/2,
  t=-33.5,e=runnerCrossX-4.2,sl=runnerCrossX;
 // Actual open-ended rounded notch for the cross bolt: a notch in
 // the punched edge, no disconnected tube or fictitious hole.
 const P0=[[t,15.0],[e,15.0],[e,9.95]];
 for(let j=0;j<=18;j++){const a=PI/2-PI*j/18;P0.push([sl+2.55*Math.cos(a),7.4+2.55*Math.sin(a)])}
 P0.push([e,4.85],[e,-11.0],[sl+12,-11.0],[sl+18,-4.7],[t,-4.7]);
 const outline=roundContour(P0, .45).map(runnerWorldContour);
 runnerSheetXZ(buf,outline,[castCircle(...runnerRearHole,2.55,48)],y0,y1,funnelDark,.13);
 // Thin formed curved junction from vertical bolt flange into the
 // sloped panel, as opposed to simply intersecting two flat plates.
 const bend=[[-.75,14.5],[.75,14.5],[.77,15.3],[1.08,15.92],[1.76,16.28],[2.27,16.58],[1.01,17.42],[.22,16.58],[-.42,15.72],[-.70,15.10]];
 const B=bend.map(([u,z])=>[y+side*u,z]);
 runnerSweep(buf,t,e,B,funnelDark);
 const zBase=17.0,rootY=y+side*1.64,
  k=.66,wide=is10?62:54,narrow=is10?8.5:7,
  norm=unit([-.1348*k,side,-k]),face=(x,h,offset)=>[x,rootY+side*k*h+norm[1]*offset,runnerHeight(x)+zBase+h+norm[2]*offset],
  A=face(t,0,-.76),B0=face(e,0,-.76),C0=face(e+6,narrow,-.76),D0=face(t+2.8,wide,-.76),
  A1=face(t,0,.76),B1=face(e,0,.76),C1=face(e+6,narrow,.76),D1=face(t+2.8,wide,.76);
 quad(buf,A,B0,C0,D0,funnelDark,norm.map(x=>-x));quad(buf,A1,D1,C1,B1,funnelDark,norm);
 for(const [p,q,r,s] of [[A,A1,B1,B0],[B0,B1,C1,C0],[C0,C1,D1,D0],[D0,D1,A1,A]])quad(buf,p,q,r,s,runnerDark);
}
makeEdgeFunnel(funnel10,true);makeEdgeFunnel(funnel7,false);
const rearRunnerParts={runnerleft:[runnerGuideL],runnerright:[runnerGuideR],beltrunner:[beltRunner],runnerouter:runnerOuterSpacers,runnerinner:runnerInnerSpacers};

// 070-006-838 front support assembly. Geometry follows the two views of
// drawings 6-11/6-13, the 070-006-688 casting photo and the side view
// in the distributor training video. The central receiver and two pin
// bores share the previous tube's axis and transverse pin positions.
const frontSupport=[],frontLocal=[],frontBase=carriageEnd-43,frontTip=carriageEnd+99,
 frontCast=[.68,.70,.71],frontEdge=[.59,.61,.63],frontSteel=[.49,.52,.54],frontRace=[.78,.79,.80],frontSeal=[.21,.23,.25];
// Open sleeve of the cast bracket, with real holes matching the tube.
// carriageDrilled already maps the local coordinates into the main frame.
carriageDrilled(frontSupport,14.5,carriageR+.12,frontBase,frontTip,carriageTubeHoles.slice(2),carriageHoleR+.10,frontCast,frontRace);
function frontMapMesh(buf,fn,normal){for(let i=0;i<buf.length;i+=9){const p=fn(buf.slice(i,i+3)),n=normal(buf.slice(i+3,i+6));for(let j=0;j<3;j++){buf[i+j]=p[j];buf[i+3+j]=n[j]}}}
function frontPlate(contours,lo,hi,map,normal,col=frontCast,bev=.65,seam=null){
 const isSeam=p=>seam!==null&&Math.abs(p[1]-seam)<1e-8;
 const B=contours.map((p,i)=>insetContour(p,i?-bev:bev).map((q,k)=>i===0&&isSeam(p[k])?p[k]:q)),b=[];
 planarFace(b,B,lo,col,false);planarFace(b,B,hi,col,true);
 for(let h=0;h<contours.length;h++){
  const P=contours[h],sign=Math.sign(area(P))*(h?-1:1),layers=[[B[h],lo],[P,lo+bev],[P,hi-bev],[B[h],hi]];
  for(let k=0;k<3;k++){const [A,y]=layers[k],[D,Y]=layers[k+1];
   for(let i=0;i<P.length;i++){const j=(i+1)%P.length,v=(p,t)=>[p[0],t,p[1]],a=v(A[i],y),c=v(A[j],y),d=v(D[j],Y),e=v(D[i],Y),n=unit(cross(sub(e,a),sub(c,a))).map(t=>t*sign);if(h===0&&isSeam(P[i])&&isSeam(P[j]))continue;quad(b,a,c,d,e,col,n)}
  }
 }
 frontMapMesh(b,map,normal);for(const v of b)frontLocal.push(v);
}
function frontCylinder(b,r,R,y,Y,col,inner=false){const sg=inner?-1:1,slope=(r-R)/(Y-y||1);for(let j=0;j<64;j++){const a=j*TAU/64,c=(j+1)*TAU/64,n=unit([Math.cos(a)*sg,slope*sg,Math.sin(a)*sg]),N=unit([Math.cos(c)*sg,slope*sg,Math.sin(c)*sg]);quad(b,pos(r,a,y),pos(r,c,y),pos(R,c,Y),pos(R,a,Y),col,n,N,N,n)}}
function frontAnnulus(b,ro,ri,y,col,top){for(let j=0;j<64;j++){const a=j*TAU/64,c=(j+1)*TAU/64;quad(b,pos(ri,a,y),pos(ro,a,y),pos(ro,c,y),pos(ri,c,y),col,[0,top?1:-1,0])}}
function frontRing(s,v,u0,u1,ro,ri,col=frontSteel,bevel=.35){
 const b=[];const w=Math.min(bevel,(u1-u0)/3,(ro-ri)/3);
 for(const [a,c,d,e] of [[ro-w,ro,u0,u0+w],[ro,ro,u0+w,u1-w],[ro,ro-w,u1-w,u1]])frontCylinder(b,a,c,d,e,col);
 if(ri)frontCylinder(b,ri,ri,u0,u1,col,true);
 frontAnnulus(b,ro-w,ri,u0,col,false);frontAnnulus(b,ro-w,ri,u1,col,true);
 frontMapMesh(b,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);frontLocal.push(...b)
}
// 070-006-688 is deliberately asymmetric: precisely TWO upright
// channels on one side and ONE on the opposite side (OEM photo,
// exploded drawing 6-13 and training video 3:20–4:05). The sliding
// carriage guide path is shallower than the inclined support tube.
const frontNylon=[.88,.86,.76],frontDark=[.20,.22,.23],frontAxisOffset=17;
function frontHex(s,v,u0,u1,r,col=frontSteel){
 const b=[];for(let j=0;j<6;j++){const a=j*TAU/6,c=(j+1)*TAU/6,p=pos(r,a,u0),q=pos(r,c,u0),P=pos(r,a,u1),Q=pos(r,c,u1);quad(b,p,q,Q,P,col);tri(b,[0,u0,0],q,p,col,[0,-1,0]);tri(b,[0,u1,0],P,Q,col,[0,1,0])}
 frontMapMesh(b,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);frontLocal.push(...b)
}
// Figure 2-11/2-12 and video 3:25 show four grooved guide rollers:
 // rear lower concentric, the other three eccentric, plus the single
 // steel threaded bearing on the opposite middle arm. The hex screws
 // enter from the OUTSIDE of the casting into the threaded hubs.
const frontGuideRollers=[];
 // Individual part meshes are captured at their actual mounting locations.
 // The numbered front support assembly remains available as one object.
 const frontPieces={frontcast:[],frontconcentric:[],fronteccentric:[],frontbearing:[],frontbolt:[],guidebolt:[],guidenut:[],frontcup:[],postsleeve:[],lowerTube:[],lowerSpacer:[],lowerBolt:[],lowerNut:[]};
 const frontPieceIds=['frontcast','frontconcentric','fronteccentric','frontbearing','frontbolt','guidebolt','guidenut','frontcup','postsleeve'];
 function takeFrontPiece(id,at){const b=frontLocal.splice(at);if(b.length)frontPieces[id].push(b)}

function frontScrew(s,v,side,face,depth=16.0,guide=false,extendedLand=false){
 const at=frontLocal.length,outer=face+side*(guide||extendedLand?8.0:6.5),r=2.31,root=1.93,
  pitch=25.4*gearScale/20,L=25.4*gearScale*(guide?.75:1),th0=guide?0:6.0,b=[];
 if(guide){
  const G=runScrew(.75,.75).geo;
  frontMapMesh(G,p=>[outer-side*p[1],s+p[0],v+p[2]],n=>[-side*n[1],n[0],n[2]]);
  frontPieces.guidebolt.push(G);return;
 }
 // 809-849-165 is the real 1/4-20 × 1 inch hex-head screw.
 // Keep the actual thread rather than a smooth cylinder when opened.
 if(th0>0)frontCylinder(b,r,r,0,th0,frontSteel);frontCylinder(b,root,root,th0,L-.35,frontSteel);
 frontCylinder(b,root,1.68,L-.35,L,frontSteel);frontAnnulus(b,1.68,0,L,frontSteel,true);
 const N=Math.ceil((L-th0-.35)/pitch*28);
 const P=(t,j)=>{const y=th0+(L-th0-.35)*t,a=(y-th0)*TAU/pitch,rad=j===1?root+(r-root)*Math.min(1,(L-y)/.55,(y-th0+.25)/.55):root;return pos(rad,a,y+(j-1)*pitch*.32)};
 for(let i=0;i<N;i++)for(let j=0;j<2;j++)quad(b,P(i/N,j),P((i+1)/N,j),P((i+1)/N,j+1),P(i/N,j+1),frontSteel);
 frontMapMesh(b,p=>[outer-side*p[1],s+p[0],v+p[2]],n=>[-side*n[1],n[0],n[2]]);
 for(const x of b)frontLocal.push(x);
 const end=outer+side*2.8;frontHex(s,v,Math.min(outer,end),Math.max(outer,end),4.1,[.48,.50,.51]);
 takeFrontPiece(guide?'guidebolt':'frontbolt',at);
}
// Split locations [outer running body, inner threaded hub] in each complete
// roller mesh. The bearings are sealed assemblies, not additional catalogue parts.
// The actual fixed hub is distinct from the rotating tyre/race.
const frontRollerBreaks={frontconcentric:[],fronteccentric:[],frontbearing:[]};
function frontRoller(s,v,side,u,kind,guide=false){
 const at=frontLocal.length,nylon=kind!=='steel',ecc=kind==='eccentric',rad=nylon?12.5:10.4,w=nylon?9.2:6.4,
  gap=1.55,lo=side>0?u-gap-w:u+gap,hi=side>0?u-gap:u+gap+w,m=(lo+hi)/2,
  b=[],blue=[.035,.32,.92],steel=[.64,.65,.66],race=[.73,.74,.75],rubber=[.09,.095,.10];
 // User's supplied BLUE polymer tires correspond to the white OEM
 // 070006117/118 alternatives; both have a broad running channel,
 // gently rounded lips, and exposed steel outer race around the seal.
 // Measure the eccentric bore against the OUTER circle, not against
 // the wrench flats. The bolt axis stays exactly on the casting hole.
 const rollerV=v,rollerS=s+(ecc?1.18:0),offset=rollerS-s;
 const raceR=nylon?7.9:7.15,hubR=nylon?4.80:4.66,
  col=nylon?blue:steel;
 const prof=nylon?Array.from({length:41},(_,j)=>{
  const t=j/40,edge=Math.min(t,1-t),lip=Math.min(1,edge/.057),
   rounded=.32*(1-Math.sqrt(Math.max(0,1-(1-lip)*(1-lip)))),
   groove=.96*Math.pow(Math.max(0,1-Math.pow((t-.5)/.46,2)),1.45);
  return [rad-rounded-groove,lo+w*t];
 }):[[rad-.36,lo],[rad-.12,lo+.12],[rad,lo+.40],[rad,hi-.40],[rad-.12,hi-.12],[rad-.36,hi]];
 // Continuously interpolated side normals keep the molded groove smooth.
 const NN=(j,a)=>{const A=prof[Math.max(0,j-1)],B=prof[Math.min(prof.length-1,j+1)],k=(A[0]-B[0])/(B[1]-A[1]);return unit([Math.cos(a),k,Math.sin(a)])};
 for(let j=0;j<prof.length-1;j++)for(let i=0;i<72;i++){
  const [r,y]=prof[j],[R,Y]=prof[j+1],a=i*TAU/72,d=(i+1)*TAU/72;
  quad(b,pos(r,a,y),pos(r,d,y),pos(R,d,Y),pos(R,a,Y),col,NN(j,a),NN(j,d),NN(j+1,d),NN(j+1,a));
 }
 for(const y of [lo,hi])frontAnnulus(b,prof[0][0],raceR,y,col,y===hi);
 // Open inner wall behind the machined ring; there is no solid occluding disc.
 frontCylinder(b,raceR,raceR,lo,hi,col,true);
 frontMapMesh(b,p=>[p[1],rollerS+p[0],rollerV+p[2]],n=>[n[1],n[0],n[2]]);for(const x of b)frontLocal.push(x);
 // Separate polished outer-race flange. Both front and rear seal faces are
 // recessed below the tyre and expose a narrow bright steel perimeter.
 frontRing(rollerS,rollerV,lo+.06,hi-.06,raceR,raceR-.48,race,.09);
 const sealOut=raceR-.48,sealIn=hubR+.10;
 for(const [a,h] of [[lo+.26,lo+.54],[hi-.54,hi-.26]])
  frontRing(rollerS,rollerV,a,h,sealOut,sealIn,rubber,.065);
 // The thin black inner lip follows the round inner race, not the bolt hole.
 frontRing(rollerS,rollerV,lo+.36,hi-.36,sealIn,hubR-.12,[.20,.21,.22],.075);
 const breakAt=frontLocal.length-at;
 // Internal threaded inner race, 1/4-20 UNC (same thread as 809-849-165).
 // A true open helical profile is sampled on the inside of the bore, not
 // painted rings or a solid screw head. The eccentric bore is centered on
 // the mounting bolt while the hardened outer hub is on the roller axis.
 const end=side>0?lo:hi,heel=side>0?hi:lo,
  near=Math.min(end-side*1.38,u),far=Math.max(end-side*1.38,u),pitch=25.4*gearScale/20,
  root=2.31,crest=1.94,mouth=2.50,N=64,hub=[];
 // For the double-D head, sample its clipped circle along rays from the
 // threaded hole. In the concentric model the same function stays circular.
 function boundary(a,r,flat){
  const cs=Math.cos(a),sn=Math.sin(a);
  let R=offset*cs+Math.sqrt(Math.max(0,r*r-offset*offset*sn*sn));
  if(flat>0&&Math.abs(sn)>1e-6)R=Math.min(R,flat/Math.abs(sn));
  return R;
 }
 const flat=nylon?3.73:0,headStart=end-side*1.38,
  H=Math.abs(far-near),ch=.22;
 const mpoint=(a,y,r,fl)=>pos(boundary(a,r,fl),a,y);
 const levels=Array.from(new Set([near,near+ch,far-ch,far,heel,u-side*.18,u-side*gap*.91,headStart+side*.10,end+side*.45].filter(q=>q>=near&&q<=far))).sort((a,b)=>a-b);
 // Only the exposed head has wrench flats. Below the seal the inner race
 // is circular, as required for the rotating outer race.
 const step=(y)=>({r:(Math.abs(y-u)<gap+.06?4.53:hubR)-((y===near||y===far)?ch:0),
  flat:nylon&&side*(y-end)<.43?flat-(y===headStart?.14:0):0});
 for(let k=0;k<levels.length-1;k++){
  const y=levels[k],Y=levels[k+1],A=step(y),B=step(Y);
  for(let j=0;j<N;j++){const a=j*TAU/N,d=(j+1)*TAU/N;
   const p=mpoint(a,y,A.r,A.flat),q=mpoint(d,y,A.r,A.flat),r=mpoint(d,Y,B.r,B.flat),t=mpoint(a,Y,B.r,B.flat);
   // Facet normals maintain the actual two planar wrench faces.
   let ns=unit(cross(sub(q,p),sub(t,p)));if(ns[0]*Math.cos(a)+ns[2]*Math.sin(a)<0)ns=ns.map(x=>-x);
   const smooth=(P,L)=>{const x=P[0]-offset,z=P[2];if(L.flat&&Math.abs(Math.abs(z)-L.flat)<.035)return [0,0,Math.sign(z)];return unit([x,0,z])};
   quad(hub,p,q,r,t,race,smooth(p,A),smooth(q,A),smooth(r,B),smooth(t,B));
  }
 }
 // At each end, genuine annular steel face with chamfered open hole.
 for(const [y,top] of [[near,false],[far,true]]){const A=step(y);for(let j=0;j<N;j++){
  const a=j*TAU/N,d=(j+1)*TAU/N;quad(hub,pos(mouth,a,y),mpoint(a,y,A.r,A.flat),mpoint(d,y,A.r,A.flat),pos(mouth,d,y),race,[0,top?1:-1,0]);
 }}
 const lead=.34,innerN=Math.ceil(H/pitch*7);
 function radius(a,y){
  const q=((y-near)/pitch-a/TAU)%1,t=q<0?q+1:q,
   r=crest+(root-crest)*(1-Math.min(1,Math.abs(t-.5)/.39)),
   dist=Math.min(y-near,far-y),k=Math.min(1,dist/lead);
  return mouth+(r-mouth)*k;
 }
 for(let i=0;i<innerN;i++){
  const y=near+H*i/innerN,Y=near+H*(i+1)/innerN;
  for(let j=0;j<N;j++){const a=j*TAU/N,d=(j+1)*TAU/N;
   const p=pos(radius(a,y),a,y),q=pos(radius(d,y),d,y),r=pos(radius(d,Y),d,Y),t=pos(radius(a,Y),a,Y);
   let n=unit(cross(sub(q,p),sub(t,p)));if(n[0]*Math.cos(a)+n[2]*Math.sin(a)>0)n=n.map(q=>-q);
   quad(hub,p,q,r,t,steel,n);
  }
 }
 frontMapMesh(hub,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);for(const x of hub)frontLocal.push(x);
 const id=kind==='concentric'?'frontconcentric':ecc?'fronteccentric':'frontbearing';
 frontRollerBreaks[id].push({breakAt,axis:[side,0,0],offset,boltS:s,boltV:v,u,kind});
 takeFrontPiece(id,at);
 frontScrew(s,v,side,u,6.5+gap+w-.8,guide,true);
 frontGuideRollers.push({s:rollerS,v:rollerV,u:m,kind,side,boltS:s,boltV:v});
}

const armStations=fixedFrontStations;
for(const {s,h,side,kind,eye,U} of armStations){
 // OEM 070-006-688 has an open, cast channel section: two
 // continuous perimeter flanges on BOTH faces, a recessed web
 // between them, and circular mounting lands around the drilled
 // bores. The flanges sweep into the sleeve instead of ending at a
 // square seam. Preserve the existing bearing axes and pin holes.
 const inner=U-6.5,join=21,baseW=7.7,rib=2.30,
  u0=side>0?inner:-U,u1=side>0?U:-inner,face=side*inner,mid=(u0+u1)/2,webT=2.35,webColor=[.635,.655,.665];
 const outerPath=[[9.6,-8.0],[20,-10],[29,-9],[U-9,-4],[U-3,3],[U,12],[U,join]],
  innerPath=[[9.6,5],[19,1],[27,-1],[U-12,4],[U-8,13],[inner,16],[inner,join]];
 const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const wingOutline=(l,r)=>castRoundSeam(outerPath.map((p,i)=>blend(p,innerPath[i],l)).concat(outerPath.map((p,i)=>blend(p,innerPath[i],r)).reverse()).map(p=>[side*p[0],p[1]]),2.3,join);
 const wing=wingOutline(0,1),webWing=wingOutline((1-webT/6.5)/2,(1+webT/6.5)/2);
 // Side ribs are full depth, web is recessed on both sides.
 frontPlate([webWing],s-baseW+rib-.45,s+baseW-rib+.45,p=>p,n=>n,webColor,.38,join);
 for(const sign of [-1,1]){
  const a=s+sign*(baseW-rib),b=s+sign*baseW;
  frontPlate([wing],Math.min(a,b),Math.max(a,b),p=>p,n=>n,frontCast,.52,join);
 }
 // Continuous rounded cap; the middle web stays recessed under
 // the rim. The inside rim follows the same contour, not a decal.
 // Video side view: upper axle is about 4.5 model units farther
 // toward the front than the lower axle. The initial straight plate
 // was perpendicular to the support tube, which the real casting isn't.
 const topR=7.0,lean=v=>Math.max(0,v-join)*(4.5/31.2);
 function upright(inset){
  const W=baseW-inset,R=topR-inset,f=8.55-inset,m=7.85-inset;
  const p=[[s-W,join],[s-f,join+7],[s-m,h-17],[s-R,h-4],[s-R,h]];
  for(let j=1;j<=28;j++){const a=PI-PI*j/28;p.push([s+R*Math.cos(a),h+R*Math.sin(a)])}
  p.push([s+R,h-4],[s+m,h-17],[s+f,join+7],[s+W,join]);return p.map(q=>[q[0]+lean(q[1]),q[1]]);
 }
 const outer=upright(0),recess=upright(rib);
 const rim=castRoundSeam(outer.concat(recess.slice().reverse()),.72,join);
 const web=castRoundSeam(upright(rib-.45),.6,join);
 const lower=h-31.2+(kind==='steel'?1.65:0),upperS=s+lean(h),lowerS=s+lean(lower),holes=[castCircle(upperS,h,2.55,48),castCircle(lowerS,lower,2.55,40)];
 const mapP=p=>[p[1],p[0],p[2]],mapN=n=>[n[1],n[0],n[2]];
 frontPlate([rim],u0,u1,mapP,mapN,frontCast,.36,join);
 frontPlate([web,...holes],mid-webT/2,mid+webT/2,mapP,mapN,webColor,.20,join);
 // Machined bearing seats are part of the casting. The shoulders
 // join the recessed web to the mounting planes; holes stay open.
 // The sheet mounting ear sits INSIDE the upper casting face.
 // Match both running grooves axially: the lower machined circular
 // mounting land projects inward by the 1.5 sheet thickness.
 const mountFace=face-side*1.5;
 frontRing(upperS,h,u0,u1,4.55,2.55,frontCast,.38);
 frontRing(lowerS,lower,Math.min(u0,mountFace),Math.max(u1,mountFace),4.55,2.55,frontCast,.38);
 frontRoller(lowerS,lower,side,mountFace,kind);
 if(kind!=='steel')frontRoller(upperS,h,side,mountFace,'eccentric',true);
 else {
  frontScrew(upperS,h,side,mountFace,8.2,true);
  const N=runStover(-8.0);
  frontMapMesh(N,p=>[mountFace-side*p[1],upperS+p[0],h+p[2]],n=>[-side*n[1],n[0],n[2]]);
  frontPieces.guidenut.push(N);
 }
 if(eye){
  // 701-710-098 sits in the small offset, cast-on ear seen on the
  // owner's marked OEM photograph. It is not a long cylinder
  // balanced on top of the arm: a triangular root blends into the
  // rounded channel and a compact through-hole boss forms the end.
  const centerU=side*(U+4.55),centerV=h+9.0,R=5.7,ri=4.18,eyeHalf=3.45,outline=[];
  for(let j=0;j<=36;j++){const a=-PI/2+.12+(PI+.25-(-PI/2+.12))*j/36;outline.push([centerU+side*R*Math.cos(a),centerV+R*Math.sin(a)])}
  outline.push([side*(U-3.5),h+3.3],[side*(U-4.9),h-.8],[side*(U-.6),h-.5],[side*(U+4.3),h+3.3]);
  const ear=roundContour(outline,.43);
  frontPlate([ear,castCircle(centerU,centerV,ri,64)],upperS-eyeHalf,upperS+eyeHalf,p=>p,n=>n,frontCast,.42);
  // Short flanged white-lined spyralign bearing inserted from one end.
  const cup=[],bore=.313*25.4*gearScale/2,L=upperS-eyeHalf,H=L+5.5;
  frontCylinder(cup,4.12,4.12,L,H,frontDark);
  frontCylinder(cup,bore,bore,L-.75,H,[.83,.83,.80],true);
  frontAnnulus(cup,4.12,bore,H,frontDark,true);
  frontCylinder(cup,4.8,4.8,L-.75,L,frontDark);
  frontAnnulus(cup,4.8,bore,L-.75,frontDark,false);
  frontAnnulus(cup,4.8,4.12,L,frontDark,true);
  for(let j=0;j<40;j++){const a=j*TAU/40,B=a+.28*TAU/40;quad(cup,pos(4.82,a,L-.65),pos(4.82,B,L-.65),pos(4.82,B,L-.1),pos(4.82,a,L-.1),frontEdge)}
  frontMapMesh(cup,p=>[centerU+p[0],p[1],centerV+p[2]],n=>n);frontPieces.frontcup.push(cup);
 }
}
// 070-006-160 Belt Tightener Assembly, exploded drawing 6-13.
// Each of the seven catalogue numbers owns its own geometry. Two links
// 070-006-109 are used, mirrored on the ends of the same axis.
// The OEM 070-006-011 uses 000-024-679 bearings (.625 x 1.375 in).
const pS=carriageEnd-43,pV=-24,tS=pS-24,tV=pV+Math.sqrt(14*14+57*57-24*24),uc=frontAxisOffset,
 tightRollHalf=3*25.4*gearScale/2,tightRollR=1.75*25.4*gearScale/2,
 tightTubeR=.625*25.4*gearScale/2,tightSpacerR=3.55,tightBoltR=.25*25.4*gearScale/2,
 tightTubeHalf=29.65,tightSpacerHalf=31.8,tightPitch=25.4*gearScale/20,
 tightBoltStart=uc-31.8,tightBoltEnd=tightBoltStart+3.75*25.4*gearScale;
const tightParts={tighttube:[],tightspacer:[],tightbolt:[],tightnut:[],tightroller:[],tightbracket:[],tightlink:[],tightlink2:[]};
const frontSaved=frontLocal.length;
function takeTight(id,fn){const at=frontLocal.length;fn();tightParts[id]=frontLocal.splice(at);}
// Tube assembly 070-006-105: dark steel outer tube, pressed bronze
// bushings at both ends, open through-bore for the separate spacer.
takeTight('tighttube',()=>{
 frontRing(tS,tV,uc-tightTubeHalf,uc+tightTubeHalf,tightTubeR,tightTubeR-1.15,[.17,.19,.21],.23);
 for(const side of [-1,1]){
  const a=uc+side*tightTubeHalf;
  frontRing(tS,tV,side<0?a:a-5,side<0?a+5:a,tightTubeR-1.15,tightSpacerR+.04,[.57,.37,.18],.16)
 }
});
// 070-006-108: straight open steel spacer, not a solid shaft.
takeTight('tightspacer',()=>frontRing(tS,tV,uc-tightSpacerHalf,uc+tightSpacerHalf,tightSpacerR,tightBoltR+.08,[.19,.21,.23],.16));
// 070-006-011: Nylon tread and two inset 5/8 x 1-3/8 bearings.
takeTight('tightroller',()=>{
 const y0=uc-tightRollHalf,y1=uc+tightRollHalf,or=1.375*25.4*gearScale/2,ir=tightTubeR+.05;
 frontRing(tS,tV,y0,y1,tightRollR,or,[.89,.87,.78],.95);
 for(const side of [-1,1]){
  const end=uc+side*tightRollHalf,a=side<0?end:end-6.1,b=side<0?end+6.1:end;
  frontRing(tS,tV,a,b,or,or-1.35,frontRace,.22);
  frontRing(tS,tV,a+.35,b-.35,or-1.35,ir+1.65,frontSeal,.12);
  frontRing(tS,tV,a-.1,b+.1,ir+1.65,ir,frontRace,.22)
 }
});
// 809-849-605: 1/4-20 x 3-3/4-inch hex-head screw. Real helical
// external thread on the tip, with a chamfered lead-in.
function tightAxial(buf,s=tS,v=tV){frontMapMesh(buf,p=>[p[1],s+p[0],v+p[2]],n=>[n[1],n[0],n[2]]);for(const value of buf)frontLocal.push(value)}
const tbMetal=[.59,.61,.63],tbRoot=tightBoltR-.42;
takeTight('tightbolt',()=>{
 const b=[],th0=tightBoltEnd-17.5;
 frontCylinder(b,tightBoltR,tightBoltR,tightBoltStart,th0,tbMetal);
 frontCylinder(b,tbRoot,tbRoot,th0,tightBoltEnd-.5,tbMetal);frontCylinder(b,tbRoot,1.65,tightBoltEnd-.5,tightBoltEnd,tbMetal);
 frontAnnulus(b,1.65,0,tightBoltEnd,tbMetal,true);
 const N=Math.ceil((tightBoltEnd-th0-.35)/tightPitch*45);
 for(let i=0;i<N;i++){const t=i/N,T=(i+1)/N,ang0=t*(tightBoltEnd-th0-.35)/tightPitch*TAU,ang1=T*(tightBoltEnd-th0-.35)/tightPitch*TAU,
  y0=th0+t*(tightBoltEnd-th0-.35),y1=th0+T*(tightBoltEnd-th0-.35),
  p=(y,a,k)=>pos(k===1?tightBoltR:tbRoot,a,y+(k-1)*tightPitch*.32);
  for(let k=0;k<2;k++)quad(b,p(y0,ang0,k),p(y1,ang1,k),p(y1,ang1,k+1),p(y0,ang0,k+1),tbMetal)}
 tightAxial(b);frontHex(tS,tV,tightBoltStart-3.25,tightBoltStart,4.7,tbMetal)
});
// 844-049-002: all-metal prevailing torque nut, six flats with
// chamfered crown and continuous threaded passage (1/4-20).
const stoverSpec={ // 1/4-20; AF 7/16", nominal height .219" (standard .212–.226").
 height:.219*25.4*gearScale,acrossFlats:7/16*25.4*gearScale,
 pitch:tightPitch,minorRadius:tbRoot+.10,majorRadius:tightBoltR+.10,
 threadOrigin:tightBoltEnd-17.5,crownDepth:1.02,bottomDepth:.27,
 metal:[.61,.63,.65],boreMetal:[.55,.57,.59]};
const tnStart=uc+31.8;
takeTight('tightnut',()=>tightAxial(hexNutMesh({...stoverSpec,bottom:tnStart})));
// A stamped link is a folded sheet, not a flat extruded silhouette.
// The OEM drawing 070-006-160 shows the three changes of plane on
// each arm. Photo 070-006-109 also shows the raised circular eye
// and two distinct crease lines along the web. Retain both bore centers
// and reproduce the stepped transverse profile with small bend radii.
function foldProfile(knots,r=1.1){
 const out=[knots[0]];
 for(let i=1;i<knots.length-1;i++){
  const P=knots[i],A=knots[i-1],B=knots[i+1],d=Math.min(r,(P[0]-A[0])*.38,(B[0]-P[0])*.38),
   a=[P[0]-d,P[1]-(P[1]-A[1])*d/(P[0]-A[0])],
   b=[P[0]+d,P[1]+(B[1]-P[1])*d/(B[0]-P[0])];
  for(let j=0;j<=5;j++){const t=j/5,v=1-t;out.push([v*v*a[0]+2*t*v*P[0]+t*t*b[0],v*v*a[1]+2*t*v*P[1]+t*t*b[1]])}
 }
 out.push(knots[knots.length-1]);return out;
}
function foldAt(profile,w){
 let i=0;while(i<profile.length-2&&w>profile[i+1][0])i++;
 const [a,b]=[profile[i],profile[i+1]],d=(b[1]-a[1])/(b[0]-a[0]);
 return [a[1]+d*(w-a[0]),d];
}
function foldedTightPlate(contours,profile,A,N,origin,half,col=frontDark){
 const at=frontLocal.length;
 frontPlate(contours,-half,half,p=>p,n=>n,col,.16);
 const b=frontLocal.splice(at);
 for(let i=0;i<b.length;i+=9){
  const w=b[i],z=b[i+2],[u,d]=foldAt(profile,w),den=Math.hypot(1,d),th=b[i+1],W=w-th*d/den;
  const p=[u+th/den,origin[0]+A[0]*W+N[0]*z,origin[1]+A[1]*W+N[1]*z],
   nw=b[i+3],ny=b[i+4],nz=b[i+5],n=unit([ny,A[0]*(nw-d*ny)+N[0]*nz,A[1]*(nw-d*ny)+N[1]*nz]);
  b[i]=p[0];b[i+1]=p[1];b[i+2]=p[2];b[i+3]=n[0];b[i+4]=n[1];b[i+5]=n[2];
 }
 for(const x of b)frontLocal.push(x);
}
const tightLinkProfiles=[];
function tightLink(side){
 const ringU=uc+side*30.8,pivotU=ringU,
  D=[pS-tS,pV-tV],L=Math.hypot(...D),A=[D[0]/L,D[1]/L],N=[-A[1],A[0]],points=[];
 // Confirmed in the owner's close-up, the OEM image, Bowl-Easy and
 // Dynamic/Bowling Vision catalogue, plus the MWM 103 x 26 x 13 mm
 // reproduction. The circular eye is wider than the old model.
 // The side view explicitly follows the owner’s drawn five-section
 // outline: coplanar ends and one raised hill.
 const bigR=26*gearScale/2,tipR=3.95,tipHole=2.55;
 // Owner's corrected side profile: both mounting eyes share one
 // plane; a sharp rise, a short flat top, then a continuous smooth
 // descent to the same baseline. Never dip below it or rise again.
 const rise=7.65,topStart=11.65,topEnd=23.0,land=L-11.0;
 const knots=[[-bigR-1,ringU],[9.35,ringU],[topStart,ringU+side*rise],[topEnd,ringU+side*rise]];
 for(let k=1;k<9;k++){const t=k/9;knots.push([topEnd+(land-topEnd)*t,ringU+side*rise*Math.pow(1-t,1.20)])}
 knots.push([land,ringU],[L+tipR+1,ringU]);
 const profile=foldProfile(knots,.75);
 tightLinkProfiles.push({side,L,profile,ringU,pivotU,bigR,tipR,tipHole});
 const cuts=profile.map(p=>p[0]).filter(x=>x>9.0&&x<L-tipR);
 // The small eye is just the semicircular end of the flat strip,
 // as on the owner's close-up. Its two sides meet the shank
 // tangentially; there is no narrowed neck or circular bulge.
 const width=w=>{const t=Math.max(0,Math.min(1,(w-9)/(L-19)));return 4.10+(tipR-4.10)*t*t*(3-2*t)};
 // Large round eye, rounded neck, broad shank, smaller round tip.
 // The large eye retains its spacer fit and the small bore matches the
 // nominal 1/4-inch pivot, with normal visual clearance.
 const ang=Math.asin(4.10/bigR);
 for(let j=0;j<=64;j++){const a=ang+(TAU-2*ang)*j/64;points.push([bigR*Math.cos(a),bigR*Math.sin(a)])}
 points.push([9.0,-4.10],...cuts.map(x=>[x,-width(x)]),[L-tipR,-tipR]);
 for(let j=0;j<=40;j++){const a=-PI/2+PI*j/40;points.push([L+tipR*Math.cos(a),tipR*Math.sin(a)])}
 points.push([L-tipR,tipR],...cuts.slice().reverse().map(x=>[x,width(x)]),[9.0,4.10]);
 const contour=points.filter((p,i)=>!i||dist2(p,points[i-1])>.025);
 foldedTightPlate([contour,castCircle(0,0,tightSpacerR+.13,64),castCircle(L,0,tipHole,48)],profile,A,N,[tS,tV],.86);
 // Very shallow stamped shoulder, visible on some OEM batches.
 frontRing(tS,tV,ringU-.9,ringU+.9,6.35,tightSpacerR+.13,frontDark,.10);
}
takeTight('tightlink',()=>tightLink(-1));takeTight('tightlink2',()=>tightLink(1));
// 070-006-106: formed sheet-metal tracking bracket. The user's zinc
// finish photograph, the black OEM image, the Dynamic catalogue and the
// OEM assembly drawing all show a short 90-degree return, a distinct
// transverse joggle, and round coaxial eyes. Seven shallow U-notches.
// The bridge and cheeks are joined by actual cylindrical sheet bends.
takeTight('tightbracket',()=>{
 // The tube-end face is flush with the outer eye face. The roller
 // bearings remain just inside both eyes, and the inner spacer
 // continues through the links outside the bracket.
 const half=.75,eyeU=tightTubeHalf-half,edgeU=32.65,edgeV=tV-15.95,bendR=2.4,
  tip=tS+10.5,base=tS+20.25,join=edgeV+bendR,metal=[.69,.71,.73],ringR=8.55;
 for(const side of [-1,1]){
  const u=uc+side*eyeU,out=uc+side*edgeU;
  // Eye flat, rapid joggle, then a short planar cheek. The eye
  // position and hole are untouched, exactly on the idler's axis.
  const profile=foldProfile([[-9.1,u],[8.65,u],[9.75,out],[23.5,out]],.47);
  // The original is a curved, nearly constant-width return, not
  // a triangular gusset. A rounded elbow continues the vertical
  // cheek, followed by a short, steep stamped offset to the eye.
  const raw=[];
  const aa=.32,bb=TAU-1.10;
  for(let j=0;j<=80;j++){const a=aa+(bb-aa)*j/80;raw.push([ringR*Math.cos(a),ringR*Math.sin(a)])}
  raw.push([5.6,-7.7],[7.1,-8.0],[8.5,-8.75],[9.55,-9.85],[10.2,-11.2],[10.5,-12.35],[10.5,join-tV],[20.25,join-tV],
   [20.25,-11.5],[20.0,-9.2],[19.3,-7.2],[18.15,-5.4],[16.5,-3.82],[14.5,-2.4],[12.4,-.93],[10.45,.55],[9.15,1.65]);
  const outer=raw;
  const dense=[];
  for(let i=0;i<outer.length;i++){
   const a=outer[i],b=outer[(i+1)%outer.length];dense.push(a);
   const xs=profile.map(p=>p[0]).filter(x=>x>Math.min(a[0],b[0])+.01&&x<Math.max(a[0],b[0])-.01).sort((x,y)=>a[0]<b[0]?x-y:y-x);
   for(const x of xs)dense.push([x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])]);
  }
  foldedTightPlate([dense,castCircle(0,0,tightTubeR+.13,64)],profile,[1,0],[0,1],[tS,tV],half,metal);
  // Continuous rounded 90-degree bend between cheek and bridge.
  // One quarter annulus of constant sheet thickness along the full lip.
  const N=22,centerU=uc+side*(edgeU-bendR),centerV=edgeV+bendR;
  const posB=(r,a,s)=>[centerU+side*r*Math.cos(a),s,centerV+r*Math.sin(a)],normal=(a,k)=>[side*Math.cos(a)*k,0,Math.sin(a)*k];
  for(let j=0;j<N;j++){
   const a=-PI/2*j/N,b=-PI/2*(j+1)/N;
   for(const sign of [-1,1]){
    const r=bendR+sign*half,na=normal(a,sign),nb=normal(b,sign);
    quad(frontLocal,posB(r,a,tip),posB(r,a,base),posB(r,b,base),posB(r,b,tip),metal,na,na,nb,nb);
   }
   for(const [s,sign] of [[tip,-1],[base,1]])quad(frontLocal,posB(bendR-half,a,s),posB(bendR+half,a,s),posB(bendR+half,b,s),posB(bendR-half,b,s),metal,[0,sign,0]);
  }
 }
 const lo=uc-(edgeU-bendR),hi=uc+(edgeU-bendR),r=1.22,notchDepth=1.35,P=[[lo,base],[hi,base],[hi,tip]];
 const step=(hi-lo-8)/7;
 for(let j=0;j<7;j++){
  const x=hi-4-step*(j+.5);P.push([x+r,tip],[x+r,tip+.32]);
  for(let k=0;k<=10;k++){const a=k*PI/10;P.push([x+r*Math.cos(a),tip+.32+notchDepth*Math.sin(a)])}
  P.push([x-r,tip+.32],[x-r,tip])
 }
 P.push([lo,tip]);
 frontPlate([P.filter((p,i)=>!i||dist2(p,P[i-1])>.025)],edgeV-half,edgeV+half,p=>[p[0],p[2],p[1]],n=>[n[0],n[2],n[1]],metal,.12);
});

// Rotate only the registered tracking bracket about its actual axle.
 // Video 9:45 and Figure 2-11 show the lip facing forward, near the
 // idler center height. The bore, joggle, and seven notches are preserved.
const trackingAngle=56*PI/180,trackingC=Math.cos(trackingAngle),trackingS=Math.sin(trackingAngle);
function trackingPose(p){const ds=p[1]-tS,dv=p[2]-tV;return [p[0],tS+ds*trackingC-dv*trackingS,tV+ds*trackingS+dv*trackingC]}
function trackingNormal(n){return [n[0],n[1]*trackingC-n[2]*trackingS,n[1]*trackingS+n[2]*trackingC]}
frontMapMesh(tightParts.tightbracket,trackingPose,trackingNormal);

// The OEM photograph shows a compact short eye and a long triangular
// gusset at the rear end. The lower hinge tube passes through this
// ONE short bore, not two tall plates or a wide transverse barrel.
const hingeLo=4.0,hingeHi=15.0,ringR=8.15;
frontRing(pS,pV,hingeLo,hingeHi,ringR,tightTubeR+.16,frontCast,.55);
{
 const pts=[];
 for(let j=0;j<=36;j++){const a=1.98+(TAU-.5-1.98)*j/36;pts.push([pS+ringR*Math.cos(a),pV+ringR*Math.sin(a)])}
 pts.push([pS+10.2,pV-4.1],[pS+25,-8.2],[pS+13,-6.2],[pS-4.5,-6.6]);
 const lug=roundContour(pts,.95),map=p=>[p[1],p[0],p[2]],normal=n=>[n[1],n[0],n[2]];
 frontPlate([lug,castCircle(pS,pV,tightTubeR+.16,64)],7.4,12.5,map,normal,frontCast,.45);
 // Cast diagonal ribs fade from the eye into the cylinder's side.
 for(const [lo,hi] of [[4.8,7.8],[12.2,15.0]]){
  const rib=roundContour([[pS+4,pV-6.6],[pS+25,-8.2],[pS+19,-7.8],[pS+5.6,pV-4.2]],.8);
  frontPlate([rib],lo,hi,map,normal,frontCast,.38);
 }
}
let lowerAt=frontLocal.length;
frontRing(pS,pV,uc-tightTubeHalf,uc+tightTubeHalf,tightTubeR,tightTubeR-1.15,[.26,.28,.30],.22);
for(const side of [-1,1]){
 const end=uc+side*tightTubeHalf;
 frontRing(pS,pV,side<0?end:end-5,side<0?end+5:end,tightTubeR-1.15,tightSpacerR+.04,[.57,.37,.18],.16);
}
takeFrontPiece('lowerTube',lowerAt);lowerAt=frontLocal.length;
frontRing(pS,pV,uc-29.78,uc+29.78,tightSpacerR,tightBoltR+.08,frontSteel,.14);takeFrontPiece('lowerSpacer',lowerAt);lowerAt=frontLocal.length;
// Same catalogue bolt 809-849-605 as the upper pivot; reuse its real thread.
{const b=tightParts.tightbolt.slice();for(let i=0;i<b.length;i+=9){b[i+1]+=pS-tS;b[i+2]+=pV-tV}for(const value of b)frontLocal.push(value)}
takeFrontPiece('lowerBolt',lowerAt);lowerAt=frontLocal.length;
// Spring post sleeve 070-006-111 on the lower link pivot, next
// to the external retaining hardware (the return spring is separate).
const sleeveProfile=[[4.6,uc+31.85],[4.6,uc+32.45],[3.95,uc+33.0],[3.95,uc+34.5],[4.6,uc+35.0],[4.6,uc+35.5]];
for(let k=0;k<sleeveProfile.length-1;k++){const [r,a]=sleeveProfile[k],[R,b]=sleeveProfile[k+1];frontRing(pS,pV,a,b,Math.min(r,R),tightBoltR+.08,frontDark,.10)}
takeFrontPiece('postsleeve',lowerAt);lowerAt=frontLocal.length;
tightAxial(hexNutMesh({...stoverSpec,bottom:uc+35.5}),pS,pV);takeFrontPiece('lowerNut',lowerAt);
// Translate independent meshes into the same world frame as the front
// casting, preserving their registered holes. The selected link alone
// uses only one instance; full assembly uses the mirrored pair.
for(const mesh of Object.values(tightParts)){
 frontMapMesh(mesh,carriageMap,carriageNormal);
 for(let i=0;i<mesh.length;i+=9){mesh[i]=-mesh[i];mesh[i+3]=-mesh[i+3]}
}
const tightIds=['tighttube','tightspacer','tightbolt','tightnut','tightroller','tightbracket','tightlink'];

// Pivot stud on the central sleeve, and the small lower lateral eye
// visible in the OEM picture. The retaining pins remain independent.
// Video close-up: the cast tension tab is BETWEEN the outer guide
// upright and the central steel roller, not at the central upright.
// Along the sleeve it is approximately 22 model units past the
// central roller towards the front end (carriageEnd + 58).
const postS=carriageEnd+58,postU=2.0;
{
 // The owner's close-up confirms the cast hook opens away from
 // the spring body. Turn it 180 degrees about its vertical axis.
 const tab=roundContour([[postS-4,13.5],[postS+4,13.5],[postS+4,18.25],[postS+2.6,23.6],[postS-.35,27.2],[postS-5.6,27.0],[postS-5.8,25.35],[postS-2.4,24.8],[postS-2.2,21.1],[postS-4.0,19.8],[postS-3.5,17.0]].map(p=>[2*postS-p[0],p[1]]),.5);
 frontPlate([tab],postU-1.45,postU+1.45,p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]],frontCast,.32);
}
// 000-026-031. The OEM photograph shows a compact extension
// spring with about twenty close-wound turns and two open round
// end hooks in different planes. A single steel wire forms the
// hooks AND the coil; no kinked lines or stretched hook geometry.
const trackingSpringTurns=19.75,trackingSpringWire=.87,trackingSpringRadius=6.70;
const trackingSpringNotchU=uc-2*((2*(32.65-2.4)-8)/7);
const trackingSpringA=trackingPose([trackingSpringNotchU,tS+10.5+.25,tV-15.95]);
// The spring is seated IN the recess of the cast hook; its wire is
// below the overhanging lip, not balanced on top of the apex.
const trackingSpringB=[postU,postS+3.7,22.4];
const trackingSpringDist=Math.hypot(...sub(trackingSpringB,trackingSpringA));
const trackingSpringD=unit(sub(trackingSpringB,trackingSpringA)),trackingSpringE=unit(cross(trackingSpringD,[0,0,1])),trackingSpringN=unit(cross(trackingSpringE,trackingSpringD));
const trackingHookR=trackingSpringRadius,trackingHookLead=3.8;
const trackingFreeDist=2*(trackingHookR+trackingHookLead)+1.8+trackingSpringTurns*(2*trackingSpringWire+.025);
function trackingSpringGeometry(relax=0,castLift=0,hookRelax=relax,hookUnthread=0,castShift=0){
 const pts=[],out=[],col=[.43,.44,.45],r=trackingSpringRadius,hr=trackingHookR,lead=trackingHookLead,
  L=trackingSpringDist+(trackingFreeDist-trackingSpringDist)*relax,
  begin=hr+lead+1.8,end=L-hr-lead,phi=TAU*trackingSpringTurns;
 const P=(x,y,z)=>trackingSpringA.map((v,k)=>v+trackingSpringD[k]*x+trackingSpringE[k]*y+trackingSpringN[k]*z+(k===2?castLift*stepLift((x-begin)/(L-begin)):k===1?castShift*stepLift((x-end)/lead):0));
 const stepLift=t=>{t=springCl(t);return t*t*(3-2*t)};
 const add=(a,b,m)=>a.map((v,i)=>v+b[i]*m);
 // The installation manual, section 2.2, explicitly says to hook
 // the spring into one tracking notch. Tilt the first open C in
 // the notch's plane, NOT the spring axis plane. In the installed
 // state the hook crosses the sheet only ONCE, at the open cutout;
 // the visible tip curls BELOW the tracking lip, toward the spring.
 const baseAngle=Math.atan2(trackingSpringD[2],trackingSpringD[1]),
  hookAngle=(trackingAngle-25*PI/180)*(1-hookRelax)+baseAngle*hookRelax,
  H=[0,Math.cos(hookAngle),Math.sin(hookAngle)],K=[0,-Math.sin(hookAngle),Math.cos(hookAngle)],
  hook=(x,z)=>add(add(trackingSpringA,H,x),K,z);
 const hookEndAngle=PI*(1.025+.055*hookRelax),hookRotation=-1.82*hookUnthread;
 // Turn the open C about its own centre so the free tip can pass through
 // the notch rather than translating the wire through the solid plate.
 for(let k=0;k<=44;k++){const a=hookEndAngle*(1-k/44)+hookRotation;pts.push(hook(hr-hr*Math.sin(a),hr*Math.cos(a)))}
 // A short, rounded transition follows the first turn without
 // moving the notch contact or distorting the C-hook.
 // The anchored end does not pitch up with the released hook. Bend
 // the coil centreline progressively toward the lifted cast end.
 const C0=P(begin,0,0),C1=P(end,0,0),D=trackingSpringD,E=trackingSpringE,N=trackingSpringN;
 const coil=(t,a)=>{
  const x=begin+(end-begin)*t,c=P(x,0,0),
   d=unit(sub(P(Math.min(end,x+.12),0,0),P(Math.max(begin,x-.12),0,0))),e=unit(cross(d,[0,0,1])),n=unit(cross(e,d));
  return c.map((v,k)=>v+e[k]*r*Math.sin(a+PI)-n[k]*r*Math.cos(a+PI));
 };
 const A=pts[pts.length-1],B=add(add(A,H,2.2*Math.cos(hookRotation)),K,2.2*Math.sin(hookRotation)),F=coil(0,0),G=add(add(F,E,-1.9),D,-.4);
 for(let k=1;k<=16;k++){const t=k/16,v=1-t;pts.push(A.map((x,i)=>v*v*v*x+3*v*v*t*B[i]+3*v*t*t*G[i]+t*t*t*F[i]))}
 const steps=Math.ceil(trackingSpringTurns*36);
 for(let k=1;k<=steps;k++){const t=k/steps;pts.push(coil(t,phi*t))}
 // The opposite C-hook is turnable around the cast-on spring tab.
 // Its curved portion encloses the tab, rather than penetrating
 // the metal. The lead blends tangentially into the last turn.
 const J=pts[pts.length-1],Q=P(L-hr,r,0),R=add(J,N,1.4),T=add(Q,trackingSpringD,-1.4);
 for(let k=1;k<=16;k++){const t=k/16,v=1-t;pts.push(J.map((x,i)=>v*v*v*x+3*v*v*t*R[i]+3*v*t*t*T[i]+t*t*t*Q[i]))}
 for(let k=1;k<=44;k++){const a=PI*1.08*k/44;pts.push(P(L-hr+hr*Math.sin(a),hr*Math.cos(a),0))}
 springWireTube(out,pts,trackingSpringWire,col);
 frontMapMesh(out,carriageMap,carriageNormal);
 for(let i=0;i<out.length;i+=9){out[i]=-out[i];out[i+3]=-out[i+3]}
 return out;
}
// Removal of the real open hook: unhook the casting end, relax the
// body, turn the near C around its own circle through the open notch,
// then lift away. Each waypoint follows the new spring shape.
function trackingRemovalPose(Q){
 const ease=(x,a,b)=>{let t=springCl((x-a)/(b-a));return t*t*(3-2*t)};
 const release=ease(Q,.25,.42),restore=ease(Q,.92,1);
 return {relax:release,shift:8.2*ease(Q,0,.13)*(1-release),
  lift:13*ease(Q,.13,.25)*(1-restore),hook:restore,
  unthread:(11/12)*ease(Q,.49,.68)*(1-restore),
  off:[.75*ease(Q,.42,.46),0,.75*ease(Q,.46,.49)+109.5*ease(Q,.68,.92)]};
}
let frontTensionSpring=trackingSpringGeometry(0),frontTensionFree=trackingSpringGeometry(1);
frontMapMesh(frontLocal,carriageMap,carriageNormal);for(const v of frontLocal)frontSupport.push(v);
for(let i=0;i<frontSupport.length;i+=9){frontSupport[i]=-frontSupport[i];frontSupport[i+3]=-frontSupport[i+3]}
frontPieces.frontcast.push(frontSupport.slice());
for(const [id,list] of Object.entries(frontPieces)){if(id==='frontcast')continue;for(const b of list){
 frontMapMesh(b,carriageMap,carriageNormal);
 for(let i=0;i<b.length;i+=9){b[i]=-b[i];b[i+3]=-b[i+3]}
 for(const v of b)frontSupport.push(v);
}}

// The four transverse roll-pin bores must pass through adjacent
// reinforcement webs as well as the tube sleeve. Cut any overlapping
// cast web faces out of the existing cylindrical drilled opening.
// The original drilled tube's bore wall is preserved (slightly larger).
function finishPinBore(mesh,h){
 const C=carriageMap([0,h,0]),cx=-C[0],cz=C[2],r=carriageHoleR+.035,N=64,R=r*Math.cos(PI/N),out=[];
 const emit=poly=>{for(let i=1;i<poly.length-1;i++)for(const q of [poly[0],poly[i],poly[i+1]]){const n=unit(q.slice(3,6));out.push(q[0],q[1],q[2],...n,q[6],q[7],q[8])}};
 const half=(P,nx,nz,inside)=>{
  const D=v=>(v[0]-cx)*nx+(v[2]-cz)*nz-R,Q=[];
  for(let i=0;i<P.length;i++){
   const a=P[i],b=P[(i+1)%P.length],da=D(a),db=D(b),A=inside?da<=1e-7:da>=-1e-7,B=inside?db<=1e-7:db>=-1e-7;
   if(A)Q.push(a);
   if(A!==B&&Math.abs(da-db)>1e-10){const t=da/(da-db);Q.push(a.map((v,k)=>v+(b[k]-v)*t))}
  }return Q;
 };
 for(let i=0;i<mesh.length;i+=27){
  const a=mesh.slice(i,i+9),b=mesh.slice(i+9,i+18),c=mesh.slice(i+18,i+27),
   minx=Math.min(a[0],b[0],c[0]),maxx=Math.max(a[0],b[0],c[0]),minz=Math.min(a[2],b[2],c[2]),maxz=Math.max(a[2],b[2],c[2]);
  if(maxx<cx-r||minx>cx+r||maxz<cz-r||minz>cz+r){for(let k=i;k<i+27;k++)out.push(mesh[k]);continue}
  let inside=[a,b,c];
  for(let j=0;j<N&&inside.length>=3;j++){const ang=TAU*(j+.5)/N,nx=Math.cos(ang),nz=Math.sin(ang),o=half(inside,nx,nz,false);if(o.length>=3)emit(o);inside=half(inside,nx,nz,true)}
 }
 mesh.length=0;for(const v of out)mesh.push(v);
}
for(const h of carriageTubeHoles.slice(0,2))finishPinBore(mainCasting,h);
for(const h of carriageTubeHoles.slice(2))finishPinBore(frontPieces.frontcast[0],h);
// Additional OEM distributor subassemblies. Each physical item has a
// stable key and a catalogue id. Parent assemblies reference items by
// membership; selecting both a parent and its child never draws twice.
// Figure 6-2 index cam and carriage tele-arm mount on the clutch side (-Y).
// Preserve bearing journal and move the integral collars and threads as a unit.
for(const dcMesh of [camShaft,armShaft,...castShaftBolts,...castShaftWashers]){
 for(let j=0;j<dcMesh.length;j+=9){dcMesh[j+1]=184-dcMesh[j+1];dcMesh[j+4]=-dcMesh[j+4]}
 // Reflection flips triangle winding; keep orientation for renderers using culling.
 for(let j=0;j<dcMesh.length;j+=27)for(let k=0;k<9;k++){const t=dcMesh[j+9+k];dcMesh[j+9+k]=dcMesh[j+18+k];dcMesh[j+18+k]=t}
}
for(const dcInfo of [camShaftInfo,armShaftInfo]){
 dcInfo.from=184-dcInfo.from;dcInfo.shoulder=184-dcInfo.shoulder;dcInfo.collarEnd=184-dcInfo.collarEnd;dcInfo.to=184-dcInfo.to;dcInfo.extract=[0,-1,0];
}

// Match the trip stop blade and fork at the visual installed phase.
// Rotate the free clutch carrier/pinion together; keyed shaft, sleeve,
// spring, worm and locknut remain registered to their original key.
{
 const a=52*PI/180,c=Math.cos(a),sn=Math.sin(a);
 for(const B of [plate,bracket,screws,pinionSteel,pinionBronze])
  for(let i=0;i<B.length;i+=9){
   const x=B[i],z=B[i+2],nx=B[i+3],nz=B[i+5];
   B[i]=c*x+sn*z;B[i+2]=-sn*x+c*z;
   B[i+3]=c*nx+sn*nz;B[i+5]=-sn*nx+c*nz;
  }
}
// BEGIN EXTRA DISTRIBUTOR MODULES
const {externalDriveExtra,externalDriveCatalog}=(()=>{
// XLi EDGE 400-088-121 p6-14: external distributor-to-gearbox drive
// shaft assemblies (not the 070006077 internal distributor main shaft).
// OEM 090006102 RH/odd = 13.94"; 090006103 LH/even = 18.81". Each
// variant has identical fittings but its own shaft body. They are mutually
// exclusive machine options, so the full distributor shows one at a time.
const extDriveIn=25.4*gearScale,extDriveR=.5*extDriveIn/2,
 extDriveDowelR=.25*extDriveIn/2,extDriveSmallPinR=.125*extDriveIn/2,
 extDriveJointPinR=.1875*extDriveIn/2,extDriveBallY=.255*extDriveIn,
 extDriveRetainY=.49*extDriveIn,extDriveJointNear=9.0,
 extDriveJointLength=2.25*extDriveIn,extDriveMouthSeat=shaftTip+6.2,
 extDriveShaftMetal=[.19,.205,.22],extDriveCut=[.29,.31,.32],
 extDriveZinc=[.67,.69,.70],extDriveRubber=[.095,.10,.11];
// Rigid frame transformations, no dimensions change between options.
function extDriveMap(mesh,point,normal){
 const b=[];
 for(let i=0;i<mesh.length;i+=9){
  const p=point(mesh.slice(i,i+3)),n=normal(mesh.slice(i+3,i+6));
  b.push(...p,...n,...mesh.slice(i+6,i+9));
 }
 return b;
}
function extDriveAlongX(mesh,x,y,z,sg=1){
 // Right/left stock fittings have exactly mirrored positions, while
 // their axial normals still point along the physical dowel.
 return extDriveMap(mesh,p=>[x+sg*p[1],y-sg*p[0],z+p[2]],n=>[sg*n[1],-sg*n[0],n[2]]);
}
function extDriveAlongZ(mesh,x,y,z){
 return extDriveMap(mesh,p=>[x+p[0],y-p[2],z+p[1]],n=>[n[0],-n[2],n[1]]);
}
// Real round hole through a solid or hollow cylindrical part. The
// outer/inward cylinder surfaces stop at the cut, and the cross bore
// has a cylindrical wall bounded by the actual curved shaft surface.
function extDriveDrilled(out,lo,hi,y0,hr,ro,ri=0,angle=0,col=extDriveShaftMetal){
 const b=[],surfaces=ri>0?[ro,ri]:[ro],angleMap=p=>[p[0]*Math.cos(angle)-p[2]*Math.sin(angle),p[1],p[0]*Math.sin(angle)+p[2]*Math.cos(angle)];
 for(const r of surfaces){
  const inner=r===ri,sg=inner?-1:1,da=Math.asin(hr/r);
  cylinder(b,r,r,lo,y0-hr,col,inner);cylinder(b,r,r,y0+hr,hi,col,inner);
  cylinder(b,r,r,y0-hr,y0+hr,col,inner,da,PI-da);
  cylinder(b,r,r,y0-hr,y0+hr,col,inner,PI+da,TAU-da);
  for(const a0 of [0,PI]){
   const point=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(hr*u/r),A=a0+Math.asin(hr*u*q/r);
    return {i:pos(r,a,y0+hr*v),o:pos(r,A,y0+hr*v*q),ni:rad(a,sg),no:rad(A,sg)}};
   for(let j=0;j<64;j++){const A=point(j*TAU/64),B=point((j+1)*TAU/64);
    quad(b,A.i,A.o,B.o,B.i,col,A.ni,A.no,B.no,B.ni)}
  }
 }
 const crossPoint=(r,a,sg)=>{const z=hr*Math.cos(a);return [sg*Math.sqrt(Math.max(0,r*r-z*z)),y0+hr*Math.sin(a),z]};
 for(let j=0;j<64;j++){
  const a=j*TAU/64,beta=(j+1)*TAU/64;
  const na=[0,-Math.sin(a),-Math.cos(a)],nb=[0,-Math.sin(beta),-Math.cos(beta)];
  if(ri>0)for(const sg of [-1,1])quad(b,crossPoint(ro,a,sg),crossPoint(ri,a,sg),crossPoint(ri,beta,sg),crossPoint(ro,beta,sg),extDriveCut,na,na,nb,nb);
  else quad(b,crossPoint(ro,a,-1),crossPoint(ro,a,1),crossPoint(ro,beta,1),crossPoint(ro,beta,-1),extDriveCut,na,na,nb,nb);
 }
 const rotated=angle?extDriveMap(b,angleMap,angleMap):b;
 for(const v of rotated)out.push(v);
}
// 090002017/18 plain black shaft, closed ends, mild chamfers and
// three drilled cross holes (dowel, retainer spring pin, joint pin).
function extDriveBody(length){
 const b=[],R=extDriveR,lo=.23,hi=length-.23,
  d=extDriveBallY,s=extDriveRetainY,j=length-4.8,m1=(d+extDriveDowelR+s-extDriveSmallPinR)/2,m2=(s+j)/2,
  holes=[[lo,m1,d,extDriveDowelR+.015,0],[m1,m2,s,extDriveSmallPinR+.015,PI/2],
   [m2,hi,j,extDriveJointPinR+.015,0]];
 cylinder(b,R-.18,R,0,lo,extDriveCut);annulus(b,R-.18,0,0,extDriveCut,false);
 for(const [a,A,y,r,ang] of holes)extDriveDrilled(b,a,A,y,r,R,0,ang);
 cylinder(b,R,R-.18,hi,length,extDriveCut);annulus(b,R-.18,0,length,extDriveCut,true);
 return b;
}
// 090002019 spherical steel roller with actual axial Ø1/4 bore and
// flattened running faces. OEM gives .75" diameter; the clipped
// .58" axial envelope is inferred from the 3" pin stack and photo
// (the OEM product envelope lists .50" thickness, rounded).
function extDriveBallMesh(){
 const b=[],R=.75*extDriveIn/2,h=.58*extDriveIn/2,ri=extDriveDowelR+.065,
  faceR=Math.sqrt(R*R-h*h),edge=.13,col=[.55,.56,.55],face=[.62,.63,.62];
 const rows=44,N=144;
 for(let j=0;j<rows;j++){
  const y=-h+2*h*j/rows,Y=-h+2*h*(j+1)/rows,r=Math.sqrt(R*R-y*y),S=Math.sqrt(R*R-Y*Y);
  for(let k=0;k<N;k++){
   const a=k*TAU/N,A=(k+1)*TAU/N,p=pos(r,a,y),q=pos(r,A,y),P=pos(S,a,Y),Q=pos(S,A,Y);
   quad(b,p,q,Q,P,col,unit(p),unit(q),unit(Q),unit(P));
  }
 }
 cylinder(b,ri+edge,ri,-h,-h+edge,face,true);cylinder(b,ri,ri,-h+edge,h-edge,col,true);
 cylinder(b,ri,ri+edge,h-edge,h,face,true);
 annulus(b,faceR,ri+edge,-h,face,false);annulus(b,faceR,ri+edge,h,face,true);
 return b;
}
// OEM 722501070 female plain spacer is .250 ID x .375 OD x .600 long.
// Washer p6-14 is printed 002-029-073; eShop counterpart 000029073BG
// is listed for the same assembly. Use one model/alias, not two SKUs.
function extDriveRing(id,od,len,metal=extDriveZinc){
 const b=[],r=id*extDriveIn/2,R=od*extDriveIn/2,H=len*extDriveIn,e=Math.min(.12,H*.18);
 cylinder(b,R-e,R,0,e,metal);cylinder(b,R,R,e,H-e,metal);cylinder(b,R,R-e,H-e,H,metal);
 cylinder(b,r+e,r,0,e,metal,true);cylinder(b,r,r,e,H-e,metal,true);cylinder(b,r,r+e,H-e,H,metal,true);
 annulus(b,R-e,r+e,0,metal,false);annulus(b,R-e,r+e,H,metal,true);return b;
}
function extDriveDowelMesh(){
 const b=[],R=extDriveDowelR,L=3*extDriveIn/2,e=.24,col=[.53,.55,.57],face=[.64,.65,.66];
 cylinder(b,R-e,R,-L,-L+e,face);cylinder(b,R,R,-L+e,L-e,col);cylinder(b,R,R-e,L-e,L,face);
 annulus(b,R-e,0,-L,face,false);annulus(b,R-e,0,L,face,true);return b;
}
// 090002034 black spring-steel retainer. OEM shows a raised centre
// clip with opposing circular snap cutouts and two long tapered wings.
// The wings bridge the spacers and finish behind the two roller ends.
function extDriveRetainer(){
 const b=[],col=[.23,.24,.25],edge=[.30,.31,.32],t=.68,cy=extDriveRetainY+3.2,
  ri=extDriveR+.04,lo=cy-1.95,hi=cy+1.95,
  outer=a=>Math.min(6.0/Math.max(.001,Math.abs(Math.cos(a))),5.55/Math.max(.001,Math.abs(Math.sin(a))),6.42);
 // Connected C-shaped formed spring-steel centre strap: one opening
 // faces down and wraps around the actual shaft, both wings join
 // the lateral shoulders. The cutout is open at the lower edge and is
 // circular on the shaft side, with the square formed outer face.
 const a=-PI/2+.40,A=3*PI/2-.40,N=144;
 for(let j=0;j<N;j++){
  const u=a+(A-a)*j/N,v=a+(A-a)*(j+1)/N,R0=outer(u),R1=outer(v);
  quad(b,pos(R0,u,lo),pos(R1,v,lo),pos(R1,v,hi),pos(R0,u,hi),col);
  quad(b,pos(ri,u,lo),pos(ri,v,lo),pos(ri,v,hi),pos(ri,u,hi),edge,rad(u,-1),rad(v,-1),rad(v,-1),rad(u,-1));
  quad(b,pos(ri,u,lo),pos(R0,u,lo),pos(R1,v,lo),pos(ri,v,lo),col,[0,-1,0]);
  quad(b,pos(ri,u,hi),pos(R0,u,hi),pos(R1,v,hi),pos(ri,v,hi),col,[0,1,0]);
 }
 for(const u of [a,A])quad(b,pos(ri,u,lo),pos(outer(u),u,lo),pos(outer(u),u,hi),pos(ri,u,hi),edge);
 // OEM wings are essentially flat tapered spring strips. They
 // run alongside the dowel/roller stack, not through the balls:
 // behind the roller centre by about one ball radius. At the very
 // outer end (beyond the last ball face), a small formed lip curls
 // toward the roller. The central strap sits immediately behind the
 // retainer spring pin, so the pin locates it without invented holes.
 const rows=[[5.1,cy,0.0,7.0],[7.1,cy+.1,0.0,7.5],[11.0,extDriveBallY+7.8,0.0,6.0],
  [16.5,extDriveBallY+8.0,0.0,4.7],[21.0,extDriveBallY+8.1,0.0,3.2],
  [25.6,extDriveBallY+8.0,0.0,2.2],[27.8,extDriveBallY+7.9,-.25,1.7],[28.25,extDriveBallY+7.15,-1.05,1.35]];
 const strips=[];
 for(let i=0;i<rows.length-1;i++){
  const a=rows[Math.max(0,i-1)],q=rows[i],r=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
  for(let j=0;j<7;j++){
   const f=j/7,f2=f*f,f3=f2*f;
   strips.push(q.map((v,k)=>.5*((2*v)+(-a[k]+r[k])*f+(2*a[k]-5*v+4*r[k]-d[k])*f2+(-a[k]+3*v-3*r[k]+d[k])*f3)));
  }
 }
 strips.push(rows.at(-1));
 for(const sg of [-1,1]){
  function p(i,side,up){const [x,y,z,w]=strips[i];return [sg*x,y+side*w/2,z+up*t/2]}
  for(let i=0;i<strips.length-1;i++){
   const j=i+1;
   quad(b,p(i,-1,1),p(j,-1,1),p(j,1,1),p(i,1,1),col);
   quad(b,p(i,-1,-1),p(j,-1,-1),p(j,1,-1),p(i,1,-1),col);
   for(const side of [-1,1])quad(b,p(i,side,-1),p(j,side,-1),p(j,side,1),p(i,side,1),edge);
  }
  const i=strips.length-1;quad(b,p(i,-1,-1),p(i,1,-1),p(i,1,1),p(i,-1,1),edge);
  quad(b,p(0,-1,-1),p(0,1,-1),p(0,1,1),p(0,-1,1),edge);
 }
 return b;
}
// 070007586 steel universal joint. Outer photo shows a drilled socket
// at one shaft end, three rubber bellows and two opposed open mouth
// slots at the distributor end. Keep the entire joint one catalog SKU.
function extDriveJoint(length){
 const b=[],socket=[],boot=[],fork=[],inside=[],jointLo=length-extDriveJointNear,
  mouth=jointLo+extDriveJointLength,bootLo=length+.25,bootHi=mouth-8.8,
  socketR=.82*extDriveIn/2,socketRi=extDriveR+.085,
  forkR=.83*extDriveIn/2,forkRi=5.30,metal=[.62,.64,.65],cut=[.70,.71,.72];
 // Socket receives the plain 1/2" shaft, and the 3/16x1 spring pin
 // traverses both socket walls and the exactly matching shaft hole.
 const pinY=length-4.8,lo=jointLo+.24,hi=length+3.25;
 cylinder(socket,socketR-.24,socketR,jointLo,lo,cut);
 cylinder(socket,socketRi+.12,socketRi,jointLo,lo,cut,true);
 annulus(socket,socketR-.24,socketRi+.12,jointLo,cut,false);
 extDriveDrilled(socket,lo,hi,pinY,extDriveJointPinR+.025,socketR,socketRi,0,metal);
 annulus(socket,socketR,socketRi,hi,metal,true);
 // Corrugated boot, 3 smooth lobes with thinner valleys and moulded
 // cuffs/clamps. Diameter peaks at 1.25" just as OEM product states.
 const maxR=1.25*extDriveIn/2,minR=8.35,bandR=8.25,
  innerStart=bootLo+.8,innerEnd=bootHi-.8,profile=[[7.9,bootLo],[8.25,bootLo+.22],[8.3,innerStart]];
 const run=innerEnd-innerStart;
 for(let i=1;i<=96;i++){const f=i/96,w=Math.sin(3*PI*f)**2,blend=Math.min(1,f*10,(1-f)*10);
  profile.push([minR+(maxR-minR)*w*blend,innerStart+run*f])}
 profile.push([8.3,bootHi-.22],[7.9,bootHi]);
 for(let j=0;j<profile.length-1;j++){const [r,y]=profile[j],[R,Y]=profile[j+1];cylinder(boot,r,R,y,Y,extDriveRubber)}
 cylinder(boot,7.48,7.48,bootLo,bootHi,[.075,.08,.09],true);
 annulus(boot,7.9,7.48,bootLo,extDriveRubber,false);annulus(boot,7.9,7.48,bootHi,extDriveRubber,true);
 for(const Y of [bootLo+.38,bootHi-1.05]){
  cylinder(boot,bandR,bandR,Y,Y+.72,[.12,.128,.135]);
  // Small external folded clasp, as visible on both OEM photos.
  const p=(r,a,y)=>pos(r,a,y),a=.38,A=.70;
  quad(boot,p(bandR-.02,a,Y-.1),p(bandR+1.05,a,Y-.1),p(bandR+1.05,A,Y+.8),p(bandR-.02,A,Y+.8),[.18,.185,.19]);
  quad(boot,p(bandR+1.05,a,Y-.1),p(bandR+1.05,a,Y+.8),p(bandR+1.05,A,Y+.8),p(bandR+1.05,A,Y-.1),[.16,.17,.18]);
 }
 // Slotted coupling nose slides over 070006077 tip. Two semicircular
 // mouth notches are genuine open cuts for the transverse hitch pin.
 const forkLo=bootHi-1.8,notchDepth=5.45,halfA=.50,end=a=>{
  const u=((a%PI)+PI)%PI,d=Math.min(u,PI-u);
  return mouth-(d<halfA?notchDepth*Math.sqrt(Math.max(0,1-(d/halfA)**2)):0)
 };
 const angles=Array.from({length:193},(_,i)=>i*TAU/192);
 for(const a of [halfA,PI-halfA,PI+halfA,TAU-halfA])angles.push(a);
 angles.sort((a,b)=>a-b);const A=angles.filter((a,i)=>i===0||a-angles[i-1]>1e-8);
 for(let i=0;i<A.length-1;i++){
  const a=A[i],c=A[i+1],y=end(a),Y=end(c),na=rad(a),nc=rad(c),e=.18;
  quad(fork,pos(forkR,a,forkLo),pos(forkR,c,forkLo),pos(forkR,c,Y-e),pos(forkR,a,y-e),metal,na,nc,nc,na);
  quad(fork,pos(forkR,a,y-e),pos(forkR,c,Y-e),pos(forkR-e,c,Y),pos(forkR-e,a,y),cut);
  quad(fork,pos(forkRi,a,forkLo),pos(forkRi,c,forkLo),pos(forkRi,c,Y-e),pos(forkRi,a,y-e),cut,rad(a,-1),rad(c,-1),rad(c,-1),rad(a,-1));
  quad(fork,pos(forkRi,a,y-e),pos(forkRi,c,Y-e),pos(forkRi+e,c,Y),pos(forkRi+e,a,y),cut);
  quad(fork,pos(forkRi+e,a,y),pos(forkR-e,a,y),pos(forkR-e,c,Y),pos(forkRi+e,c,Y),cut);
 }
 annulus(fork,forkR,forkRi,forkLo,metal,false);
 // Internals are not separate parts in p6-14. A conventional orthogonal
 // trunnion centre is represented only under the opaque bellows; it
 // supports a convincing assembly without inventing saleable articles.
 const center=(bootLo+bootHi)/2,tr=2.15,L=7.15;
 cylinder(inside,3.05,3.05,center-2.75,center+2.75,[.46,.48,.5]);
 for(const sg of [-1,1]){
  let a=[];cylinder(a,tr,tr,0,L,[.49,.51,.53]);annulus(a,tr,0,L,[.63,.65,.67]);
  for(const v of extDriveAlongX(a,0,center,0,sg))inside.push(v);
  a=[];cylinder(a,tr,tr,0,L,[.49,.51,.53]);annulus(a,tr,0,L,[.63,.65,.67]);
  for(const v of extDriveMap(a,p=>[p[0],center+p[2],sg*p[1]],n=>[n[0],n[2],sg*n[1]]))inside.push(v);
 }
 for(const a of [socket,boot,fork,inside])for(const v of a)b.push(v);
 return {geo:b,components:{socket,boot,fork,inside},mouth};
}
// Actual physical instance descriptors. Local shafts use +Y from the
// motor to distributor; the final map makes the socket mouth coincide
// with the existing main shaft nose and hitch-pin centre.
function extDriveVariant(kind,inches,bodyId){
 const L=inches*extDriveIn,J=extDriveJoint(L),offset=extDriveMouthSeat-J.mouth,
  world=p=>[p[0],p[1]+offset,p[2]],normal=p=>p,
  parts={},put=(id,b,dir,travel,stage)=>{
   (parts[id]??=[]).push({geo:extDriveMap(b,world,normal),dir,travel,stage});
  },spacerL=.6*extDriveIn,washT=.0625*extDriveIn,
  ballHalf=.58*extDriveIn/2;
 put(bodyId,extDriveBody(L),[0,-1,0],85,[.70,1]);
 // Cross pin and the two mirrored running balls, spacers and washers.
 put('drivedowel',extDriveAlongX(extDriveDowelMesh(),0,extDriveBallY,0),[1,0,0],75,[.66,.88]);
 const boreID=.257; // clearance on the 1/4" dowel, actual body .25".
 for(const sg of [-1,1]){
  const outer=extDriveR,washerStart=outer+spacerL,ballCenter=washerStart+washT+ballHalf;
  put('drivespacer',extDriveAlongX(extDriveRing(boreID,.375,.6),sg*outer,extDriveBallY,0,sg),[sg,0,0],46,[.50,.73]);
  put('drivewasher',extDriveAlongX(extDriveRing(boreID,.625,.0625),sg*washerStart,extDriveBallY,0,sg),[sg,0,0],50,[.34,.59]);
  put('driveball',extDriveAlongX(extDriveBallMesh(),sg*ballCenter,extDriveBallY,0,sg),[sg,0,0],57,[.21,.44]);
 }
 // OEM 913423120BG is 1/8 x 3/4", despite a printed 1/4" typo in
 // manual p6-14. The smaller roll pin retains the spring clip.
 put('drivepindowel',extDriveAlongZ(slottedPinMesh(.75*extDriveIn,extDriveSmallPinR-.025,.29,.12),0,extDriveRetainY,0),[0,0,1],25,[0,.15]);
 put('driveclip',extDriveRetainer(),[0,0,1],30,[.09,.26]);
 // Joint roll pin precedes withdrawal of the universal joint.
 put('drivepinjoint',extDriveAlongX(slottedPinMesh(extDriveIn,extDriveJointPinR-.035,.43,.18),0,L-4.8,0),[1,0,0],34,[0,.19]);
 put('driveujoint',J.geo,[0,1,0],52,[.18,.48]);
 return {kind,inches,shaftLength:L,bodyId,parts,mouthY:extDriveMouthSeat,ballAxisY:extDriveBallY+offset,
  shaftLo:offset,shaftHi:offset+L,components:Object.fromEntries(Object.entries(J.components).map(([k,v])=>[k,extDriveMap(v,world,normal)]))};
}
const externalDriveVariants={
 short:extDriveVariant('short',13.94,'driveshaftbodyshort'),
 long:extDriveVariant('long',18.81,'driveshaftbodylong')
};



// Optional adapter from external drive model descriptors to the shared
// physical registry. The onlyGroup release must be applied only while
// the parent/full assembly is visible, not on single-article previews.
const externalDriveStageById={
 drivepindowel:'external-drive-pins',drivepinjoint:'external-drive-pins',
 driveclip:'external-drive-clip',driveujoint:'external-drive-joint',
 driveball:'external-drive-balls',drivewasher:'external-drive-washers',
 drivespacer:'external-drive-spacers',drivedowel:'external-drive-dowel',
 driveshaftbodyshort:'external-drive-body',driveshaftbodylong:'external-drive-body'
};
const externalDriveExtra=Object.entries(externalDriveVariants).flatMap(([variant,{parts}])=>{
 const parent=variant==='short'?'driveshaftshort':'driveshaftlong';
 return Object.entries(parts).flatMap(([id,list])=>list.map(({geo,dir,travel},i)=>{
  const stage=externalDriveStageById[id],off=dir.map(x=>x*travel);
  return {key:'external-drive-'+variant+'-'+id+'-'+i,id,groups:[parent],variant,geo,stage,off,
   moves:[{stage:'external-drive-release',off:[0,-48,0],onlyGroup:true}]};
 }));
});
const externalDriveStageOrder=['external-drive-release','external-drive-pins','external-drive-clip',
 'external-drive-joint','external-drive-balls','external-drive-washers','external-drive-spacers',
 'external-drive-dowel','external-drive-body'];

const externalDriveCatalog=[
 {id:'driveshaftshort',code:'090-006-102',name:'Drive Shaft Assembly, Short (R.H.)'},
 {id:'driveshaftlong',code:'090-006-103',name:'Drive Shaft Assembly, Long (L.H.)'},
 {id:'driveshaftbodyshort',code:'090-002-018',name:'Drive Shaft, 13.94″'},
 {id:'driveshaftbodylong',code:'090-002-017',name:'Drive Shaft, 18.81″'},
 {id:'driveball',code:'090-002-019',name:'Distributor Drive Shaft Ball'},
 {id:'drivewasher',code:'000-029-073',name:'Washer (manual 002-029-073)'},
 {id:'drivespacer',code:'722-501-070',name:'Drive Shaft Spacer'},
 {id:'drivedowel',code:'908-048-480',name:'Dowel Pin, 1/4″ × 3″'},
 {id:'drivepindowel',code:'913-423-120',name:'Spring Pin, 1/8″ × 3/4″'},
 {id:'driveclip',code:'090-002-034',name:'Ball Bearing Retainer'},
 {id:'drivepinjoint',code:'913-437-160',name:'Spring Pin, 3/16″ × 1″'},
 {id:'driveujoint',code:'070-007-586',name:'Universal Joint'}
];




for(const v of externalDriveExtra)v.geo=new Float32Array(v.geo);
return {externalDriveExtra,externalDriveCatalog};
})();
const rearRockerBallCenter=[-273.5,36.6,49.3];
// Seen from the pin side, with the straight chord at the right, -Z is UP.
const rearRockerRollCenters=[[-294.29,52.5,85.58],[-297.71,48.5,66.62]];
const {rearCarriageExtra,rearCarriageCatalog}=(()=>{
// Rear moving carriage, Fig. 6-8 (400-088-121). Actual bushing tube
// length 7-7/64", remaining unlabelled dimensions fit the illustrated
// assembly and the existing model coordinates (not machining dimensions).
const rearCarriageExtra=[],rearCarriageCatalog=[
 ['rearcarriage','070-006-833','Rear Carriage Assembly'],
 ['rearpartial','070-006-836','Rear Carriage Partial Assembly'],
 ['rearcast','070-006-672','Rear Carriage Casting'],
 ['clampstud','070-006-116','Clamp Stud'],
 ['reartubebushed','070-006-683','Tube Assembly (with Bushings)'],
 ['rockershaft','070-006-659','Rocker Shaft'],
 ['rockerweld','070-006-661','Rocker Weldment'],
 ['actuatorroller','070-001-857','Actuator Roller'],
 ['specialrockernut','070-006-835','Special Nut and Set Screw Assembly'],
 ['rockerlink','070-006-029','Connecting Link'],
 ['rockerballstud','090-004-110','Ball Stud #10-32 x .44'],
 ['rockerspringcollar','070-006-019','Spring Collar'],
 ['rockertorsionspring','070-006-035','Torsion Spring'],
 ['rockerexternalring','919-005-000','External Retaining Ring 5100-25'],
 ['rockerpushring','919-006-800','Push-on Retaining Ring'],
].map(([id,code,name])=>({id,code,name}));
const rcAl=[.59,.62,.64],rcSteel=[.54,.57,.60],rcBlack=[.19,.20,.21],rcBronze=[.61,.40,.17],rcNylon=[.85,.81,.67];
const rcX=-285,rcY=103.7,rcZ=68,rcTubeZ=72.4875-.18*(-285+414.3466),rcSlope=unit([1,0,-.18]),rcHalfTube=7.109375*18.542/2;
const rcG=(key,id,geo,stage,off,partial=false)=>rearCarriageExtra.push({key,id,geo,stage,off,groups:['rearcarriage','frontcarriage',...(partial?['rearpartial']:[])]});
function rcAx(B,C,A=[0,1,0]){
 const Y=unit(A),X=unit(cross(Y,Math.abs(Y[2])<.8?[0,0,1]:[0,1,0])),Z=cross(X,Y);
 return fastMap(B,p=>p.map((v,i)=>C[i]+p[0]*X[i]+p[1]*Y[i]+p[2]*Z[i]),n=>n.map((v,i)=>n[0]*X[i]+n[1]*Y[i]+n[2]*Z[i]));
}
function rcRing(B,C,A,lo,hi,ro,ri,col,e=.24){
 const D=[],h=Math.min(e,(hi-lo)/4,Math.max(.04,(ro-ri)/4));
 cylinder(D,ro-h,ro,lo,lo+h,col);cylinder(D,ro,ro,lo+h,hi-h,col);cylinder(D,ro,ro-h,hi-h,hi,col);
 if(ri>0){cylinder(D,ri+h,ri,lo,lo+h,col,true);cylinder(D,ri,ri,lo+h,hi-h,col,true);cylinder(D,ri,ri+h,hi-h,hi,col,true);}
 annulus(D,ro-h,ri>0?ri+h:0,lo,col,false);annulus(D,ro-h,ri>0?ri+h:0,hi,col,true);
 B.push(...rcAx(D,C,A));return B;
}
function rcDisc(x,z,r,n=56){return Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*i/n),z+r*Math.sin(TAU*i/n)])}
function rcPlate(P,H,lo,hi,col,r=.8){
 const D=[],at=mainCasting.length;
 castFace([roundContour(P,r),...H.map(h=>Array.isArray(h[0])?h:rcDisc(...h))],lo,hi,col,.12);
 for(const v of mainCasting.splice(at))D.push(v);
 return D;
}
function rcAppend(B,D){for(const v of D)B.push(v)}
function rcCapsule(x,z,X,Z,r,n=24){
 const a=Math.atan2(Z-z,X-x),P=[];
 for(let j=0;j<=n;j++){const t=a+Math.PI/2+Math.PI*j/n;P.push([x+r*Math.cos(t),z+r*Math.sin(t)])}
 for(let j=0;j<=n;j++){const t=a-Math.PI/2+Math.PI*j/n;P.push([X+r*Math.cos(t),Z+r*Math.sin(t)])}
 return P;
}
function rcWire(P,r,col,n=12){
 const B=[],R=[];
 for(let j=0;j<P.length;j++){
  const t=unit(sub(P[Math.min(P.length-1,j+1)],P[Math.max(j-1,0)])),U=unit(cross(t,Math.abs(t[1])<.9?[0,1,0]:[0,0,1])),V=cross(t,U);
  R.push(Array.from({length:n},(_,i)=>{const a=TAU*i/n,N=U.map((v,k)=>v*Math.cos(a)+V[k]*Math.sin(a));return [P[j].map((v,k)=>v+r*N[k]),N]}));
 }
 for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n;quad(B,R[j][i][0],R[j][k][0],R[j+1][k][0],R[j+1][i][0],col,R[j][i][1],R[j][k][1],R[j+1][k][1],R[j+1][i][1])}
 return B;
}
// Subtract a finite convex cylindrical drill from existing triangle
// shell; retain interpolated vertex normals and all external facets.
function rcCut(B,C,A,r,lo,hi){
 const U=unit(A),V=unit(cross(U,Math.abs(U[2])<.8?[0,0,1]:[0,1,0])),W=cross(U,V),N=64,rp=r*Math.cos(Math.PI/N),out=[];
 const planes=Array.from({length:N},(_,j)=>{const a=(j+.5)*TAU/N;return [V.map((v,k)=>v*Math.cos(a)+W[k]*Math.sin(a)),rp]});planes.push([U,hi],[U.map(v=>-v),-lo]);
 const emit=P=>{for(let i=1;i<P.length-1;i++)for(const p of [P[0],P[i],P[i+1]]){const q=unit(p.slice(3,6));out.push(...p.slice(0,3),...q,...p.slice(6,9));}};
 const half=(P,F,inside)=>{const Q=[];for(let i=0;i<P.length;i++){
 const a=P[i],b=P[(i+1)%P.length],da=dot(sub(a.slice(0,3),C),F[0])-F[1],db=dot(sub(b.slice(0,3),C),F[0])-F[1],ia=inside?da<=1e-8:da>=-1e-8,ib=inside?db<=1e-8:db>=-1e-8;
 if(ia)Q.push(a);if(ia!==ib&&Math.abs(da-db)>1e-11){const t=da/(da-db);Q.push(a.map((v,k)=>v+t*(b[k]-v)))}}return Q};
 for(let i=0;i<B.length;i+=27){
 let P=[B.slice(i,i+9),B.slice(i+9,i+18),B.slice(i+18,i+27)];
 const xyz=P.map(p=>sub(p.slice(0,3),C)),vals=[V,W,U].map(n=>xyz.map(p=>dot(p,n)));
 if(vals[0].every(x=>x>r)||vals[0].every(x=>x< -r)||vals[1].every(x=>x>r)||vals[1].every(x=>x< -r)||vals[2].every(x=>x>hi)||vals[2].every(x=>x<lo)){for(let k=i;k<i+27;k++)out.push(B[k]);continue}
 for(const F of planes){if(P.length<3)break;const Q=half(P,F,false);if(Q.length>=3)emit(Q);P=half(P,F,true)}
 }
 B.length=0;rcAppend(B,out);
}
function rcSocketDrills(B,C,side=false){
 // cross-pin holes pass across the actual sloped socket bore.
 const U=rcSlope,V=[.18/Math.hypot(1,.18),0,1/Math.hypot(1,.18)],Y=[0,1,0],r=1.738;
 rcCut(B,C,V,r,-8,8);
 for(const sign of [-1,1]){
 const P=(a,ro)=>{const du=r*Math.cos(a),dy=r*Math.sin(a),dv=sign*Math.sqrt(ro*ro-dy*dy);
 return C.map((v,k)=>v+du*U[k]+dy*Y[k]+dv*V[k]);};
 for(let j=0;j<64;j++){const a=j*TAU/64,b=(j+1)*TAU/64,n=t=>U.map((v,k)=>-v*Math.cos(t)-Y[k]*Math.sin(t));quad(B,P(a,7),P(b,7),P(b,4.22),P(a,4.22),rcAl,n(a),n(b),n(b),n(a));}
 }
 if(!side)return;
 // Carriage cam arm attachment: transverse 1/4-inch bore in near socket
 // aligned to the drilled longitudinal moving tube and #17 screw.
 const S=[-280,C[1],48.305],rr=2.45;
 rcCut(B,S,Y,rr,-8,-.1);
 const P=(a,ro)=>{const x=S[0]+rr*Math.cos(a),z=S[2]+rr*Math.sin(a),q=dot(sub([x,C[1],z],C),V);return[x,C[1]-Math.sqrt(ro*ro-q*q),z]};
 for(let j=0;j<64;j++){const a=j*TAU/64,b=(j+1)*TAU/64,n=t=>[-Math.cos(t),0,-Math.sin(t)];quad(B,P(a,7),P(b,7),P(b,4.22),P(a,4.22),rcAl,n(a),n(b),n(b),n(a));}
}
// 070006672 cast crossbeam: hollow longitudinal sockets and transverse
// bronze-bushed tube seats; cast flanges leave both moving tube bores clear.
{
 const B=[];
 for(const y of [62.05,145.35]){
  rcRing(B,[rcX,y,rcTubeZ],rcSlope,-9.5,9.5,7.0,4.22,rcAl,.65);
  rcRing(B,[rcX,y,rcZ],[0,1,0],-5.7,5.7,8.3,5.83,rcAl,.65);
  for(const d of [-1,1]){
   const x1=rcX+d*3.4,x2=rcX+d*5.6;
   const P=[[x1,rcTubeZ+5.3],[x2,rcTubeZ+5.3],[x2,rcZ-5.9],[x1,rcZ-5.9]];
   rcAppend(B,rcPlate(P,[],y-3.1,y+3.1,rcAl,.32));
  }
 }
 // I-section cross-member, broad flanges merging into the cast sockets.
 const lo=69.0,hi=138.4;
 for(const z of [rcTubeZ-4.8,rcTubeZ+4.8])rcAppend(B,rcPlate([[rcX-8,z-1.25],[rcX+8,z-1.25],[rcX+8,z+1.25],[rcX-8,z+1.25]],[],lo,hi,rcAl,.5));
 rcAppend(B,rcPlate([[rcX-1.8,rcTubeZ-4.8],[rcX+1.8,rcTubeZ-4.8],[rcX+1.8,rcTubeZ+4.8],[rcX-1.8,rcTubeZ+4.8]],[],lo,hi,rcAl,.25));
 // Clamping stud seat and rubber bumper seating eye outside the far side.
 rcRing(B,[rcX+8,145.35,rcZ],[0,0,1],-4.4,5.8,4.25,2.42,rcAl,.32);
 rcAppend(B,rcPlate([[rcX+2,rcZ-4],[rcX+12,rcZ-4],[rcX+12,rcZ+4],[rcX+2,rcZ+4]],[],142.2,148.5,rcAl,.6));
 rcRing(B,[rcX+2,156.2,rcZ-9],[1,0,0],-3.0,5.0,5.1,3.25,rcAl,.5);
 rcAppend(B,rcPlate([[rcX-2,rcZ-12],[rcX+6,rcZ-12],[rcX+6,rcZ-5],[rcX-2,rcZ-5]],[],149,154,rcAl,.5));
 // Cast spring-stop lug at the inboard end of the torsion spring tang.
 rcAppend(B,rcPlate([[rcX-4.0,rcZ-8.2],[rcX-10.3,rcZ-8.2],[rcX-12.0,rcZ-6.0],[rcX-11.2,rcZ-3.3],[rcX-8.6,rcZ-3.3],[rcX-8.6,rcZ-5.7],[rcX-4.0,rcZ-5.7]],[],149.8,158.5,rcAl,.24));
 rcSocketDrills(B,[rcX,62.05,rcTubeZ],true);rcSocketDrills(B,[rcX,145.35,rcTubeZ]);
 rcCut(B,[rcX+8,145.35,rcZ],[0,0,1],2.40,-5,6.2);
 rcCut(B,[rcX+2,156.2,rcZ-9],[1,0,0],3.22,-3.1,5.1);
 rcG('rc-cast','rearcast',B,'moving-rear',[42,0,-25],true);
}
{
 const B=[],lo=-rcHalfTube,hi=rcHalfTube;
 rcRing(B,[rcX,rcY,rcZ],[0,1,0],lo,hi,5.79,4.68,rcSteel,.2);
 for(const y of [lo,hi-9.271])rcRing(B,[rcX,rcY,rcZ],[0,1,0],y,y+9.271,4.66,3.51,rcBronze,.13);
 rcG('rc-tube','reartubebushed',B,'moving-rear-tube',[0,110,0],true);
}
{
 const B=tightParts.tightroller.slice(),P=carriageMap([uc,tS,tV]);P[0]*=-1;
 fastMap(B,p=>[p[0]+rcX-P[0],p[1]+rcY-P[1],p[2]+rcZ-P[2]],n=>n);
 rcG('rc-pulley','tightroller',B,'moving-rear-pulley',[55,0,36],true);
}
// OEM 070006116 machined clamp stud: half-flat at the lower nose and
// threaded upper stem. Front casting uses the same article.
{
 const C=[rcX+8,145.35,rcZ],axis=[0,0,-1];
 const B=rcAx(fastMap(clampStudMesh(rcSteel),p=>[-p[0],p[1],-p[2]],n=>[-n[0],n[1],-n[2]]),C,axis);
 rcG('rc-clamp','clampstud',B,'moving-rear-hardware',[0,0,38],true);
 rcG('rc-keps','funnelkeps',rcAx(runKeps(0),[C[0],C[1],C[2]-5.8],axis),'moving-rear-hardware',[0,0,-51],true);
 rcG('rc-bumper','tripbumper',rcAx(runBumper(),[rcX+7,156.2,rcZ-9],[-1,0,0]),'moving-rear-hardware',[32,0,0],true);
}
// Rocker shaft extends through the bronze bushings; the material is
// separate from the black fork and the removable spring collar.
{
 const B=[],A=[0,1,0],C=[rcX,rcY,rcZ],lo=-76.5,hi=90;
 rcRing(B,C,A,lo+4.0,88.1,3.46,0,rcSteel,.12);
 // Short machined two-flat engagement at the rocker end and retainer land.
 const D=[],flat=a=>Math.min(3.46,2.7/Math.max(.0001,Math.abs(Math.cos(a))));
 ringSurface(D,lo,lo+4,(y,a)=>flat(a),rcSteel,1,96);
 radialFace(D,lo,()=>0,flat,rcSteel,96,false);
 rcAppend(B,rcAx(D,C,A));
 rcRing(B,C,A,88.1,88.9,3.20,0,rcSteel,.07);
 rcRing(B,C,A,88.9,hi,3.46,0,rcSteel,.17);
 rcG('rc-shaft','rockershaft',B,'moving-rear-shaft',[0,190,0]);
}
const rcRollCenters=rearRockerRollCenters,rcBall=rearRockerBallCenter;
{
 // 070006661: OEM photo and section 6-8 show a stamped D-shaped
 // plate, broad central clearance for the special nut, two separate
 // peripheral holes and two welded stepped roller journals. Keep both
 // roller axes fixed relative to the trip rod in the carriage.
 const plateLo=40.8,plateHi=43.25,cx=rcX+6.5,cz=rcZ+4.5,
       rx=27.3,rz=28.2,chord=rcX+17.6,
       a=Math.acos((chord-cx)/rx),P=[];
 for(let k=0;k<=96;k++){const t=a+(TAU-2*a)*k/96;P.push([cx+rx*Math.cos(t),cz+rz*Math.sin(t)]);}
 const B=rcPlate(P,[[rcX,rcZ,8.8],[rcX+11.5,rcZ-18.7,1.83],[rcX+12.0,rcZ+24.0,3.15]],plateLo,plateHi,rcBlack,.45);
 for(const [x,y,z] of rcRollCenters){
  const center=[x,plateHi,z],shoulderTop=y-3.75-plateHi,upper=z<rcZ+8;
  // OEM drawing detail: upper pin is shorter, with only a small
  // collar; lower pin projects farther and has a broad, long step.
  // Both have the same journal diameter and an actual circlip groove.
  if(upper){
   rcRing(B,center,[0,1,0],0,.55,2.92,0,rcBlack,.10);
   rcRing(B,center,[0,1,0],.55,shoulderTop,2.54,0,rcBlack,.07);
  }else{
   rcRing(B,center,[0,1,0],0,.80,3.58,0,rcBlack,.16);
   rcRing(B,center,[0,1,0],.80,shoulderTop,3.24,0,rcBlack,.12);
  }
  rcRing(B,center,[0,1,0],shoulderTop,y+3.75-plateHi,2.31,0,rcBlack,.10);
  rcRing(B,center,[0,1,0],y+3.75-plateHi,y+4.50-plateHi,2.08,0,rcBlack,.04);
  rcRing(B,center,[0,1,0],y+4.50-plateHi,y+5.05-plateHi,2.31,0,rcBlack,.10);
 }
 rcG('rc-rocker','rockerweld',B,'moving-rear-rocker',[0,-58,0]);
 for(const [i,C] of rcRollCenters.entries()){
  const B=[];
  const D=[];
 cylinder(D,4.55,5,-3.75,-3.30,rcNylon);cylinder(D,5,5,-3.30,3.30,rcNylon);cylinder(D,5,4.55,3.30,3.75,rcNylon);
 cylinder(D,3.1,3.1,-3.75,-2.7,rcNylon,true);cylinder(D,2.35,2.35,-2.7,2.7,rcNylon,true);cylinder(D,3.1,3.1,2.7,3.75,rcNylon,true);
 for(const sign of [-1,1]){annulus(D,4.55,3.1,sign*3.75,rcNylon,sign>0);annulus(D,3.1,2.35,sign*2.7,rcNylon,sign<0);}
 rcAppend(B,rcAx(D,C));
  rcG('rc-nylon'+i,'actuatorroller',B,'moving-rear-rollers',[0,20+i*10,0]);
  const R=2.95,ri=2.12,gap=.36,outline=[];
  for(let j=0;j<=100;j++){const a=gap+(TAU-2*gap)*j/100,Rr=R+1.1*Math.exp(-Math.pow(Math.min(a-gap,TAU-gap-a)/.18,2));outline.push([Rr*Math.cos(a),Rr*Math.sin(a)])}
  for(let j=100;j>=0;j--){const a=gap+(TAU-2*gap)*j/100;outline.push([ri*Math.cos(a),ri*Math.sin(a)])}
  const ring=rcPlate(outline,[[3.15*Math.cos(.49),3.15*Math.sin(.49),.27],[3.15*Math.cos(-.49),3.15*Math.sin(-.49),.27]],0,.75,rcBlack,.06);
  rcG('rc-clip'+i,'rockerexternalring',rcAx(ring,[C[0],C[1]+3.75,C[2]]),'moving-rear-hardware',[0,42+i*9,0]);
 }
}
// Rocker nut is drawn as a hexagonal collar with a reduced projecting
// journal; its set screw enters radially. No catalogue dimensions given.
{
 const B=[],R=5.75,hex=a=>polyR(a,R,6);
 ringSurface(B,33.0,36.8,(y,a)=>Math.min(hex(a),R-.44+Math.min(1,(y-33)/.45,(36.8-y)/.45)*.44),rcBlack,10,96);
 radialFace(B,33.0,()=>3.5,hex,rcSteel,96,false);radialFace(B,36.8,()=>3.5,hex,rcSteel,96,true);
 cylinder(B,3.50,3.50,33,36.8,rcSteel,true);
 rcRing(B,[0,0,0],[0,1,0],29.7,33,3.35,2.5,rcSteel,.15);
 // The special nut must seat inside the larger central aperture of
 // the rocker, not leave the plate floating on a narrow shaft.
 rcRing(B,[0,0,0],[0,1,0],36.8,40.8,9.45,3.5,rcSteel,.22);
 rcRing(B,[0,0,0],[0,1,0],40.8,43.25,8.63,3.5,rcSteel,.14);
 // Small transverse recessed set screw, integrated SKU.
 rcRing(B,[4.45,34.8,0],[1,0,0],0,1.2,1.55,0,rcSteel,.12);
 rcG('rc-specialnut','specialrockernut',rcAx(B,[rcX,0,rcZ]),'moving-rear-hardware',[0,-32,0]);
}
{
 // 070006029: original AMF & Bowl-Easy photographs and exploded
 // view 6-8 show a slender, symmetric connecting bar with two equal
 // full-size eyes, gently flared neck and rounded transitions.
 // The first eye fits the special nut journal; the ball stud actually
 // attaches to the separate small hole of the D-shaped rocker plate.
 const A=[rcX,rcZ],T=unit([20,17.5]),V=[-T[1],T[0]],L=42.0,
       C=[A[0]+L*T[0],A[1]+L*T[1]],
       Reye=5.35,bore=3.56,neck=1.68,t=.60,P=[];
 const add=(u,v)=>P.push([A[0]+u*T[0]+v*V[0],A[1]+u*T[1]+v*V[1]]);
 const x=Reye*Math.cos(t),z=Reye*Math.sin(t);
 const blend=(a,b,c,d)=>{for(let j=1;j<=12;j++){const q=j/12,k=1-q;add(k*k*k*a[0]+3*k*k*q*b[0]+3*k*q*q*c[0]+q*q*q*d[0],k*k*k*a[1]+3*k*k*q*b[1]+3*k*q*q*c[1]+q*q*q*d[1]);}};
 for(let j=0;j<=72;j++){const q=t+(TAU-2*t)*j/72;add(Reye*Math.cos(q),Reye*Math.sin(q));}
 blend([x,-z],[x+.7,-z+1.0],[6.6,-neck],[8.1,-neck]);
 add(L-8.1,-neck);
 blend([L-8.1,-neck],[L-6.6,-neck],[L-x-.7,-z+1.0],[L-x,-z]);
 for(let j=1;j<=72;j++){const q=PI+t+(TAU-2*t)*j/72;add(L+Reye*Math.cos(q),Reye*Math.sin(q));}
 blend([L-x,z],[L-x-.7,z-1.0],[L-6.6,neck],[L-8.1,neck]);
 add(8.1,neck);
 blend([8.1,neck],[6.6,neck],[x+.7,z-1.0],[x,z]);
 P.pop(); // closed by rcPlate
 const B=rcPlate(P,[[...A,bore],[...C,bore]],30.2,31.75,rcBlack,.20);
 rcG('rc-link','rockerlink',B,'moving-rear-link',[0,-46,0]);
 // 090004110 ball stud: machined spherical head, wrench shoulder,
 // #10-32 male threaded end enters the small rocker plate hole.
 const D=[],ballR=2.45,brass=[.60,.53,.34],edge=[.72,.65,.47],pitch=fastIn/32,tr=.190*fastIn/2,root=tr-.61*pitch;
 for(let j=0;j<36;j++){
  const a=-Math.PI/2+Math.PI*j/36,b=-Math.PI/2+Math.PI*(j+1)/36;
  if(b>Math.PI/2-.55)break;
  cylinder(D,ballR*Math.cos(a),ballR*Math.cos(b),ballR*Math.sin(a),ballR*Math.sin(b),brass);
 }
 cylinder(D,1.46,1.25,1.74,2.3,brass);cylinder(D,1.25,1.9,2.3,2.8,brass);
 const R=.3125*fastIn/Math.sqrt(3),outer=(y,a)=>Math.min(polyR(a,R,6),R-.30+Math.min(y-2.8,4.2-y)*1.9);
 ringSurface(D,2.8,4.2,outer,brass,10,96);
 annulus(D,R-.3,1.9,2.8,edge,false);annulus(D,R-.3,tr,4.2,edge,true);
 fastMaleThread(D,4.2,4.2+.44*fastIn,root,tr,pitch,4.2,brass);
 rcG('rc-ball','rockerballstud',rcAx(D,rcBall),'moving-rear-hardware',[0,-38,0]);
 const nut=fastFlexNut(root,tr,pitch,4.2-(43.25-rcBall[1]));
 rcG('rc-flexnut','flexnut1032',rcAx(nut,[rcBall[0],43.25,rcBall[2]]),'moving-rear-hardware',[0,36,0]);
}
{
 // 070006019 spring collar: user supplied original nylon sleeve
 // photograph shows exactly two diametrically opposed shallow, straight
 // slots on one end, smooth uninterrupted cylinder and continuous bore.
 const B=[],C=[rcX,0,rcZ],ro=6.1,ri=3.55,
       lo=167.1,base=180.8,hi=185.4,w=1.10,col=[.89,.87,.73],D=[];
 const ao=Math.asin(w/ro),ai=Math.asin(w/ri),N=96;
 // Full-length body up to the slot floors; no annular seam or fake cap.
 cylinder(D,ro-.28,ro,lo,lo+.28,col);
 cylinder(D,ro,ro,lo+.28,base,col);
 cylinder(D,ri+.20,ri,lo,lo+.20,col,true);
 cylinder(D,ri,ri,lo+.20,base,col,true);
 annulus(D,ro-.28,ri+.20,lo,col,false);
 // Two semicircular crown sectors. Different inner/outer arc angles
 // produce genuinely parallel slot walls instead of radial wedges.
 for(const h of [0,PI]){
  const oa=h+ao,ob=h+PI-ao,ia=h+ai,ib=h+PI-ai;
  cylinder(D,ro,ro,base,hi,col,false,oa,ob);
  cylinder(D,ri,ri,base,hi,col,true,ia,ib);
  for(let j=0;j<N;j++){
   const u=j/N,v=(j+1)/N;
   quad(D,pos(ri,ia+(ib-ia)*u,hi),pos(ro,oa+(ob-oa)*u,hi),
      pos(ro,oa+(ob-oa)*v,hi),pos(ri,ia+(ib-ia)*v,hi),col,[0,1,0]);
  }
 }
 // Two floors with cylindrical boundary arcs, and four parallel side
 // walls. A spring tang passes through the -X slot as illustrated.
 for(const h of [0,PI]){
  const xo=Math.cos(h)*Math.sqrt(ro*ro-w*w),xi=Math.cos(h)*Math.sqrt(ri*ri-w*w);
  for(const sign of [-1,1]){
   const z=sign*w,n=[0,0,-sign];
   quad(D,[xi,base,z],[xo,base,z],[xo,hi,z],[xi,hi,z],col,n);
  }
  for(let j=0;j<32;j++){
   const z0=-w+2*w*j/32,z1=-w+2*w*(j+1)/32,k=Math.cos(h);
   const X=(r,z)=>k*Math.sqrt(r*r-z*z);
   quad(D,[X(ri,z0),base,z0],[X(ro,z0),base,z0],[X(ro,z1),base,z1],[X(ri,z1),base,z1],col,[0,1,0]);
  }
 }
 rcAppend(B,rcAx(D,C));
 rcG('rc-collar','rockerspringcollar',B,'moving-rear-collar',[0,66,0]);
 const P=[],turns=10,startY=171.5,endY=190.0,cr=7.4;
 P.push([rcX-10.1,157.9,rcZ-4.8],[rcX-10.1,161.5,rcZ-5.4],[rcX-8.7,startY-1.9,rcZ-4.8],[rcX-cr,startY,rcZ]);
 for(let j=1;j<=turns*72;j++){
  const t=j/(turns*72),a=Math.PI+t*TAU*turns;P.push([rcX+cr*Math.cos(a),startY+(endY-startY)*t,rcZ+cr*Math.sin(a)]);
 }
 P.push([rcX-cr,endY+.65,rcZ],[rcX-4.6,endY+.8,rcZ],[rcX-4.6,185.3,rcZ],[rcX-3.9,184.9,rcZ]);
 rcG('rc-spring','rockertorsionspring',rcWire(P,.72,rcSteel),'moving-rear-spring',[11,77,5]);
 const outline=rcDisc(0,0,5.8,120),hole=Array.from({length:96},(_,k)=>{const a=k*TAU/96,r=(k%8===3||k%8===4)?3.2:4.3;return[r*Math.cos(a),r*Math.sin(a)]});
 rcG('rc-star','rockerpushring',rcAx(rcPlate(outline,[hole],0,.65,rcBlack,.05),[rcX,191.8,rcZ]),'moving-rear-hardware',[0,51,0]);
}
for(const p of rearCarriageExtra){p.moves=[{stage:'moving-carriage-slide',off:[-270,0,48.6],onlyGroup:true}];if(p.key==='rc-spring')p.waypoints=[[0,0,0],[-3,4,3],[11,77,5]];}



for(const v of rearCarriageExtra)v.geo=new Float32Array(v.geo);
return {rearCarriageExtra,rearCarriageCatalog};
})();
const {tripRodExtra,tripRodCatalog}=(()=>{
// 6-4 & 6-5, QubicaAMF XL i EDGE Distributor, manual 400-088-121.
// 6-5: 090006668 and all seven OEM parts. 6-4: pivot mounting and
// 070006845 cable. OEM photographs 090006663, 090006665, 090006668,
// 070006691, 701712097, 070006685; cable image 070011170 (supersession).
// Geometry estimated visually; interfaces are registered to the actual
// existing model, not claimed to be manufacturing/timing dimensions.
const tripRodCatalog=[
 {id:'triprod',code:'090-006-668',name:'Trip Rod Assembly'},
 {id:'tripstoprod',code:'090-006-663',name:'Trip Stop Rod Assembly'},
 {id:'tripcasting',code:'090-006-665',name:'Trip Support Casting'},
 {id:'tripblade',code:'070-006-691',name:'Trip Arm Stop Blade'},
 {id:'tripbronze',code:'701-712-097',name:'Bearing, Spyralign, Bronze, .375'},
 {id:'tripcable',code:'070-006-845',name:'Trip Cable Assembly'},
 {id:'trippivot',code:'070-006-685',name:'Pivot'}
];
const tripRodGeometry=(()=>{
 const parts=[],steel=[.25,.27,.29],steelFace=[.33,.35,.37],
   cast=[.66,.68,.69],mach=[.77,.78,.79],blade=[.205,.215,.226],
   bronze=[.62,.46,.25],black=[.215,.22,.225],wire=[.59,.61,.63],silver=[.69,.71,.73];
 const grp=['triprod'],maxGap=1/16*fastIn,rodR=.375*fastIn/2,
   P=[34.45,33.7,24.5],rodPoint=x=>[x,52.5,76.1-.18*(x+296)],
   A=unit([-1,0,.18]),frontP=[-407.9071688830827,62.45,96.28766393176409],
   frontA=unit([-.9455185755993168,0,.32556815445715664]);
 const V=(a,b,t)=>a.map((x,i)=>x+b[i]*t),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const norm=(a,b)=>unit(sub(b,a)),add=(key,id,groups,geo,stage,off)=>{
  if(!geo.length)throw Error('empty '+key);parts.push({key,id,groups,geo,stage,off});
 };
 // A local solid generated about its y axis is aligned to a real axle.
 // All screw/cup axes share actual bores with their adjoining meshes.
 function aligned(buf,o,d){
  d=unit(d);
  let u=unit(cross(Math.abs(d[2])>.9?[0,1,0]:[0,0,1],d)),v=unit(cross(u,d));
  const n=p=>[0,1,2].map(i=>u[i]*p[0]+d[i]*p[1]+v[i]*p[2]);
  return fastMap(buf,p=>n(p).map((q,i)=>q+o[i]),n);
 }
 function turning(profile,col,origin,axis,insideCol=col){
  const B=[];
  for(let j=1;j<profile.length;j++){
   const [r,a]=profile[j-1],[s,b]=profile[j],c=a>b?insideCol:col;
   if(Math.abs(b-a)<1e-8)annulus(B,Math.max(r,s),Math.min(r,s),a,c,s<r);
   else if(b>a)cylinder(B,r,s,a,b,c);
   else cylinder(B,s,r,b,a,c,true);
  }
  return aligned(B,origin,axis);
 }
 function ring(o,d,h,ro,ri,col,bev=.28,inner=col){
  return turning([[ri,0],[ro-bev,0],[ro,bev],[ro,h-bev],[ro-bev,h],[ri,h],[ri,0]],col,o,d,inner);
 }
 function closeSolid(o,d,h,ro,col,bev=.18){
  return turning([[0,0],[ro-bev,0],[ro,bev],[ro,h-bev],[ro-bev,h],[0,h]],col,o,d);
 }
 function append(B,C){for(let i=0;i<C.length;i++)B.push(C[i]);return B}
 // Swept round material; rounded quadratic fillets preserve the actual
 // dogleg/ends, unlike intersecting cylinders with blunt corners.
 function rounded(points,trim=3,N=14){
  const out=[points[0]];
  for(let i=1;i+1<points.length;i++){
   const p=points[i],a=points[i-1],b=points[i+1],u=norm(p,a),v=norm(p,b),
     r=Math.min(trim,.40*Math.hypot(...sub(p,a)),.40*Math.hypot(...sub(b,p))),q=V(p,u,r),s=V(p,v,r);
   out.push(q);
   for(let k=1;k<=N;k++){let t=k/N;out.push(mix(mix(q,p,t),mix(p,s,t),t))}
  }
  return out.concat([points.at(-1)]);
 }
 function swept(points,r,col,N=40){
  const B=[],frames=[];
  for(let i=0;i<points.length;i++){
   const d=norm(points[Math.max(0,i-1)],points[Math.min(points.length-1,i+1)]);
   const m=unit(cross(Math.abs(d[2])>.93?[0,1,0]:[0,0,1],d)),n=unit(cross(m,d));
   frames.push({d,m,n});
  }
  const pt=(i,a)=>{
   const {m,n}=frames[i],q=m.map((x,k)=>Math.cos(a)*x+Math.sin(a)*n[k]);
   return [V(points[i],q,r),q]
  };
  for(let i=0;i+1<points.length;i++)for(let j=0;j<N;j++){
   const a=j*TAU/N,b=(j+1)*TAU/N,[p,pn]=pt(i,a),[q,qn]=pt(i,b),[Q,Qn]=pt(i+1,b),[P,Pn]=pt(i+1,a);
   quad(B,p,q,Q,P,col,pn,qn,Qn,Pn)
  }
  for(let i of [0,points.length-1])for(let j=0;j<N;j++){
   const [p]=pt(i,j*TAU/N),[q]=pt(i,(j+1)*TAU/N),d=frames[i].d.map(t=>t*(i?1:-1));
   tri(B,points[i],p,q,col,d)
  }
  return B
 }
 // The 6-5 drawing and OEM photographs show a straight steel tube,
 // a keyed rear nose and a short two-bend crank at the opposite end.
 // Keep the established carriage/roller axes; the cast linkage and
 // swept terminal dimensions are visual, not measured OEM dimensions.
 const Xd=[1,0,0],xpivot=10.4,bearingOD=.628*fastIn/2,bearingID=.375*fastIn/2,
   rodHubO=rodPoint(9.5),rodHubL=8.6,rodBodyO=V(rodHubO,A,rodHubL),
   keySeat=V(rodHubO,A,3.0),keyLen=rodHubL-3.0,
   rodEnd=rodPoint(-385),rodL=Math.hypot(...sub(rodEnd,rodBodyO));
 const rod=[];
 // The keyed end seats in the casting with two planar mating flats.
 // Both keyed sections use the same orientation and clearance.
 const keyed=(r,flat,a)=>Math.min(r,flat/Math.max(.0001,Math.abs(Math.sin(a))));
 const keyOuter=a=>keyed(3.28,2.92,a),keyInner=a=>keyed(3.35,2.99,a);
 const keyB=[];
 ringSurface(keyB,-keyLen,0,(_,a)=>keyOuter(a),steelFace,1,96);
 ringSurface(keyB,-keyLen,0,()=>2.37,steel,1,72,true);
 radialFace(keyB,-keyLen,()=>2.37,keyOuter,steelFace,96,false);
 radialFace(keyB,0,()=>2.37,keyOuter,steelFace,96,true);
 append(rod,aligned(keyB,rodBodyO,A));
 append(rod,turning([[2.37,0],[4.02,0],[4.12,.27],[4.12,1.67],[3.82,1.95],[rodR,1.95],[rodR,rodL-.38],[rodR-.18,rodL],[0,rodL],[0,18.8],[2.37,18.8],[2.37,0]],steel,rodBodyO,A,steelFace));
 // Visible pressed end sleeve. The journal is one continuous round
 // crank with two filleted corners, not a set of overlapping rods.
 append(rod,turning([[2.72,0],[3.53,0],[3.88,.36],[3.88,1.65],[3.57,2.0],[2.72,2.0],[2.72,0]],steelFace,V(rodEnd,A,-1.55),A));
 const elbow1=rodPoint(-395.0),elbow2=V(frontP,frontA,-11.1),
   journalEnd=V(frontP,frontA,6.7);
 append(rod,swept(rounded([V(rodEnd,A,-1.25),elbow1,elbow2,journalEnd],3.1,18),2.70,steel,48));
 // Two retaining-pin ends in the terminal sleeve, as in 6-5.
 for(const x of [-377.7,-382.0]){
   const c=rodPoint(x),q=V(c,[0,-1,0],rodR-.035);
   append(rod,closeSolid(q,[0,-1,0],.12,.46,black,.045));
 }
 add('trip-stop-rod','tripstoprod',grp,rod,'trip-rod-strip',[0,-76,28]);
 // The separate 6-4 pivot stays concentric with the 6-5 bearing.
 const pOrigin=[35.2,P[1],P[2]];
 add('trip-link-pivot','trippivot',[],ring(pOrigin,Xd,xpivot,bearingID-.025,2.43,steel,.22,mach),'trip-pivot-strip',[60,0,0]);
 // 701712097: black cylindrical body, bronze bore, lip and serrated
 // retaining rim, with the nominal .375 ID and .628 OD.
 const pivotB=[],bushStart=[35.22,P[1],P[2]],bushL=10.37;
 append(pivotB,ring(bushStart,Xd,bushL,bearingOD-.08,4.67,black,.18,black));
 append(pivotB,ring([35.15,P[1],P[2]],Xd,bushL+.12,4.66,bearingID+.04,bronze,.12,bronze));
 const rim=turning([[4.68,0],[bearingOD,0],[bearingOD+.24,.15],[bearingOD+.24,.62],[bearingOD,.80],[4.68,.80],[4.68,0]],black,[44.85,P[1],P[2]],Xd);
 append(pivotB,rim);
 // Fine serrations are geometric, not a painted texture.
 for(let i=0;i<64;i++){
  const a=i*TAU/64,u=[0,Math.cos(a),Math.sin(a)],v=[0,-Math.sin(a),Math.cos(a)];
  const c=[45.22,P[1]+(bearingOD+.16)*u[1],P[2]+(bearingOD+.16)*u[2]],
    f=(dr,dt,dx)=>c.map((n,k)=>n+u[k]*dr+v[k]*dt+(k===0?dx:0));
  quad(pivotB,f(0,-.12,-.25),f(.13,0,-.25),f(.13,0,.25),f(0,-.12,.25),black);
  quad(pivotB,f(.13,0,-.25),f(0,.12,-.25),f(0,.12,.25),f(.13,0,.25),black);
 }
 add('trip-bearing','tripbronze',grp,pivotB,'trip-rod-strip',[63,0,0]);
 // 090006665, rebuilt from the real silver casting. It has a straight
 // broad web with a distinct stepped return, two open axial bosses and
 // a separate center mounting lug, not a sinuous link.
 const castB=[];
 append(castB,ring([35.22,P[1],P[2]],Xd,10.38,7.55,bearingOD+.055,cast,.52,mach));
 // Keyed socket at the rod end. The outside of the small terminal lug
 // is rounded; the through hole and two flats are open from the back.
 const lug=[];
 const lugOuter=a=>5.52/Math.pow(Math.pow(Math.abs(Math.cos(a)),4)+Math.pow(Math.abs(Math.sin(a)),4),.25);
 ringSurface(lug,0,rodHubL,(_,a)=>lugOuter(a),cast,1,96);
 ringSurface(lug,0,3.0,()=>2.53,mach,1,72,true);
 ringSurface(lug,3.0,rodHubL,(_,a)=>keyInner(a),mach,1,96,true);
 radialFace(lug,0,()=>2.53,lugOuter,mach,96,false);
 radialFace(lug,3.0,()=>2.53,keyInner,mach,96,false);
 radialFace(lug,rodHubL,keyInner,lugOuter,mach,96,true);
 append(castB,aligned(lug,rodHubO,A));
 // Web with square shoulders, broad reinforcing rib and an authentic
 // folded return toward the offset rod socket. Rounded rectangular
 // sections are interpolated only at the two cast bends.
 const web=[
  // The casting spans along the distributor: the two nearly parallel
  // axial eyes are longitudinally offset, as shown by 6-4 and OEM photo.
  [44.5,42.25,24.65,5.0,5.2],
  [41.6,42.45,25.30,5.4,5.4],
  [37.0,43.65,27.20,5.7,5.5],
  [33.1,44.15,28.40,5.7,5.5],
  [27.0,45.65,28.50,5.7,5.5],
  [19.0,47.55,28.50,5.7,5.5],
  [12.8,48.9,28.50,5.7,5.5],
  [10.8,50.25,27.95,5.8,5.5],
  [8.9,51.55,27.15,5.8,4.6],
  [6.9,52.5,27.0,5.6,3.6],
  [5.1,52.5,26.85,5.6,3.6]
 ];
 const webShape=q=>Array.from({length:40},(_,j)=>{
  const a=j*TAU/40,c=Math.cos(a),t=Math.sin(a);
  return [q[0],q[1]+q[3]*.5*Math.sign(c)*Math.pow(Math.abs(c),.28),q[2]+q[4]*.5*Math.sign(t)*Math.pow(Math.abs(t),.28)]
 });
 const wr=web.map(webShape);
 const webN=(i,j)=>{
  const i0=Math.max(0,i-1),i1=Math.min(wr.length-1,i+1),j0=(j+39)%40,j1=(j+1)%40;
  let n=unit(cross(sub(wr[i1][j],wr[i0][j]),sub(wr[i][j1],wr[i][j0])));
  const q=wr[i][j],c=web[i];if(dot(n,[0,q[1]-c[1],q[2]-c[2]])<0)n=n.map(x=>-x);return n;
 };
 for(let i=0;i+1<wr.length;i++)for(let j=0;j<40;j++){const k=(j+1)%40;quad(castB,wr[i][j],wr[i][k],wr[i+1][k],wr[i+1][j],cast,webN(i,j),webN(i,k),webN(i+1,k),webN(i+1,j))}
 for(const i of [0,wr.length-1])for(let j=0;j<40;j++)tri(castB,web[i].slice(0,3),wr[i][j],wr[i][(j+1)%40],cast);
 // The OEM central lug has a broad rectangular root merging with
 // the web and a rounded D shaped end; hole is truly through.
 const earY=37.5,earZ=19.95,earP=[earY,earZ],earNear=24.3,earFar=31.15;
 const earPoly=[[32.65,24.9],[33.8,27.25],[44.8,28.6],[47.0,26.4],
 [46.9,23.9],[44.1,21.2],[42.0,18.3],[40.2,15.25],[37.4,14.3],[34.6,15.4],[32.35,18.35]];
 const earAt=mainCasting.length;
 castFace([roundContour(earPoly,.72),castCircle(earY,earZ,2.58,64)],earNear,earFar,cast,.4);
 append(castB,fastMap(mainCasting.splice(earAt),p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]]));
 // Cast-in raised root joins the side lug to the straight web without
 // obstructing the drilled hole. Integral bumper-contact boss.
 const rootAt=mainCasting.length;
 castFace([roundContour([[40.35,26.1],[46.8,26.1],[46.8,29.1],[40.35,29.1]],.42)],30.8,32.8,cast,.2);
 append(castB,fastMap(mainCasting.splice(rootAt),p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]]));
 append(castB,closeSolid([48.2,40.5,21.2],[0,0,1],4.75,2.1,cast,.40));
 append(castB,swept(rounded([[43.8,42.0,24.5],[46.5,41.8,24.5],[48.2,40.5,24.25]],1.0),1.85,cast,24));
 add('trip-support-casting','tripcasting',grp,castB,'trip-rod-strip',[86,-25,0]);
 // 070006691 is a stamped flat fork: round rectangular bolt pad,
 // two rounded prongs separated by a real U slot, one folded outward
 // smoothly. Maintain the stop location at the clutch.
 const P2=[[48.1,26.6],[38.0,26.6],[25.0,25.6],[17.2,25.7],[9.75,25.7],
 [7.5,24.7],[7.5,21.0],[8.7,19.6],[15.75,19.6],[18.75,18.65],
 [19.8,16.75],[18.75,14.85],[15.75,13.85],[8.7,13.85],[7.5,12.65],
 [7.5,9.5],[9.35,8.4],[18.8,8.7],[25.3,10.3],[38.0,11.55],[47.9,13.05],[49.0,15.0],[49.0,24.4]];
 let at=mainCasting.length;
 const cut=roundContour(P2.map(([y,z])=>[7.5+(y-7.5)*(earY-7.5)/(42.45-7.5),z]),1.05),dense=[];
 for(let i=0;i<cut.length;i++){const p=cut[i],q=cut[(i+1)%cut.length],n=Math.max(1,Math.ceil(dist2(p,q)/.6));for(let j=0;j<n;j++)dense.push(mix(p,q,j/n))}
 castFace([dense,castCircle(earY,earZ,2.64,56)],earNear-1.9,earNear,blade,.20);
 const bladeB=mainCasting.splice(at);
 const bendX=(y,z)=>{
  const t=Math.max(0,Math.min(1,(25-y)/14.0)),q=Math.max(0,Math.min(1,(z-17.5)/3.6));
  return 3.45*t*t*(3-2*t)*q*q*(3-2*q);
 };
 for(let i=0;i<bladeB.length;i+=9){
  const y=bladeB[i],x=bladeB[i+1],z=bladeB[i+2],nx=bladeB[i+4],ny=bladeB[i+3],nz=bladeB[i+5],e=.01;
  const dy=(bendX(y+e,z)-bendX(y-e,z))/(2*e),dz=(bendX(y,z+e)-bendX(y,z-e))/(2*e),
   n=unit([nx,ny-nx*dy,nz-nx*dz]);
  bladeB[i]=x+bendX(y,z);bladeB[i+1]=y;bladeB[i+3]=n[0];bladeB[i+4]=n[1];bladeB[i+5]=n[2];
 }
 add('trip-arm-stop-blade','tripblade',grp,bladeB,'trip-rod-strip',[-52,-48,12]);
 // 3/4" blade bolt passes through blade, cast lug and locknut.
 // Keep the lug's nut face as OEM 35.1: the root extension is only
 // above that face (the head and nut have visible seating surfaces).
 const Bs=runScrew(.75,.75),Bseat=[earNear-1.9,earY,earZ],bladeNutSeat=earFar;
 add('trip-blade-hex','guidebolt',grp,aligned(Bs.geo,Bseat,Xd),'trip-rod-fasteners',[-43,0,0]);
 add('trip-blade-nut','tightnut',grp,aligned(runStover(Bs.origin-(bladeNutSeat-Bseat[0])),[bladeNutSeat,earY,earZ],Xd),'trip-rod-fasteners',[44,0,0]);
 // The 1" screw inserts from the opposite face of the keyed socket
 // and threads into the tube's rear nose; not transverse to the rod.
 const Rs=runScrew(1,1);
 add('trip-rod-hex','frontbolt',grp,aligned(Rs.geo,rodHubO,A),'trip-rod-fasteners',[48,0,-8.6]);
 // Fig 6-4 pivot bolt, washer and Stover nut (mounting assembly
 // hardware, not counted in 090006668 child list). Clamp stack:
 // bracket 1.5 + pivot sleeve 10.4 + washer 1.159 + nut 4.06 <18.542.
 const mountS=runScrew(1,1),mountSeat=[33.7,P[1],P[2]],washSeat=[45.6,P[1],P[2]],nutSeat=[45.6+maxGap,P[1],P[2]];
 add('trip-pivot-hex','frontbolt',[],aligned(mountS.geo,mountSeat,Xd),'trip-pivot-fasteners',[-48,0,0]);
 add('trip-pivot-washer','runnerwasher',[],aligned(fastRoundWash(.26,.875,1/16),washSeat,Xd),'trip-pivot-fasteners',[34,0,0]);
 add('trip-pivot-nut','tightnut',[],aligned(runStover(mountS.origin-(nutSeat[0]-mountSeat[0])),nutSeat,Xd),'trip-pivot-fasteners',[58,0,0]);
 // Cable is a separate assembly from Trip Stop Rod. Source 070011170
 // photo shows slender bare wire and two crimped adjustable ends, not
 // a thick black Bowden sheath. The two sockets register to the ball
 // studs of the front trip arm and rear D-shaped rocker arm respectively.
 const f=[-691,48.4,145.5],r=rearRockerBallCenter.slice(),cable=[],toR=norm(f,r),toF=toR.map(x=>-x);
 // Each socket has an actual blind cup on the ball stud, with opening
 // toward +Y. Terminal shaft projects along the local cable direction.
 function connector(ball,dir,ballR){
  const out=[],Y=[0,1,0],bodyO=V(ball,Y,-ballR-1.15),rr=ballR+.9,ri=ballR+.10,
    hh=ballR+2.32,lip=ballR-.10;
  append(out,turning([[0,0],[rr-.3,0],[rr,.3],[rr,hh-.23],[rr-.25,hh],
   [lip,hh],[ri,hh-.55],[ri,.92],[0,.92]],silver,bodyO,Y,silver));
  const foot=V(ball,Y,-2.6);
  append(out,closeSolid(V(foot,dir,-2.8),dir,11.9,2.65,silver,.27));
  append(out,ring(V(foot,dir,8.7),dir,2.3,2.29,1.36,steelFace,.16));
  // True thread crest on adjustment stud, with a six-sided jam nut
  // around minor core; follows actual terminal axis.
  const th=[];
  const pitch=.80,rad=1.86,root=1.53;
  ringSurface(th,9.1,19.65,(y,a)=>fastThreadRadius(y,a,pitch,9.1,root,rad),silver,128,64);
  append(out,aligned(th,foot,dir));
  const jam=hexNutMesh({bottom:13.25,height:1.8,acrossFlats:5.25,pitch,
   minorRadius:root+.055,majorRadius:rad+.055,threadOrigin:9.1,crownDepth:.22,bottomDepth:.18,
   metal:silver,boreMetal:steelFace});
  append(out,aligned(jam,foot,dir));
  append(out,turning([[0,0],[2.1,0],[2.1,6.8],[1.35,8.55],[.53,9.45],[0,9.45]],silver,V(foot,dir,19.0),dir));
  return {B:out,exit:V(foot,dir,28.45)}
 }
 const F=connector(f,toR,2.45),R=connector(r,toF,2.45);
 append(cable,F.B);append(cable,R.B);
 // Under tension this is almost straight, but keep slight slack
 // curvature outside the carriage rail and over the rear rocker.
 const line=[];
 for(let i=0;i<=100;i++){
  const t=i/100,p=mix(F.exit,R.exit,t),s=Math.sin(PI*t);p[1]-=2.2*s;p[2]-=1.5*s;line.push(p);
 }
 append(cable,swept(line,.53,wire,18));
 add('trip-cable','tripcable',[],cable,'trip-cable-unhook',[0,-100,35]);
 // The registry uses two ordered stages, both preceding moving
 // carriage withdrawal. Hold the pieces in place until their fasteners
 // are released. Pivot and blade screws withdraw along their actual
 // axes, the rod's terminal journal first exits its 19-degree bore,
 // then the rod and casting lift clear of both nylon rollers.
 const W={
  'trip-cable':[[0,[0,0,0]],[.17,[0,-10,0]],[1,[0,-100,35]]],
  'trip-pivot-nut':[[0,[0,0,0],0],[.18,[5.2,0,0],-3*TAU],[.45,[58,0,0],-3*TAU],[1,[58,0,0],-3*TAU]],
  'trip-pivot-washer':[[0,[0,0,0]],[.18,[0,0,0]],[.36,[34,0,0]],[1,[34,0,0]]],
  'trip-pivot-hex':[[0,[0,0,0]],[.36,[0,0,0]],[.64,[-48,0,0]],[1,[-48,0,0]]],
  'trip-link-pivot':[[0,[0,0,0]],[.64,[0,0,0]],[1,[60,0,0]]],
  'trip-blade-nut':[[0,[0,0,0],0],[.13,[4.2,0,0],-2.5*TAU],[.23,[36,0,0],-2.5*TAU],[1,[36,0,0],-2.5*TAU]],
  'trip-blade-hex':[[0,[0,0,0]],[.13,[0,0,0]],[.27,[-35,0,0]],[1,[-35,0,0]]],
  'trip-rod-hex':[[0,[0,0,0]],[.10,[0,0,0]],[.30,[38,0,-6.84]],[1,[38,0,-6.84]]],
  'trip-arm-stop-blade':[[0,[0,0,0]],[.27,[0,0,0]],[.36,[-12,0,0]],[.50,[-45,-42,12]],[1,[-45,-42,12]]],
  'trip-stop-rod':[[0,[0,0,0]],[.30,[0,0,0]],[.49,[-21,0,3.78]],[.66,[-21,-55,3.78]],[1,[-21,-76,28]]],
  'trip-support-casting':[[0,[0,0,0]],[.72,[0,0,0]],[1,[40,-25,-5]]],
  'trip-bearing':[[0,[0,0,0]],[.50,[0,0,0]],[.65,[32,0,0]],[.80,[32,45,0]],[1,[65,45,0]]]

 };
 for(const item of parts){
  item.waypoints=W[item.key];
  item.stage=(item.key.startsWith('trip-pivot-')||item.key==='trip-link-pivot'||item.key==='trip-cable')?'trip-release':'trip-rod';
  item.off=item.waypoints.at(-1)[1];
  if(item.groups.includes('triprod'))item.moves=[{stage:'trip-withdraw',onlyGroup:true,waypoints:[[0,[0,0,0]],[.42,[14,0,-4.82]],[1,[14,-38,-4.82]]]}];
  if(['frontbolt','guidebolt','tightnut','runnerwasher'].includes(item.id))item.standalone=false;
  if(item.key==='trip-pivot-nut'){item.axis=Xd;item.pivot=nutSeat}
  if(item.key==='trip-blade-nut'){item.axis=Xd;item.pivot=[bladeNutSeat,earY,earZ]}
 }
 return {parts,interfaces:{P,frontP,frontA,rodR,rodLine:rodPoint(-296),rollers:rearRockerRollCenters,earP,bladePlaneX:[earNear-1.9,earNear+3.45],ballCenters:[f,r],bladeSuggestedPhase:52}};
})();
const tripRodExtra=tripRodGeometry.parts;



for(const v of tripRodExtra)v.geo=new Float32Array(v.geo);
return {tripRodExtra,tripRodCatalog};
})();
const {driveCamRegistry,driveCamCatalog}=(()=>{
// OEM QubicaAMF 400-088-121 figures 6-2/6-3; geometry at current 0.73 scale.
// Non-hardware cast profiles and cam tracks are visual proportional estimates.
const driveCamCatalog=[
 ['indexcam','088-005-114','Distributor Index Cam'],
 ['drivearmbolt','070-006-048','Special Bolt'],
 ['drivearmasm','070-006-839','Distributor Drive Arm Assembly'],
 ['raceclamp','070-006-065','Race Clamp'],
 ['camwasher','948-975-172','Flat Washer .53 × 1.06 × .10'],
 ['camlocknut','844-073-002','Nut, 1/2-13 Stover Lock'],
 ['camspacer','722-501-088','Spacer .51 × .75 × .42'],
 ['camteleasm','088-005-117','Carriage Drive Cam Arm Assembly'],
 ['linearspring','070-006-034','Linear Spring'],
 ['drivebelt','088-000-185','Distributor Belt, Laced'],
 ['beltlace18','088-000-186','UX-1 Belt Lacing – 18 Hooks'],
 ['beltlace19','088-000-187','UX-1 Belt Lacing – 19 Hooks'],
 ['beltlacepin','088-000-176','Distributor Belt Pin'],
 ['postnut','000-022-173','Special Nut, Roller Drive Assembly'],
 ['camflatshort','808-849-100','Screw, 1/4-20 × 5/8 Hex Socket Flat Head'],
 ['drivearmcast','070-006-052','Drive Arm'],
 ['camfollower','070-006-071','Cam Follower'],
 ['followernut','844-050-002','Nut, 1/4-28 Stover Lock'],
 ['rodlinkasm','090-005-262','Rod Link Assembly'],
 ['rodlinknut','070-006-069','Nut, Special'],
 ['camtelearm','088-005-115','Distributor Cam Tele-Arm'],
 ['camflatlong','808-849-160','Screw, 1/4-20 × 1 Hex Socket Flat Head'],
 ['camspringpost','088-005-118','Spacer, Cam Spring Post']
].map(([id,code,name])=>({id,code,name}));
const driveCamRegistry=[];
const dcSteel=[.64,.66,.68],dcMach=[.74,.75,.76],dcDark=[.20,.21,.225],dcNylon=[.12,.13,.14],dcNylonEdge=[.17,.18,.19],dcRubber=[.10,.105,.11];
function dcAdd(id,key,groups,geo,stage,off,more={}){driveCamRegistry.push({key,id,groups,geo,stage,off,...more});return geo}
function dcTranslate(B,x,y,z){return fastMap(B,p=>[p[0]+x,p[1]+y,p[2]+z],n=>n)}
function dcY(B,x,y,z,sign=1){return fastMap(B,p=>[p[0]+x,y+sign*p[1],z+sign*p[2]],n=>[n[0],sign*n[1],sign*n[2]])}
function dcTube(B,x,z,lo,hi,ro,ri,col=dcSteel,e=.18){
 e=Math.max(.01,Math.min(e,(hi-lo)/4,(ro-ri)/3));
 cylinder(B,ro-e,ro,lo,lo+e,col,false,0,TAU,x,z);
 cylinder(B,ro,ro,lo+e,hi-e,col,false,0,TAU,x,z);
 cylinder(B,ro,ro-e,hi-e,hi,col,false,0,TAU,x,z);
 if(ri>0){const bore=col===dcNylon||col===dcNylonEdge?col:dcMach;cylinder(B,ri+e,ri,lo,lo+e,bore,true,0,TAU,x,z);cylinder(B,ri,ri,lo+e,hi-e,bore,true,0,TAU,x,z);cylinder(B,ri,ri+e,hi-e,hi,bore,true,0,TAU,x,z)}
 annulus(B,ro-e,ri?ri+e:0,lo,col,false,0,TAU,x,z);annulus(B,ro-e,ri?ri+e:0,hi,col,true,0,TAU,x,z)
}
function dcRoundPlate(B,P,holes,lo,hi,col=dcSteel,bev=.14){
 runnerSheetXZ(B,P,holes.map(([x,z,r])=>castCircle(x,z,r,48)),lo,hi,col,bev)
}
function dcSmooth(P,closed=true,n=10){
 const R=[],L=P.length;
 for(let j=0;j<(closed?L:L-1);j++){
 const a=P[closed?(j+L-1)%L:Math.max(0,j-1)],b=P[j],c=P[(j+1)%L],d=P[closed?(j+2)%L:Math.min(L-1,j+2)];
 for(let i=0;i<n;i++){const t=i/n,t2=t*t,t3=t*t*t;R.push(b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t2+(-a[k]+3*v-3*c[k]+d[k])*t3)))}
 }
 if(!closed)R.push(P[L-1]);return R
}
// Solid raised track with a machined/polished contact surface and molded fillets.
function dcTrack(B,P,y,sign,w,h,closed=true){
 P=dcSmooth(P,closed,9);const L=P.length,section=[[-w*.61,0],[-w*.52,h*.17],[-w*.50,h*.83],[-w*.38,h],[w*.38,h],[w*.50,h*.83],[w*.52,h*.17],[w*.61,0]];
 const N=P.map((p,i)=>{const a=P[closed?(i+L-1)%L:Math.max(i-1,0)],b=P[closed?(i+1)%L:Math.min(i+1,L-1)],v=unit([b[0]-a[0],0,b[1]-a[1]]);return[-v[2],v[0]]});
 const V=(i,j)=>[P[i][0]+section[j][0]*N[i][0],y+sign*section[j][1],P[i][1]+section[j][0]*N[i][1]];
 for(let i=0;i<(closed?L:L-1);i++)for(let j=0;j<section.length;j++)quad(B,V(i,j),V((i+1)%L,j),V((i+1)%L,(j+1)%section.length),V(i,(j+1)%section.length),j===3?dcNylonEdge:dcNylon);
 if(!closed)for(let i=1;i<section.length-1;i++){tri(B,V(0,0),V(0,i),V(0,i+1),dcNylon);tri(B,V(L-1,0),V(L-1,i+1),V(L-1,i),dcNylon)}
}
const dcGearX=-100,dcGearZ=-60,dcPitchR=104.2,dcToothCount=134;
const dcIndexCam=[];
{
 const nr=dcToothCount*10,rootR=102.3,tipR=106.3;
 const tooth=a=>{const t=((a/TAU*dcToothCount+.5)%1+1)%1-.5,d=Math.abs(t);return rootR+(tipR-rootR)*(d<=.19?1:d>=.43?0:1-(d-.19)/.24)};
 const A=(r,a,y)=>pos(r,a,y,dcGearX,dcGearZ);
 for(let i=0;i<nr;i++){
 const a=i*TAU/nr,b=(i+1)*TAU/nr;
 const layers=[[21.4,-.45],[22,0],[31.6,0],[32.15,-.45]];
 for(let k=0;k<3;k++){const [y,o]=layers[k],[Y,O]=layers[k+1];quad(dcIndexCam,A(tooth(a)+o,a,y),A(tooth(b)+o,b,y),A(tooth(b)+O,b,Y),A(tooth(a)+O,a,Y),dcNylonEdge)}
 for(const [y,s] of [[21.4,-1],[32.15,1]])quad(dcIndexCam,A(96,a,y),A(tooth(a)-.45,a,y),A(tooth(b)-.45,b,y),A(96,b,y),dcNylon,[0,s,0]);
 }
 dcTube(dcIndexCam,dcGearX,dcGearZ,21.4,32.15,96.2,93.5,dcNylon,.2);
 dcTube(dcIndexCam,dcGearX,dcGearZ,26.0,28.35,94.1,4.72,dcNylon,.17);
 dcTube(dcIndexCam,dcGearX,dcGearZ,22.6,37.55,9.0,4.72,dcNylonEdge,.35);
 for(const sign of [-1,1])for(let i=0;i<8;i++){
 const a=i*TAU/8,lo=sign<0?26:28.35,hi=sign<0?22.2:31.55;
 const V=(r,t,y)=>[dcGearX+r*Math.cos(a)-t*Math.sin(a),y,dcGearZ+r*Math.sin(a)+t*Math.cos(a)];
 const P=[V(8,-1.6,lo),V(94,-1.8,lo),V(94,1.8,lo),V(8,1.6,lo)],Q=[V(8,-1.0,hi),V(94,-.9,hi),V(94,.9,hi),V(8,1,hi)];
 for(let j=0;j<4;j++)quad(dcIndexCam,P[j],P[(j+1)%4],Q[(j+1)%4],Q[j],dcNylon);quad(dcIndexCam,...Q,dcNylonEdge,[0,sign,0]);
 }
 // Trace outer lateral cam profile from the enlarged isometric OEM figure.
 const raw=[[337,193],[372,211],[405,259],[441,296],[444,340],[452,395],[426,455],[407,478],[399,510],[415,560],[414,610],[397,650],[360,709],[328,749],[296,750],[272,690],[250,633],[223,577],[216,520],[208,457],[213,394],[238,345],[263,302],[294,256],[313,222]];
 const outerTrack=raw.map(([x,y])=>{const z=(493-y)/397;return[dcGearX+((x-365)-z*36)/190*104,dcGearZ+z*104]});
 dcTrack(dcIndexCam,outerTrack,26,-1,4.6,7.9);
 // Inside telescoping cam paths from the exact 088005114 molded rear-face photo.
 const pp=P=>P.map(([x,z])=>[dcGearX+x,dcGearZ+z]);
 dcTrack(dcIndexCam,pp([[-74,-68],[-73,-45],[-58,-14],[-55,8],[-33,35],[-37,45],[-49,66],[-47,72],[-16,87],[12,90],[24,83],[29,61],[41,45],[43,18],[50,-3]]),28.35,1,4.5,8,false);
 dcTrack(dcIndexCam,pp([[-39,-13],[-34,-41],[-26,-72],[-21,-90],[-5,-98]]),28.35,1,4.5,8,false);
 // Molded timing bump at base of one tooth valley.
 const markA=TAU/dcToothCount*.5;
 solidBox(dcIndexCam,101.7,104.05,21.45,22.8,-.45,.45,dcNylonEdge,markA,dcGearX,dcGearZ);
}
dcAdd('indexcam','indexcam-main',[],dcIndexCam,'cam-gear',[0,-185,0]);
// Cam center 1/2"-13 nut and washer are separate; thread and bore dimensions.
// Chamfered hex exterior and true helical interior at a mobile-friendly resolution.
function dcNutMesh(H,AF,P,m,M){
 const B=[],R=AF/Math.sqrt(3),N=72,c=.20*H;
 const out=(y,a)=>Math.min(polyR(a,R,6),AF*.46+(R-AF*.46)*Math.min(1,y/(.08*H)),AF*.44+(R-AF*.44)*Math.min(1,(H-y)/c));
 const inn=(y,a)=>{const q=(y/P-a/TAU),d=Math.abs(q-Math.round(q));return Math.max(M-(M-m)*Math.min(1,Math.max(0,(d-.035)/.285)),M+P*.08-Math.min(y,H-y)*1.7)};
 ringSurface(B,0,.08*H,out,dcSteel,3,N);ringSurface(B,.08*H,H-c,out,dcSteel,1,N);ringSurface(B,H-c,H,out,dcSteel,8,N);
 ringSurface(B,0,H,inn,dcMach,Math.ceil(H/P*14),N,true);
 radialFace(B,0,a=>inn(0,a),a=>out(0,a),dcSteel,N,false);radialFace(B,H,a=>inn(H,a),a=>out(H,a),dcSteel,N,true);
 return B
}
function dcNut(x,z,y,majorIn,pitchTPI,af,height,sign=-1){
 const M=majorIn*fastIn/2,P=fastIn/pitchTPI;
 return dcY(dcNutMesh(height*fastIn,af*fastIn,P,M-.61*P,M),x,y,z,sign);
}
dcAdd('camwasher','indexcam-washer',[],dcY(fastRoundWash(.53,1.06,.10),dcGearX,22.6,dcGearZ,-1),'cam-washer',[0,-210,0]);
dcAdd('camlocknut','indexcam-locknut',[],dcNut(dcGearX,dcGearZ,20.746,.5,13,.75,.44,-1),'cam-nut',[0,-245,0]);
// Carriage tele-arm: flat, formed, pierced triangular stamped link. Lower
// hole fits the existing arm support shaft; upper eye connects to carriage.
const dcTelePivot=[-178,-155],dcTeleY0=38.38,dcTeleY1=42.48,dcTelePost=[-194,-91],
 dcTeleFollowerA=[-146,-49],dcTeleFollowerB=[-142,-111],dcTeleTop=[-280,48.305];
const dcTeleArm=[];
{
 const P=roundContour([[-189,-164],[-187,-128],[-207,-65],[-285,46],[-286,51],[-281,56],[-275,54],[-192,-50],[-183,-57],[-153,-40],[-143,-43],[-137,-52],[-141,-85],[-134,-107],[-138,-117],[-153,-132],[-168,-160],[-177,-166]],2.5);
 const holes=[castCircle(...dcTelePivot,4.90,64),castCircle(...dcTeleTop,3.35,48),castCircle(...dcTelePost,2.65,48),castCircle(...dcTeleFollowerA,2.52,48),castCircle(...dcTeleFollowerB,2.52,48),roundContour([[-188,-90],[-152,-66],[-174,-139]],2.6)];
 runnerSheetXZ(dcTeleArm,P,holes,dcTeleY0,dcTeleY1,dcSteel,.24);
 // The long upper tongue offsets to the actual rear moving tube's side face.
 const shift=x=>9.62*Math.min(1,Math.max(0,(-x-215)/60));
 fastMap(dcTeleArm,p=>[p[0],p[1]+shift(p[0]),p[2]],n=>unit([n[0]+.1603*n[1],n[1],n[2]]));
}
dcAdd('camtelearm','telearm-steel',['camteleasm'],dcTeleArm,'tele-arm',[0,-123,-22]);
for(const [name,y] of [['in',42.48],['out',30.592]]){const B=[];dcTube(B,...dcTelePivot,y,y+7.788,6.955,4.728,dcMach,.16);dcAdd('camspacer','telearm-spacer-'+name,['camteleasm'],B,name==='in'?'tele-spacer-inner':'tele-spacer-outer',[0,name==='in'?-108:-150,0])}
dcAdd('camlocknut','telearm-locknut',['camteleasm'],dcNut(...dcTelePivot,30.592,.5,13,.75,.39,-1),'tele-retainer-nut',[0,-185,0]);
// Cam follower with actual stepped stud, central inner race and roller shell.
function dcFollower(x,z,y,sgn=1,longStud=false){
 const B=[],r=fastIn*.25/2,P=fastIn/28;
 dcTube(B,0,0,0,7.5,6.05,3.10,dcMach,.27);
 dcTube(B,0,0,.45,7.1,4.9,2.85,dcDark,.10);
 dcTube(B,0,0,-.25,7.72,3.42,0,dcSteel,.16);
 const studStart=longStud?25.1:11.4,studEnd=longStud?34.0:19.0;
 dcTube(B,0,0,7.72,studStart,r,0,dcMach,.10);
 fastMaleThread(B,studStart,studEnd,r-.60*P,r,P,studStart,dcSteel);annulus(B,r-.60*P,0,studEnd,dcSteel,true);
 return dcY(B,x,y,z,sgn)
}
// Rollers point from inner cam tracks toward the plate; nuts on far side.
for(const [key,pt] of [['a',dcTeleFollowerA],['b',dcTeleFollowerB]]){
 dcAdd('camfollower','tele-follower-'+key,['camteleasm'],dcFollower(...pt,30.4,1),'tele-followers',[0,-100,key==='a'?35:-35]);
 dcAdd('followernut','tele-follower-nut-'+key,['camteleasm'],dcNut(...pt,dcTeleY1,.25,28,.4375,.24,1),'tele-follower-nuts',[0,82,key==='a'?35:-35])
}
// Separate spring post spacer, grooved sleeve, and special threaded nut.
const dcPostSpacer=[];dcTube(dcPostSpacer,...dcTelePost,dcTeleY1,dcTeleY1+4.8,5.0,2.50,dcMach,.14);
dcAdd('camspringpost','tele-spring-spacer',['camteleasm'],dcPostSpacer,'tele-post',[0,86,0]);
function dcPostSleeve(x,z,y){
 const B=[];dcTube(B,x,z,y,y+.68,4.6,2.50,dcDark,.07);dcTube(B,x,z,y+.68,y+2.75,3.95,2.50,dcDark,.07);dcTube(B,x,z,y+2.75,y+3.65,4.6,2.50,dcDark,.07);return B
}
dcAdd('postsleeve','tele-spring-post-sleeve',['camteleasm'],dcPostSleeve(...dcTelePost,dcTeleY1+4.8),'tele-post',[0,115,0]);
function dcSpecialPostNut(x,z,y,sgn=1){
 const B=dcNutMesh(3.6,8.1,fastIn/20,1.78,2.32);
 dcTube(B,0,0,3.6,6.2,3.32,2.34,dcSteel,.12);return dcY(B,x,y,z,sgn)
}
dcAdd('postnut','tele-spring-post-nut',['camteleasm'],dcSpecialPostNut(...dcTelePost,dcTeleY1+8.45),'tele-post-nut',[0,140,0]);
function dcFlatScrew(length){
 const B=[],r=fastIn/8,p=fastIn/20,L=fastIn*length,headR=.245*fastIn,H=2.85,hs=a=>polyR(a,fastIn*.15625/Math.sqrt(3),6);
 // Countersunk 82° head, real hex recess and helical shank.
 ringSurface(B,0,H,(y)=>headR+(r-headR)*y/H,dcDark,1,144);
 radialFace(B,0,hs,()=>headR,dcDark,144,false);
 ringSurface(B,0,1.5,(_,a)=>hs(a),dcMach,1,144,true);
 radialFace(B,1.5,()=>0,hs,dcDark,144,false);
 fastMaleThread(B,H,L,r-.61*p,r,p,H,dcSteel);annulus(B,r-.61*p,0,L,dcSteel,true);return B
}
dcAdd('camflatlong','tele-post-screw',['camteleasm'],dcY(dcFlatScrew(1),...([dcTelePost[0],dcTeleY0,dcTelePost[1]]),1),'tele-post',[0,-92,0]);
// Top-end connection to the moving carriage (manual item 16/17): the flat
// screw and special captive nut are repeated catalog hardware, not duplicate SKUs.
dcAdd('camflatshort','tele-top-connection',['camteleasm'],dcY(dcFlatScrew(.625),dcTeleTop[0],48,dcTeleTop[1],1),'tele-link',[0,-85,22]);
dcAdd('postnut','tele-top-captive-nut',['camteleasm'],dcSpecialPostNut(...dcTeleTop,54.0),'tele-link-nut',[30,0,0]);
// Outer lateral drive arm: pivot below/right of indexing gear per Fig. 2-1.
const dcDrivePivot=[7,-128],dcDriveFollower=[-103,-134],dcDriveLink=[-2,-100],dcDriveY0=-22,dcDriveY1=17.7;
const dcDriveBody=[];
{
 const [x,z]=dcDrivePivot;
 // Genuine continuous grooved bore; no geometry overlapping the clip grooves.
 const inner=[[12.94,dcDriveY0],[12.76,dcDriveY0+.3],[12.76,-21.0],[13.54,-21.0],[13.54,-19.98],[12.76,-19.98],[12.76,15.6],[13.54,15.6],[13.54,16.7],[12.76,16.7],[12.76,dcDriveY1-.24],[12.94,dcDriveY1]];
 const outside=[[16.35,dcDriveY0],[16.9,dcDriveY0+.55],[16.9,dcDriveY1-.55],[16.35,dcDriveY1]];
 for(let i=0;i<outside.length-1;i++){const [r,y]=outside[i],[R,Y]=outside[i+1];cylinder(dcDriveBody,r,R,y,Y,dcSteel,false,0,TAU,x,z)}
 for(let i=0;i<inner.length-1;i++){const [r,y]=inner[i],[R,Y]=inner[i+1];if(y===Y)annulus(dcDriveBody,Math.max(r,R),Math.min(r,R),y,dcMach,R<r,0,TAU,x,z);else cylinder(dcDriveBody,r,R,y,Y,dcMach,true,0,TAU,x,z)}
 annulus(dcDriveBody,16.35,12.94,dcDriveY0,dcSteel,false,0,TAU,x,z);annulus(dcDriveBody,16.35,12.94,dcDriveY1,dcSteel,true,0,TAU,x,z);
 const mainP=roundContour([[20,-141],[1,-145],[-34,-140],[-100,-138],[-109,-137],[-111,-130],[-105,-126],[-42,-128],[-9,-115],[8,-111],[21,-117]],3);
 dcRoundPlate(dcDriveBody,mainP,[[...dcDrivePivot,12.76],[...dcDriveFollower,2.5]],-3,8,dcSteel,.32);
 // Raised tapered cast rib (visually continuous from pivot to the follower).
 const rib=roundContour([[-2,-140],[-94,-136],[-12,-131],[7,-137]],1.5);
 dcRoundPlate(dcDriveBody,rib,[],-8,-3,dcSteel,.28);
 const hook=roundContour([[18,-135],[20,-118],[16,-108],[5,-98],[-3,-96],[-7,-102],[-4,-109],[8,-111],[8,-120],[-2,-131]],2.5);
 dcRoundPlate(dcDriveBody,hook,[[...dcDriveLink,3.30]],-4,8,dcSteel,.25);
}
dcAdd('drivearmcast','drivearm-casting',['drivearmasm'],dcDriveBody,'drive-arm',[0,-210,0]);
function dcBearing(x,z,y){
 const B=[];dcTube(B,x,z,y-4.2,y+4.2,12.65,11.25,dcMach,.21);
 dcTube(B,x,z,y-3.95,y+3.95,7.84,5.84,dcMach,.18);
 dcTube(B,x,z,y-3.65,y+3.65,11.25,7.84,dcDark,.10);return B
}
for(const [key,y] of [['outer',-15.7],['inner',11.4]]){
 dcAdd('castball','drivearm-bearing-'+key,['drivearmasm'],dcBearing(...dcDrivePivot,y),'drive-bearings',[0,key==='outer'?-132:135,0]);
 const src=castPieces.castringmed[0].geo,copy=src.slice();
 const bounds=axis=>{let lo=Infinity,hi=-Infinity;for(let i=axis;i<copy.length;i+=9){lo=Math.min(lo,copy[i]);hi=Math.max(hi,copy[i])}return(lo+hi)/2};
 dcTranslate(copy,dcDrivePivot[0]-bounds(0), (key==='outer'?-20.45:16.15)-bounds(1),dcDrivePivot[1]-bounds(2));
 dcAdd('castringmed','drivearm-circlip-'+key,['drivearmasm'],copy,'drive-circlips',[0,key==='outer'?-155:155,0]);
}
const dcDriveSpacer=[];dcTube(dcDriveSpacer,...dcDrivePivot,-11.5,7.2,8.7,5.84,dcMach,.28);
dcAdd('castspacer','drivearm-inner-spacer',['drivearmasm'],dcDriveSpacer,'drive-bearings',[0,-150,0]);
dcAdd('camfollower','drivearm-follower',['drivearmasm'],dcFollower(...dcDriveFollower,25.5,-1,true),'drive-follower',[0,115,-30]);
dcAdd('followernut','drivearm-follower-nut',['drivearmasm'],dcNut(...dcDriveFollower,-3,.25,28,.4375,.24,-1),'drive-follower-nut',[0,-120,-30]);
// 5/8-11 x 5.00 special bolt, hardened HEX head.
function dcSpecialBolt(){
 const B=[],r=fastIn*.625/2,P=fastIn/11,L=fastIn*5,headR=.9375*fastIn/Math.sqrt(3),headH=.39*fastIn;
 ringSurface(B,-headH,0,(_,a)=>polyR(a,headR,6),dcDark,1,192);
 radialFace(B,-headH,()=>0,a=>polyR(a,headR*.94,6),dcDark,192,false);
 radialFace(B,0,()=>r,a=>polyR(a,headR,6),dcDark,192,true);
 cylinder(B,r,r,0,L-18.5,dcSteel);fastMaleThread(B,L-18.5,L,r-.61*P,r,P,L-18.5,dcDark);annulus(B,r-.61*P,0,L,dcDark,true);
 return dcY(B,dcDrivePivot[0],-24,dcDrivePivot[1],1)
}
dcAdd('drivearmbolt','drivearm-special-bolt',[],dcSpecialBolt(),'drive-retainers',[0,-260,0]);
const dcClamp=[];dcTube(dcClamp,...dcDrivePivot,17.7,30.4,9.3,5.84,dcMach,.32);
dcAdd('raceclamp','drivearm-race-clamp',[],dcClamp,'drive-clamp',[0,-175,0]);
// Safety link rod with eye, bent steel link tab and threaded special sleeve.
function dcRodAxis(B,A,C,ref=[0,0,1]){const v=unit(sub(C,A)),u=unit(cross(v,ref)),w=cross(u,v);return fastMap(B,p=>A.map((a,i)=>a+u[i]*p[0]+v[i]*p[1]+w[i]*p[2]),n=>u.map((a,i)=>a*n[0]+v[i]*n[1]+w[i]*n[2]))}
const dcLinkA=[dcDriveLink[0],-2,dcDriveLink[1]],dcLinkC=[36,50,-87],dcLinkLen=Math.hypot(...sub(dcLinkC,dcLinkA));
const dcRod=[];dcTube(dcRod,0,0,8,dcLinkLen,2.65,0,dcDark,.17);
fastMaleThread(dcRod,dcLinkLen-17,dcLinkLen,2.05,2.65,1.15,dcLinkLen-17,dcSteel);annulus(dcRod,2.05,0,dcLinkLen,dcSteel,true);
dcRodAxis(dcRod,dcLinkA,dcLinkC);
dcTube(dcRod,...dcDriveLink,-6,7.5,5.7,3.32,dcMach,.27);
const dcRodTab=roundContour([[-7,-109],[8,-105],[15,-92],[10,-88],[3,-91],[-2,-98]],1.4);
dcRoundPlate(dcRod,dcRodTab,[[7,-96,2.5]],5.0,7.3,dcSteel,.14);
dcAdd('rodlinkasm','drivearm-rod-link',['drivearmasm'],dcRod,'drive-link',[0,-122,50]);
const dcRodNut=dcNutMesh(4.0,10,1.15,2.05,2.65);
dcTube(dcRodNut,0,0,4.0,13.3,4.8,2.65,dcDark,.18);
dcRodAxis(dcRodNut,dcLinkA.map((a,i)=>a+(dcLinkC[i]-a)*.70),dcLinkC);
dcAdd('rodlinknut','drivearm-link-special-nut',['drivearmasm'],dcRodNut,'drive-link-nut',[30,50,20]);
// Linear return spring. Hooks loop around the actual tele-arm spring sleeve and
// the fixed frame eye; wire is fully 3-D rather than a cylindrical proxy.
const dcLinearSpring=[],dcSpringA=[-413.39,69.32,-18.16],dcSpringB=[dcTelePost[0],dcTeleY1+6.51,dcTelePost[1]],
 dcSpringLen=Math.hypot(...sub(dcSpringB,dcSpringA)),dcSprWire=1.04,dcSprR=5.9;
{
 const P=[],n=54,a=12,b=dcSpringLen-12,hookR=5.12;
 // Closed end loop around the fixed eye, with overhang and open hook tip.
 for(let j=0;j<=36;j++){const t=PI*.5+5.20*(1-j/36);P.push([hookR*Math.cos(t),hookR*Math.sin(t),0])}
 P.push([dcSprR,a,0]);
 for(let j=0;j<=n*20;j++){const t=j/(n*20),ang=t*n*TAU;P.push([dcSprR*Math.cos(ang),a+(b-a)*t,dcSprR*Math.sin(ang)])}
 for(let j=0;j<=36;j++){const t=-PI*.5+5.20*j/36;P.push([hookR*Math.cos(t),dcSpringLen+hookR*Math.sin(t),0])}
 springWireTube(dcLinearSpring,P,dcSprWire,dcSteel);dcRodAxis(dcLinearSpring,dcSpringA,dcSpringB,[0,1,0])
}
dcAdd('linearspring','linear-return-spring',[],dcLinearSpring,'linear-spring',[0,-100,-82]);
// Continuous closed conveyor belt, genuine tangent contacts with all four
// pulleys, including the moving carriage's reversing idler. The two lacing
// rows and transverse locking pin are individual, removable physical parts.
const dcBeltPulleys=[
 {x:0,z:0,r:54.7,s:1},
 {x:-685,z:129.2,r:16.22425,s:1},
 {x:-285,z:68,r:16.22425,s:-1},
 {x:-373.26,z:24.67,r:16.22425,s:1}
];
const dcBeltY=103.7,dcBeltHalfY=26.4,dcBeltT=2.05;
function dcBeltTangent(A,B){
 const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz),vx=dx/L,vz=dz/L,
  d=(A.s*(A.r+dcBeltT*.5)-B.s*(B.r+dcBeltT*.5))/L,h=Math.sqrt(Math.max(0,1-d*d)),
  // Both circles are offset to the right of the forward tangent for CCW wrap.
  nx=d*vx+h*vz,nz=d*vz-h*vx;
 return {a:[A.x+A.s*(A.r+dcBeltT*.5)*nx,A.z+A.s*(A.r+dcBeltT*.5)*nz],b:[B.x+B.s*(B.r+dcBeltT*.5)*nx,B.z+B.s*(B.r+dcBeltT*.5)*nz]}
}
// Main->front upper tangent must travel left and stay above both pulley axes.
const dcBeltTangents=dcBeltPulleys.map((p,i)=>dcBeltTangent(p,dcBeltPulleys[(i+1)%dcBeltPulleys.length]));
const dcBeltPath=[];
for(let i=0;i<dcBeltTangents.length;i++){
 const T=dcBeltTangents[i],J=(i+1)%4,Q=dcBeltPulleys[J],Next=dcBeltTangents[J],P=dcBeltPulleys[i];
 // Straight top belt is split exactly at the seam (not duplicated overlap).
 const len=Math.hypot(T.b[0]-T.a[0],T.b[1]-T.a[1]),n=Math.ceil(len/4);
 for(let j=0;j<n;j++)dcBeltPath.push({p:T.a.map((a,k)=>a+(T.b[k]-a)*j/n),line:i,u:j/n});
 const a=Math.atan2(T.b[1]-Q.z,T.b[0]-Q.x),b=Math.atan2(Next.a[1]-Q.z,Next.a[0]-Q.x),
  sweep=Q.s>0?((b-a+TAU)%TAU):-((a-b+TAU)%TAU),r=Q.r+dcBeltT*.5,m=Math.ceil(Math.abs(sweep)*r/1.5);
 for(let j=0;j<m;j++){const th=a+sweep*j/m;dcBeltPath.push({p:[Q.x+r*Math.cos(th),Q.z+r*Math.sin(th)],line:-1,u:0})}
}
const dcBeltSeamU=.265,dcBeltSeam=dcBeltTangents[0].a.map((a,k)=>a+(dcBeltTangents[0].b[k]-a)*dcBeltSeamU);
const dcBeltDir=unit([dcBeltTangents[0].b[0]-dcBeltTangents[0].a[0],0,dcBeltTangents[0].b[1]-dcBeltTangents[0].a[1]]),
 dcBeltNorm=[dcBeltDir[2],0,-dcBeltDir[0]];
const dcBeltSeamP=[dcBeltSeam[0],dcBeltY,dcBeltSeam[1]];
function dcBeltV(p,normal,dy,dn){return[p[0]+normal[0]*dn,dcBeltY+dy,p[1]+normal[1]*dn]}
const dcBeltMesh=[];
{
 const path=dcBeltPath.filter(q=>!(q.line===0&&Math.abs(q.u-dcBeltSeamU)<.010));
 const idx=path.findIndex(q=>q.line===0&&q.u>dcBeltSeamU);
 // Explicit two ends at the gap (~1.9 mm model), then go around the loop.
 const gap=1.1,from={p:[dcBeltSeam[0]+dcBeltDir[0]*gap,dcBeltSeam[1]+dcBeltDir[2]*gap]},to={p:[dcBeltSeam[0]-dcBeltDir[0]*gap,dcBeltSeam[1]-dcBeltDir[2]*gap]};
 const P=[from,...path.slice(idx),...path.slice(0,idx),to].map(q=>q.p),N=P.map((p,i)=>{
  const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],v=unit([b[0]-a[0],0,b[1]-a[1]]);
  return[v[2],-v[0]]
 });
 const section=[[-dcBeltHalfY+.20,dcBeltT*.5],[-dcBeltHalfY,dcBeltT*.5-.18],[-dcBeltHalfY,-dcBeltT*.5+.18],[-dcBeltHalfY+.20,-dcBeltT*.5],[dcBeltHalfY-.20,-dcBeltT*.5],[dcBeltHalfY,-dcBeltT*.5+.18],[dcBeltHalfY,dcBeltT*.5-.18],[dcBeltHalfY-.20,dcBeltT*.5]];
 const V=(i,j)=>dcBeltV(P[i],N[i],...section[j]);
 for(let i=0;i<P.length-1;i++)for(let j=0;j<section.length;j++){
  const k=(j+1)%section.length;quad(dcBeltMesh,V(i,j),V(i+1,j),V(i+1,k),V(i,k),j===3?[.145,.15,.155]:dcRubber)
 }
 for(let j=1;j<section.length-1;j++){tri(dcBeltMesh,V(0,0),V(0,j),V(0,j+1),[.22,.22,.20]);tri(dcBeltMesh,V(P.length-1,0),V(P.length-1,j+1),V(P.length-1,j),[.22,.22,.20])}
}
dcAdd('drivebelt','conveyor-belt-loop',[],dcBeltMesh,'belt-remove',[0,0,180]);
function dcSeamV(d,dy,n){return dcBeltSeamP.map((a,i)=>a+dcBeltDir[i]*d+(i===1?dy:0)+dcBeltNorm[i]*n)}
for(const [id,count,side] of [['beltlace18',18,-1],['beltlace19',19,1]]){
 const B=[],pitch=(2*dcBeltHalfY-2.7)/18;
 for(let j=0;j<count;j++){
 const y=(j-(count-1)/2)*pitch,pts=[];
 // Clipper wire hooks: prongs driven into both belt faces and the loop
 // bends around the common hinge pin in the open seam.
 pts.push(dcSeamV(side*4.9,y-.18,-.35),dcSeamV(side*3.9,y-.16,-1.13),dcSeamV(side*1.8,y-.06,-1.13));
 for(let k=0;k<=28;k++){const a=-PI*.5+PI*k/28;pts.push(dcSeamV(side*(-.25+.88*Math.cos(a)),y,.88*Math.sin(a)))}
 pts.push(dcSeamV(side*1.8,y+.06,1.13),dcSeamV(side*3.9,y+.16,1.13),dcSeamV(side*4.9,y+.18,.35));
 springWireTube(B,pts,.26,dcMach);
 }
 dcAdd(id,id+'-row',['drivebelt'],B,'belt-lacing',[side*38,0,100]);
}
const dcLacePin=[];
{
 const [x,,z]=dcBeltSeamP;dcTube(dcLacePin,x,z,dcBeltY-dcBeltHalfY-1.2,dcBeltY+dcBeltHalfY+1.2,.47,0,dcMach,.08)
}
dcAdd('beltlacepin','belt-lacing-transverse-pin',['drivebelt'],dcLacePin,'belt-pin',[0,94,0]);



for(const v of driveCamRegistry)v.geo=new Float32Array(v.geo);
return {driveCamRegistry,driveCamCatalog};
})();
const {frontCarriageExtra,frontCarriageCatalog}=(()=>{
// OEM 400-088-121 rev Jan 2012, figs 6-6 and 6-7: moving carriage.
// Transverse orientation and tube axis agree with corrected fixed 070006688.
// Unpublished dimensional estimates are matched to the extant assembly,
// while standardized hardware preserves the stated fractional-inch size.
const frontCarriageExtra=[];
const fcSlide=[-270,0,48.6],fcYY=[62.05,145.35],fcY=103.7,
 fcX=-685,fcZ=129.2,fcTubeR=4.15,fcIncl=.18,fcCos=1/Math.hypot(1,fcIncl),
 fcT=[-fcCos,0,fcIncl*fcCos],fcV=[fcIncl*fcCos,0,fcCos],
 fcTubeZ=x=>72.4875-.18*(x+414.3466),
 fcCast=[.68,.70,.71],fcMach=[.75,.76,.77],fcDark=[.23,.25,.27],
 fcBlack=[.18,.20,.22],fcWireCol=[.62,.65,.67],fcBronze=[.57,.37,.18],
 fcGroup=['frontcarriage'],fcNested=['frontcarriage','frontcasting'];
function fcAdd(key,id,geo,stage,off,groups=fcNested,moves=[]){
 frontCarriageExtra.push({key,id,geo,groups:groups.slice(),stage,off,
  moves:[{stage:'moving-carriage-slide',off:fcSlide.slice(),onlyGroup:true},...moves]});
}
function fcTransform(b,o,U,V=fcV,W=null){ // local Y -> U, local X -> V, local Z -> W
 if(!W)W=cross(V,U);
 return fastMap(b,p=>o.map((x,i)=>x+V[i]*p[0]+U[i]*p[1]+W[i]*p[2]),
  n=>o.map((_,i)=>V[i]*n[0]+U[i]*n[1]+W[i]*n[2]));
}
function fcRing(ro,ri,L,col=fcDark,edge=fcMach,bev=.22){
 const b=[],e=Math.min(bev,(ro-ri)/3,L/3);
 cylinder(b,ro-e,ro,-L/2,-L/2+e,col);
 cylinder(b,ro,ro,-L/2+e,L/2-e,col);
 cylinder(b,ro,ro-e,L/2-e,L/2,col);
 if(ri){cylinder(b,ri+e,ri,-L/2,-L/2+e,edge,true);
  cylinder(b,ri,ri,-L/2+e,L/2-e,edge,true);
  cylinder(b,ri,ri+e,L/2-e,L/2,edge,true)}
 annulus(b,ro-e,ri?ri+e:0,-L/2,edge,false);
 annulus(b,ro-e,ri?ri+e:0,L/2,edge,true);
 return b;
}
function fcRingY(x,y,z,ro,ri,L,col=fcDark,edge=fcMach,e=.22){
 return fcTransform(fcRing(ro,ri,L,col,edge,e),[x,y,z],[0,1,0],[1,0,0],[0,0,1]);
}
function fcRingZ(x,y,z,ro,ri,L,col=fcDark,edge=fcMach,e=.22){
 return fcTransform(fcRing(ro,ri,L,col,edge,e),[x,y,z],[0,0,1],[1,0,0],[0,-1,0]);
}
function fcPlate(P,H,lo,hi,col=fcCast,bev=.35){
 const at=frontLocal.length;frontPlate([P,...H],lo,hi,p=>p,n=>n,col,bev);
 return frontLocal.splice(at);
}
function fcShape(P,H,lo,hi,col=fcCast,bev=.35){
 return fcPlate(roundContour(P,1.1),H.map(h=>castCircle(...h,64)),lo,hi,col,bev);
}
// A fully bounded transverse cross-drill in the steel tubes and cast collars.
function fcDrilled(ro,ri,L,holes,hr,col,edge=fcMach){
 const b=[];
 for(const r of [ro,ri]){
  const inside=r===ri,sg=inside?-1:1;let y=-L/2;
  for(const hole of holes){
   const h=typeof hole==="number"?hole:hole.h,R=typeof hole==="number"?hr:hole.r,A=typeof hole==="number"?0:hole.a,da=Math.asin(R/r);
   cylinder(b,r,r,y,h-R,col,inside);
   cylinder(b,r,r,h-R,h+R,col,inside,A+da,A+PI-da);
   cylinder(b,r,r,h-R,h+R,col,inside,A+PI+da,A+TAU-da);
   for(const a0 of [A,A+PI]){
    const pt=t=>{const u=Math.cos(t),v=Math.sin(t),q=1/Math.max(Math.abs(u),Math.abs(v)),a=a0+Math.asin(R*u/r),A=a0+Math.asin(R*u*q/r);
     return {p:pos(r,a,h+R*v),P:pos(r,A,h+R*v*q),n:rad(a,sg),N:rad(A,sg)}};
    for(let j=0;j<64;j++){const a=pt(j*TAU/64),c=pt((j+1)*TAU/64);quad(b,a.p,a.P,c.P,c.p,col,a.n,a.N,c.N,c.n)}
   }
   y=h+R;
  }
  cylinder(b,r,r,y,L/2,col,inside);
 }
 for(const hole of holes)for(const s of [-1,1])for(let j=0;j<64;j++){
  const h=typeof hole==="number"?hole:hole.h,R=typeof hole==="number"?hr:hole.r,A=typeof hole==="number"?0:hole.a;
  const a=j*TAU/64,c=(j+1)*TAU/64,p=(r,t)=>{const x=s*Math.sqrt(r*r-(R*Math.cos(t))**2),z=R*Math.cos(t);return [x*Math.cos(A)-z*Math.sin(A),h+R*Math.sin(t),x*Math.sin(A)+z*Math.cos(A)]};
  quad(b,p(ro,a),p(ri,a),p(ri,c),p(ro,c),edge);
 }
 annulus(b,ro,ri,-L/2,edge,false);annulus(b,ro,ri,L/2,edge,true);
 return b;
}
const fcPinR=.1875*fastIn/2-.035,fcPinL=.875*fastIn,
 fcTubeMid=(-685-276)/2,fcTubeL=409/fcCos;
const fcTubePt=(x,y)=>[x,y,fcTubeZ(x)];
for(let i=0;i<2;i++){
 const y=fcYY[i],b=fcDrilled(fcTubeR,fcTubeR-.88,fcTubeL,[...(i===0?[{h:(fcTubeMid+280)/fcCos,r:2.45,a:PI/2}]:[]),...[-285,-675].map(x=>(fcTubeMid-x)/fcCos)],fcPinR+.065,fcDark,fcMach);
 fcAdd('fc-tube-'+i,'movingcarriagetube',fcTransform(b,fcTubePt(fcTubeMid,y),fcT,fcV,[0,1,0]),'moving-tubes',[-70,i?42:-42,12.6],fcGroup);
 for(const [j,x] of [[0,-675],[1,-285]]){
  const pin=fcTransform(slottedPinMesh(fcPinL,fcPinR,.51,.22),fcTubePt(x,y),fcV,fcT,[0,1,0]);
  fcAdd('fc-tube-pin-'+i+'-'+j,'shaftrollpin',pin,'moving-tube-pins',fcV.map(v=>v*(j===0?35:31)),fcGroup);
 }
}
// 070006055 cast bridge: OEM photo and fig 6-7 show asymmetric
// reinforced end cheeks, two thin outward ears and two integral
// mounting eyes along a narrow raised web. Keep all existing bore axes.
{
 const b=[],z=fcTubeZ(-675);
 const flat=(P,H,z,Z,bev=.38)=>fcTransform(fcShape(P,H,z,Z,fcCast,bev),[0,0,0],[0,0,1],[1,0,0],[0,1,0]);
 for(let i=0;i<2;i++){
  const y=fcYY[i],d=i?1:-1;
  b.push(...fcTransform(fcDrilled(6.65,fcTubeR+.08,18/fcCos,[0],fcPinR+.095,fcCast,fcMach),[-675,y,z],fcT,fcV,[0,1,0]));
  b.push(...fcRingY(fcX,y,fcZ,8.8,5.92,10.2,fcCast,fcMach,.60));
  // Tapered outer cheek joins the two separate tubular seats without blocking either bore.
  b.push(...fcShape([[-682,z+5],[-676,z+6.5],[-667,z+4],[-663,z+11],[-665,z+14],[-675,z+15],[-684,z+9]],[],
    Math.min(y+d*5.05,y+d*8.4),Math.max(y+d*5.05,y+d*8.4),fcCast,.65));
  const Y=y-d*8.3,ey=-675;
  // Integrated horizontal bumper eye. The drilled open bore continues
  // through the entire flat ear, with a light rounded lip.
  const earP=[[-681,y-d*3.2],[-679,Y-d*4.0],[-675,Y-d*5.0],[-670,Y-d*3.5],[-669,Y+d*3],[-668,y-d*2.2]];
  b.push(...flat(earP,[[ey,Y,2.44]],z+6.5,z+10.35,.34));
  b.push(...fcRingZ(ey,Y,z+10.85,3.9,2.44,1.0,fcCast,fcMach,.24));
  // The side with the clamp has a real raised drilled collar; opposite
  // end has a lighter web ear, as in the casting photographs.
  const cx=fcX+4.8, cy=y, cz=fcZ-2.9;
  if(i){
   b.push(...fcRingZ(cx,cy,cz,4.45,runThreadMajor+.12,6.5,fcCast,fcMach,.42));
   b.push(...flat([[cx+3.1,cy-3.4],[-665,cy-4],[-664,cy+4],[cx+3.1,cy+3.4]],[],cz-2.8,cz+2.8,.40));
  } else {
   b.push(...flat([[-673,y-9.2],[-667,y-9.6],[-663,y-6],[-662,y-1],[-667,y+2],[-671,y-2]],
     [[-667,y-4.5,2.35]],z+8.3,z+12.15,.45));
  }
 }
 // Channel-shaped cast crossbar, two integral upper mounting bosses;
 // its end blocks blend into the curved cheeks.
 const lo=fcYY[0]-2.5,hi=fcYY[1]+2.5;
 const Q=[[-671,lo+3],[-668,lo],[-662,lo+1],[-661,lo+6],[-663,hi-5],[-666,hi],[-670,hi-2]];
 const H=[[-666,95,1.88],[-666,112,1.88]];
 b.push(...flat(Q,H,130.15,133,.35));
 b.push(...flat([[-668.5,lo+3],[-664.3,lo+3],[-664.3,hi-3],[-668.5,hi-3]],H,119.5,130.2,.18));
 b.push(...flat([[-671,lo+3],[-662,lo+3],[-662,hi-3],[-671,hi-3]],H,117.5,119.7,.38));
 for(const y of [95,112])b.push(...fcRingZ(-666,y,133.65,3.45,1.88,1.7,fcCast,fcMach,.26));
 fcAdd('fc-casting','frontcarriagecasting',b,'moving-front-cast',[-38,0,6.84]);
}
// 070-006-021 black steel hollow sleeve; bronze inserts and the
// rotating separate 070-006-014 pivot shaft are concentric in it.
const fcSleeveLo=57,fcSleeveHi=150.4,fcShaftR=3.52;
{
 const m=(fcSleeveLo+fcSleeveHi)/2,L=fcSleeveHi-fcSleeveLo,ro=tightTubeR,ri=4.64;
 const b=fcRingY(fcX,m,fcZ,ro,ri,L,fcBlack,fcMach,.24);
 for(const y of [fcSleeveLo+2.65,fcSleeveHi-2.65])b.push(...fcRingY(fcX,y,fcZ,ri,fcShaftR+.07,5.3,fcBronze,fcBronze,.17));
 fcAdd('fc-transverse-sleeve','frontcarriagesleeve',b,'moving-front-sleeve',[0,155,0]);
}
const fcKeyHalf=.09375*fastIn/2,fcKeyRad=.50*fastIn/2,
 fcKeySeat=Math.sqrt(fcShaftR**2-fcKeyHalf**2),fcKeyOuter=fcKeySeat+.042*fastIn,
 fcKeyCentre=fcKeyOuter+fcKeyRad-.194*fastIn,fcKeyLength=.531*fastIn,
 fcKeyCY=[52.55,154.85];
function fcKeyHole(x,z,R){
 const a=Math.asin(fcKeyHalf/R),P=[[x+Math.sqrt(R*R-fcKeyHalf*fcKeyHalf),z+fcKeyHalf]];
 for(let j=1;j<=64;j++){const t=a+(TAU-2*a)*j/64;P.push([x+R*Math.cos(t),z+R*Math.sin(t)])}
 P.push([x+fcKeyOuter+.09,z-fcKeyHalf],[x+fcKeyOuter+.09,z+fcKeyHalf]);
 return P;
}
{
 // 907-000-100 is the OEM #403 high-profile Woodruff (half-moon)
 // key, .09375 x .50 inch. Seat cut follows its circular cutter.
 const b=[],lo=47.5,hi=159.9,R=fcShaftR,h=fcKeyHalf,
 floor=y=>{let v=R;for(const c of fcKeyCY){const d=y-c;if(Math.abs(d)<fcKeyRad)v=Math.min(v,fcKeyCentre-Math.sqrt(fcKeyRad*fcKeyRad-d*d))}return v};
 const x0=Math.sqrt(R*R-h*h),a=Math.asin(h/R);
 // Open cylinder except for the small angular strip over each keyway.
 cylinder(b,R,R,lo+.25,hi-.25,fcDark,false,a,TAU-a);
 for(let k=0;k<200;k++){
  const u=lo+.25+(hi-lo-.5)*k/200,v=lo+.25+(hi-lo-.5)*(k+1)/200,
   X=Math.min(x0,floor(u)),Y=Math.min(x0,floor(v));
  // Curved cavity floor and two vertical sidewalls of the milled seat.
  if(X<x0-.005||Y<x0-.005){
   quad(b,[X,u,-h],[X,u,h],[Y,v,h],[Y,v,-h],fcMach,[1,0,0]);
   quad(b,[X,u,h],[x0,u,h],[x0,v,h],[Y,v,h],fcMach,[0,0,-1]);
   quad(b,[x0,u,-h],[X,u,-h],[Y,v,-h],[x0,v,-h],fcMach,[0,0,1]);
  }else cylinder(b,R,R,u,v,fcDark,false,-a,a);
 }
 cylinder(b,R-.25,R,lo,lo+.25,fcDark);
 cylinder(b,R,R-.25,hi-.25,hi,fcDark);
 annulus(b,R-.25,0,lo,fcMach,false);annulus(b,R-.25,0,hi,fcMach,true);
 fcAdd('fc-pivot-shaft','frontpivotshaft',fcTransform(b,[fcX,0,fcZ],[0,1,0],[1,0,0],[0,0,1]),'moving-front-pivot',[0,-152,0]);
 for(let i=0;i<2;i++){
  const y=fcKeyCY[i],lim=Math.acos((fcKeyCentre-fcKeySeat)/fcKeyRad),P=[];
  for(let j=0;j<=48;j++){const t=-lim+2*lim*j/48;P.push([fcX+fcKeyCentre-fcKeyRad*Math.cos(t),y+fcKeyRad*Math.sin(t)])}
  // Hi-Pro: two anti-rock feet outside the curved cutter seat.
  P.push([fcX+fcKeySeat,y+fcKeyLength/2],[fcX+fcKeyOuter,y+fcKeyLength/2-.15],
    [fcX+fcKeyOuter,y-fcKeyLength/2+.15],[fcX+fcKeySeat,y-fcKeyLength/2]);
  const k=fcPlate(P,[],-fcKeyHalf,fcKeyHalf,fcDark,.065);
  fcAdd('fc-pivot-key-'+i,'frontpivotkey',fcTransform(k,[0,0,fcZ],[0,0,1],[1,0,0],[0,1,0]),'moving-front-keys',[17,0,0]);
 }
}
// Same 070-006-011 pulley mesh already validated in tightener. Reuse
// actual vertices (rather than approximating a second SKU).
{
 const p=carriageMap([uc,tS,tV]);p[0]*=-1;
 const b=fastMap(tightParts.tightroller.slice(),q=>[q[0]-p[0]+fcX,q[1]-p[1]+fcY,q[2]-p[2]+fcZ],n=>n);
 fcAdd('fc-front-pulley','tightroller',b,'moving-front-pulley',[-42,0,-36]);
}
// 070006016/015 OEM service photo, 400-088-121 fig 6-7, and
// 400-088-012B field-replacement parts. Silver ribbed castings with
// four METAL track bearings on the distal portion. Bearing 000026251,
// #10-32 truss screw 813540082 and external tooth washer 957100002
// are separately selectable, actual service components (not nylon).
const fcArmY=[53,154.4];
// Independently digitized from the OEM RH measured face / angled views
// and the LH casting photo, maintaining the common far contact position.
// RH roller bank is closer to the free end; LH has a longer roller bank.
const fcArmRolls=[
 [89,109,129,149].map(u=>[fcX-u,fcZ+.17*u+5.7]),
 [74,99,124,149].map(u=>[fcX-u,fcZ+.17*u+5.7])
];
const fcTripR=.875*fastIn/2,fcTripThread=.190*fastIn/2,fcTripPitch=fastIn/32,
 fcTripRoot=fcTripThread-.61*fcTripPitch;
function fcTripBearing(){
 const B=[],silver=[.70,.72,.74],mach=[.79,.81,.82],shadow=[.23,.24,.25],
  R=fcTripR,rim=6.35,inner=5.10;
 // Crowned, rounded steel outer race, no painted nylon tire.
 const profile=[[-2.50,R-1.25],[-2.26,R-.65],[-1.60,R-.23],[-.75,R],[.75,R],[1.60,R-.23],[2.26,R-.65],[2.50,R-1.25]];
 for(let k=0;k<profile.length-1;k++)cylinder(B,profile[k][1],profile[k+1][1],profile[k][0],profile[k+1][0],silver);
 cylinder(B,rim,rim,-2.50,2.50,mach,true);
 annulus(B,R-1.25,rim,-2.50,mach,false);annulus(B,R-1.25,rim,2.50,mach,true);
 // dark separation ring between the stationary threaded center and rotating outer race.
 cylinder(B,rim-.025,rim-.025,-2.05,2.05,shadow,true);
 annulus(B,rim-.025,inner,-1.60,shadow,false);annulus(B,rim-.025,inner,1.45,shadow,true);
 // Open polished bearing race: individual exposed steel balls in the
 // annular gap, as on the actual factory rollers and service bearing.
 const raceR=(rim+inner)/2,ballR=.58,ballY=1.89;
 for(let i=0;i<14;i++){
  const a=TAU*(i+.5)/14,c=[raceR*Math.cos(a),ballY,raceR*Math.sin(a)];
  const pt=(t,h)=>[c[0]+ballR*Math.cos(t)*Math.cos(h),c[1]+ballR*Math.sin(h),c[2]+ballR*Math.sin(t)*Math.cos(h)];
  for(let k=0;k<8;k++)for(let j=0;j<12;j++){
   const h=-PI/2+PI*k/8,H=-PI/2+PI*(k+1)/8,t=TAU*j/12,T=TAU*(j+1)/12,
    A=pt(t,h),C=pt(T,h),D=pt(T,H),E=pt(t,H);
   quad(B,A,C,D,E,[.78,.80,.82],unit(sub(A,c)),unit(sub(C,c)),unit(sub(D,c)),unit(sub(E,c)));
  }
 }
 // Raised concentric hub at the rear, as visible on reverse-side product photo.
 cylinder(B,3.15,3.40,-3.90,-3.62,mach);cylinder(B,3.40,3.40,-3.62,-2.60,mach);
 cylinder(B,3.40,inner,-2.60,-2.20,mach);cylinder(B,inner,inner,-2.20,1.65,mach);
 annulus(B,3.15,fcTripThread+.12,-3.90,mach,false);
 ringSurface(B,-3.90,1.65,(y,a)=>Math.max(fcTripThread+.055-Math.min(y+3.90,1.65-y)*1.4,
   fastThreadRadius(y,a,fcTripPitch,-3.90,fcTripRoot+.07,fcTripThread+.07)),silver,120,72,true);
 // Front inner plate contains a genuine diametral driver slot interrupted
 // by its threaded bore. The two side walls and two slot floors are solid.
 const w=.47,ri=fcTripThread+.07,ao=Math.asin(w/inner),ai=Math.asin(w/ri),
  lo=1.65,hi=2.36;
 for(const h of [0,PI]){
  const oa=h+ao,ob=h+PI-ao,ia=h+ai,ib=h+PI-ai;
  cylinder(B,inner,inner,lo,hi,mach,false,oa,ob);
  cylinder(B,ri,ri,lo,hi,mach,true,ia,ib);
  for(let j=0;j<72;j++){const u=j/72,v=(j+1)/72;quad(B,pos(ri,ia+(ib-ia)*u,hi),pos(inner,oa+(ob-oa)*u,hi),pos(inner,oa+(ob-oa)*v,hi),pos(ri,ia+(ib-ia)*v,hi),mach,[0,1,0]);}
  const k=Math.cos(h),X=(r,z)=>k*Math.sqrt(r*r-z*z);
  for(const sign of [-1,1]){const z=sign*w;quad(B,[X(ri,z),lo,z],[X(inner,z),lo,z],[X(inner,z),hi,z],[X(ri,z),hi,z],mach,[0,0,-sign]);}
  for(let j=0;j<24;j++){const z=-w+2*w*j/24,Z=-w+2*w*(j+1)/24;quad(B,[X(ri,z),lo,z],[X(inner,z),lo,z],[X(inner,Z),lo,Z],[X(ri,Z),lo,Z],mach,[0,1,0]);}
 }
 return B;
}
function fcTripScrew(){
 const B=[],steel=[.68,.71,.74],mach=[.77,.80,.83],r=fcTripThread,
  L=.5*fastIn,head=3.65,w=.47,l=1.72;
 const recess=a=>Math.max(Math.min(l/Math.max(.00001,Math.abs(Math.cos(a))),w/Math.max(.00001,Math.abs(Math.sin(a)))),Math.min(w/Math.max(.00001,Math.abs(Math.cos(a))),l/Math.max(.00001,Math.abs(Math.sin(a)))));
 cylinder(B,2.35,3.04,-1.68,-1.42,mach);cylinder(B,3.04,head,-1.42,-.55,mach);cylinder(B,head,head-.19,-.55,0,steel);
 radialFace(B,-1.68,recess,()=>2.35,mach,144,false);
 ringSurface(B,-1.68,-.76,(y,a)=>recess(a)*(1-.35*(y+1.68)/.92),steel,8,72,true);
 radialFace(B,-.76,()=>0,a=>.65*recess(a),steel,144,false);
 annulus(B,head-.19,r,0,mach,true);
 fastMaleThread(B,0,L,fcTripRoot,r,fcTripPitch,0,steel);
 annulus(B,fcTripRoot,0,L,steel,true);return B;
}
function fcTripLockwasher(){
 const P=[],R=3.12,rr=2.48,N=10;
 // Ten external radial teeth; one continuous #10 through bore.
 for(let k=0;k<N;k++)for(const [t,r] of [[-.37,rr],[-.22,R],[.22,R],[.37,rr]]){const a=TAU*(k+t)/N;P.push([r*Math.cos(a),r*Math.sin(a)]);}
 return fcPlate(P,[castCircle(0,0,fcTripThread+.10,72)],0,.48,[.65,.68,.71],.055);
}
const fcTripWheel=fcTripBearing(),fcTripBolt=fcTripScrew(),fcTripWasher=fcTripLockwasher();
// Root is a true two-axis bored casting; the pivot-key recess and
// perpendicular clamp bore actually remove material rather than being
// painted circles. The RH triangular eye and LH short flat tail have
// independent outlines. The rest of each arm is a tapered rounded spine.
function fcArmRootBuild(i,Y){
 const B=[],rh=i===0;
 const P=roundContour(rh?
  [[-10,-4.8],[-11,-1],[-10,4.4],[-7.8,7],[-1.8,7.0],[1.0,11.2],[2.9,17.8],[5.0,20.0],[9.4,18.9],[12.0,14.9],[17.0,10.1],[20,6.0],[24,5.1],[24,.0],[18,-2.7],[13,-4.1],[2,-7.4],[-6.9,-6.8]]:
  [[-22,-1.8],[-21.2,1.7],[-17.5,3.0],[-11,4.2],[-6.2,6.6],[-1.2,7.0],[8,5.7],[17,5.1],[23,5.3],[24,1.8],[20,-1.9],[13,-4.1],[5,-6.0],[-3,-6.9],[-11,-4.2],[-20,-3.1]],1.0);
 const smoothMin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
 const edges=P.map((b,j)=>{const a=P[(j+P.length-1)%P.length],dx=b[0]-a[0],dz=b[1]-a[1];return [a[0],a[1],b[1],dx,dz,1/(dx*dx+dz*dz||1)]});
 const poly=(u,z)=>{let inside=false,d=1e9;for(const e of edges){
  const [x,y,Y,dx,dz,inv]=e,X=u-x,Z=z-y,t=Math.max(0,Math.min(1,(X*dx+Z*dz)*inv)),A=X-dx*t,C=Z-dz*t;
  d=Math.min(d,A*A+C*C);
  if((y>z)!==(Y>z)&&u<dx*(z-y)/dz+x)inside=!inside;
 }return (inside?-1:1)*Math.sqrt(d)};
 const roundIntersect=(a,b,r)=>Math.min(Math.max(a+r,b+r),0)+Math.hypot(Math.max(a+r,0),Math.max(b+r,0))-r;
 const sdf=([u,y,z])=>{
  // Thin sloped eye at the 10-pin cable attachment: align its faces to
  // the already-installed ball stud shoulder and retaining nut.
  const q=rh?Math.max(0,Math.min(1,(z-6.6)/8.5)):0,tail=rh?0:Math.max(0,Math.min(1,(-u-8)/13)),
   h=2.3-1.28*q-.8*tail,mid=1.52*q;
  let S=roundIntersect(poly(u,z),Math.abs(y-mid)-h,.28);
  S=smoothMin(S,roundIntersect(Math.hypot(u,z)-6.65,Math.abs(y)-3.75,.34),.7);
  // Clamp bore opening runs vertically through the offset boss.
  S=smoothMin(S,roundIntersect(Math.hypot(u+4.8,y)-3.72,Math.abs(z+1.5)-5.58,.4),.65);
  const bore=Math.hypot(u,z)-(fcShaftR+.10),
   key=Math.max(-u-fcKeyOuter-.09,u,Math.abs(z)-fcKeyHalf-.04),
   clamp=Math.hypot(u+4.8,y)-(runThreadMajor+.10);
  S=Math.max(S,-Math.min(bore,key),-clamp);
  if(rh)S=Math.max(S,1.85-Math.hypot(u-6,z-16.3));
  return S;
 };
 // A small local isosurface avoids mutually intersecting solid collars.
 const lo=[rh?-12.5:-23.5,-5,-9],hi=[32.5,5.4,rh?21.5:9.5],step=.52,N=lo.map((q,k)=>Math.ceil((hi[k]-q)/step)),
  axis=lo.map((l,k)=>Array.from({length:N[k]+1},(_,j)=>l+j*(hi[k]-l)/N[k])),
  index=(a,b,c)=>(a*(N[1]+1)+b)*(N[2]+1)+c, field=new Float32Array((N[0]+1)*(N[1]+1)*(N[2]+1)),
  at=(a,b,c)=>[axis[0][a],axis[1][b],axis[2][c]],toWorld=q=>[fcX-q[0],Y+q[1],fcZ+q[2]],
  grad=p=>unit([0,1,2].map(k=>{let a=p.slice(),b=p.slice();a[k]+=.035;b[k]-=.035;return sdf(a)-sdf(b)})),
  normal=n=>[-n[0],n[1],n[2]];
 for(let a=0;a<=N[0];a++)for(let b=0;b<=N[1];b++)for(let c=0;c<=N[2];c++)field[index(a,b,c)]=sdf(at(a,b,c));
 const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  tets=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]];
 function emit(A,C,D){
  let a=toWorld(A),c=toWorld(C),d=toWorld(D),n=normal(grad(A)),m=normal(grad(C)),k=normal(grad(D));
  if(dot(cross(sub(c,a),sub(d,a)),n)<0)tri(B,a,d,c,fcCast,n,k,m);else tri(B,a,c,d,fcCast,n,m,k);
 }
 for(let a=0;a<N[0];a++)for(let b=0;b<N[1];b++)for(let c=0;c<N[2];c++){
  const v=corners.map(q=>field[index(a+q[0],b+q[1],c+q[2])]);if(v.every(x=>x>=0)||v.every(x=>x<0))continue;
  const pp=corners.map(q=>at(a+q[0],b+q[1],c+q[2]));
  const lerp=(i,j)=>{const t=v[i]/(v[i]-v[j]);return pp[i].map((x,k)=>x+t*(pp[j][k]-x))};
  for(const T of tets){const I=T.filter(j=>v[j]<0),O=T.filter(j=>v[j]>=0);if(!I.length||!O.length)continue;
   if(I.length===1)emit(...O.map(j=>lerp(I[0],j)));
   else if(O.length===1)emit(...I.map(j=>lerp(j,O[0])));
   else {const A=lerp(I[0],O[0]),C=lerp(I[0],O[1]),D=lerp(I[1],O[1]),E=lerp(I[1],O[0]);emit(A,C,D);emit(A,D,E)}
  }
 }
 return B;
}
// Offline simplification of fcArmRootBuild (0.01-unit coordinates,
// signed-byte normals, indexed triangle lists). Avoid running the
// local isosurface solver on a mobile device every time the viewer loads.
const fcArmRootData=[[2344,"GwQ//+H+dt3gEARG/7j+eenfCAQd//P+OpHsKAQv/yb/ab3pLgRE/yr/e/PkDgQb/yP/LIn5MwQk/3T/W6jzEgQa/13/G4T4QQRG/7f/fe0DNQQi/7n/V6MDLQQq/x4AYbAPDwQa//L/FoMELQRD/0QAfPAWCgQa/ykAGoQBCQQa/1wALYoJIAQ3/3gAbsUVBwQc/5IAQpQMFwRB/7oAeuIVMgSwACkAeh4TPARE/+v/fewPPwRH/3z/fe7yPwSwAIP/eCj0NQSwAEr/eCTpQQSwALf/eSgCPASwAOv/eSQNDgSvAOkAeCIaIwSxAAD/ehblEgSvAMH+cyfcKQSvAFkAexYWEwTUAOj+U1PRFATlABj/S2XvFQTmAE7/QW37FgTlAH//O3H9GQTkAOT/Vl4CFQTmACEAP24EFATlAFMASGgJEwTfAIUAVF0VEwTEALsAbDwe6QM+/0X+at3D1wMd/1T+NZHf+QMq/3z+YbTg/wNE/3v+ePHZ3gMa/4v+HIT4AgQi/8L+TZ3u4QMa//P+BoH93gMa/+cACoECAwQg/9QAUJ8PDQRG//AAe+oX9wMs/0gBZLQV1wMa/ysBGYQF1QMa/14BKokM7QM8/4UBc9ck+wND/1EBe/Ea6gOyAEX+bhfF7QOwAIYBeBEn2ANG/7kBcO45AASxAH3+dSTd/gOwAD4Beh4W2wOuALEBbxk53wOwADf+WyKu3wPdAE3+SFXE4QPmAH/+QWzz4gPmALL+OXL74wPmAOT+I3nz6gPmABH/CX746gPmAIkACX8D5APmAL4AIXoI5QPkAO4AWlkG4wPlACEBPm4F4QPmAFUBQ2wI3wPeAIYBVFgkuAM5/wf+UdWoxwMn/yr+SKjIpgMa/x/+IYrerAMa/07+CYL4ogMa/5ABA4ECzgMf/7ABR54nogMa/8IBGYUVtQM+//IBZNhD0gNM/yT+Y/KytAOyAAP+TiGhzAOvAB7+YyO5sQOyAPcBZhFJrQPlABj+NmHDrgPmAEv+HnrrugPmAHT+BX/7rgPmAL4BMXMXrAPYAO0BVE82gQM+/979S92gcAMd/+39J5HQlQMm//z9Nqa4ngNP//P9TPObdwMa/xr+CYL3nQMi//YBRJ0obgMe/ycCMpMqfQON/9n9UPydhwPb/+H9VP+hgwNuAN79UASeagMkAMH9ZwW2hQM+/y0CXt1OfQO5ADYCXxlRhAO1AOD9SSigdgPeAOf9PlK2ewPmABf+F3nigAPmAPEBEX0JdwPjACMCP2IyRwNC/7L9WtyuOQMf/779QJ7PXQMr/839OrCwPwMZ/+b9HIbtPwMZ/2gBEIIDbwMa//UBCoIHPAMa/ycCBYEEPAMd/1oCKZArTQNz/6z9bubHagO5/8T9Y/exUwOj/6P9dOnSPwN8/4T9ddzfWQM5/2ACVNJTMgNH/4gCVepcRwPc/0f9WvanQgOt/039XueuUgPc/3f9fPnlWwPe/6f9d/nUSAMVAEf9XAWpWgMNAJ79eQPYRANIAEv9YBOwTgNIAHz9ehTkWANaAK39cRDJQQN+AIH9dSLdYQOvAMb9TSmkRwO1ALH9XjG7TQO8AG0CWR1WRwPmAOT9LXDYRgPnAAr+FH39rgPmAI0BCX8CRQPnAIgBDH4EQwPmAFkCMmsvEgMN/7H9RZftEAMM/+X9M4z9EAMM/1YBL4oEEQMP/4gBKIoXEwNB/0j9R86jJAMz/4n9Yr/RMANL/4v9bNTODQMZ/70BB4IL2wIa/+4B/4EGCQMb/1wCA4EFJQMv/4sCSMJUCgMf/4sCG5ZAGANw/z79Le+KNgN8/1b9aN3AGwOk/z79LPmJFQPS/zz9EP2CEANE/6ACOORuHAMlADz9EgKCEQO+AKACQBprGwNzAD39JgyHNQOFAFb9aSbDLgOwAIsCUBFhGQOtAEX9TymmMAOvAIf9aTXREQPkAH79XU/cHQPrAKr9Tl/hMgPhALj9TVXKEAPlAIwCKmVADwP0AOn9NXT8DwP0AIMBJncVCQPmAMkBBH8K4wIL/0P9Ocuc0ALp/lj9SKnGDAMU/4L9W63hAwMd/1j9VbvA5wL0/kL/SJf/8wL7/mYARpYA1wLo/uoATZsB3wLv/lYBQJQU3gL5/ooBJI8t3AIV/7sBCYYj4wI+/z39FfWD1QIb/4wCA4ow3QJE/7UCGtN03gJ3/zz97gOC3QJ4/7UCQQht3wKn/7IC/A1+3QKx/zz91AKJ7gLP/60CHQZ83wLZ/60C0BF03QI4AD391PqJ7AI1AK0C//V/3QITAKgCtApl3QJ8ADz98fmC6gJvAK4CIv165gLcAD39JB+K3AKwALUCHQp7+gLiAE39UUa76ALSAKoCHUNo2wLmAI0CBXoiyQIVAUz9RlO+1gIYAX79UGHx3QITAbP9SWj83QITARD/RGv+2wIWAXT/TGb92wIXAUsAUGMC3QIUAcAAR2oC3QITAVMBRGsH3gIMAYYBOGcxzwL9AJ8BH2BM2ALpAMABCXklrQLY/kb9MrmjtALO/nr9SJj15wL0/pL9TJv4tALO/gn/TJr9mQK9/uH+R5f5tQLM/lP/VKH61QLk/rb/U6D/ugLL/rr/Xqr90gLi/k8AT50BvQLR/nIAWaUEoAKy/o4AX6wMwALV/rYAUZ4FmAK3/uEAU6ELrwLK/hoBSJgDugLR/lgBSpsXsQLX/osBPaRAsAIK/zv9De6DyQLw/mgBPZcnxgLz/ogBPKA5qQIU/7gB8ZlJqQJE/zn96RSFqQIc//AB04oGqQIc/4sC3ooiqQJE/7sC9dl4qAJ5/0r9sEe8qwJ1/7sC/xV9qAJ5/4wCnE4AzAKx/0v9kAjFyQKM/0v9pjO3yQKM/1/9lD/qxgK0/339hR70uwKa/379kjXeqQJ6/379oFL3xQKx/6ACly02vAKb/6oCyzVn0ALf/0v9iwfQ0ALg/5gCiRIn0QIUAEr9i/vP0QIUAJgCi/owywJIAEv9j9/PxwJIAH39htz7xwJIAKECmso0tgJ6AEv9qc6ztQJ6AHX9mLrqrgJ/AH79mbf2rQJ/AIoCk78JsAJ5ALcCrt5brgKiADn94t6JqwKFAE39rrDIqwKvALsC6vF8fgLRADj96NyJsQLXALICA09jqQLkAJMC/3UxsAIWAT/9Hi2NrgImAYoBPlpCoQIiAZUBHT1sWwL/AKQB60JqqQI5AX79Q2vvpAI8Ae7+S2b5pwI+ATT/VF/5qgJGAZj/V1z6qwJKARYAWFsBqAJIAWsAWlkKeQJkAeoASmYQpwI7Ae4AT2MKpgI6AXABRWcaeAKk/uX+TZ3tdAKp/rb+RJX2fQKd/hb/UZ/wbwKI/lb/M4zzhwKV/mL/VKLxmgK2/jj/Wab0oQKt/p3/ZLL4dQKF/pj/Jof6jgKQ/q//UZ/7jwKP/kUAT5wGpAKq/hcAZbP/cwKF/lIAH4UDowKu/lQAZbQJaAKG/q8AMowLgAKd/t0AU6EReQKm/h8BTp0PcwKp/lQBQpcdfALV/j79FNOLlQK8/mX9O5XchALK/oYBOI75dQK8/ogBLbVcdQIQ/zn9/BuEdgIO/7QB78BseAJB/0v9t068dwJD/379sGLzdwJD/4cBp1oGeAJD/7kBiyIleAJE/7sCpv1amQJT/0z9rUjBqAJ4/379iCr7kQJc/379o1bxkQJc/6ICqVQneQK9AE/9uKHUhAKxAH79paf+hQKwAIYBn68IhQKwAIsCj8YGhQKwAK8CodNHdQK+AH79t5j+dQK+AH8BuJkPdQLTAK0BwpUcdQLcAOgBidQLdQLcAIsCq60thQLUAK8CuDFcdQLkAJMC0zlodwIXATz9CBODcAIcAZwBDyB6cgLpAMEBAXcsQALmAPIBS2PodQJLAUz9LFy0eAJUAXr9NXPyfAJRAX/+Pm/+iAJMAbT+Q2z7eAJaAeD+R2nzfgJUAScBS2UPcwJXAVkBPW4QdQJMAYgBL1tLdQJVARv+MXX/ZQJdAWP+NHT6cwJwATn/QG30dAJ6AYj/N3L5dgJ6AeP/N3P/dQJ5AVcAOHIDdgJ2AZwAP24JRQKl/kj9HaymQwKZ/nb9IYbzbwKv/lP9LKG5cwKq/n79MYv5PQKX/lD+Koj3cwKq/oH+OI77SgKZ/nr+OpDvOAKE/rb+LIrvWwKN/uP+P5PuPQJ//ur+IIX6ZAKJ/iX/NI3yQgJ//jX/DYL8PgJ//vQAGIMFXQKM/hIBPpIQNgJ//isBIYYKNQKG/lgBL40bUQKn/osBP7ZSRgLW/jz9Au2CYgK7/ooBKrhgRAIQ/zn98iqJRAIO/7UBB4UeZAIi/0790WK/QAIi/0r97nPOSgIm/379y3P2VwIu/3MBxG8RPgIh/5gBzmbGYAIm/4gBxm0gYAIm/54BjC/pQgLdAET906mvVALRAGz9vpT+QgLdAKoBx48EUQLTAKkB1IoPPwLkAPYBmbX7SgLcAOgBxZENPALlAJECnxlOSgLcAIsC5Y0wTwIIATv9/PyBQQIZAaABEv9+QgLwAJQBtuRkPgLrAMEBxgxwPAJMAT79DTGMJgJgAUv9Dm3AQgJnAX79H3rvQAJoARr+JHr8HAJ1AUn+InrzQwJ3AbH+K3bsWAJpAbX+RGv2QgKAAej+LXb4QgKBAR7/IXv7QgKBAVD/XVYAQgKBAYT/43z9QgKBAbn/GXwAQgKBAYQA53wBQgKBAbkAJnkAQgKBAewAIXsFQgJ/ASABLnYNQQJ2AVMBNnAZRAJkAYMBNGc1EAKf/kX9DaCuBgKo/j/9CNyGEAKQ/m/9EITsCAKN/hf+F4P2BwJ+/nz+G4XyDgJ7/r7+DYL7CQJ7/lcBD4IKBQKC/ooBH48yAAKp/rQBRthiAALX/jz9AgmBDgLb/q4BL/J1DAIS/0j9512uDAIS/8QBKzdqDgIH/7wBE75rLQLkAFUB2ocBLALkAIgByZAVLwLkALwBvpkjHwIHATr98xKDDALtAFX954zSDQLtAFYB6oMCDALwAIgB8oouLAL6AJ4ByrBSDgIYAbABMNtwLwL3ALwBk8QaDgJNAawBOBtvKAJjAWD9FHriDgJxAX79DXzoBwJyAez9E378DwKCAX/+G3vyEAKFAcj+D375DgJ+AYcBJHEtOQJaAZcBLUBkDQKFAVYBEn0K1gGd/kP9/Kel3gGM/mr9/4Tm0AGL/un9B4L00QGC/iH+EoTs1wF7/lf+CoL22AF6/k7//YEA2gF6/oP/8IMM2QF6/lYA5oXw2AF6/lcB/oEE0gF9/ooBB4Qa5QGe/scBR8FUzgGN/r4BKZEu+QHc/rwBUQ9h2gHc/tQBTe5j2gEM/0z9CWe22wEO/379An//7wEQ/3799H7/2gEO/4L/Dn4E2wEO/4cB+n8A2gEO/1IA/H/82gEO/7oBIngZ1QEP/+4BVAFf7wEQ/9sB1Qp3wgEGATr9BcuNywH8AE39B5uz2gHyAFj9/4nT2gHyAFH/BoEB2QHyAIL/84IO2QHyAFoA6oTu2gHyAIoAA4H/1gHyAIoBEYMP2gH8AKABLosV+wH3AJsB+oow/AEYAbwBPPBv+wH3ALwBxKI82gH8ALwBKZQ12wEXAdYBS+BiqAFMATz9+SeH4gFRAcsBTSddrAFgAUr99mu92gFpAWb9AHfUzQF0AX79+3zjxAF1Adn9BH7z2gF8ARn+EX3z2wGFAU7+DX712gGGAYD+BX/83AF0AbUBKWRD2wGDAYsBBXwZ2QGGAVUB/38EoQGh/kP977CfpgGS/mv964XnnQGR/r/9+ILvfAGA/gb++4L0pQF8/if+AYH1pgF8/lH/+IEFdgGC/oH/0JIqrAGo/rL/qr1BqwGo/lcAs+KgoQF+/lwA8aKspAF8/owA9oH/mgF9/mMB+IEEngGI/r8BCoQYsAGZ/u4BPaM9sgGn/vgBTtlcogHW/jz9AfmBrAHc/lIAignToQHh/lsA7SCHvAHZ/vABWQBaqQEP/0T9GUGWrAEK/7L/yGkunwEU/43/EC51rAEK/1IAoVLtpgEV/3gAGXrmpgH3/m0A/TCKsgEF//ABXM1HpwEQ/yMCXM9JpgEV/0v9IHTXpAEW/43/Kj1npgEV//cBMXX+rQEYAbH/rrhBrAEYAVUAq9+ozgHwALwBN5QmoQHqAL0BKYgKwAH+ANYBRqMzvwEXAfABXftXwAECAfEBaM83pAHxAPABP6A4rAFJAbL/m/9NrAFKAVUAlxO7sgFPAfgBTyFeowFjAWH973rhiAFuAa3973zspQGDARr+AX7ypAGEAU3++3/8rAF6AbL/umEqowGEAYf/8XwVrAF6AVIAmknt1QGGAVYA8378pQGEAXcA0GzRpgFrAXEAry2pqQF4AbcBBX0XqwFwAeIBLGc8ngFgAf0BPE9P1QGGAYn/+X8EdAGn/kr95qOtdQGc/nr94YfseAGZ/q399ITpZQGE/uz9/4PscgGB/hz/64MJcwGC/lT/0IoHXQGn/p3/rtNWcwGE/l4Aw7OwcgGC/ooAzI32bQGB/sQA54T1KQGJ/rsB/YECkAGL/vABH4woZQGJ/vgBD4QVdQGm/iYCQ8tefAH//qT/6Rx6cwHh/l4AxwSOdgHa/iYCSehlgAEO/zb9FyaJcAEU/2IA0jmYnAEQ/10ANjyeiAH7/iMCSMNVcQEO/08CQ8pdcwEp/039OmracwEp/1D/MnQIdAEo/5v/Cl5VcwEp/4YAH3bccwEp/wgCPW8GdQEi/zYCVV//eQHaAEH9L5vEfwHiAD39LtKTowHqAFP9JJLMcwHXAOj+Q5QCcwHXAIP/+4YjpQHrAB3/IIUBcwHXABz/XqsLcwHXAFD/RJUKnQHrAFL/J4cFnQHsAIH/HpE2dAHlAJX/Ga5edQHYAHwA/oXicQHgAG8Axqe6nwHsAFoACKuioAHqAIsAIob9cwHXALsAJ4j1pQHrAL0AH4UAeAHZACQCMYwNkwHkAPABJ4oYlAHkACMC3IjudQHfAFYCIYYQggHlAFoCHocZdgHkAJICPgRvgwEIATj9CPeCdwEZAaP/6eR6cwHvAF0AxdGafgEZASMCLdZvRQEIAUoCNShscwFMAUH97DGMcwFMAV0AzSGRcwFPAScCQSRncAFXAUv952vAZQFiAX7943jhcgFpAa/983zmdgF7AeT9/X3rdQF/ARr+9374cwF/AVD/43wFcwF/AYP/3nYifAFtAaT/2D5ndwGAAYYA5W/KRQF6AbcArV/uoAGEAVQB+H8DlAGAAYsB+n4ORQF3AbcB/X8EeAF3AegBEX0ScwFwARQCLWBGOgGv/of935DOQgGd/q39/43KOAGM/sj9B4rTPgGH/uf+6oQMPwGH/hz/0Y4ePAGl/lD/ocM7UQGp/nX/lM0rUAGo/oYAlt3DQgGb/qsAo8TCPQGm/q8Ald/EQQGb/rgAsKvPPwGG/ssAy5jNNQGH/vwA4obvPAGG/okB9oECVAGJ/iACJZAuJwGq/lMCOtpqSAHP/j397tKLRQG2/lL90pvDUQHU/nj/iv8wWwH0/pv/pghaLQHs/lMCPdhoPwEQ/zX9Cv6BUgEE/3v/iRQpPQEN/1P/ggkRVwEQ/2v/jSMnYAEk/5b/tEJNUQED/4cAlwa5NwEX/7kAlAG9XQEQ/1cCOsZhRAEI/1oCL7BXRQFC/0P9RUCrRAFH/0r9VVrlPwFL/x7/MnMVPgFH/1P/Dn0QVgEs/23//H0UOAFL/7kAwD+mRgFG/7IAKXPcSgFD/1ICV1wJXQEm/1cCbTEqXQEn/3ECdworQwFJ/5ECZUwPPwEv/4sCZ/5LPwFE/68CYA1TPwFM/+j+Z0oHPwFM/+0AUGL7SwHKADP9LLihUAHjADH9FAiDVAHPAEv9P5TqWgHJAGT9RJX0PQGyALT9VqMAWgHJAOj+RJUGPQGyAIH+VqMBPAGzALX+U6AFPQG0AOb+X7AaVgHMABz/QZgiPwG2AB3/f/b+PwHjAFX/17RdYAHkAGL/GIXpYwHjAIz/SZ/cSAHbALUAobYpQAHhAKsAlNvJPgG1AL4AlroBWgHKANQAKogBPAGzAPEAJIYBWgHJACMCQ5cZPQGyAPEBVqIATgHWAE0CSZwcPwHSAIkCWLs7QQHkAJICQCdnQwEWATr99yWHYAH3AGL/5pE4PwEYAVX/lfNDVAEYAYL/iuQlYwH0AI3/t6UxWwEYAZv/p+xYUAEYAYYAlO+/PwEYAaoAj/nGPwH0AGECJWRGUQFMAUv9zFCsRgFCAU39xUOmOwFQAX391mvLWwFkAZv/ripXUwFsAYMAqzu3MQFgAcUAoTvEOgFMAUkCPRhtTwFpAaj95nfePgFlAbL96nfYQQF5Aeb9+H3pPwF6ARr+93/9QgF6ARj/53wNQwF7AUz/uGQhPQFOAVL/kQg9TwFwAXb/oUksPwFpAboAmknuPwFpAdYAtF3YQgF6AewA833sQwF7ASIB9X8ALwF3AY8B+38CRAF3ARsCF3gkLQFtAUMCKV1NEAGV/qn9EpLCCQGr/pP9A8GS/gCJ/sv9BoL0DAGJ/rX+8YMNCwGM/uj+1JApFQGp/hH/p8JDGQGo/hv/l8ouDQGp/vIAqd6qCwGJ/gIB0Z2/AAGJ/jEB6oTu+wCJ/isCCYIPEgGe/lYCKqZPCgGp/mICL9pwDQHZ/kr906ysDwHH/nb90ZbNBwG5/o/98sCUFgHZ/hX/n/5SCwHc/gz/pgBaKQEm/zL/lhdCFQHZ/l4CN+hwFgED/zf9+N2GEwEJ/xT/of9UIQEu/9gAmAi4DQFC//IAvSWbBgES/4cCGKlZJwE//yz9JhGI3AAm/y399dyH/ABN/yv9DQaCFQE6/xT/wz5dCAFL/wn/2Bd2LQFE//r+WzJKLQFE/xz/63E3OgFJ/yH/y1lJIgFE/+wAmyi+NgEZ/4sCP61JCwFE/74CHNByGgFw/zz9NkWkDwFy/zv9OSuXFAF+/0f9XkfQGQF4/+j+aUQVLQFW//r+X0QxDAFw/wn/LytuLQFW/xz/X0ctIgFh/9YAymvXIQFh/+0A7l6tFQF9/xYBVljiGQF4/4sCZ0oMCgF4/74CRydiCwGP/7X+aEcPCwGP/+j+YE4bCwGP/wD/fwP/CwGP/5oCbTwZDwF5AEb9acPaCwFzAOr+ex35CwFxAIH+dM0AIQGTALX+Z7YGCwFxALX+d+IiCgF6APD+aexEDAF0AB8BRp3bCgF2AA0BQZT0/ABSAF8BeNf/DgF3AIoCasEeCAF8AL4CVMhNIgGbADT9V7zBCwGRACv9G82PKAGxACz9RvmWPAGzAE79WazfJAGXAGb9ZLH9PAGyAIH9VqP/IAGdAOf+XrowCwGuAAr//N97JAGYAA0BWrHXCwGDAPQAAriYCwGwAPQAwOGXPQGyACMBVqP/JAGXAIsCX7UnOwGyACQCX60KOwGzAFMCbb8LOwGwAIsCefglCQGwAL4CQwJsJQHJADD9FvyDCAHkADH9+xuECwHkAAz/ouZSFgHlABL/zfd0KQHkADL/5HkYDQHlAPIAlvO7KwHEAGsCZ9U8KwHEAIsCbRc9DAHlAJcCK2FGCwHYALMCPEdWDwEhAUT95kyeFgEUARX/n/1SCwEYAQz/qgBeBAEhAWQCLxZ05gAFAXgCJj9nKgEtAVD93V2wDAFAAYD972W1FAFGART/nwBS+wBdAfz+rCZXKQFiATL/nixEDwFLAfAAnxCwCgFRAWECLShwCwFtAbL9DHbUFgFvAdX9BHnZCwF3ARn+/X//EgF4AeH+7n0QFAF2ARL/uVo3FgF2Ae0ArlbTEwF3AR0B5nrnEAF3AVIB/H8AEgF3ARsCBH8J4QCR/pv9D6Cu0ACu/on9FdGM8ACJ/rL9EIXl2ACJ/oH++oEG2ACJ/rX+64ko2QCo/tv+1MRn4QCp/uD+vMFX+gCo/vr+r9FV2ACo/iMBu9uc2ACJ/jYB6pPDzgCJ/mQB+YH5sACJ/lUCBYcl7wCM/lYCHZI4uACo/n4CHchu2QDb/n7967Od4gDZ/uP+sP1j2ADc/t3+vf5swADc/n8CIeZ43QAA/z/93LWh3gA//+L+rgNh2QAP/44CG7JhrQBr/yj9/PqB2gBB/8YCKMtszAC+/yr9CgSB+QCf/yv9ShWb3wBv/9/+yh5v7wB4/9H+yztj7wB4/+j+pg9YAgF///L+EhF92AB4/yMBxgGP/QCs/0v9eCfy/QCs/7X+cSgr7wCU/9H+J0xe1wCz/9z+Cgp+7wCU/+j+uFU91gCu/yQB4w6F/QCt/zABYDfD/QCs/4sCdS4T6ACt/74CbzUe8ADf/zL9YA2u8ADg/7X+eRAj2ADe/9z+Dwh+2ADg/yQBOwaQ8ADg/zwBdRXS8ADg/4sCfRAT5QDd/7ICfQoS5gDb/74CcgM42gDC/8YCQQNtygAkACn9DP2C7wAZADL9YPSu7wAVALX+efkl7wAXADwBdPXM1wAWACMBDwCC7wAVAIoCffgU+ABbACv9TO2c/ABRAFn9eNf6+wBPAIP+eNgC+wBaALT+a9k42ABDANz+EvV92ABJACMBFvmD+wBVADEBW9C1+ABGAIsCduEj5QBEALECevoi4wBAAMACav5F9wCOACv9FPGE2AB8AN3+B/l//ACDAMT+aBZG/AB9AOf+QVFJ5QB8ACEBC7Wa2AB8ACMB6/iD5wBtAK8CZbwl5QBtAMECUd5c3ACxACv9+wqB2ACwAN3+1PB24QCyAOH+yedw2ACxACMBwPyS1gC7AMcCLBt02ADkADH97y2K3QDiAN/+sf5j5QDkAOj+qP5b2gDfALkCG1Va5gAKAUv92Uyi1wAdAXT92U6k3gBHAeH+sgFk2QBMASIBsBqh5gA+AX395VCh1QBMAYn9ClCevABMAX4CIRp42wB1AbL9CnXQ2AB2AeT9BH/5qwB3Aa3+7nE33QB3AbD+9X4K3wB3AeD+y19C4wB0ASEBtFjN4QB3AVAB6nvoqgB3AVACBX0U3gB3AU4CEncqxABnAXMCHFJcpgCm/nz9H8qRsgCO/pr9DJLClACJ/rL9AoH3aQCJ/oD++ooupACJ/oH++oEIqQCb/qr+24obqgCb/rb+zZcypQCW/kIBw622qwCU/lAB44nggQCJ/mkB8I/IpgDY/nv9E+KGowCo/rz+zNptpAAQ/0r97KSrpgD8/mr99KanpwD4/o0CF9BzpAAP/5sCEadZggAu/zX9+sWQrwAn/8ACHJ5LmwBH/+gCQtFiwwDg/8n+wgxuoAB4/+kCUfxhoQAoACj9/wCBpQDh/77+yQNyxQAlAMj+v/ttpABMAUMByhiPnwCsAOoCUQ5hpAB8ACj9/AaBsABSAMP+w/xv0wBMASUBxySVpgDlAD/98D+TpADnAMQCIW81pQAYAXb9BjiOvwBkAc3+vjlcpQAUAYcCHil0xgDxAJcCGWVJpgBJAXn9HC2NqABRAX79HVSmmgB3AbL9BnjYpAB3Aeb9AX//ngBUAbr+yhRxqABxAVUB52CxqwB3AYQB+X73bQCb/nX9GLCgXACp/m39D+eEdACL/pf9C4bdfgCo/qf+1sJnkACo/rX+xMZgcQCr/lgB2NyNXACJ/lgCA4MYeQCk/o0CFr5regDQ/nL9GfKEfwDN/qb+4/R7dADc/qn+3fR6fwD6/mr9Cb2VbwAS/0/9AKWnZwAP/6UCDbNkfQBD/zD9/e6CdwA3/+wCDpA6dgBA//wCMapQZQCy/yv9+v+BkADc/rX+y/pzeQBDAav+1wJ4dwBLAVYBzSGRXwBJACv9+wGBbwB4/yQDY+5NbgCuACUDYxBOcACuAC/9/hqEbwDkAET9/z2RdgDmAPUCQl80cADXABkDUDpPfgAZAW39EiyKQQD9AKMCCVFhUQDqAMQCBXseewA/AWz9FR2GcABOAZACFSB5XgBpAX79Emi6cABrAZ79DHTOdQB3AXz++X8IegB1Aan+4VtSgwBtAVUBq+mkgwBtAXYB2GS9cAB3AYgB+3jXbgByAXwCDWdJUQCP/n/9CY/IQwCJ/k7+/4EDHwCO/oH+/486BgCn/pb+AdR3WQCo/p3+7MpxCACJ/moB/6SoPACv/mUB8fWCOv+J/iMC/IEFUQCa/ooCDJpLQgDI/mr9DPeCPQDd/pv+7P59ZwDc/pMCFOh7FQD2/qYCBdd4AQAo/zD9BL2UJgAh/78CApJAOABK/yYDDowyTABo/04DTrZEPQBMAWUB7CuKOgCwAC39BRyEPwBnAZv+60VoPQB5/24DX9xMNQCuAHkDaQxGLwDXAD39BCmILwDkAED9BDSMRgDqACkDLXQYPwDmAFoDT1ktRgAYAWX9CCuJRgAiAZYCDBd8bwDpAPQCFXwQCQBMAWb9AymIRQBuAaH9BnreKQB3AbL9AnzjQgB3AXr+/3wcPwB2AYgB+XTMQwB3AbgB/n/+CwCX/m79Aq6fDgCn/mj9A+WE5/+M/oH9/ofY9f+T/nYC/oQd+v+V/osC/pI/FwCp/poCBdp5FgD0/mL9BNCLKwAR/0z9Bqil2P8R/6wC/bpqQABE/y39BvOCSP85//IC/4ktFQBn/34DHZE1CgB3/6ADO6xKCABMAWoB/SmIBwCs/78DaPBIBgCuAMEDaQpGFQDlAJADWUk2BgDhALYDVEZB3f/+AKUC+09kCQDsAFsDBX/+CADtAJIDInkV5/8uAWL9+wmBCABhAZb+/DpxKQBTAZcCByh4/f9xAX79AW7B/v9yAaX9AnzlDwB3AXj+/Xok+f9zAYgBAHLJ+P9zAa4BAH7wpf93Ab0BAX//AgB0AX8CAXA7CQBbAZUCAjtwu/+Y/nH99KyhwP+o/mr99OWEMP+J/rn9+oLwxv+J/lT+AYEBtP+J/oD+CIovk/+J/mkBD5S/yv+4/mYBDvmCp/+J/lcC/IQa1//x/mX9+NSJqP/w/qAC8M901P8R/0z9+6ika/8k/8AC+4440P9+/8IDD4wy4/+d/+4DUbtFyP+2/yAEYuBK1v+o/pn+DNN2oP+vACP9AyKGyf+wAB4EbQtByv9MAWYBDS6K2f/jAD/9AECS9f/jAMUDTVcy1//oAPsDTlcx4f8YAWP9+iWH5v8mAZkC/BZ90//uAMUDEX4H1P9mAZn+EURq2f93AXj+Ansggv93AVcC+34Pof+p/qP+IdRznf+x/lwBJumJm/+f/ooC7J1Nrf+p/pQC8dd3lf/T/m/97POD0P/d/poC+eR8lv/5/mj98cSRdv8l/yz9/K2gnf9E/yP9Be2CpP8T/039/Zuzq/8u/94C/401r/+Z/xYEHZA0nv+v/0gEO6VCpv/e/14Eb+s6of9MAaP+HgN7pv+yAF4Ecgc4nP/UADv9/DqPrP/lAED9/j+StP/kACoEX0I1o//lAF0EW00tkf8XAWz97C6LnP8gAZIC7xl7r//qAMQC+3okoP/wAPsDB3/+oP/xAC8EInkPof9FAWv98B+Gkv9pAX797WS1qv9wAaP9+3nZTP93AbL9+3nYcf93AXr+AH8Bpf93AXj+B34Oj/93AYgBBnbSsf9yAX4C+GtEsv9TAZQC8yd4av+j/nn948yQYP+M/pb98I7LV/+J/oz+DYMSbf+n/rX+N85ndP+g/k4BMs2XWf+J/moBDILyQv+J/lYC8okpcf+o/ogC58Rtcf/b/okC5ON5b/8Q/6EC7q1ebf9E/yL9/O2Dbv8V/1D98pPBZv9MAUkBLiGOb/+v/1gEBogqiv/q/6IEdOwwev/Z/7oEU7A1X//L/60EEIosaf/i/+QESKY1bf+wACL9/SWGcP8SAPcEePAnbv9NAbX+Igl6cf+wAPYEeQMlbf+wALX+HQB8hv+5AK0EegwjdP/kAEP990GTbf/kALX+HAB8iP/kAJMEaD0niP/JAJAEdRYsfv/jALwEcjIbbv/lAPkEZEggbf8YAbX+HAB8nf8ZAVwBIwGGbv8YAYsC4iF3cP/2AJ4C7V9SVf/oAMEC+30TbP/zAF4EDH4Abf/0AJMEH3sFbP/yAMwEN3ESW/9LAXv93CmNbf9MAbX+He96kv9KAVoBJzKSbv9KAYkC5hx5Yv9YAX/92VGnev9sAaH99HDFb/92Aaz+EF9Sbf9mAVUBMVCqbf9mAW4BI1ir4/53ASUC9n0TeP9uAXkC7GRMOP+r/of93tmMK/+J/on+AYECVf+M/rX+Mpo4Nv+L/rb+D4krOv+o/tH+PddnUf+R/j0BN72jKf+I/jUBHY/NVf+J/lEBKIrpP/+o/noC4ctvPf/h/oP92uCLQf/V/nwC4Od4CP8O/33945q6Nv8N/5EC7atdGv8q/zH97rKdO/9E/yb98u6DNv8Y/1L9+IrSNP8YASwBRwKXOf/j//gEBogoOv+wACb98yGGYv8aACkFduooSv8HAFIFUKwzN/8AAE8FEoosM/8bAJMFQKA1Ov9MAdH+PwZuOf9LALkFdeYpXf+4ADoFfAsbO//lAK8FajkoNP+yAMkFegEkNv/kAEb99lmmbf+xALX+vwBtW//jADUFbTocW//CACsFfBIXRP8UAX/93DSSbf/lALX+vwBtSf8NAYQC4C5yMv/wAJUC6248Pf/2AOMEDn4DOP/5AD0FIHsAOf/5AG8FNnIOOf/vAJoFVF0Vbf8ZAbX+vwBtOf9LAXoC2xV4O/92Aa7+F3kfOv9pAdH+Oz9dVP9mAVUBJGnDOv91AVUBIHHQOP93AYgBCX71VP9mAW4BI3TaP/93AVUC+3ojNv9nAXEC5VBfCv+U/qD936esEv+r/pX91OeM9P6J/sb97off9v6J/r/+DoINCv+W/uX+JZIzGv+W/uP+OalIG/+o/uj+VOtdGP+V/hYBSLyx9v6J/gMBOZrO/P60/vwAWPCm+P6J/i8BB4H5Bv+J/iMC+oMWB/+W/lcC3pQ6/P6q/mYCztNsA//e/msC1thx4v78/p/90sKbB/8R/4gC6qNT9/5F/zH95fGF/P4a/1T98Y3MBv8YAQUBWAKk7P4n/70C+ogq4P43/+0C/4goFP9MARMBTyKj9/6wADH96BiGG/9MAej+URdfBv+o/vv+U9pYMf+y/ikBR/WYBv8XAJMFBYgpHf8xANsFRZwkBv8nAMYFCoYjI/9NAAEGd+Ig+/4yAAAGDIIPE/86ACAGT58YCP9IAGEGa8QiHv/kABQGcjAdB//mAGQGaEEgA//lAEj99mOxMv/kAMgFaUAgCP/2AH/94WG0CP8YAZP91COOJ/8YASEBTgGb/f7+AHEC2kxf/P4lAWUCyxJyIf8wAXMC1Q13Af/qAJEC8ngnA//nAMIC/X8CBf/8AJUFC34BBv/9AMYFHHwBBf/2ADwGOmwfBv9MAZj91yaOB/9ZAfr+WCtR/P5KAf8AUDCqL/9KASoBRS+g+P5UAWECziptDP90AbL97W7EDf93AeP9/n/8Cv93Aa7+AX8CCf91Ad/+HWpBBv9rAej+NFRQBv9wASEBMWjLBf92AVMBD3zrB/93AYcBAX//Dv9zAVAC5G060v6m/rD9zdCWr/6S/tD91567wv6J/vL+BoEG8f6J/uj+IYcS1v6T/hj/JY0m5/6T/hb/P6dB5/6o/hz/ZPJO0v6o/jn/Y9hG5P6Y/uAAWcq30v6N/tMAQaLI7f6N/u0ASLW3x/6J/vgACIH58/6o/gABQtSdoP6J/rsB/oEB0v6J/vAB+4EF0v6J/iMC7Ikn2v6p/lECy8Jiwf7d/rf9xOeT2v7Z/lICxeBs0f4V/4X96ovT0v7u/lcCwMde4/4A/3sCz8hn1v4T/3wC4p1K2f41/zz94seS5/5MARz/YhVO0v5MATn/Yg5Qz/4ZAcMAaQK45P4yAFYGG4QH5f4zAIAGMIsM9v5PAJsGdNkj4P44AL4GS54e5v5JAMgGcN4zy/5LAPkGY9JB6f5OAecAYi++9P67AKEGeQAn0P6vAPIGbQBC1P7jAEv962Oz7P7lALsGbTMo0P7jAPIGZShCz/7qAH/96nPQz/4ZAa79ximX+P4YAfgAXAKo1f4VAVQCzSBw0P7nAI0C9XwZUf7+AN8F5nsU1f7+ADUGDH4I0f7/AKMGJnkM0P73ANcGP2ki0P5OAbD9xSyZzP5LAcIAYTK/1P5IAVICyhlw6f5pAbL9y1e13f52AeL98Hvj1v53AeH+EX0Q5/5rAej+GnE00/5yARf/NW8g5/5rAQf/OG4d0v5pATn/QkJX0v5xAe0AOGnU0/51ASABFXvq0/53AVQBAn/9pP53AfEB+H4LyP5pAUIC2lJZ5f5sAUUC32FLfv6o/uL9u9aevv6J/vz9/IH3kf6L/vj954vWvf6J/kf/Qpggj/6J/lr/CoIJxP6r/lH/ce03pP6W/nv/JIkcrf6Y/oD/Ua00nf6o/rf/ddcdn/6S/nAAS53lrP6a/nsAZ8HZj/6J/pgADoL3uP6O/qIAU6nXzP6w/r4Aau+8vv6J/s0AJ4rkaf6J/roB9oIPnv6J/vAB84QZn/6Y/iMC1Zk9mP6q/jECv9Bin/6m/lEAc9fcuv7A/p4Acv3Jtf7X/kICyeNvn/4O/7D91Z68eP4B/9j9yLOsoP4S/1YC25pCuf4Q/3EC45A0n/5D/0r93uSJwf4d/1b97Ja9l/4a/4f9+IPtnf5MAbf/ciskkv4a/4oC+oQZn/6yAEr91h6MrP5MAYP/dxQpn/4YAU0AfwH2n/5PAVIAazzfsv5MAY0AcyTYbf4XAJMF/4gqa/4mAMMF9Ygomv4yAPwF/oIQnv4yAHIG+YH9sv4yAPEGJoobov5GADAHVcNHof57ADMHYgBRov7mADIHVzpJsv7QAEv9xz2hnf7mAHz97XPNs/4KAbr9wjqhmf70ALP922jByf4YAboAbgHBrf4GAUUCyDthxf7yAGQC32hBmv7rAFwC5XUpk/7mAIkC+38GBv//AAMGLXYKfv7+ABkG+H8Gjv7+ALwG/38Am/79ABAHJHUjh/5YAd39uTSkxP5MAVD/bCg2pv5zAeX9427Ipv53ARf+/n/8pP52ARX/KnEpoP52AU3/MHUOsf5tAT3/O2csoP5uAX7/Q2gbn/5qAaL/RFo6n/5tAYYAO2vfnv5zAbQAMHTrof52Ae8AE33yov52AR4BA3/+a/53AbwB+n8Hp/5yARwC2m8wa/6Q/gL+zKDAX/6J/if+5obmLP6J/l3+5obrBP6J/ob+24fwiv6J/qT/NI0Ml/6w/uz/fesFl/6u/iAAfen4i/6J/l4AMIvxa/6O/vEB2ZAuav6o/g8CzMlmff6p/hUCw8Bcaf7n/vD9t92edf7V/hQCveRojv7b/i0Ct9pga/4W/7z96YjfZv4K/yYCwa9LeP4O/0oC2J5GaP4N/y8CwJopUP4t/2j947SeYf4a/4j9+IXiYP4Z/1YC8oMSl/4YAR8AfwH1N/4WAJIF94syav42ABAG0osUa/48AFwGwpH8a/41AI8Gy43xbP4yAMcG6YT2P/4yAOgG3ozZff4yACgHGIUWcP5EAGYHTb9NWP6wAF/94R2Ibf7pAGoHTD5Rav7mAHv9+W/CZ/7oALL96nnhcv4RAef9tzCkc/4MARsCuy5glP4lAS0CvBRpif75ADkCzVhMaf7mAFkC9n0TXP70ADUGn04Zh/7+AF8G7H0AYf7uAGIGlkb+Zf74AJ4G837yeP7+AB0HEX0Pa/78AEgHInUkdP5LAer9siKil/5MAev/dDMGl/5MASYAczX2dP5CARYCtxVllf5UASwCuydjcv51ARf+5nbYcf53AUn++n/6bv53AUn/AX8Bb/53AXn/En0MgP5qAYP/GXUqa/53Abn/K3cEgP5qAaL/MnIYbP53AXAAJ3n8ff5tAYYAKnfyff5tAacAF3ztbP53Ab8ACH/5N/53AYgB+X8GcP51AewB4ncjYP5eAQICujpZgf5qAQ0Cz11IOP6o/hz+sNanN/6O/jT+zJvHnf2J/nz/14j80P2J/oYA/oEBN/6J/lUB/oECN/6J/okB7oMLN/6L/rwB2I4oQP6p/ucBtMRSNv7g/h3+reSkQf7X/ukBrehdN/7c/uQBwN9pVv7b/gYCs9ddOP4U/+z92Y7WN/4C/wz+vLexN/72/vABs8BOQP4O/xsCvdFhO/4W/xsC2pQ3Lf4b/4n98Y3NEv4a/9r9+oH4N/4rAMYF25c9N/5IAOoFxsxkQv5IAO4FvL5VVv5JAA0GlM0rYv5HAFsGi9AAQP5JAMsGp8i5Rv4yAF4HFoUXOv5HAJoHQsdcQv5xAO0FwORqPf58AO8FoPFRV/58ACIGh/slWf5IAJUGj9TcQP56AMgGmv61P/7bAPIFmxdKU/7QABYGiwQxP/7gAMgGmia+N/60ANIGpf+nN/7lAH3972i6Wf7kAJUGhQTfNv7mAJwHQjVfNf7mALP9/X/7Wf72AOb9xV3AMv7qAOj94nbbOP4XARr+qyaqPP4SAesBriZZLP7xAPsBzGY4UP7+AAoCwE1OWP4rAQICrxBgYf7vACwC228yL/7nACUC63wTNf7mAFcC/X8EIf77AMoFvGYfLf75AN0Fx1FPUv78AAkGsF8dU/77ALYGu2fjS/7+AO0G6nvqRP7+AFIHD30PMP7+AHgHHHgfOP5MARz+qiGpPv5GAekBrBZcTP5rARr+vVS9Pv52AUn+5HjfPf53AX3+/3//O/53AbgB43kcLv5hAdMBtEBPTP5rAeEByWA+Bf6p/lL+p9awA/6Q/mn+wqHH+/2J/sL+9YL4yf2J/iz/9IL5z/2J/rcA94EF0P2J/u0A44QFA/6J/iEB+oEGA/6K/lcB44UPAv6Q/ogBzZImDf6p/rABqb9CEv6o/rwBoMU6BP7h/lH+pOKuC/7X/rABnuVMEP7c/rwBleA8H/7a/tMBqdtUBf4T/yD+0pDYA/4D/0D+t7i2A/75/rwBsb9LDP4S/+sBtK8+Bv4V/+gB0JMsIP4Q/wcC3Y4q//1B/3r94OGJ9v0f/4397Zy0x/0a/7z9+4Lu//0a/yMC+oEH7v2uAH/91xeKAv4WAJEF+ZdHCf5JAL8Fxc9lJv5IANcFrtRWAv5KAP8GyMqbGf4yABoH84ToEv4yAJYHE4wxBf5HALAHG8lvCf57AMAFvP9rBP5+AP8GuQCWA/58ALYHIvt6A/6wAP8GvgCTBf7OAH791EGcAv7mAKz9+HzmCf7cAMAFvB9nBP7jAP8GvTShA/7hALYHIht3Af7mAOf9+3/6I/75ABr+ulXB//3qABz+3nXdBv4VAU3+oyezCf4SAbcBpSZQ+P3wAMcByGcxG/4AAdkBtktIAP7oAPMBzWkx6/39AKkF8mZKH/78AKoF7nscHv7+AAAH1W/VA/7+ADAH933rAf7+AJgHEnodB/5LAU/+oB6yC/5FAbYBoxdUI/4sAdABpg9YGP5rAU3+uFTCC/52AXz+2nXgC/53Aa/++n/9nf13AXoA6X0Ez/13AeQA9n4GAf53AU4B9H4JB/51AYMB2XUfFv5rAaoBwF831v2q/pL+nte60v2Z/qr+uaLR1P2J/tT+2YnqnP2J/kcA24YD0P2J/iEB1YsX0P2d/lQBu54pyv2p/mABo89I4/2o/nUBpb486/2p/pABnM471f3l/pD+nN+54v3J/nYBle1Cyv3b/mEBntpI6P3d/pIBnNZC0/0V/1P+047gzP0K/3v+tqXPzf0M/4wBu6M02f0P/7MBocc/2P0W/7cBz5El7f0Q/9IB2Y0kuf0p/5f946umv/0a/y3++YH7zv0a/+8B+YEGXvlp/4UD+4ou0f0XAJAF/qFV0v1IAKkF6d145v0yABoH8pLBz/1NABUH6OqFdv0yAGYH+oEInv0yAJcH+oks1f1IALYHAMRw4/3PAK4F1gZ40f3jABMH5zOP1v11ALkH//l/zv37AKgF81dbz/3mAK/9+XXO0v3gALoH/h97zv3mABv++3/88f33AE3+uFrKy/3pAE7+4nnm3P0MAX/+oTW/2v0MAX8Bni9Cyf0hAVwBlhZCwP35AGoBs1kwx/3uAJABzG0m6v3+AKIBsU0+8v0oAZoBnRBOzf3mAMEB7HwS0P3+ADAH/HjW+v34AKwHE19S2v1KAYv+lxq93f1AAXsBmBNG8v1YAZYBozBH6v1lAYH+q0bB3P1yAa7+wWnfwP1aAbv+nDbH2f13AeH+53vvpv13AUb/1Xfy0v13AR0B4XoM2f1xAUsBymwnyv1RAVwBmiND5/1pAXEBs1gywP2p/rT+ltnGoP2p/vT+ldPMnf2a/hT/sqLdnf2M/jr/yZDpnf2M/rMAz4wUnP2e/u0AvJkelv2p/vsAmc01qf2o/hcBncIxvf3c/rX+leTCnv3h/vX+keLKqP3U/hgBjuk0lv3b/vwAk9w2s/3b/j0Bkt01nf0S/7f+vpndm/38/uP+n7zSnP38/iEBoroxn/0S/1EBvJkfrP0O/3oBwJsrk/0a/7z984rULP0a/+/9/4H6nP0Y/4X+44XxnP0Z/4gB/IIOjv0a/7AB+oEEjP2wAJz93xeHm/0XAJAFBaVZg/0yABoHB5yykv1XABcHDfaCnf1IALAH8chxmP2vABcHBwOBmf14ALMH6vx9nP1IAKUFC+V8nP3mALD98mu9nf3gALQH6xd7nP32AKsH81tYmv3mAE7+/X//v/31AJD+t1/Umf3mAIH+7n31u/0YAbX+lSDDlf3sALf+0HLjov0SAef+kirPov0QARsBlCo1sP0DAUQBoEE0l/3pAFkB13YVm/3mAIwB8X4KvvnwAPsD+H8El/34AKYFBlpaPv3+ADAHCXzmhP39AJUH9HoipP1LAev+jxnMp/1FAR0BjhY0rv1wAff+tV/bof13AX7/53z7oP11AbMA1HYPp/1xAeMAxG0blv1RAfQAjyQusf1qARIBsFwiuv1iATcBoUQxj/2q/hr/jtzWev2o/mX/j8rqbf2o/rX/kMbyZ/2o/ur/ksH8aP2n/iEAksEGbv2o/lEAk8ERd/2o/oEAkcYSgv2o/rkAj8wcjf3c/h3/jeHVdv3c/mv/huXoav3i/rr/iNjwZ/3b/uf/ht35a/3i/lMAitQUZ/3c/iEAht0HdP3V/oEAhegUgf3b/sYAit4ggf0Q/+j+xZLoa/0T/yH/vpbpZ/0O/0z/sZ7taP37/oH/lb/paP38/oYAl70ZZ/0P/74Asp0RbP0U/+cAvpUVgv32/gcBp7YzfP0S/xoBvpcdh/0Q/zYB0Y8gdf0+/6P93tmMSP0f/8H96py1Z/0Z/9r+8IL5af0a/zkB74IHZ/0WAJEFB5hIaP1IALEFK+BzYf1TAAoHLuKNZ/05AJcH6Y40a/3dALAFJhN4Zv1IAKYH59FzVP3qAKIH4jNwZv3ZALL921GlZv3mAN39+n7xhv3kABgHBDCLVv3BAA0HVh6oVv3jAA0HPEWoZv3mALb+93/6if33APv+rlzgZv3nAOj+6333i/0hAST/iRbYYv3qAB//1Hbve/0GAUX/lj7gX/3vAFH/wm7wcP0QAYH/iirraf0XAbb/hiL0av0WAVIAhyIQcP0QAYAAiioXW/3wAIsAvWsPe/0FAcEAlkAdg/0sAcIAiAwmYP3sAMAAy3MNlP0gAfMAjBksZf3pAPEA2ngQkP3zACIBvGYiaP3mADgB9H4H8vnxAC8E938FUv38AKkFFHI0Wf39AHYH9n0TW/31AJcH52w+jP1UASn/jyzcc/1NAYP/hhvqa/1MAbb/hRzyZ/1NAfr/hSD/bP1MAVEAhRsOev1PAZ8Ahxcdgf1mAWX/oE/oef1vAcL/rmH5ev1uAU8ArF8Hf/1pAYwAo1QTiv1eAckAlz4kUP0P/5L/r6HrRf0Q//L/rp//T/0Q/3sAvpUPNv0a/z3/9IL8M/0X/8r/54T+NP0Z/5gA7YIDNv0a//wA+oEDxPga/4sC/YIT/Prz/ykF94ouL/sFAF4F+oouP/2vALT91x2LMv0XAJMFCIwzPP09APQGPbOvSf0yABwHEIfcJf0yAGUH+4QdMP1HAJgH27tkN/1DAMwFS9JcOP3lAPEGMzOXNf3qAMwFQUVUNP2wAO4GUQaeW/2vAAYHOhGQM/3mAOL99XbSS/3kAPwGUTivNP3mAOj+/38AMv3mAFH/9n/+V/30AKT/sWL1Mf3mAJv/6339Zv0bAR0AhR4FVf33AB0AqVwDMv3nACEA5HwAWP30AFsAsWMLM/3nAFQA530DMv3mAIgA734DN/3mANEA+H8Dwfr3AP4E9X4HM/3xAPwGI2zIFP3+AGUH/X4OJf36AHoH9HE54/wy/9T94b2ZLv1F/7n93eqI+Pwa//D99obfk/wa/x/+/IH2/fwa/yAA/oEAwvg4/+8C344t+PyvAMn94BuIY/sWAJEF9YwzFf0zAOMFMp9C9vwoAMgFBYcmA/07APYFFYoqDf1IAPoFbPVC9fxRAC4Gc9kkDP08AMIGZcvHBv06ALwGPKPB+fxRAJsGctnXF/0yAOYGOJfUGP1IAOUGWNauF/0yABoHBYH7Df1IAIgH3L9n+/yvAJ4GcxTOIf1cANwGWuypDv1sAIgH2uR23vx7AIUH5vF7Mv19AJoH3ft6Df3kAPoFZRlJ9fyzACwGegIlDv3lAMQGbDHSGf2wANMGYgiwCf3cAI8H4il1Af3mAOP9923AAf3kABMGZDY5Af3kAKoGUDqwGf3iAOQGUEG2Mv3mAJkH3z1q/vz+ANwFFnsUAP3yAAIGLmc7Af30AMgGOGzc/Pz+APkGGXzxAf3+ADAHBH/79/z4AHgH9mZLxfwc//H97pLEKvlJ/yID+4ktX/rR/8AE448y4/wyAPoFEIMP5PwyAB0GMYwQ7/xXAGQGfej74/wyAIMGQZP55PwyALcGGoXuovwyADMH9oIOzfwyAGQH94sw0/xIAH0H8Mlx5/xiAH0H+/B+7vy0AGUGfwb+zvzjAOb96mOz8/zkAC0GaT4i6/zkAGwGcDz/9PzkAKIGWUvM9Py9AKIGUiOl2vzaAIQH5Rp5MvzmAE3+AH///fzmACAA/38AWvr0AJcE9n4FjPr2AMwE9X4H8/r5ADMF834J9fzxAAQGInQnzfz+AC0GIXoGzPz+AH8GKHn/zfz+AMgGEX72tvz+AGEH73kjyPz2AHYH7VRdmfxD/+X93+SJefwj//r956Ouwvsa/1f++oLtj/ga/1cC9oIJmfyxAOX91h6M6/ml/zoE7pI+hvrY/9UE7ZM+x/ri//ME94wz/frk//kE/4coZvwyAPwG+IIImfw9AGQH3JM3lPxIAG4H1tFun/zjAHIH2x12rfzQAOb9xz2gmPzmABX+8njZjfnuAMYD+H8EJvv6AGgF8X4LmP37AHIFAH//h/v9ANQF8Hvm+/v+AGMG+38Djfz9AEAH8HsdXfwa/yT++YToW/xE//j93e+HVfyxAPr94B6JZvwyADAH4IskZvxIAE8H1sZpePxIAFEHz7BWgvxIAGQHr8FLd/xqAFIHvedpX/x7AFMHvfFrf/x8AGQHvvVsZvzmABb++HDEbPzcAFoHwiRpjfzsAGoHx0JcK/z+ALMG938HZvz+APwG/X8CVfz9AC8Hy3AbYfz3AEUH1llQRfwu/wT+4bedKvwb/yT+8Y7LxfmO//UD+4ksl/snAMQF+Igo/vsyAGEG+IEIMfwyAMAG8oIKMvwyAPwG2oodMvxIACQHvsRbPPxJACgHxLhWNfx6ACgHmvtLO/x7ADEHn/hSNvzfACwHqClRUPzGAEYHrQVgMvzlABj+7mi5WPv8AJwF8n4KHP38AKoFCX0XNPz8AA8H4W82UPz6ABIH5noY+/tB/xX+3+CK8Psf/yj+652zYPrB/5AE+oou9fuyABf+1hiL/vsyAJUG24cO/vs8AMgGzJMo/vtIANwGuctbFfxIAOYGqrIzFfxIAPwGk8ojFPxmAOYGlutE+vt7ANgGmfRKCvzYAPIGmB5DE/x8AP8GlfNEAfzOABr+00Gd/vvkAEH+8HjY+PvsANQGrUg//vvmAE3+/n7w2vz+AOUFCX4H/fv+AKQG6XsWIPz7ANcG4noSHvz2AAEHrFcosvsp/zL+5K2kyftE/yP+3uuHyfuwACP+3yKKmvs0AAMG24kbyvsyAC0G7YMKyvszAGEG1oscz/tJAI8Grb5G6vtKAKkGn8Q38ftIAMgGkdQqy/t9AI8GlvxG0Pt7AJcGl/hHzfvhAJIGojBG4fvNALIGlg9Ey/vlAEj+9Wm6yvvmAE3+/33njfjmAIwC7X0LJ/nsAF0D7X0KWfntAJID9X4Hwvv+ABkG9n4Ky/v7AHIG3nEw6Pv6AHcG53oZ6/v4AKEGt2Ijj/sa/1f+84nVJ/sa/4r+/4H6efuzADz+3xaHl/s+AC0Gt50gk/tGADkGq8ZLr/tIAEkGpbcyr/tIAGAGksohrvtkAEkGlutDl/t8AEAGmvVLrvt7AGIGkvQ+mfvkAEr+8lCepPvXAFQGlx1BlvvmAE3++XfVl/v+AAgG6XsXufv7ADsG5HoVkfvqADYGq0RBuPv1AGUGqlYlbPs9/0D+39iMQ/sf/1z+6Zy1w/go/78C8Ykp8vg//wUD8I83Lfqv/1kE94swY/spAMYF15Y4Z/tJAPUFssVRg/tJAA0GpcM/Zft8APYFnfpPivt+ACwGlftEZvvhAPcFpzJMe/vMABUGlw1HbPvhAE7+2V+1XfvUAE3+0USgYvvmAHj++H7wJ/rzAGME938GZfv9ANcF5nMwg/v4AAUGtWAlMvtF/1H+3OmIL/sWAI4F1KBHNvtJALsFq9NTN/t6AL0Fof5UO/uuAE7+2ByLLvvmAH3+9XXPN/vcAL4FpShPMfv5AKIF4mw7Tvv2AMoFsV0j2foz/3D+7vWDl/pC/37+3d6L8/oa/4v+9obfXvoa/77++oPr9/qwAGP+4RyI/PoHAGAF4pM6/PoTAHIF2L1kG/sUAHMF26dTE/swAHoFycBfBPvaAIkFqydW/vpLAIIFrule/PrmAH7++G3A9fryAHIFzlZP7fr4AF4Fx28YHPv0AJYFslsqKvlb/1sD5YwsyPr3/ysF25c9yPoUAE0Fysll1voVAFIFybtby/pKAFEFqftc2/pHAGEFqPVb0PrbAFcFrCtVyPrjAIH+7GS1wvrwAEAFzVZOu/r3ACoFznMWt/oc/4z+7ZS/lPri//EE255Im/oWACQFsdNYkvq1AID+1yKNmfpHACIFyANykvrBABwFpwdbpvrSAIH+yUKjk/rmALD+8nnbm/rcACQFrCtVh/r2APYE0nUSjfryAAgF0F1IRfor/5v+56+hkfl9/8AD9oswYPrf/9gE1rphYPpE/43+4uqHYfoXAO0EruVdZvrdAPEErTZPQ/qxAJb+4x6IYPrmALH++HDFVfr1AMIE1XYQWvrxANME0WJCJPoa/7/+9IrUvvka/+/++oLxLfrB/5AE3pQ5K/rh/7cE0MtpOPrh/7kE17piNfoMALsEzOBvLvoVALsEpvNYMfrcAL4ErzlPTPrFANgEqQxcLfrmALP+9Wu8I/ryAJkE0WwvA/o+/6j+39mM7fkd/8L+7Zi6+vmv/1cE3ptF/fnh/4sEss5X/fkUAIwEqQBc/fndAIwEsz9PF/rGAKUEqA9a9/nXALX+21Ck9/nmAOD++n7w8PnxAGUE1G8rxflF/7n+4eeHjvkq/8/+6K+hxfmf/ygE6Y4zxPmq/zoE2bRexfnh/1cEr+BczfmvALf+2h6KyPndAFkEs0JM4vnHAHMEqRJbxPnmAOT+9XXRvfnwAC8E13EoiPka//L+/oTlIfka/yb//YH4kfmO//UD3ZM4lvmt/yAEwMJbkvnh/yUEqfVcefmxAM7+4xuHrvnGAEAEqBRZlPndACUEs0RLkvnmAOX+922/jPnvAPwD13IlfPlE/83+3vCHVPkb//P+7Y/JX/l7/7kD0ps9Yfmt/+8Drs9UYvng//EDov5WYfmsAPEDoQNUevnHAAwEpBhUXvnkAOj+7ma2ZPndAO4DskhFV/ntAMcDzW4nKvlD/+X+3OOKBPkj//3+4qKwKvlv/40DxJswKPl3/5sDxbtZU/l6/6ADzKFCQPmr/8kDo9hMKPm2AOb+0iGOJ/mq/6kDpORTSPnBANQDnxNQOvnUAOj+x0WmKfnmABf/8XndNfnZALYDq0NCJfnqAJEDwmYs7vga/yb/9IXjh/ga/1r/+oLv8/hE//n+1u6K9vhL/yYD15Y59fh1/2UDtcdVE/l6/3kDr8BK6vixAPz+1x2L9vis/2cDlfpFHfm4AJ0DmwxM8fi5AGADmQpK9fjmABr/9nDF9vjjAFkDt1o0CPnSAHwDozZDjvjmAEz/8XfVxPg5/wv/09CUuvgc/yj/6pPCw/hD/wQD0LJZw/h5/yADo91Pxfir/yQDm/9OxfiuACQDmgdMxPjjABz/5GK0yvjcACADs1M69vjpAPIC+38B9fjqACkD3XkP3PjKAEADnitEwPjoAPQC0nIeePgp/zX/2q2oW/ga/yIC/IEFj/ga/4sC3Ykcj/gy/8ACxJ00ifhD/9ICtMtWo/hE/94CwLpUs/hE//UCrL9Fofhm/+ECncQ0kvh5/94CnvVQkPhF/yD/0OaNl/iuAB3/yheQr/jAAAYDmxtInPipAOwCmQZKp/jLABz/vzKfnPjWAOECrEg+jvjkAL8CxWgrwfjnAMEC9n4FJ/jmACUC+n8IKPhD/1D/0OSOWvgb/1b/6I7NIPga/43//IL0V/gc/1YC6IklWPgz/4cCu6tAZ/gy/4cC25U6bvhG/6wCpc5JKPiwAFD/yhuQVvhC/5ICr8xTb/jNAKsCpjdHVfi1AJECpgxZgvi2AMkCmg9KW/jlAE7/5ma6XvjgAIgCyGU0W/jmAFgC830TjfjmAFkC/n8CGPgk/2T/3qSwK/gb/yUC9YQaJ/gn/1cC1p5FO/hF/3YCttBbH/hC/2QCx9hqO/jKAHcCtzRaHPi4AGICvxJsOPjTAFD/yDSbJvjmAH//8HjaKPjjAFYC22o8wvdA/33/0d2P7vca/4z/64rVuPca/8H//IH39Pca//AB/oED7/cb/yMC94sx/fdF/1ECz81p+vd4/1ECz/91+fevAFEC0Ap1wve9AH7/xyOUzPdE/0IC5dR08/fmAIH/7GzBAPjXAEsC2FNX8/fmACUC938Ao/cj/5f/3aKyyPca//EB/IEKu/cg/yMC75E7q/esAIf/yRKPzPevAEIC3gh6y/fZAIP/wEarv/fmALL/8nvjyffLAD0C5TdvwPfmACUC/HQ1hfca/8D/7ofeUfca//X//oH78fYa/4gB8IIBZfca//AB+4cmlPcm/wYC8IcijPcn/yMC5p1MVPdC/yYC3c5vbvdB/6T/zOqOi/fmALX/73DHj/fjACMC62hGlPfmAPMB/X8EXvc5/67/1cSZOvcg/8j/3p+2Vfc8/yICj8oUOvetALr/yBaQWffYALb/0k+oV/fmAOP/+n7wY/feAB4C7lxVWPfmAPEB+34PH/ca//X/8IXl8PYa/ywA7YP1Jfca/7wB/YEDIPcb//AB+IwyKfdE/xwC5cxxKvd2/x0C4gB7JPdE/8X/yuuPJvewABwC4gh7VfezACcC5hB7I/fmAOn/7XPNEffTABIC5UdmI/fmAPEBAH0U9vY2/+H/ycCh5PZC/+b/tdyg8fYd//j/15XK7/Yc/7wB7oMO8fYe//AB3JQ54fZC/wcCytRq+PZ5/xAC2P956Pa2AOP/uBWa+vavABEC1wh49fbdAOr/z1ex7PbmABsA9H7yv/Yy/xQAr7DI2PYp/x8A2IzgvfYe/zsAwJbm5PYd/1oA74IB5PYd/4kB8IIBvfYd/4kBx48EvfYg/7wBxZYkwPZF/+wBp9BOv/Z4/+4Bof9VvfZE/wsAoOixvfawAAsAnxGwv/auAO4BoQtU3fbAAAQCwyFqwPbfAB8AsFnUvPbmAFIAw2/zx/baAOcBulVA7/bmAL0B+38F8PbmAPEB5HIxoPZE/4YAh9j+p/ZE/8MBjNwmoPawAIgBgQYHsfZE/x8AjeTTo/ZE/1IAh9/usfa4AB8AjhjNo/bEAFIAiifooPayAIUAgQb9oPZE/4gBh9kHqPa8AMYBixspo/bKAIYAjDT+vPbmAIgBzHQBo/bKAI0BizIHvPblAL0BwWsZAAADAAIAAAAEAAMAAwAFAAIAAwAEABQAAwAUAAYAAwAGAAcAAwAHAAUABgAUAAgABgAIAAkABgAJAAcACQAIABMACQATAAoACQAKAAsACQALAAcACgATAAwACgANAAsACgAOAA0ACgAPAA4ACgAMAA8ADwARABAADwAMABEAEwASAAwAAAAaAAQAFAAWABUACAAYABMAEwAYABIADAAcABEAGgAWAAQABAAWABQAFAAVABcAFAAXAAgAHAAZABEACAAXABgADAASABwAGgABABsAAAABABoAGgAbAB0AGgAdAB4AGgAeAB8AFgAaAB8AFgAfACAAFgAgABUAFQAgABcAFwAgACEAFwAhABgAGAAhACIAGAAiABIAEgAiACMAEgAjABwAHAAjACQAHAAkACUAGQAcACUAIQAgACIAJgAoACcAJgApACgAKAAqACcAKAApAAEAKAABACsAKAArACoAAAArAAEAAAACACsAKwACACwAKwAsACoAAgAFACwABQAHACwADQAOAC0ADwAQAA4ADgAQAC0AEQAuABAAEAAuAC0AEQAvAC4ALgAvADQALgA0ADAALgAwADEALgAxAC0AMAAyADEAMAAzADIAMAA0ADMAKQA4AAEAJgA1ACkALwA5ADQAOAAbAAEAEQAZAC8ALwAZADkANAA2ADMAMwA2ADcANQA4ACkANgA6ADcANQAmADsANAA5ADYANQA7ADwANQA8AD0AOAA1AD0AOAA9AD4AOAA+ABsAGwA+AD8AGwA/AB0AHQA/AEAAHQBAAB4AJAAjAEEAJABBAEIAJABCACUAJQBCAEMAJQBDABkAGQBDAEQAGQBEADkAOQBEAEUAOQBFAEYANgA5AEYANgBGADoAHgBAAB8AHwBAACAAIABAACIAIgBBACMARABDAEIARwBPAEgARwBIAEkAJgBIAE8AJgAnAEgASAAnAEoASABKAEkAJwAqAEoAKgAsAEoABwAtACwABwALAC0ACwANAC0AMQAyAEsAMgAzAEwAMgBMAEsAMwA3AEwATABNAEsATABOAE0ATAA3AE4ARwBQAFEARwBRAE8AJgBPAFEANwBSAE4ANwA6AFIAOwAmAFEAUABTAFEAUQBTAFQAOwBUADwAOwBRAFQAPABUAFUAPABVAD0ARgBFAIcARgCHAFYARgBWADoAOgBWAFcAUgA6AFcAPQBVAD4APgBVAD8APwBVAEAAIgBAAEEAQgCHAEQARACHAEUAWABaAFkAWABbAFoARwBaAFsARwBJAFoAWgBJAFwAWgBcAFkASQBKAFwAMQBLAC0ASwBvAC0ASwBNAG8ATQBOAF0ATQBdAG8ATgBjAF0AXQBjAF4AXQBeAG8AWABfAFsARwBbAGAAWwBfAGAAYABiAGEAYQBQAGAAUABHAGAATgBSAGQATgBkAGMAYQBlAFAAZQBmAGcAUwBQAGcAUABlAGcAVwBWAGgAVwBoAGkAVwBpAFIAUgBpAGQAUwBnAFQAVABnAFUAhwCIAFYAVgCIAGgAagBsAGsAWABsAGoAWABZAGwAbABZAG0AbABtAGsAWQBcAG0ASgAsAFwAXABuAG0ALAAtAG8ALABvAFwAXABvAG4AbwBeAHAAXgBjAHYAXgB2AHEAXgBxAHAAdgB3AHEAcgBzAGoAXwBqAHMAXwBYAGoAdAB1AHkAcgB1AHQAcgB0AHMAeAB6AHkAdAB5AHoAdAB6AHsAdAB7AHMAYABfAHMAYwBkAIQAYwCEAHYAdgCEAHcAeAB8AH0AegB4AH0AewB6AH0AewB9AGIAewBiAHMAYgBgAHMAfAB+AH8AfQB8AH8AfQB/AIAAfQCAAGIAfwB+AIEAfwCBAIAAgACCAGIAYQBiAIIAgACBAIMAgACDAIIAZQBhAIIAZQCFAGYAZQCCAIUAggCDAIUAZgCGAGcAaQCJAGQAZACJAIQAhgBmAIUAZwCHAFUAZwCGAIcAhwCGAIgAVQCHAEAAQACHAEEAQQCHAEIAiACJAGgAaQBoAIkAjgCPAKsAagCPAJAAagBrAI8AigCPAGsAigCrAI8AiwBrAG0AiwCKAGsAiwBtAG4AjACLAG4AjQCMAG4AbgBvAJEAjQBuAJEAbwBwAJIAbwCSAJEAcABxAJMAcQB3AJQAcQCUAJUAcQCVAJMAlACaAJUAlAB3AJoAjgCWAJcAlwB1AJAAjwCXAJAAjwCOAJcAcgCQAHUAcgBqAJAAlgCYAJcAlgCZAJgAmAB5AJcAdQCXAHkAeAB5AJkAmACZAHkAfAB4AJsAeACZAJsAdwCcAJoAfACbAH4AhACfAHcAdwCfAJwAnQCeAH4AmwCdAH4AfgCeAIEAnQCgAJ4AngChAIEAgQChAIMAngCiAKEAngCgAKIAoQCiAKMAgwCjAKQAgwChAKMAgwCkAIUAhACJAKUAhAClAJ8AnwClAJwAhQCkAKYApACjAKYAhQCmAIYAhgCmAIgAiACmAKcAiACnAKgAiACoAIkAqQCrAKoAqQCsAKsAqwDTAKoAigDTAKsAigCLANMA0wCLAK0ArQCuANcArQCLAK4AiwCMAK4ArgDZANcArgDaANkArgCvANoArgCwAK8ArgCMALAAsACMALEAjACNALEAsQCNALIAqQCzAKwAswCOAKwAjgCrAKwAjQCRALIAkQCSALIAcACTAJIAkwCVALQAkwC0AJIAlQC1ALQAlQCaALUAlgCOALYAjgCzALYAtQC4ALcAmgC4ALUAmQCWALkAlgC2ALkAmgC6ALgAuAC6ALsAmwCZALwAmQC5ALwAnAC9AJoAmgC9ALoAugC9AL4AugC+ALsAnQCbAL8AmwC8AL8AnADAAL0AoACdAMEAnQC/AMEAnADCAMAAoADBAMMAoADDAKIAxAClAMUAnAClAMQAnADEAMIAwQDGAMMAwwDGAMcAogDDAMcAogDHAMgAogDIAKMAowDIAKYAyADJAKYAyQDKAKYAygDLAKYApgDLAKcAywDMAKcAzADNAKcAzQDOAKcAzgDPAKcApwDQAKgApwDPANAAiQDFAKUA0gDTANQA1ADVANIA1ADWABgB1gDUAK0A1gCtANcA1gAZARgB1gDYABkB1gDXANgA2AAdARkB2ADXANkA2ADaAB0B2ADZANoA2gAfAR0B2gDbAB8B2gDcANsA3ACvAN0A3QCvAN4A3gCvAN8A0QDhAKoA4QCpAKoA0gCqANMA0gDRAKoA1ADTAK0A2gCvANwArwCwAN8A3wCwAOIAsACxAOMAsADjAOIA4ADiAOMA4ADfAOIA4ADjAOQA4wCxAOQAsQCyAOQAswCpAOUAqQDhAOUAsgCSAOYAsgDmAOQAkgC0AOcAkgDnAOYAtADoAOcAtAC1AOgAtgCzAOkAswDlAOkAtwDqALUAtQDqAOgAuQDtAOwAuQC2AO0AtgDpAO0A7QDpAO4A7QDuAOwA7gDvAOwA7gDwAO8A7gDxAPAA7gDpAPEA8ADyAO8A8ADxAPMA8ADzAPIA8wDxAOsAuADzALcAtwDzAOoA6gDrAPMAuQDsAPQA7ADvAPQA7wD1APQA7wDyAPUAuwD1APIAuwDyALgAuADyAPMAvAD0APYAvAC5APQA9AD1APYA9QD3APYAvgD3APUAvgD1ALsAvAD2APgA9gD5APgA9gD3APkA9wD6APkAvQD6APcAvQD3AL4AvwC8APsAvAD4APsA+AD8APsA+QD9APwA+QD8APgA+QD6AP0A+gD/AP0A/QD/AP4AwAD/AL0AvQD/APoAwQC/AAABvwD7AAEBvwABAQAB/AABAfsA/AD9AAEBwgACAcAAwAACAf8A/wACAf4AwQAAAQMBBAHFAAUBxADFAAQBxAAEAcIAwgAEAQIBwQAGAcYAwQADAQYBzQAHAc4AzwAIAQkBzgAIAc8AzgAHAQgBzwAJAdAAqADFAIkAxgAKAccAxwAKAcgAyAAKAQsByQDIAAsByQALAQwByQAMAcoAygAMAQ0BygANAQ4BygAOAcsAywAOAQ8BywAPARABywAQAcwAzAAQAREBzAARARIBzQDMABIBzQASAQcBFQEXARYBFQEYARcBFwEYARkBFwEaARYBFwEbARoBFwEZARsBGwEcARoBGwEZARwBHAEZAR0BHAEeARoBHAEdAR8BHAEfAdsAHAEgAR4BHAEhASABHAHbACEBIQHbAN0AJAElAVQBJAHRACUB0QDSACUBJQFVAVQB0gDVACUBJQHVAFcBJQFXAVUB1QAUAVcBEwEUAdUA1AAYAdUAFQHVABgBFQETAdUA2wDcAN0AIgHdAN4AIgEhAd0A3gDfACMBIgHeACMB3wAmASMB3wDgACYBJgEnASMBJgFkAScBJgHgAGQB4QDRACgB0QAkASgB5AApAeAA4AApAWQB5QDhACoB4QAoASoB5AAtASkB5ADmAC0B5gAuAS0B5gDnAC4B5wDoAC4B6QDlAC8B5QAqAS8BLwEwAekALwExATABKwExAS8BKwEvASoBLAExASsBMQHrADABLAEyATEBMQEyAesALQEyASwBLgEyAS0B6gDrADIB6gAyAegA6AAyAS4BMAHrAOkA8QDpAOsAAAEBATMBAQE0ATMBAQH9ADQB/QA1ATQB/QD+ADUB/gA2ATUB/gA3ATYB/gACATcBAAEzAQMBNAE4ATMBNQE4ATQBNQE5ATgBNQE6ATkBNQE7AToBNQE8ATsBNgE8ATUBNgE9AT4BNgE+ATwBPQEFAT4BBAEFAT0BBAE9AQIBAgE9ATcBNwE9ATYBBgEDAT8BCQEIAUABCQFBAdAA0ABCAagA0ABBAUIBqABCAcUAxQBCAXQBBQHFAHQBBQF0AT4BBgFDAcYABgE/AUMBQwFEAcYAxgBEAQoBCgFEAUUBCgFFAQsBCwFFAUYBCwFGAUcBEQFIAUkBEQFJARIBEgFJAUoBEgFKAQcBSgFAAQgBSgEIAQcBRQFEAUsBRQFLAUwBCwFNAQwBCwFHAU0BDAFNAU4BDAFOAQ0BDQFOAU8BDgENAU8BDgFPAVABDgFQAQ8BDwFQAVEBDwFRARABSAERARABUgFUAVMBUwFUAVUBUwFVAVYBVgFVAVcBVgFXAVgBWAFXAVkBWQFXARQBWQEUAVoBEwFaARQBWgFbAVkBEwEVAVoBFQFcAVoBWgFcAV0BWgFdAVsBFQEWAVwBXAEWAV0BFgEaAV0BGgEeAV0BHgFeAV0BHgEgAV4BIQFfASABIAFfAV4BIQEiAV8BXwFgAV4BIgEjAV8BXwEjAWEBXwFhAWABYQEjAWIBJAFUAWMBUgFjAVQBIwEnAWQBIwFkAWIBKAEkAWUBJAFjAWUBKQFmAWQBKAFnASoBKAFoAWcBKAFlAWgBKgFnASsBKwFnAWkBZwFoAWkBaQFqASsBagFpAWsBKwFqASwBLAFqAWwBagFrAWwBbAFrAW0BbAFtASwBLAFtAS0BLQFtASkBKQFmAW0BZgFrAW0BAwEzAW4BbgEzAW8BMwE4AW8BbwFwAW4BbwFxAXABbwE4AXEBOAE5AXEBOQE6AXEBcQFyAXABcQFzAXIBcQE6AXMBOgE7AXMBOwFzATwBcwF0AXIBcwF1AXQBcwE8AXUBdQE+AXQBdQE8AT4BPwEDAXYBAwFuAXYBCQF3AXgBCQFAAXcBCQF5AUEBCQF4AXkBQQF5AUIBPwF6AUMBPwF2AXoBQAGrAXcBSgGrAUABegF7AUMBQwF7AaUBQwF8AUQBQwGlAXwBRAF8AX0BRAF9AUsBSwF9AX4BSwF+AUwBRQFMAX8BRQF/AYABRQGAAUYBgAF/AYEBgAGBAUYBRgGBAUcBgQGCAUcBRwGCAU0BTQGCAYMBTQGDAYQBTQGEAU4BTgGEAYUBTgGFAU8BUAGGAVEBUQGGAYcBUQGHAYgBUQGIARABEAGIAYkBEAGJAUgBiQGKAUgBSAGKAUkBigGLAUkBSgFJAYsBSgGLAasBTwGFAYYBUAFPAYYBUgGMAY0BjAFSAY4BUgFTAY4BjgFTAY8BUwFWAY8BWAFZAVYBVgFZAZABWQGRAZABWQFbAZEBXQFeAVsBWwFeAZEBXgGSAZEBXgFgAZIBYAFhAZIBYQFiAZMBYQGTAZIBYgGUAZMBYwFSAZUBUgGNAZUBYgFkAZYBYgGWAZQBZQFjAZcBYwGVAZcBZgGZAWQBZgGYAZkBZAGZAZYBZQGXAWgBaQFoAWsBaAGYAWsBaAGXAZgBZgGYAWsBbgFwAZoBcAGbAZoBcAGcAZsBcAFyAZwBdgFuAZ0BbgGeAZ0BbgGaAZ4BmgGfAZ4BmgGbAaABmgGgAZ8BmwGhAaIBmwGiAaABeAGiAaEBeAF3AaIBeAGjAaEBeAF5AaMBmwGjAaEBmwGcAaMBnAF5AaMBnAF5AUIBnAFCAXIBcgF0AUIBdwGrAaQBdwGkAaIBpQGmAXwBpgGnAXwBfAGnAX0BfgGoAUwBTAGoAakBTAGpAX8BfwGpAYEBiQGsAYoBigGsAaoBigGqAYsBqgGrAYsBgQGpAYIBgwGCAYQBhAGCAYUBhQGCAYYBhgGCAYgBggGpAYgBhgGIAYcBiAGpAawBiAGsAYkBjAGtAY0BrQGMAa4BjAGOAa4BjgGvAa4BjgGPAa8BjwGwAa8BVgGQAY8BjwGQAbEBjwGxAbABkAGRAbEBkQGyAbEBkQGzAbIBkQG0AbMBkQGSAbQBkgG1AbQBkgGTAbYBkgG2AbUBkwG3AbYBkwGUAbcBtwG4AbYBlgG5AZQBlAG6AbcBlAG5AboBlwGVAbsBuwG8Ab0BvAG+Ab8BvAG/Ab0BvwG+AcABlgGZAcEBlgHBAbkBuQHBAcIBmQHDAcEBmQGYAcMBuQHCAboBvQGXAbsBvQGYAZcBvwGYAb0BwQGYAb8BwwGYAcEBnQHEAXYBnQGeAcQBxAGeAcUBngHGAcUBngHHAcYBngHIAccBngGfAcgBnwHJAcgBnwHKAckBnwHLAcoBnwGgAcsBoAHMAcsBoAHNAcwBoAGiAc4BoAHOAc0BzQHPAc4BzQHPAdABzQHQAcwBzwHRAdABzwHOAdEBegF2AdIBdgHEAdIBpAHTAaIBzgHTAdEBzgGiAdMBegHUAXsBegHSAdQBewHUAdUBewHVAaUBpQHVAdYBpQHWAaYB1gHXAaYB1wGnAaYBpwHYAX0B2AHZAX0BfQHZAX4BfgHZAdoBfgHaAagBqgHcAdsBqgHbAasBqwHbAaQBpAHbAdMBqAHaAakBqQHdAawBqQHaAd0BqgGsAdwBrAHdAdwBrQHeAY0B3gGtAd8BrQGuAd8B3wGuAeABrgGvAeABrwGwAeIBrwHiAeEBsAGxAeIBsQGyAeMBsQHjAeIBsgGzAeQBsgHkAeMBswHlAeQBswHmAeUBswG0AeYBtAHnAeYBtAHoAecBtAG1AegBtQHpAegBtQG2AekBtgG4AeoBuAHrAeoBuAG3AewBuAHsAesBlQGNAe0BjQHeAe0B5gHuAeUB5gHvAe4BtwG6AfABtwHwAewBlQHxAbsBlQHtAfEBvgHzAfIB5QH0AfIB8gH0Ab4BvgH0AcAB7gH0AeUB7gH1AfQB7gH2AfUB9AH1AcAB7gHvAfYBwAHBAb8BwgH3AboBugH3AfAB8AH3AfgB9wHCAfgB8QH5AbsBuwH5AbwBvAH5AfoBvAH6Ab4BvgH6AfMBwAH1AcEBwQH1AfsBwQH7AcIB+AH7AcIBxAHFATMCxQHGATMCxgE2AjMCxgHHATYCxwE5AjYCxwHIAToCxwE6AjkCyAH8AToCyAHJAfwByQH9AfwByQE+Av0ByQHKAT8CyQE/Aj4CygFBAj8CygH/AUECygHLAf8BzAHQAf4BzAH+AcsBywH+Af8B/gEAAv8B/gHQAQAC0AHRAQEC0AEBAgACAAIBAgICAAICAgMCAAIDAv8B/AEFAgQC/QEFAvwB0QHTAQYC0QEGAgEC1AEHAtUB1QEHAtYB1gEIAtcB1wEJAqcBpwEJAtgB2AEJAgoCBAINAgsCDQIOAgsCBQINAgQCBQIPAg0CBQIQAg8CDQIPAg4CEQLcAVsC2wHcARECEQISAtsB2wESAtMB0wESAhMC0wETAgYC2AEKAtkB2QEKAtoB2gEMAhQC2gEKAgwCCwIUAgwCCwIOAhQC2gEUAg4C2gEOAt0BDgJaAt0BDgIPAloC3QFbAtwB3QFaAlsCFQLeARYC3gHfARYCFgLfARcC3wHgARcCFwLgARgC4AGvARgCrwHhARgC4gHjARkC4gEZAuEB4wEaAhkC4wHkARoC5AHlARsC5wEcAuYB5wHoAR0C5wEdAhwC6AEeAh0C6AHpAR4CtgHqAR8CtgEfAukB6wEgAuoB6gEgAiEC6gEhAh8CIAIiAiECIALrASIC6wHsASIC3gEVAu0B5QEjAhsC5gEcAiQC5gEkAu8B7AHwASUC7AElAiIC8QHtASYC8gHzASMC8gEjAuUB7wEkAicC7wEnAigC9gEoAvUB9gHvASgC8AH4ASkC8AEpAiUCJQIpAioCKQL4ASoC8QErAvkB8QEmAisC+QErAvoB+gErAiwC+gEsAi0C8wH6AS0C8wEtAiMC9QEoAi4CKAInAi4C9QEvAvsB9QEuAi8C+wEwAvgB+wEvAjAC+AEqAjACMQIyAjMCMQI1AjQCMQIzAjUCNQIzAjYCNQI3AjQCNQI4AjcCNQI2AjkCNQI5AjoCNQI6AjsCPAI9Aj4CPAI+Aj8CPAI/AkECPAJBAv8BPAJCAkACPAL/AUICQgL/AUMCQgJDAkQCQgJEAkYCQgJGAkUCRQJGAkcCxAEzAkgCMgJIAjMCOgJJAjsCOgL8AUkCPgI9AkoC/wEDAkMCQwIDAksCAwICAksCQwJEAksCRAJMAksCRgJMAkQC0gHEAU0CxAFIAk0CBAJJAvwBPgJKAk4CPgJOAgUC/QE+AgUCAQIGAk8CAQJPAgICAgJPAksC0gFQAtQB0gFNAlAC1AFQAgcCBwJRAtYBBwJQAlECUQJSAggCUQIIAtYBCAJSAlMCCAJTAtcBUwJUAtcB1wFUAgkCVQJWAlQCVgJXAgwCCwIMAlcCCwJXAgQCBAJXAkkCEAJYAg8CEAIFAlgCBQJOAlgCWQJaAlgCEQJbAlwCXAJdAhECEQJdAhICEgJdAhMCXQJeAhMCBgITAk8CEwJeAk8CVAIKAgkCVgIMAgoCVgIKAlQCWgIPAlgCFQIWAl8CFgJgAl8CFgIXAmACYAIXAmECFwIYAmEC4QFiAhgC4QEZAmICGQJjAmICGQJkAmMCGQIaAmQCZAIaAmUCGgLkAWUC5AEbAmUCHAIdAmYCHQJoAmYCHQJnAmgCHQIeAmkCHQJpAmcCaQIeAmoCHgJrAmoCHgLpAWwCHgJsAmsC6QEfAmwCIgJtAiECbQIiAm4C7QEVAm8CFQJwAm8CFQJfAnACcQJ2AmQCZQJxAmQCZQIbAnECcQIbAnICIwJyAhsCHAJ5AiQCHAJmAnkCZgJoAnkCIgIlAnMCIgJzAm4CJgLtAXQC7QFvAnQCdQJ3AnYCcQJ1AnYCcQJyAnUCdQJyAngCIwJ4AnICJAJ5AicCeQJoAnoCKgJ8AiUCKgJ7AnwCJQJ8AnMCJgJ+AisCJgJ9An4CJgJ0An0CKwJ+An8CKwJ/AiwCLAJ/AoACgQJ2AoACLAKAAoECLAKBAi0CdwJ1AoECdwKBAnYCdQJ4AoECgQJ4Ai0CLQJ4AiMCeQKCAicCJwKDAi4CJwKCAoMCeQJ6AoICLgKDAi8CLwKDAoQCLwKEAjACMAKFAioCMAKEAoUCKgKFAnsCewKFAoYChQKEAocChQKHAoYCewKIAnwCewKGAogChgKIAokChgKHAokCfwJ+AooChAKLAocChAKDAosCMQKNAjICMQKMAo0CMQKOAowCjAKOAgUDjgKPAgUDjgIxAo8CjwIHAwUDjwKQAgcDMQKRAo8CjwKRApACkQKSApACMQI0ApECkQKTApICkQKUApMCkQKVApQCkQI0ApUCNAI3ApUClQKWApQClQKXApYClQI3ApcCNwI4ApcClwI4ApgCOAKZApgCOAI1ApkCNQI7ApkCPAKbAj0CPAKaApsCPAJAApoCmgKbApwCmgKcAp0CmgJAAp0CnQKeApwCnQINA54CQAKfAp0CnQKfAg0DQAJCAp8CnwKgAg0DnwIPA6ACnwKhAg8DnwJCAqECQgJFAqECoQIQAw8DoQKiAhADoQKjAqICoQJFAqMCRQJHAqMCSAIyAqQCMgKNAqQCpQKmApcCpQKnAqYCpQKoAqcCmAKlAqgCmAKoApkCmAKXAqUCqAKpAqcCOwKpAqgCOwJJAqkCOwKZAqgCSgI9AqoCPQKrAqoCPQKbAqsCTAKsAkYCRgKjAkcCRgKsAqMCTQKuAq0CTQJIAq4CSAKkAq4CrgKvAq0CpwK6AqYCpwKpArACSQKwAqkCSgKxAk4CSgKqArECqgKyArECqgKrArICSwJPArMCSwKzAkwCTQKtAlACUAKvAlECrQKvAlACUQKvArQCUQK0AlICtAKvArUCtAK1ArYCtAK2AlICUgK2AlMCtgK3AlMCUwK3AlQCVAK3AlUCtwK4AlUCuAK5AlUCuQK6ArsCuQK7AlUCVQK7AlYCpwK7AroCpwKwArsCuwKwAlYCVgKwAlcCVwKwAkkCTgKxAlgCsQJZAlgCsQK8AlkCsQKyArwCWQK9Ar4CWQK8Ar0CvgK/AlkCWQK/AloCvwLAAloCWgLAAlsCwAJcAlsCXALBAl0CXQLBAl4CXgLBAk8CTwLBAsICTwLCArMCwwLEAl8CYALDAl8CwwJhAsUCwwJgAmECYQIYAsUCGAJiAsYCGALGAsUCYgLHAsYCYgLIAscCYgLJAsgCYgJjAskCYwJkAskCZwJpAmgCaQLKAmgCaQJqAsoCagJrAsoCawLLAsoCawLMAssCawJsAswCbAIfAswCHwIhAs0CIQJtAs0CbQLOAs0CbQJuAs4CzgJuAs8CbwJwAtAC0AJwAtECcAJfAtECXwLSAtECXwLEAtICyALJAtMCyALTAtQC0wLJAtUCyQJkAtUCaALKAnoCcwLWAm4CbgLWAs8CdAJvAtcCbwLQAtcC0wLYAtQC0wLVAtgC1QJkAoACygLaAtkCygLZAnoC1gJzAtsCcwJ8AtsC3ALdAt4CfQJ0AtwCdALXAtwC1wLdAtwC3wLhAuAC3wLiAuEC2ALfAuAC2ALVAt8C3wLVAuMC3wLjAuIC1QKAAuMCdgKAAmQCegLZAoIC2QLaAuQCfAKIAuUCfALlAtsC5QLmAtsC5QKIAuYCiAKJAuYCfQLpAn4CfQLnAukCfQLcAucC3ALeAugC3ALoAucCfgLpAuoCfgLqAooCigLsAusCigLqAuwCigLrAu0CigLtAn8C4QLrAu0C4QLtAuIC4QLrAuwC4QLsAuAC4gLjAu0C7QLjAn8CfwLjAoACggLuAoMCgwLuAu8CgwLvAosC2QLvAu4C2QLkAu8C2QLuAoIC7wLwAosCiwLwAocChwLwAvEChwLxAvIChwLyAokCiQLyAuYC5wLoAukC6gLpAvMC6gLzAvQC6gL0AvUC6gL1AuwC8QLwAvYC8QL2AvIC+AL5AvcC+AL3AvoC+AL7AvkC/QIAA/8CAgMDAwQDAgMEAwUD9wIDAwID9wICAwYDAgMFAwYDBgMFAwcDBgMHA5AC9wIGA/oCBgOQAvoC+gKQApIC+gKSApMC+gKTAggDCAOTApQC+AL6AggD+AIJA/wC+AIIAwkDCAOUAgkDCgMLAwwDCgMMA54CCgOeAg0D/QL+AgsD/QILAwoDCgMNA6AC/QIKAw4DCgOgAg4DDgOgAg8DDgMPAxADAAP9Ag4DDgMQAxEDAAMOAxIDDgMRAxIDAAMSAwEDEwMUA40CjAITA40CjAIFAxMDBAMTAwUDlAIWAxUDlAIWA5YClAIVAwkDlgIWAxcDlgIXA5cCnAIYA5sCnAKeAhgDngIYAwwDEAOiAhkDogIaAxkDEAMaAxEDEAMZAxoDEQMbAxwDEQMaAxsDGgOjAhsDGgOiAqMCEQMcAxIDpAKNAh0DjQIUAx0DFgMeAx8DFgMfAxUDFgMXAx4DFwOXAroClwKmAroCqwKbArICmwIYA7ICrAIgAyEDrAJMAiADrAIbA6MCrAIhAxsDpAIiA64CpAIdAyIDrgIiA68CIgMjA68CIgMdAyMDHgMkAyUDHgMlAx8DHgMXAyQDJAMXAyYDFwO6AiYDGAMnA7ICswIoA0wCTAIoAyADrwIpA7UCrwIjAykDtQIpAyoDtQIqA7YCtgIrA7cCtwIrA7gCKwMsA7gCLAMtA7gCJAMtAyUDJAMmAy0DLQMmA7gCuAImA7kCuQImA7oCvAKyAr0CvQKyAi4DvQIuA74CJwMuA7ICJwMvAy4DLgMvA74CvgIvA78CLwMwA78CvwIwA8ACwAIxA1wCXAIxA8ECMQPCAsECswLCAigDMgMzA8QCwwIyA8QCwwI0AzIDNAPDAsUCxQLGAjUDNQPGAjYDxgI3AzYDxgI4AzcDxgLHAjgDxwI5AzgDxwLIAjkDywI6A8oCywLMAjoDzAI7AzoDzAI8AzsDzAIfAjwDHwLNAj0DzgI+A80CzQI+Az0DPgPPAj8DPgPOAs8C0ALRAkADQAPSAjMDQAPRAtICxAIzA9ICOANBA0IDOANCAzcDOAM5A0ED1AI5A8gCzwLWAkMDzwJDAz8D1wLQAkQD0AJAA0QDQgNBA0UDQQM5A0UD2AI5A9QCygJPA9oCygI6A08D2wJGA9YC1gJGA0MD3QJHA94C1wJEA90C4AI5A9gC2wLmAkgDRgPbAkgD3gJHA0kD3gJJA0oD6ALeAkoDSwNNA0wDRQPgAksDSwPgAk4DSwNOA00D7AJOA+ACOQPgAkUD5AJPA+8C5ALaAk8D5gLyAkgD6AJQA+kC6AJKA1AD6QJQA/MC8wJQA1ED8wJTA1ID8wJRA1MD8wJSA1QD8wJUA/QCTANUA1IDTANNA1QDTANSA1MDTANTA0sDTQNOA1QDVANOA/QC9AL1Ak4D9QLsAk4D7wJVA/AC7wJPA1UDVQNWA/AC8AJWA/YC9gJWA1cD9gJXA1gD9gJYA/IC8gJYA2ED8gJhA0gDSgNJA1kDSgNZA1ADUANZA1EDUQNZA1oDUQNaA1sDUQNbA1MDVgNVA1wDVgNcA10DVgNdA14DVgNeA1cDVwNeA18DWANfA2ADWANXA18DWANgA2EDWQNJA2IDWQNiA2MDWQNjA2QDWQNkA1oDWgNkA1sDZQNcA2YDXQNcA2UDXQNlA2cDXgNdA2cDXgNnA18DYANxA2EDYwNiA2gDYwNoA2kDYwNpA2oDYwNqA2QDZANqA2sDZANrA2wDZANsA1sDZQNmA20DZQNtA24DZQNuA/8CZQP/Am8DZwNlA28DZwNvA3ADXwNxA2ADXwNwA3EDXwNnA3ADaANiA3ID9wJoA3ID9wJpA2gD9wL5AmkD+QJqA2kD+QL7AmoD+wJrA2oDawN0A3MDawP7AnQD+wJ0A3UD+wJ1A/gCawNzA2wD+AJ1A/wC/gL9AnYDbgNtA3cD/QJ3A3YD/QJuA3cD/QL/Am4DAANvA/8CbwMAA3gDAAMBA3gDeAMBA3kDcAN5A3EDcAN4A3kDcANvA3gDcgN6AwQDAwNyAwQDAwP3AnIDdAN8A3sDdAN8A3UDdAN7A3MDdQP8AgkDdQMJA3wDCwN9AwwDCwP+An0D/gJ9A3YDdgN3A30DAQN+A3kDAQMSA34DEwN6A38DEwN/AxQDBAN6AxMDfAOBA4ADfAOAA3sDfAMJA4EDDAN9AxgDHAMbA4IDHAOCAxIDEgOCA34DHQMUA4MDFAN/A4MDgAOBA4UDgQMJA4UDHwMJAxUDGAOGAycDGAN9A4YDIQO2AxsDggMbA7YDgwOHAx0DHQOHAyMDgwOEA4cDhwOEA4gDhwOIAyMDJQMJAx8DIAMoA4kDIAOJAyEDIwOKAykDIwOIA4oDigOLAykDKQOLAyoDKgOLA7YCiwMrA7YCjAONAysDKwONAywDjQOOAywDhQMlA44DjgMlAywDLAMlAy0DCQMlA4UDJwOPAy8DJwOGA48DhgOQA48DjwOQAy8DLwOQAzADMAOQA8ACwAKRAzEDMQOSA8ICwgKSAygDkgOTAygDKAOTA4kDlAMzA5UDMgOVAzMDMgM0A5UDlQM0A5YDNAPFApYDxQI1A5cDNQOYA5cDNQOZA5gDNQM2A5oDNQOaA5kDmgM3A58DmgM2AzcDOwObAzoDOwM8A5wDOwOcA5sDnAM8A50DPAMfAp0DHwI9A50DPgM/Az0DlAOeAzMDngNAAzMDQgOfAzcDoANEA6EDRANAA6EDQAOeA6EDQwNGA6IDogNGA6MD3QKkA8wD3QLMA0cDRAOgA90CoAOkA90CRQOfA0IDOgObA1UDOgNVA08DRgNIA6UDRgOlA6MDpQNIA6YDnwNTA6oDSwNTA58DSwOfA0UDSAOoA6YDUwOnA6oDWwOnA1MDSQNHA6kDSQOpA2IDpwOrA6oDWwOrA6cDVQOsA2YDXANVA2YDVQObA6wDSAOtA6gDYQOtA0gDYQNxA60DYgOpA64DqwOvA6oDbAOvA6sDbAOrA1sDYgOuA3IDcwOvA2wDbQNmA3cDcQN5A60DcgOuA9YDcgPWA3oDewOvA3MDZgOsA7ADdwOwA30DdwNmA7ADeQN+A60DegOxA38DegPWA7EDgAOvA3sDggOyA34DfwOxA4MDgwOxA7MDgwOzA4QDrwO0A7sDgAO0A68DIQO1A7YDggO2A7IDhAO3A7gDhAOzA7cDhAO4A4gDhQO0A4ADfQOwA4YDIQOJA7UDiAO5A4oDiAO4A7kDuQO6A4oDigO6A4sDiwO6AysDugOMAysDjAO7A7QDjAO0A40DjQO0A44DjgO0A4UDhgO8A5ADhgOwA7wDsAOsA7wDvAO9A5ADkAO9A8ACvQORA8ACMQORA5IDkQOTA5IDlAO+A78DvgOUA8ADlAOVA8ADlQOWA8ADxQKXA5YDmAPBA5cDmAPCA8EDmAOZA8IDmQOaA8IDmgOfA8IDmwOcA8MDnAOdA8MDPQPFA8QDPQM/A8UDngOUA8YDlAO/A8YDxwPQA8gDxwPCA9ADwQPCA8cDwQPHA8gDwgOfA9ADQwPyAz8DPwPyA8UDoAPJA8oDoAOhA8kDoQOeA8kDngPGA8kDQwOiA/ID8gOiA8sDogOjA8sDoAPKA6QDowOlA8sDpQOmA84DpQPOA80DzAPPA0cDzgOmA9QDpgOoA9QDRwPPA6kD0QPQA7sDyAPQA9ED0AOfA7sDmwPDA9IDqAOtA9QDqQPPA9MDqgO7A58DrAObA9IDqgOvA7sDrQPVA9QDqQPTA9YDqQPWA64DsQPWA9cDfgOyA9gDfgPYA60DrQPYA9kDrQPZA9UDsQPXA9oDsQPaA7MDtgMCBNsDtQMCBLYDtgPcA7IDtgPbA9wDsgMDBNgDsgPcAwMEtwOzA90DswPaA90DiQPeA7UDtQPeAwIEtwPfA7gDtwPdA98DuAPfA+ADuAPgA7kDugPhA4wD4QPiA4wDjAPiA7sD0QO7A+IDrAPjA7wDrAPSA+MD0gPkA+MD4wO8A+QDvAPkA70DvQPkA+UD0gPlA+QD5QMJBL0DCQSRA70DkQPmA5MDkwPmA4kDiQPmA94D5wO+A8ADlgOXA+gDlwPpA+gDlwPqA+kDlwPrA+oDlwPBA+sDnQPsA+0DnQPtA8MDnQM9A+4DnQPuA+wDPQPEA+4DxAPFA+8D7wPFAw8ExgO/A/ADyAPxA+sDyAPrA8ED6wPxA+oDxQPyAw8EyQMQBBEEyQMRBMoDxgPwA8kD8AMQBMkD8gPLA/MD9AMTBMwDpAP0A8wDpAPKA/QD9APKAxEEywOlA/UDpQPNA/UDzAMTBM8DzgP2A80DzgP3A/YDzgPUA/cD9wPUA/sDwwPtA/gD0QPxA8gDzwMTBPkDzwP5A9MD0QP6A/ED1APVA/sD1QP8A/sDwwP4A9ID0wP5A9YD1wP9A/4D1wPWA/0D1gP5A/0D2QPYA/8D2QP/A9UD1QP/AwAE1QMABPwD1wP+AwEE1wMBBNoD2AMDBP8D2gMBBN0DAgTeAyEE3QMEBN8D3wMFBOAD4AMFBAYE4AMGBLkDuQMGBLoDBgQHBLoDugMHBOEDBwT6A+ED4QP6A+ID4gP6A9ED0gMIBOUD0gP4AwgECAQJBOUD5gMhBN4DvgMLBL8DvgMKBAsEvgPnAwoECgTnAwwE5wPAAwwEwAOWAwwElgPoAy0E6APpAy0ExAPvAw0E7wMOBA0EDgTvAw8E8AMLBBAE8AO/AwsEDwTyA0sE8wPLAxIE8gPzA0sEywP1AxIEFATNA/YD9gP3AxUE9wP7AxYE9wMWBBUEFgT7AxgE6gP6AyAE8QP6A+oD7QPsAxcE7QMXBPgD+wMZBBgE+wP8AxkE/AMABBoE/AMaBBsE/AMbBBkE/gNABAEE2wNBBBwE2wMCBEEE2wMcBNwD/wMdBAAEAAQeBBoEAAQdBB4EGgQeBBsE3QMfBAQE3QMBBB8EAQRABB8EAgQhBEEEBAQiBN8DIgQjBN8D3wMjBAUEBQQjBAYEBgQkBAcEJAQgBPoDJAT6AwcE+AMlBAgE+AMXBCUEJQQmBAgECAQmBAkECQQmBCcEJwSRAwkEkQMoBOYD5gMoBCEEKAQpBCEECgQrBAsECgQqBCsECgQMBCoEDASWAywElgMtBCwELQTpAy4E6QM5BC4E6QPqAzkE7AMvBDAE7APuAy8E7gPEAzEExAMNBDEEDgQPBEkECwQyBBAECwQrBDIEDwRLBEkEEAQyBDQEEAQ0BBEE8wMSBDMESwTzAzME9ANOBBME9AMRBDQEEgT1AzUE9QNQBDUE9QPNA1AEzQMUBFAEFQQWBDYE7AMwBBcEGAQ3BBYEFgQ3BDYENwQYBDgE+QNOBDoEEwROBPkD6gNDBDkE6gMgBEMEGAQZBDsEGAQ7BDgEFwQwBDwE/QM9BP4D/QP5Az0E+QM6BD0EGwQ+BBkEGQQ+BD8EGQQ/BDsE/gM9BEAEHARcBNwD3ANcBAMEGwQeBEIEGwRCBD4EPgRCBD8EQQQhBGcEBgREBCQERARDBCAERAQgBCQEFwQ8BCUEJwRFBJEDRQQoBJEDKARmBCkEKQRmBGcEIQQpBGcEKgQMBGkEDAQsBGkELgQ5BEYELwRHBDAEMQQNBEgEDQQOBEgESAQOBEkEMgQrBEoETARPBDQEMgRMBDQEMgRKBEwE9ANNBE4E9AM0BE8E9ANPBE0ENgQ3BFEENwQ4BFIENwRSBFEEOQRDBEYEUgQ4BFMEMARHBIcEQwRUBEYEMASHBDwEOAQ7BFMEUwQ7BFUEPQRWBFcEPQQ6BFYEOwQ/BFgEOwRYBFkEVQQ7BFkEPQRXBFoEPQRaBEAEHARbBIkEHARBBFsEHASJBFwEQgRdBD8EPwReBFgEPwRdBF4EWQRYBF4EHwRfBAQEQARaBB8EWgRfBB8EPASHBJAEQQRnBFsEBARgBCIEBARfBGAEYARhBCIEIgRhBCMEIwRhBGIEIwRiBAYEYgRjBAYEYwRkBAYEBgRkBEQEZARDBEQEPARlBCUEPASQBGUEZQQnBCUEJQQnBCYERQRmBCgEKgRoBCsEaAQqBGkELAQtBGoELQQuBGoELgRrBGoELgRGBGsEbAQvBG0EbARHBC8ELwTuA20EMQRuBO4DMQRvBG4EMQRIBG8ESARJBG8EKwRoBEoEbwRJBHAEcARJBEsETARzBE8EcAQzBHEEMwQSBHEESwQzBHAETQRyBE4ETQRPBHMEEgQ1BHEEUQRSBHUEbASHBEcEUwR2BFIEUgR2BHcEUgR3BHgEUgR4BHUEdwR5BHgETgRyBHoETgR6BDoEdwR2BHsEdwR7BHkEVAR8BEYERgR8BGsEdASHBGwEdgR/BH0EewR2BH0EUwRVBH8EUwR/BHYEfAR+BGsEVgSABFcEOgR6BFYEfASBBH4EVQRZBIIEVQSCBIMEVQSDBH8EfwSDBIQEgwSCBIQEfwSEBIUEfQR/BIUEVwSABFoEfASGBIEEiASJBFsEiQSKBFwEXASKBAMEXgSLBFkEWQSMBIIEWQSLBIwEggSNBIQEggSMBI0EhQSEBI0EXwRaBI4EfASPBIYEdASQBIcEiARbBJEEkQRbBGcEXwSSBGAEXwSOBJIEYASSBJMEYASTBGEEYQSTBGIEYwSUBGQEZASUBEMEQwSUBFQEVASUBHwEdASVBJAEkASVBJYEkASWBGUElwRFBCcERQSYBGYEZgSYBGcEkQRnBJgEaARpBJkELARqBJoEawSbBGoEagSbBJwEagScBJoEmwSdBJwEmwRrBJ0EngSfBOUEbASgBJ4EngSgBJ8EoARsBG0EbQTuA6AEbgRvBKEESgRoBKIEaASZBKIEcASjBG8EbwSjBKEEpASoBHMETASkBHMETARKBKQESgSiBKQEcASlBKMEcARxBKUETQSmBKcETQSnBHIETQRzBKgETQSoBKYEcQQ1BKUENQRQBBQEngTlBKkEeAR5BKoEegSnBKsEcgSnBHoEewSsBHkEeQSsBK0EeQStBK4EeQSuBKoErQSvBK4EawSwBJ0EbASeBHQEngSpBHQErQSsBLEErQSxBK8EewR9BLIEewSyBKwEawR+BLAEsgSzBKwEsQSsBLMEsQSzBLQEVgS1BIAEVgR6BLUEegSrBLUEtgSBBLAEfgSBBLYEfgS2BLAEfQSFBLcEfQS3BLgEfQS4BLIEuAS3BLIEsgS3BLMEgAS1BLkEgAS5BFoEugSGBLAEgQSGBLoEgQS6BLAEuwS8BIkEuwSJBIgEiQS8BIoEjAS9BI0EjQS9BIUEhQS+BLcEhQS9BL4EtwS+BL8EswS/BMAEswS3BL8EWgS5BI4EwQSPBLAEhgSPBMEEhgTBBLAEdASpBP8EkQTCBIgEiATCBLsEkwSSBGIEjgRiBJIEAgVjBGIEYwTDBJQElATDBHwEfATDBMQEjwR8BMQEjwTEBLAEdATFBJUEdATGBMUEdAT/BMYExQTHBMgExQTGBMcExQTIBJUElQSWBMgElgTIBMcElgTHBGUEZQTHBCcExwSXBCcElwTJBEUEyQTKBEUERQTKBJgEmATKBJEEkQTKBMIEywTMBJkEaQTLBJkEaQQsBMsEywQsBM0ELASaBM0EmgScBM4EnATPBM4EnATQBM8EnASdBNEEnATRBNAE0ATkBM8E0ATRBOQE0gTTBNQE0gTVBNME0gSfBNUE0gTlBJ8EnwSgBNUEoATuA9YE7gPXBNYE7gNuBNcE1wShBNgE1wRuBKEEmQTMBKIEowTZBKEEoQTZBNgEpASiBNoEogTMBNoEowSlBNsEowTbBNkEpgTcBKcEpgSoBN0EpATdBKgE0gTUBN4EpQQ1BN8EpQTfBNsENQTgBN8ENQQUBOAE4AQUBPYD0gThBOUE0gTeBOEEpwTcBKsEqwTcBOIEnQTjBNEE0QTjBOQErgSvBOYEsATjBJ0E4wT9BOQE4QTzBOUE5QTzBKkErwSxBOcErwTnBOgErwToBOYE5wSxBOkE5wTqBOgE5wTrBOoE5wTpBOsE6wTpBOwEsQS0BO0EsQTtBOkE6QTuBOwEtQSrBO8EqwTiBO8EswTwBLQEtATwBO0E6QTtBO4EtQTxBLkEtQTvBPEE8QTyBLkE9AT2BPUEuwT2BPQEuwT0BLwE9AT3BLwEvAT4BIoEvAT3BPgEigT4BAMEvwT5BMAEvwS+BPkEswTABPoEswT6BPAEwAT5BPoE8AT6BH8F8AR/Be0E7QR/BfsE7gTtBPsEuQTyBPwEuQT8BI4E4QTeBP4E4QT/BPME8wT/BKkE9gQABfUE9gTCBAAFwgT2BLsEjgQBBWIEjgT8BAEFAQUCBWIEAgWGBWMEhgUDBWMEYwQDBcMEAwUEBcMEwwQEBcQExAQEBbAEsAQEBQUFsAQFBeME4wQFBf0E4QQGBf8E4QT+BAYF/wQGBQcF/wQHBcYEBwUIBcYExgQIBccECAWXBMcElwQJBckECQUABcoECQXKBMkEwgTKBAAFywQKBcwEywTNBAoFCgXNBAsFzQSaBEsFmgTOBAwFmgQMBUsFzwQNBc4EzgQNBQwFDQUOBQwFDQUPBQ4FDQXPBA8FzwTkBBAFzwQQBQ8FDwURBQ4FDwUQBREFEgUTBVcFEgUUBRUFEgUVBRMFFAXTBBUFFAUSBRYFFAUWBdME0wQWBdQE0wTVBBUF1QQXBRUF1QSgBBcFoATWBBgFoAQYBRcF1gQZBRgF1gQaBRkF1gTXBBoF1wTYBBoFzAQKBRsFFgUSBdQEGgXYBBwFHAXYBNkEpATaBB0FzAQbBdoEHAUfBSAFHAUgBR4F2wQgBR8F2wQfBdkE2QQfBRwFpgQhBdwEpgTdBCEFIQXdBGUFpAQdBd0E3QQdBWUF2wTfBCAFEgUzBdQE3gTUBDMF5AQiBRAFEAUiBREF5AT9BCIFIgUjBREFEgVXBSQF6gTrBCUF6wTsBCUFJQXsBCYF7AQnBSYFJgUnBSgFKAUnBSkFKAUpBSoFEgUrBTMFEgUkBSsF7ATuBCcF7gQsBScFJwUsBS8FJwUvBSkFKQUtBSoFKQUvBS0F7wTiBC4F7gQvBSwFLwUwBS0F7wQxBfEELgUxBe8E8QQxBTIF8QQyBfIENAV8BfQENAX0BPUE9AQ1BfcE9AR8BTUF9wQ1BfgE+QQ2BfoE+QRHBjYF+gQ2BX8FfwU3BfsE+wQ3Be4E7gQ4BS8F7gQ3BTgFLwU4BTkFLwU5BTAF8gQ6BfwE8gQyBToFKwUkBTsFMwUrBf4E3gQzBf4ENAX1BDwFPAX1BAAF/AQ9BQEF/AQ6BT0FPQU6BT4FPQU+BQEFAQU+BQIFPgWGBQIFhgU/BQMFAwU/BQQFBAU/BUAFBAVABQUFQAVBBUIFQAU/BUEFQAVCBQUFBQVCBf0E/QRCBUEF/QRBBSIFIgVBBUMFIgVDBSMFKwU7BUQFKwVEBUUF/gRFBQYF/gQrBUUFRQVGBQYFBgVGBQcFBwVGBQgFRgWQBQgFkAVHBQgFCAVHBZcElwRIBUkFlwRJBQkFPAVJBUgFPAUABUkFSQUABQkFCgULBUoFCwXNBEsFCwVLBUwFDgVNBQwFDAVNBU4FDgURBU8FDgVPBU0FTQVQBU4FTQVRBVAFTQVPBVEFUQVSBVAFXQVUBVMFVAVWBVUFVgVXBVgFVgVYBVUFEwVYBVcFEwUVBVgFWAUVBVUFFwUYBVoFGAVbBVoFGAUZBVsFWwUZBVwFGQUaBVwFCgVKBRsFVgVeBVcFVgVUBV4FXwWfBVwFHAVfBRoFGgVfBVwF2gRgBR0F2gQbBWAFGwVhBWAFHAUeBWIFHAViBV8FXwViBZ8FHgVjBWIFHgUgBWMFIQVkBdwEIQVlBWQFZQUdBWYFYAVmBR0FUQVnBVIFIAVoBWMFYwVoBWIFIAXfBGgF3ARkBWkFTwVqBVEFUQVqBWcF4gTcBGkFEQWEBU8FawVsBV0FXQVsBW0FVAVdBW0FVAVtBV4FXgV6BVcFIwWEBREFXgVtBXoFVwV6BSQF5gToBG8F5gRvBW4F6ATqBHAF6ARwBW8FcAXqBHEF6gQlBXEFJQUmBXEFcQUmBXIFJgUoBXIFKAUqBXIFcgUqBXMFTwWEBWoFcwUqBXQFKgUtBXUFKgV1BXQF4gR2BS4F4gRpBXYFdgVpBXcFdgV3BS4FLQUwBXUFLgV3BTEFMQV4BTIFMQV5BXgFMQV3BXkFNAV7BXwFewV9BXwFfAV+BTUFfAV9BX4FNQV+BfgEAwSYCP8DfwWABTcFNwW6BYEFNwWBBTgFOAWBBTkFMAU5BYIFOQWBBYIFdQUwBYIFMgV4BYMFMgWDBToFbQU7BXoFegU7BSQFPAXDBbYFNAU8BXsFewU8BbYFOgWFBT4FOgWDBYUFhQWGBT4FPwWHBUEFhwWIBYkFhwWJBUEFQQWJBUMFQwWJBSMFIwWJBYgFIwWIBYQFhAWIBYoFhAWKBWoFagWKBYsFagWLBWcFbQVsBYwFbQWMBY0FbQWNBTsFOwWNBY4FOwWOBUQFjgWPBUQFRAWPBUUFjwVGBUUFRwWRBZcEkQXDBUgFkQVIBZcEPAVIBcMFCwVMBUoFTAWSBUoFTAVLBZMFTAWTBZIFSwWUBZMFSwWVBZQFSwUMBZUFUAWWBU4FUAVSBZYFlgVSBZcFlgWXBZgFlgWYBZkFXQWZBZgFXQVTBZkFUwVUBVUFUwVVBZkFFQUXBVkFFwWaBVkFFwVaBZoFWgWbBZoFWgWcBZsFWgVbBZwFWwVcBZwFSgWdBRsFngWcBZ8FnAWeBZsFnAVcBZ8FYAVhBaAFGwWdBWEFngWfBaEFnwWiBaMFnwWjBaEFYgWiBZ8FZQWkBWQFZQVmBaUFZQWlBaQFYAWgBWYFZgWgBaUFYgWmBaIFogWmBaMFYgVoBaYFUgXABZcFlwXABacFlwWnBZgFawVdBZgFrgTmBKgFUgVnBcAFawWYBacF5gRuBagFbwVwBakFqQVwBaoFcAVxBaoFqgVxBasFqwVxBawFcQVyBawFrAVyBa0FrQVyBa4FcgVzBa4FrgVzBa8FaQVkBbAFcwV0Ba8FdAWxBa8FaQWyBXcFaQWwBbIFdAV1BbEFdwWzBXkFdwWyBbMFeQWzBbQFeQW0BXgFtQUCBrcFtQW3BbYFewW2BbcFewW3BX0FtwW4BX0FtwUCBrgFfQW4BX4FfgXhB/gEvgRGBvkE+QRGBkcGfwU2BYAFgAW5BboFgAW6BTcFugW5BbsFugW8BYEFugW7BbwFgQW9BYIFggW9BXUFdQW9Bb4FdQW+BbEFeAW/BYMFeAW0Bb8FpwXABcEFbAWnBcEFbAVrBacFwgW2BcMFtQW2BcIFvwXEBYMFgwXEBYUFhQXEBYYFxAXFBYYFxQUQBoYFhgUQBj8FEAaOBj8FjgbGBT8FPwXGBYcFhwXGBYgFxgXHBYgFiAXHBYoFigXHBcgFyAXJBcoFyAXHBckFyAXKBYoFigXKBYsFiwXKBWcFZwXKBckFZwXJBcAFwAXJBcEFwQXJBcsFbAXBBcsFbAXMBYwFbAXLBcwFzAXOBc0FzAXLBc4FzAXNBYwFjAXNBY0FjQXNBc4FjQXOBY4FjgXOBY8FzgXPBY8FjwXPBUYFRgXPBZAFkAXQBUcF0AXRBdIF0AXSBUcFRwXSBZEFkQXSBcMFwgXDBdIFwgXSBdEFkgXTBUoFkgWTBdMFkwXUBdMFkwWUBdQFDAVOBdUFTgWWBdUFlgWZBdYFlgXWBdUFmQVVBdYFVQUVBdcFFQVZBdcFWQXYBdcFWQXZBdgFWQXaBdkFWQWaBdoFmgWbBdoFSgXbBZ0FSgXTBdsF2gXcBd0F2gXeBdwFngXeBZsFmwXeBdoFYQXfBaAFYQWdBd8FnQXgBd8FnQXbBeAF3QXcBeEF3AXiBeMF3AXjBeEFngWhBeIFngXiBd4F3gXiBdwFpAWlBeQFpQWgBeUFpQXlBeQFoAXfBeUF4gWhBeMFowXjBaEFowWmBeMFbgVvBeYFbgXmBagFbwXnBeYFbwXoBecFbwWpBegFqQXpBegFqQXqBekFqQWqBeoFqgXxBeoFqgWrBfEFqwXrBfEFqwWsBesFrAWtBesFrQWuBewFrgWvBewF7AWvBe0F7gXvBecF6AXuBecF6AXpBe4F7gXpBfAF7gXwBe8F6QXqBfAF6wXyBfEF7wXwBfQF8AW5BfQF8AXqBbkF6gW7BbkF6gXxBfgF8QX1BfgF8gX1BfEF8gX2BfUFsgWwBfcF7wX0BfMF6gX4BbsFsQX5Ba8FrwX5Be0FsgX6BbMFsgX3BfoFswX7BbQFswX8BfsFswX6BfwF+wX8Bf0F+wX9BbQF/gX/BQAG/gUABgEGtQUBBgAGtQUABgIGAAYDBgIGAAb/BQMGAgYEBrgFAgYDBgQGfgW4BeEHiwQICIwERwYFBjYFNgUFBgYGNgUHBoAF8wUHBjYF8wU2BQYGgAUHBrkF9AW5BQcG9AUHBvMFuwUIBrwFuwX4BQgGvAUIBoEF9QUIBvgF9QUJBggGCAYJBoEFgQUJBr0FvQUJBgoGvQUKBr4FvgUKBrEFsQUKBgsGsQULBvkFtAUMBr8FtAX9BQwG/gUBBg0GDQYBBsIFwgUBBrUFvwUOBsQFvwUMBg4GDAYPBg4GDgYPBsQFxAUPBsUFDwYQBsUFzwURBpAFEQYSBhMGEQYTBpAFkAUTBtAFDQYTBhIGDQbRBRMGEwbRBdAFwgXRBQ0G1AUUBtMF1AWUBRQGlAUVBhQGlAWVBRUGlQUMBRYGDAUXBhYGDAXVBRcGVQUYBtYFVQUZBhgGVQXXBRoGVQUaBhkG1wUbBhoG1wUcBhsG1wXYBRwGHAbYBR0G2AUeBh0G2AXZBR4G2QXaBR4G0wUfBtsF0wUUBh8GHQYhBiAGHQYeBiEGHgYiBiEG3QUiBtoF2gUiBh4G4AUjBt8F4AXbBSMG2wUkBiMG2wUfBiQGIQYlBiAGIQYmBicGIQYnBiUG3QXhBSYG3QUmBiIGIgYmBiEG4QUoBiYG4QXjBSgGpAUpBmQFpAXkBSkGKQbkBSoG5AXlBSsG5AUrBioG3wUjBuUF4wUsBigGKAYnBiYGKAYsBicG4wWmBSwGpgVoBR8HpgUfBywGZAUpBi0GrgSoBS4GZAUtBrAFqAUvBi4GqAXmBS8G5gUwBi8G5gXnBTAGrQUxBusFrQUyBjEGrQXsBTIGMgbsBTMG7AXtBTMGMwbtBTQGLwYwBjUG5wXvBTAG6wU2BvIF6wUxBjYG7QU3BjQG7QX5BTcG7wXzBTAG9gU2BjgG9gXyBTYG+QU9BjcG9wWwBTkGsAUtBjkGOQY6BvcFNQYGBjsG8wUGBjAGMAYGBjUG9gU8BvUF9gU4BjwG9wU6BvoF+gU+BvwF+gU6Bj4G/QX8BT8G/AVABj8G/AU+BkAGPwZABkEGPwZBBv0FQgZDBkQG/gVEBv8FRAZFBv8FRAZDBkUG/wVFBgMGuAUEBuEHjAR8B70EOwYFBkcGOwYGBgUG9QVIBgkG9QU8BkgGCQZIBgoGSAZJBgoGPAZJBkgGCgZJBgsGCwZKBvkF+QVKBoYG+QWGBj0G/QVLBgwG/QVBBksGQgZNBkwGDQZMBk0GDQZNBv4F/gVNBkQGRAZNBkIGDAZOBg8GDAZLBk4GSwZPBk4GTgZPBg8GDwZPBhAGTwZQBhAGEAZQBo4GxgWOBscFjgbGBscFxwXGBskFxgZRBskFyQVRBssFUQZSBssFywVSBs4FUgZTBs4FzgVTBs8FUwZUBs8FVAZVBs8FzwVVBhEGTAYSBlUGVQYSBhEGDQYSBkwGFQZWBhQGFQaVBVYGlQVXBlYGlQUWBlcGVwYWBlgGFgYXBlgG1QXWBVkGGQYaBloGGgZbBloGGgYbBlsGWwZdBlwGWwYbBl0GGwZeBl0GGwYcBl4GHAYdBl4GFAZfBh8GFAZWBl8GYAZhBlwGXQZiBmAGXQZeBmIGXQZgBlwGIAZiBl4GIAZeBh0GJAZjBiMGJAYfBmMGHwZkBmMGHwZfBmQGYAZiBmUGYAZlBmEGYgZmBmUGIAZnBmYGIAYlBmcGIAZmBmIGJQZoBmcGJQYnBmgGKgZpBikGKgYrBmkG5QUjBmoG5QVqBisGIwZjBmoGZgZnBmUGJwZrBmgGaAZrBmcGJwYsBmsGrgQuBm0GLgZuBm0GLgYvBm4GbwZwBjEGMgZvBjEGbwYyBnEGMgYzBnEGcQYzBnIGcgYzBnMGMwY0BnMGbgZ0BncGLwZ0Bm4GLwY1BnQGMQZwBnUGMQZ1BjgGMQY4BjYGNAY3BnYGNAZ2BnMGNQY7BnQGNwZ5BnYGNwY9BnkGLQZ4BjkGOQZ4BjoGOAZ1BjwGOgZ4Bj4GPgZ6BkAGQQZABnsGQAZ8BnsGQAZ6BnwGewZ8Bn0GewZ9BkEGfgZ/BoAGfgaABoEGfgaBBoIGfgaCBoMGQgaDBoIGQgaCBkMGggaEBkMGggaBBoQGQwaEBkUGRQaEBgMGAwaEBgQGvgSWB0YGRgaWB3cGRwZGBjsGOwZGBnQGdAZGBncGPAaFBkkGPAZ1BoUGSQZKBgsGSQaFBkoGPQaGBnkGQQaHBksGQQZ9BocGiAaRBn8GfgaIBn8GfgaDBogGiAaDBokGTAaJBoMGTAaDBkIGSwaKBk8GSwaHBooGhwaLBooGigaLBk8GTwaLBlAGhwaMBosGiwaMBo0GiwaNBlAGjQaOBlAGUgaPBlMGjwaQBlMGkAaRBpIGkAaSBlMGUwaSBlQGVAaSBokGiAaJBpIGiAaSBpEGVAaJBlUGVQaJBkwGVwaTBlYGVwaUBpMGVwZYBpQGWAaVBpQGWAYXBpUGlQYXBpYGFwbVBZYG1gWXBlkG1gUYBpcGGAaYBpcGGAYZBpgGmAaaBpkGmAYZBpoGGQZaBpoGWgZcBpoGWgZbBlwGXwaTBpsGXwZWBpMGkwacBpsGlAacBpMGnQaeBpkGmgadBpkGmgafBp0GnwZcBmEGXAafBpoGZAZfBqAGXwabBqAGmwahBqAGnAahBpsGnQaiBp4GnQajBqIGnwZhBqMGnwajBp0GYQakBqMGYQZlBqQGaQbmBikGaQYrBqUGKwamBqUGKwZqBqYGZAanBmMGYwanBmoGoAanBmQGpAZlBqgGpAaoBqMGZQZnBqkGZQapBqgGZwZrBqkGLAYfB2sGNgRRBDkIdQR4BP0HKQbmBqoGKQaqBi0GrgRtBqsGbQaxBqsGbQZuBrEGbwatBnAGbwasBq0GbwZxBqwGcgZzBq4GcAatBnUGdgawBnMGcwawBq4GrQavBnUGeQawBnYGeAYtBrIGLQaqBrIGdwbABrEGbgZ3BrEGdQavBvMGeQa0BrMGeQazBrAGeAbyBj4GeAayBvIGPgbyBnoGega1BnwGfAa2Bn0GfAa3BrYGfAa1BrcGfQa2BrgGtga3BrkGtga5BroGtga6BrgGuwYHB7wGvAYHB70GvAa9BoAGvAaABn8GgAa+BoEGgAa9Br4GgQa+BoQGBAaEBuEHQgS/Bl0EvQQ6B74ElgfABncGdQbBBoUGdQbzBsEGwQbCBoUGhQbCBkoGSga0BoYGSgbCBrQGeQaGBrQGfQaMBocGuAbDBn0GfQbDBowGugbDBrgGxAbJBgUHuwbEBgUHxAZ/BpEGvAZ/BsQGvAbEBrsGjQaMBsUGwwbFBowGjQbFBo4GwwYNB8UGxQYNB44GUQbHBlIGxwbIBlIGyAbJBsoGyAbKBlIGUgbKBo8GxAbKBskGxAbLBsoGygbLBo8GjwbLBpAGkAbLBpEGxAaRBssGlQbMBpQGlQbNBswGlQaWBs0GlgbVBc0G1QXOBs0G1QXPBs4GzwbVBdAG1QVZBtAG0AZZBtEGWQbSBtEGWQaXBtIGlwbTBtIGlwaZBtMGlwaYBpkGlAbUBpwGlAbMBtQGzAbVBtQGzAbNBtUGzQbWBtUGzgbWBs0GzgbXBtYGzgbPBtcG2AbZBtAG0QbYBtAG0QbaBtgG0gbaBtEG0gbbBtoG0wbbBtIG2waZBp4G0waZBtsGoQbcBqAGoQbdBtwGoQacBt0GnAbUBt0G1AbeBt0G1AbVBt4G1QbfBt4G1QbWBt8G2gbgBtgG2gbhBuAG2wbhBtoG2wbiBuEG2waeBuIGngbjBuIG4gbjBuQGngbkBuMGngaiBuQGogblBuQGogajBuUGaQalBuYGpQbnBuYGpQamBucGaganBugGpwagBugGoAbcBugG3QboBtwG5AbpBuIGowbpBuUG5QbpBuQGowaoBqkGowapBukGrgSrBuoGqwbrBuoGqwaxBusGrAbsBq0GcQZyBu0G7QauBu8G7QZyBq4GsQbuBusGrQbsBiwHrQYsB68GrgawBu8GsAbwBu8GsAazBvAGsgaqBvEG8QbyBrIGsQbABu4G8wb0BvUGrwYsB/QGrwb0BvMGegbyBrUGtQbyBrcGtwb2BrkGuga5BvcGuQb4BvcGuQb2BvgGugb3BvkG9wb4BvoG9wb6BvsG9wb7BvkG+wb6BvwG+wb8Bv0G/wY2BwAHAAcBBwIHAgcBBwQHAgcFBwMHAgcEBwYHAgcGBwcHAgcHBwUHuwYFBwcHBwcGBwgHBwcIB70GvQYIB74GXQQJB14ElgcKB8AG8wb1BsEGwQYLB8IGwgYLBwwHwgbwBrQGwgYMB/AGswa0BvAGugYNB8MGugb5Bg0H+wYOB/kG+QYOBw0H/QYOB/sG/QYPBw4H/gYPB/0G/gYQBw8HEQcQBzMH/wYRBzMH/wYSBxEHAAcSB/8GAAcDBxIHAgcDBwAHAwfJBhIHAwcFB8kGjgYNBxMHjgYTB8YGDgcTBw0HDgcUBxMHEwcUB8YGDwcUBw4HDwcQBxQHxgYUB1EGFAcQBxUHFAcVB1EGEQcVBxAHEQcWBxUHFQcWB1EGEgcWBxEHUQYWB8cGxwYWBxcHEgcXBxYHxwYXB8gGyAYXB8kGEgfJBhcHzwbZBtcGzwbQBtkG3gbfBhgH3wbWBhgH1gYZBxgH1gbXBhkH1wbZBhkH2QYaBxkH2QbYBhoH2AbgBhoH4AbhBhoH5gbnBj8HpgZqBkEHagboBkEH6AYbB0EH6AbdBhsH3gYbB90G3gYYBxwH3gYcBxsHGQccBxgHGgccBxkHGgcdBxwHGgfhBh0H4QbiBh4H4QYeBx0H4gbpBh4H6QapBh4HqQYfBx4HqQZrBh8HqgSuBCAHrgQhByAHIQeuBOoGqgbmBiIH5gY/ByIH6gbrBigH6gYoByMHrAYlB+wGJQesBiYHrAZxBiYHJgdxBicHcQbtBicHJwftBu8GJAcsB+wGJQckB+wG7wZWBycH7gYoB+sG7gYqBygHKQcsByQHKQckBysH7wbwBlYHqgYiB/EGIgctB/EG8QYtB/IGKQcuBywHLAcuB/QGLgf1BvQG8AZgB1YH8gYtB7cGtwYvB/YG9gYvB/gG+AYwB/oG+AYvBzAH+gYwB/wG/Qb8BjEH/AYyBzEH/AYwBzIH/QYxB/4G/gYxBzMHMQc0BzMHMQcyBzQHNAcyBzUH/wYzBzQH/wY0BzYHNAc3BzYHNAc1BzcHNgcBBwAHNgc4BwEHNgc3BzgHAQc5BwQHAQc4BzkHBAc5BwYHBgc5BwgHCAc5B+EHCAfhB74GvgbhB4QGwAYKB+4G7gYKByoHCge6ByoHKQc7By4H9QY7B8EG9QYuBzsHwQY8BwsHPAc9BwsHCwdgBwwHCwc9B2AHDAdgB/AG/gYzBxAH5wY+Bz8H5wamBkAH5wZABz4HpgZBB0AHGwccB0IHHAcdB0IHHQceB0IH3wTgBEMHIgc/B0QHqgQgB40HIQfqBkUH6gYjB0UHIwcoB0YHIwdGB0cHRgdIB0cHKAdJB0YHRgdKB0gHRgdJB0oHSwdMB00HSwdOB0wHSwdPB04HJAdOB08HTgckB1AHJAclB1AHUAclByYHJgcnB1EHSQdYB0oHSwdNB1IHSwdaB1MHJAdTB1oHJAdPB1MHTwdLB1MHVAdWB1UHVAcnB1YHUQcnB1QHKAcqB1cHKAdXB0kHSQdXB1gHSwdZB1oHSwdSB1kHKwckB1oHWwdWB2AHVQdWB1sHLQciB1wHIgdEB1wHVwddB1gHWQdSB14HWgdZB18HKwdfBykHKwdaB18HLQdcB7cGMgd7BzUHNQd7BzcHNwd7BzgHOAd7BzkHOQd7B+EHugdhByoHKgdiB1cHKgdhB2IHVwdiB10HWQdeB2MHKQdkBzsHKQdfB2QHXwdjB2QHXwdZB2MHOwdkB2UHOwdlB8EGwQZlBzwHPAdmBz0HWwdgBz0HWwc9B2YHPgdAB2cHQAdBB2cH4AT2A2gHbAYVBDYESAdqB0cHagdIB2sHSAdKB2sHawdKB2wHawdsB20HbQdNB24HTAduB00HTAdOB24HbgdOB28HTgdQB28HbwdQB3AHUAcmB3AHcAcmB3EHJgdRB3EHSgdzB2wHbQdsB00HcgdVB3EHVAdVB3IHVAdyB1EHUQdyB3EHSgdYB3MHbAdSB00HbAdzB1IHXAdEB3QHWAddB3UHWAd1B3YHWAd2B3MHcwd2B3cHcwd3B3gHcwd4B1IHXgd4B3cHXgdSB3gHWwd5B1UHtwZcB5MHtwaTB3oHtwZ6By8HLwd7BzAHMAd7BzIH+ASYCAMEHQTiBx4EXQS/BgkHXgQJB4sECAh8B4wEfAd9B70EvQR9BzoHOgd+B74EYQfOB38HYQd/B2IHfwfOB4AHYgd/B10HXQd/B4AHXQeAB3UHdQeBB3YHdQeAB4EHdgeBB3cHdweBB4IHXgeCB2MHXgd3B4IHYweCB2QHZAeDB2UHZQeDBzwHgweEB2YHgwdmBzwHWwdmB3kHeQdmB4QHPgeFBz8HPgdnB4UHhQdnB4YHZwdBB4YHQQcbB4cHGweIB4cHGwdCB4gHHgcfB0IH9gMVBGgHPweFB4kHigdRBHUEaQd4BIsHiwd4BIwHeASqBIwHqgSNB4wHRAc/B4kHawdtB44HbQduB44HjgduB28HbwdwB48HjwdxB5AHjwdwB3EHcQdVB5AHeQeRB1UHVQeRB5AHRAeSB3QHRAeJB5IHkgeJB5MHkgeTB3QHdAeTB1wHLwd6B3sH/wOZCB0EHgSUB0IEQgSUB78GfgeVB74EvgSVB5YHugeXB2EHYQeXB84HzgeYB4AHmAeBB4AHZAeZB4MHgweZB6YHgwemB4QHeQeEB6YHeQemB5EHhQeGB5sHhgdBB5oHQQeHB5oHhQecB4kHhQebB5wHjgdvB50HnQefB54HnQdvB58HbwegB58HbwePB6AHjweQB6AHoQeiB54HoQejB6IHoQegB6MHnwegB6EHnwehB54HoAeQB6MHogemB6UHogejB6YHoweQB6YHiQekB5MHiQecB6QHpgeQB5EHkwekB3oHlgeVBwoHmAenB4EHgQenB4IHpweoB4IHggeoB2QHqAeZB2QHmQeoB6kHqQeqB5kHpQemB5kHpQeZB6oHhgerB5sHhgeaB6sHqweaB6wHmgeHB6wHOQhRBK0HUQSKB60HIwdHB64HIweuB0UHagdrB68HrwdrB7AHaweOB7AHsAeOB7EHsQezB7IHsQeOB7MHjgedB7MHnQeeB7MHswe1B7QHswe0B7IHsweeB7UHtQeeB6IHtge1B7cHtQe2B7QHtQeiB7cHogelB7cHpAecB7gHtge3B6UHpAe4B3oHewd6B+EHlQe5BwoHCge5B7oHqAenB7sHqAe7B7wHqAe8B6kHtgepB7wHtge8B7sHtgeqB6kHpQeqB7YHqwe9B5sHqwesB70HvQesB74HrAeHB74H/Qd4BL8HeARpB78HnAebB8AHmwe9B8AHRwdqB64HrwewB8EHwQewB8IHwgfEB8MHwgewB8QHsAfFB8QHsAexB8UHsQeyB8UHxgfHB8MHxgfJB8cHxgfFB8kHxAfFB8YHxAfGB8MHtAfJB8UHtAfFB7IHyQfIB8cHtgfJB7QHuAecB8oHnAfAB8oHygfLB7gHyAfMB8cHtgfIB8kHuAfNB3oHuAfLB80HmAiZCP8DHgTjB5QHuQcJCLoHugcJCJcHpweYB88HpwfMB9AHpwfPB8wHpwfQB9EHpwfRB7sHyAfRB9AHyAfQB8wHuwfRB7YHtgfRB8gHvgfSB9MHvQe+B9MHvgeHB9IHvQfTB9QHrgdqB9UH1QdqB9YHagevB9YH1gevB9cH1wevB9gHrwfBB9gHwQfZB9gHwQfaB9kHwQfCB9oHwgfDB9oHvQfUB8AH2AfcB9sH2AfZB9wH3AfZB8cH2QfaB8cHwwfHB9oH3AfdB9sH3AfHB94H3AfeB90HxwfMB94HwAffB8oHygffB8sHwAfUB98H3QfeB+cH3gfMB+cHywfgB80HywffB+AHzQf0B3oHzQfgB/QHegf0BwcIegcHCOEH+ASsCJgImQjiBx0E4gfjBx4Elwf1B84HzgfkB5gHzgf1B+QHmAfkB+UHmAflB+YHmAfmB88HzwfmB+cH3QfnB+YH3QfmB+UHzwfnB8wH0gf5B9MH0geHB+gHhwfpB+gH1Af5B+oH0wf5B9QH1QfWB+sH6wftB+wH6wfWB+0H1gfuB+0H1gfXB+4H1wfYB+4H7wfwB+wH7wfxB/AH7QfxB+8H7QfuB/EH7QfvB+wH2wfxB+4H2wfuB9gH3wfUB/IH1AfqB/IH8AfxB/MH8AfzB/cH3QfzB9sH2wfzB/EH3wf0B+AH3wfyB/QH5Af3B/YH5Af1B/cH5Af2B/gH5Af4B+UH8wf4B/YH8wf2B/cH5Qf4B90H3Qf4B/MH0gfoB/kH6Af6B/kH6AfpB/oH6QeHB4gHQgcfB4gHaAXfBPsH3wRDB/sHQwfgBPwH/AfgBGgHigd1BP0HRQeuB/4Hrgf/B/4HrgfVB/8H1QcACP8H1QfsBwAI1QfrB+wH/wcACAEIAQgACAIIAAjsBwIIAQgECAMIAggECAEI8Af3B+wH8gfqBwUI6gcGCAUIBQgGCAcIAwgECAoIBAj3BwoIBAgCCPcH7Af3BwII8gcFCPQHBQgHCPQHCQcICIsE9QeXBwoIAwgKCJcHAwiXBwkI9QcKCPcH+Qf6BwsI6gf5BwsIIQdFBwwIRQcNCAwIRQf+Bw0I/gf/Bw0IAQgNCP8H6gcLCA8IDggNCAMIAQgDCA0I6gcPCAYIDwgQCAYIBggQCAcIDggDCBEIBwgQCDQIBwg0COEHlQcSCLkHCQi5BxMIEQgTCLkHEQi5BxIICQgTCAMIAwgTCBEI+gcUCBUI+gcVCAsI+gfpBxYI+gcWCBQI6QcXCBYI6QeIBxcICwgVCBgIIAchBxkIGQgbCBoIGQghBxsIIQcMCBsICwgYCA8IDAgeCBwIDAgcCBsIGwgcCB4IGwgeCBoIDAgNCB4IDggdCA0IDQgdCB4IDggRCB0IEAgPCB8IDwgYCB8IEAgfCDQIfgchCJUHlQchCCAIlQciCBIIHQgiCJUHHQiVByAIEggiCBEIEQgiCB0IFAgWCC0IFggXCC0IFwiIB0MIaAX7Bx8HaAcVBCMIFQRsBiMIjQcgByQIjQckCIwHIAclCCQIIAcmCCUIIAcZCCYIGQgaCCYIJggoCCcIJggnCCUIJggaCCgIHggoCBoIKAgpCCcIHggdCCkIHggpCCgIHwgYCCoIHQggCCkIKgg0CB8IOgcsCH4HfgcsCCsIKQghCH4HKQh+BysIKQggCCEIFAgtCBUIiweMBy4IjAcvCC4IjAckCC8IJAglCC8IGAgVCDAILwgnCDEIJQgnCC8IMQgnCDIIJwgpCDIIGAgzCCoIGAgwCDMIMwgwCDQIMwg0CCoINQgyCCsIKQgrCDII4QesCPgEfQc2CDoHOgc2CDcINQgsCDoHNQg6BzcINQgrCCwILQg4CDsIFQgtCDsILQgXCDgIbAY2BDkIaQeLBzoIFQg7CDAILgg8CIsHiwc8CDoILggvCDwIMAg7CD4IPQg8CC8IMQgyCC8ILwgyCD0IMAg/CDQIMAg+CD8IPQgyCDcINQg3CDIINAg/CFUINAhVCOEH4QdVCH8IfAdACH0HfQdACEEIfQc9CDYIfQdBCD0IPQg3CDYIOAhNCDsIOAgXCEIIFwhDCEII/Qe/B0QIvwdFCEQIvwdGCEUIvwdpB0YIaQc6CEYIRghHCEgIRghICEUIRgg6CEcIRwg6CDwIRwg8CEgIOwhNCD4ISAg8CEkISQg8CEoIPQhKCDwIPwg+CEsISQhKCEEIPQhBCEoIPwhLCFUICAhMCHwHSQhACHwHSQh8B0wISQhBCEAIOAhCCE0IQghOCE0IQghDCE4Iigf9B08I/QdQCE8I/QdECFAIRAhFCFAIUAhFCFEIUQhFCFIIUghFCFMISQhTCEUISQhFCEgISwg+CFQIVAhVCEsIUghTCEwISQhMCFMICQdWCAgIUghMCAgIUggICFYITghYCFcITQhOCFcITghDCFgIrQeKB1kIWQiKB1oITwhbCIoHigdbCFoITwhQCFsIUQhbCFAIPghNCFwITQhXCFwIUQhSCFsIXQhbCF4IUgheCFsIPghcCFQIXAhfCFQIVAhfCFUIXQheCFYIUghWCF4IvwZgCAkHCQddCFYICQdgCF0IWAhrCFcIWAhDCGEIQwhiCGEIQwiIB2IIOQitB2MIrQdkCGMIrQdZCGQIWQhaCGQIZAhaCGUIZQhaCFsIVwhrCFwIXAhrCGYIZQhbCGgIaAhbCGcIXQhnCFsIXwhcCGkIXAhmCGkIaAhnCGAIXQhgCGcIXwhpCH8IXwh/CFUIlAdqCL8GaAhgCL8GaAi/BmoIWAhhCGwIYQhiCGwIiAeDCGIIbAY5CG0IOQhuCG0IOQhjCG4IYwhkCG4IZQhvCGQIZAhvCG4IcAhvCHEIZQhxCG8IZQhoCHEIaQhmCHIIcwhqCJQHcAhxCHMIcwhxCGoIaAhqCHEIaQhyCH8I4wd0CJQHlAd0CHMIWAh1CGsIWAhsCHUIdQhsCHYIbAhiCHYIIwhsBncIdwh5CHgIdwhsBnkIbAZtCHkIeQh8CHgIeQh6CHwIbQh6CHkIbQhuCHoIbghvCHoIawh1CHsIZghrCHsIegh9CHwIbwhwCH0Ibwh9CHoIfQiKCHwIcghmCH4IZgh7CH4Ifgh7CH8Ifgh/CHIIgAiBCIoIgAjjB4EIgAh0COMHfQiACIoIgAh9CHQIcwh0CH0Icwh9CHAI4geBCOMHdQh2CIQIdghiCIIIYgiDCIIIaAeFCPwHaAcjCIYIaAeGCIUIhggjCIcIIwh4CIcIIwh3CHgIhwiJCIYIhwh8CIkIhwh4CHwIdQiECIgIfAiKCIkIdQiICHsIigiLCIkIewiMCH8IewiICIwIjQiLCI4IjQiOCOIHjgiBCOIHjgiKCIEIigiOCIsIfwiMCI8IfwiPCOgIjQjiB5kIdgiQCIQIdgiCCJAIkAiCCJEIggiDCJEIQwf8B5II/AeFCJMI/AeTCJIIhQiGCJMIhAiQCIgIlAiTCIsIlAiLCJUIkwiGCIsIiQiLCIYIjAiICJYIlwiYCJsIlwiZCJgIlQiaCJcIlwiaCJkIjQiZCJoIjQiaCIsIiwiaCJUIlgiPCIwIrAibCJgIkAiRCKUIkQicCKUIkQiDCJwIgwjKCLAIgwiIB8oIiAcfB54IHwf7B58IHwefCJ4InwihCKAInwj7B6EI+weiCKEI+wdDB6IIQweSCKIIowiiCKQIoQiiCKMIoQijCKQIoQikCKAIogiSCKQIkwikCJIIkwiUCKQIkAilCKYIkAimCIgIqAikCKcIlAinCKQIlQinCJQIiAipCJYIiAimCKkIpgiPCKkIqQiPCJYIqgisCKsIqgibCKwIqAinCKoIqginCJsIlwibCKcIlwinCJUIjwjGCOgIfwjoCK0Ifwi9COEHfwitCL0I4QerCKwInAiuCKUInAiDCK8IgwiwCK8InQiIB7EIiAeyCLEIiAezCLIIiAeeCLMIswi2CLIIswi0CLYIswieCLQIngigCLQIngifCKAItAigCLkIpgiuCLUIpQiuCKYIpAi5CKAIqAi5CKQItAi4CLYItAi5CLcItAi3CLgIjwimCLoIpgi1CLoIuwi9CLwIuwjhB70Iuwi4CLcIuwi3COEHtwirCOEHtwi5CKsIqgirCLkIqgi5CKgIjwi6CMYIrQi8CL0InAivCK4Irwi+CK4IrwiwCL4IiAedCMoInQi/CMsInQixCMAInQjACL8IsQjCCMAIsQjBCMIIsQi2CMEIsQiyCLYIwQi2CLgIwQi4CMMIwQjDCMQIwQjECMIIugi1CMUItQjGCMUIxQjGCLoIxwjECMMIxwjDCLwIuwi8CMMIuwjDCLgIxgjSCOgIxwi8CK0IvgjICK4IvgiwCMkIvgjJCMgIsAjKCMkIygidCMsIywi/CMwIvwjNCMwIvwjACM0IwAjCCM0IzQjCCM4IzgjCCMQIzwjRCM4IzgjECM8IrgjQCLUIrgjICNAItQjSCMYItQjQCNII0witCNQIxwitCNMIzwjECNMI0wjECMcIyAjJCNUIyQjKCNUIygjLCNYIywjMCNcIywjXCNYIzAjRCNcIzAjNCNEIzgjRCM0I0AjICNgIzwjZCNEI0gjQCNoI2gjQCNsI2gjbCNII3AjUCN0I0wjUCNwI0wjcCM8IzwjcCNkI0gjbCOgIrQjdCNQIrQjoCN0IyAjVCOUI1QjKCN4IygjfCN4IygjWCOEIygjhCOAI1gjiCOEI1gjXCOII4gjXCOMI1wjkCOMI1wjRCOQIyAjlCNgI0Qj5COQI0QjZCPkI2AjmCNAI0AjmCNsI5wj5CNwI5wjcCN0I2QjcCPkI2wjmCO4I2wjuCOgI6AjnCN0I1QjpCOUI1QjeCOkI6QjeCOoI3gjfCOoIygjyCN8I4AjhCPMI4QjiCOsI4gjjCOsI6wjjCOQI5QjsCNgI5gjYCO0I2AjsCO0I7QjuCOYI7wjoCPAI5wjoCO8I7wj5COcI6AjuCPoI6Aj6CCUJ6AglCfAI6Qj3COUI6QjqCPcI6gjfCPEI3wjyCPEI8wjhCPQI4Qj1CPQI4QjkCPUI4QjrCOQI9QjkCPYI5Qj3COwI+Aj2CPkI5Aj5CPYI7Aj6CO0I7Qj6CO4I+wjwCPwI7wjwCPsI7wj7CPkI+Aj5CPsI/Qj+CPcI6gj9CPcI6gjxCP0I8Qj/CP0I8QjyCP8IygjgCPII8wgACeAI8wj0CAEJ8wgBCQAJ9AgCCQEJ9Aj1CAIJ9ggDCfUI9QgDCQIJ9wj+CAQJ9wgECewI+AgDCfYI+AgFCQMJ+gjsCAYJ7AgECQYJBgkHCfoI+wj8CBkJ+Aj7CAUJ+ggHCRYJ+ggWCSUJJQkYCfAI8AgZCfwI8AgYCRkJ/QgRCf4I/QgICREJ/Qj/CAgJ/wjyCAkJ/wgJCQgJCQkKCQgJCQnyCAoJ8ggLCQoJ8ggMCQsJCwkMCQoJDAkNCQoJ8gjgCAwJ4AgACQwJDAkACQ4JDAkOCQ0JAAkPCQ4JAAkBCQ8JAQkCCQ8JDwkCCRAJ/ggRCRIJEAkCCRMJBQkUCQMJAwkUCQIJAgkUCRMJ/ggSCQQJBAkVCQYJBgkVCQcJBAkSCRUJFQkWCQcJFwkYCScJFwkZCRgJEwkUCRcJFwkUCRkJ+wgZCRQJ+wgUCQUJJQknCRgJCAkdCREJCAkeCR0JCAkKCR4JCgkaCR4JCgkNCRoJDQkiCRoJDQkbCSIJDQkOCRsJDgkPCRsJIgkcCRoJDwkQCRsJEQkdCR8JHQkeCSAJHgkaCSAJEAkjCRsJEgkRCR8JHQkgCR8JIAkaCSEJGgkcCSEJEwkjCRAJIgkbCSMJIgkjCRwJEgkfCRUJFQkfCRYJHwkgCRYJIAkkCRYJIQkkCSAJJAklCRYJJAkmCSUJHAkmCSQJHAkkCSEJJgknCSUJJgkjCScJIwkmCRwJFwknCSMJFwkjCRMJ"],[2346,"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HgAdADIAHgAyAB8AHwAyADMAGwAfADMAGwAzADQAGwA0AC8ALwA0ACsAIAA2ADUAIAAhADYAIQAiADYANgAiADcAIgAjADcANwAjADgAIwAkADkAIwA5ADgAJQAgADoAIAA1ADoANQBPADoAJwA5ACQAJwA7ADkAOQA7ADwAOgBPACgAKAAlADoAKwA7ACcAOwA+ADwAKABPAD0AKwA+ADsAPwA9AEAAJgAoAD8AKAA9AD8AJgBBADAAJgA/AEEAPwBAAEEAMABBAEIAMABCADEAMQBCAB0AHQBCADIAQgBDADMAQgAzADIANAAzAEQAMwBDAEQANABEACsAKwBEAEUAKwBFAD4ARABDAEUARgBPAEcARwBPAEgANQBIAE8ANQA2AEgASAA2AEkANgA3AEkANwA4AEkASQA4AEoAOAA5AEoARgBLAE8AOQBNAEwAOQA8AE0ASgA5AEwASwBOAE8APABQAE0APAA+AFAATgA9AE8ATgBAAD0ATgBRAEAAQABRAFIAQABTAEEAQABSAFMAQQBTAEIAUwBDAEIARQBDAF8APgBFAFAAUABFAF8ARgBUAFUARgBHAFYARgBWAFQARwBIAFYASABJAFYAVgBJAFcAVwBJAFgASQBKAFgASwBGAFkARgBVAFkATABNAEoASgBNAFgAWQBaAE4ASwBZAE4ATQBQAFsATQBbAFgATgBcAFEATgBaAFwAXABdAFIAXABSAFEAUgBdAFMAXQBeAFMAUwBeAEMAXgBfAEMAUABfAFsAVABgAFUAVABWAGEAVgBiAGEAVgBXAGIAYgBXAGMAVwBYAGMAYwBYAGQAVQBgAFkAWABlAGQAWQBgAGwAWQBsAFoAWABbAGUAWwBmAGUAWgBsAFwAXABnAF0AZwBoAF0AXQBoAF4AXgBoAF8AXwBoAFsAWwBoAG8AWwBvAGYAVABxAGkAVABpAGAAVABhAGoAVABqAHEAYQBrAGoAYQBiAGsAYgBjAGsAawBjAGQAYABpAHUAYAB1AGwAbABtAFwAXABtAGcAbQBuAGcAZwBuAGgAaABuAG8AcABpAHEAagBrAHIAawBzAHIAawBkAHQAawB0AHMAZABlAHQAcAB1AGkAZQBmAHQAcAB2AHUAdgBsAHUAbAB3AG0AbACDAHcAbAB2AIMAbQB3AG4AdwB4AG4AeAB5AG4AbgB5AG8AbwB5AGYAegBxAIkAegBwAHEAcQBqAHsAcQB7AIkAagByAHsAcgB9AHwAcgBzAH0AcwB+AH0AfQB+AHwAfgB0AIAAfgBzAHQAcAB6AH8AdABmAIAAdgBwAH8AZgCBAIAAdgB/AIIAdgCCAIMAgwCEAHcAdwCEAHgAhACFAHgAeACFAHkAeQCFAGYAhQCGAGYAZgCGAIEAiAB6AIkAewByAIoAcgB8AIoAfAB+AIsAfACLAIoAfgCAAIsAfwB6AIwAegCHAIwAfwCMAIIAggCNAIMAgwCNAIQAhACNAI4AhACOAIUAhQCOAIYAegCPAIcAegCIAI8AiACJAJAAiQB7AJAAewCKAJAAigCRAJAAigCLAJEAiwCSAJEAiwCAAJIAgQCSAIAAjACTAIIAggCTAI0AhgCOAJUAjQCTAJQAjQCUAJUAjQCVAI4AjwCsAIcAjwCIAJYAiACQAJYAkACXAJYAkACRAJcAkQCYAJcAkQCSAJgAkgCZAJgAjACHAJoAhwCsAJoAgQCZAJIAkwCMAJsAjACaAJsAhgCVAJwAhgCcAIEAgQCcAJkAkwCbAJ0AkwCdAJQAlACeAJUAlACdAJ4AnACVAJ4AjwCfAKwAjwCWAKAAjwCgAJ8AlgCXAKEAlgChAKAAlwCiAKEAlwCYAKIAogCYAKMAogCjAKEArACkAJoAmACZAKUAmwCaAKYAmgCkAKYAnACeAKcAnACnAJkAmQCnAKUAmwCoAJ0AnQCpAJ4AnQCoAKkAngCpAKcAqgCfAKAAqwCgAKEAqwCqAKAAoQCjALQAqwChALQAowC3ALQAowCYALcAmACtALcAmAClAK0ApgCuAJsApQDEAK0ApQCnAMQAmwCvAKgAmwCuAK8AqACvALAAqACwAKkAqQCxAKcAqQCwALEApwCxAMQAsgCqALMAqgCrALMAqwC0ALMAswC0ALUAnwC9ALYAnwC2AKwAqgCyAJ8AsgC9AJ8AtAC3ALUArAC2ALgArAC4AKQArQC5ALcAugC7AK4ApgC6AK4ApgCkALoApAC4ALoArgC7AK8AvACyAL4AsgCzAL4AvgC1AL8AvgCzALUAwAC2AL0AsgC8AL0AtQC3AMEAtQDBAL8AwAC4ALYAwADCALgAwgDDALoAwwC7ALoAuADCALoArQDEALkAuwDFAK8AuwDDAMUArwDGALAArwDFAMYAsADHALEAsADGAMcAxACxAMcAyAC9AMkAvADJAL0AyQC8AMoAvAC+AMoAygC+AMsAvgC/AMsAwADIAMwAyADAAL0AwQDOAM0AwQC3AM4AwQDNAL8AvwDNAMsAwgDAAMwAuQDPALcAtwDPAM4AwgDMANAAwwDCANAAuQDEAM8AwwDQANEAwwDSAMUAwwDRANIAxQDSAMYAxgDSANMAxgDTAMcAxADHAM8AzwDHANMAyADVANQA1QDIANYAyADJANYAyQDKANYA1gDKANcA1wDKANgAygDLANgAyADUAMwAzQDOAMsAywDOANgA2ADOANkAzgDgANkAzgDPAOAA0ADMANoA0ADbANEA0ADaANsA0QDbAOIA0QDcANIA0QDiANwA0gDcANMA0wDcAN0AzwDTAOAA0wDdAOAA1wDYAN4A3gDYAOkAzADUAN8A1ADmAN8A2ADrAOkA2ADZAOsA2QDhAOsA2QDgAOEAzADfANoA4gDjANwA3ADjAN0A3QDkAOAA4ADkAOEA1ADlAOYA1ADVAOcA1ADnAOUA1QDWAOcA1gDXAOcA5wDXAOgA1wDeAOgA6ADeAOkA3wDmAOoA3wDqAOwA2gDfAOwA2gDsANsA2wDtAOIA4gDtAOMA4wDtAO4A4wDuAN0A3QDuAOQA5ADuAPoA4QDkAPoA7wDwAOYA5QDvAOYA5QDnAO8A5wDoAPEA8QDoAPIA6ADpAPIA5gDwAOoA6QDrAPMA6QDzAPIA8gDzAPQA7ADwAPUA6gDwAOwA4QD2AOsA6wD2APMA7AD1APcA7AD4ANsA7AD3APgA+ADtANsA7QD5AO4A+QD6AO4A4QD6APYA+wADAfAA7wD7APAA7wDnAPwA7wD8APsA/ADnAP0A5wDxAP0A/QDxAP4A8QDyAP8A8QD/AP4A9AD/APIA9ADzAP8A8AADAQAB8AAAAfUA8wD2AAEB8wABAf8A9QAAAQIB9QACAfcA9wACAfgA7QD4APkA9gD6AAEBBQEDAQYB+wAGAQMB+wD8AAYB/AD9AAcB/AAHAQYBBwEIAQYB/QD+AAcBBwEJAQgBBwH/AAkBBwH+AP8ABAEKAQMB/wALAQkBCgECAQMBAwECAQAB/wABAQsBCgEMAQIBAgEMAQ0BAgEOAfgAAgENAQ4B+AAOAfkADgEPAfkA+QAPAfoA+gAPAQEBAQEPARABAQEQAQsBEQESAQQBAwERAQQBAwEFARMBAwETAREBEwEFARQBBQEGARQBBgEIARQBFAEIARUBFAEVARMBCAEWARUBCAEJARcBCAEXARYBCQEZARcBBAESARgBBAEYAQoBCQELARkBCgEaAQwBCgEYARoBGgEbAQwBDAEbAQ0BDQEbARwBDQEcAQ4BHAEdAQ4BDgEdAQ8BHQEQAQ8BCwEQARkBHgEfASABHgEgARIBEQEeARIBEQETAR4BHgETASEBHgEhAR8BEwEVASEBFQEiASEBFgEjARUBFQEjASQBFQEkASIBIwElASQBIwEXASUBIwEWARcBEgEgASYBEgEmAScBEgEnARgBFwEZASUBJwEoARgBGAEoASkBGQEqASUBGAEpAUsBGAErARoBGAFLASsBKwEsARoBGgEsARsBGwEsARwBLAEtARwBHAEtAR0BHQEtARABEAEtARkBLQEuARkBGQEuASoBLwEgATABLwEwATEBMAEfATEBMAEgAR8BHwEhATIBHwEyATEBIQEzATIBIQEiATMBIgE0ATMBIgEkATQBJAE1ATQBJAElATgBJAE4ATUBNQE4ATYBNwFZAWMBNwEmASABLwE3ASABLwFZATcBOQE6AWMBOgEnASYBNwE6ASYBNwFjAToBJQFAATgBOwE8AT0BOwE+ATwBPgE/ATwBOQE/AT4BOQE+AToBQQE9AUIBOwE9AUEBOwFBAUMBPgE7AUMBPgFDAUQBPgFEAUUBKAEnAUUBJwE6AUUBOgE+AUUBQQFCAUYBQwFGAUcBQwFBAUYBQwFHAUgBRAFDAUgBRAFIAUUBSAFsAUkBSQEpASgBRQFJASgBRQFIAUkBJQEqAUABSgFsAXABSgFLASkBSQFKASkBSQFsAUoBSgFMAUsBSgFwAUwBSwFMAU0BSwFNASsBKwFNASwBLAFNAS0BTQFOAU8BTQFPAS0BTwEuAS0BKgEuAVABKgFQAUABVgFYAVcBVgFZAVgBLwFYAVkBLwExAVgBUQFYATEBUQFXAVgBUQExATIBUgFRATIBUgEyATMBMwE0AVoBMwFaAVIBNAFbAVoBNQE2AVwBNQFcATQBNAFcAV0BNAFdAVsBXAFeAV0BXAE4AV4BXAE2ATgBXwFgAVQBXwFhAWABUwFUAWABUwFgAWIBVQFTAWIBYgFjAVkBVgFiAVkBVgFVAWIBOAFAAV4BXwFmAWQBXwFkAWEBZAFlAWEBYQFlATwBYQE8AWABYAE8AWIBYgE8AT8BOQFiAT8BOQFjAWIBZgE9AWUBZAFmAWUBPAFlAT0BZwFCAT0BZgFnAT0BZwFoAUIBQgFoAUYBZwFpAWgBaAFpAWoBaAFqAUYBRgFqAUcBRwFqAWsBRwFrAWwBRwFsAUgBZwFtAWkBaQFtAW4BagFpAW4BagFuAW8BagFvAWsBawFwAWwBbgFtAZcBbwFuAZcBawFxAXABawFvAXEBcAFxAXIBcAFyAUwBTwF4AS4BLgF4AVABcgFzAUwBcgFxAXMBTAFzAU0BTQFzAXQBTQF0AU4BTgF0AXUBTgF1AXYBTgF3AU8BTgF2AXcBTwF3AXgBfAFXAX0BUQF9AVcBfQF/AX4BfQFRAX8BUQFSAX8BfwGAAa0BfwGBAYABfwFSAYEBgQFSAYIBggFSAYMBgwFSAYQBeQGFAYYBhQFUAYYBUwGGAVQBegF5AYYBUwFVAYYBVQGHAYYBewGGAYcBewF6AYYBVQFWAYcBVgFXAYcBfAGHAVcBfAF7AYcBUgFaAYQBWgFbAYgBWgGIAYQBWwFdAYkBWwGJAYgBXQGKAYkBXQGLAYoBXQFeAZABXQGQAYsBiwGQAYwBiwGMAYoBXwFUAY0BhQGNAVQBQAGQAV4BZgFfAY4BXwGNAY4BkAGSAY8BZwFmAZEBZgGOAZEBkAFAAZIBZwGRAZMBQAGUAZIBbQFnAZMBbQGVAZYBbQGTAZUBbQGWAZcBlwGYAW8BbwGYAXEBmQF4AZoBUAF4AZkBUAGZAUABQAGZAZQBlwGWAZsBlwGbAZgBmAGbAZwBmAGcAXEBcQGcAZ0BcQGdAXMBcwGdAXQBnQGeAXQBngGfAXQBdAGfAaABoAF1AXQBdQGgAaEBdQGhAaIBdQGiAXYBogGjAXYBowGkAXYBdgGlAXcBdgGkAaUBdwGmAXgBdwGlAaYBeAGmAZoBrAGrAa0BrAGuAQACrAGtAa8BrAGvAa4BrwGxAbABsQGzAbIBeQG2AbcBpwG3AbYBpwG2AbgBtgF5AbgBeQF6AbgBqAG4AXoBqAGnAbgBqAF6AXsBfAF9AXsBqAF7AX0BqAF9AX4BqAF+AakBqgF+AX8BqgGpAX4BqwGqAX8BfwGtAasBrwGtAYABsQGvAYABsQGAAYEBswGxAYEBgQGCAbMBtAGzAYIBtAGCAbkBggGDAbkBgwG6AbkBtQG5AboBtQG0AbkBtQG6AbsBugGDAbsBgwGEAbsBhQF5AbwBeQG3AbwBhAGIAbsBiAGJAb0BigGMAb4BigG+AYkBiQG+Ab8BiQG/Ab0BvgHAAb8BvgGQAcABvgGMAZABjQGFAcEBhQG8AcEBwgHDAcQBwgHFAcMBkAHFAcIBkAGPAcUBkAHCAcQBkAHEAcABjgHHAcYBjgGNAccBjQHIAccBjQHBAcgBxwHJAcgBxwHJAcoBxwHKAcYByQHLAcoByQHMAcsByQHIAcwBywHMAc0BywHNAc4BzgHQAc8BzgHNAdAB0AHRAcUB0AHNAdEB0AHSAcUB0AHPAdIBjwHSAcUBxQHRAcMBxgHKAdMBygHUAdMBygHLAdQBzgHUAcsBzgHVAdQB1QHPAdYBzgHPAdUBzwHWAdIBjwGSAdIBkQHGAdcBkQGOAcYBxgHTAdcB0wHUAdgB1AHZAdgB1AHVAdkB1QHaAdkB1QHWAdoB1gHbAdoBkgHbAdIB0gHWAdsBkQHXAdwB1wHTAdwB0wHdAdwB0wHYAd0B2AHZAd0B2QHfAd0B3QHfAd4B3wHgAd4B3wHaAeAB2QHaAd8B2gHbAeABkgHgAdsBkwGRAeEBkQHcAeEB3AHiAeEB3AHdAeIB3QHjAeIB3gHjAd0B3gHgAeMB4AHkAeMB4AHlAeQBkgHlAeABkgGUAeUBkwHhAeYB5QHnAeQB5QGUAecBlQGTAegBkwHmAegBmQGaAekBlAHpAeoBmQHpAZQBlAHqAecBlQHsAZYBlQHrAewBlQHoAesBlgHsAe0BlgHtAZsBmwHtAZwBnQHuAZ4BoAGfAaEBogH5AaMBpAHwAe8BpAHvAaUB7wHxAaUBpQHxAaYBpgHpAZoB7QHsAfIB7QHyAZwBnAHyAZ0BnQHyAe4B7gHzAZ4BngHzAfQBngH0AZ8BnwH0AfUBnwH1AfYBnwH2AaEBoQH2AfcBoQH3AfgBoQH4AaIBogH4AUQCogFEAvkB+QH6AaMBowH7AaQBowH6AfsBpAH7AfAB/QH/Af4B/wEBAv4B/wECAgEC/wEAAgICAgIAAq4BAgIDAgECAgKuAQQCAgIEAgMCBAIFAgMCBAIGAgUCCQILAgoCCQKnAQsCpwGoAQsCCwIMAgoCqAENAgsCCwINAgwCqAGpAQ0CDQIOAgwCDQIPAg4CDQKpAVUCDQJVAg8CqQEQAlUC/AFVAhACqQGqARACqgERAhAC/QEQAhEC/QH8ARACqgGrAREC/wH9ARECqwGsARECrAEAAhEC/wERAgACrgGvAbABrgGwAQQCBAKwARICsAGxARICBgIEAhICsQGyARICBwISArIBBwIGAhICsgGzAQgCBwKyAQgCswG0AQgCtAETAggCtAEUAhMCtAG1ARQCFAIVAhMCFAIWAhUCFAK1ARYCtwGnARcCpwEJAhcCuwEYArUBtQEYAhYCvAG3ARkCtwEXAhkCuwEbAhgCuwEaAhsCuwGIARwCuwEcAhoCGgIcAh0CGgIdAhsCiAG9ARwCHAIeAh0CHAIfAh4CHAK9AR8CvQG/AR8CHwIgAh4CHwK/ASACvwHAASECvwEhAiACwQEjAiICwQG8ASMCvAFpAiMCvAEZAmkCIwIkAiICIwIlAiQCIwImAiUCIwJpAiYCJQInAiQCJQImAigCJQIpAicCJQIoAikCKQIqAicCKQIoAioCxAEnAioCxAHDAScCxAEqAsABwAEqAiECKgIoAiECwQEiAsgByAEiAswBJAInAiICzAEiAicCzAEnAs0BzQEnAtEB0QEnAsMB4gHjAeEB5gEsAisC5gHhASwCLAItAisCLAIuAi0C4QHjASwCLAIvAi4C4wEvAiwCLwIwAi4CLwIxAjACLwIyAjECLwIzAjICLwLjATMC4wE0AjMC5AE0AuMB5AHnATQC6AHmATUC5gErAjYC5gE2AjUCLQIuAisCMgI3AjECMgI4AjcCMgI5AjgCMgI6AjkCMwI6AjICMwLqATsCMwI7AjoC6gHpATsC5wHqATQCNALqATMC6wHoATwC6AE1AjwC7wHwAT0C7wE9AvEB8QE+AqYBpgE+AukB6QE+AjsC6wE/AuwB6wE8Aj8CPwJAAuwB7AFAAvIB8gFAAkEC8gFBAu4B7gFBAkIC7gFCAkMC7gFDAvMB+QFEAkUC+QFFAkYC+QFGAvoB+gFGAkcC+gFHAvsB8AFHAkgC+wFHAvAB8AFIAj0CQQJAAkkC8wFDAkoC8wFKAvQB9AFKAksC9AFLAvUB9QFLAkwC9QFMAvYB9gFMAk0C9gFNAvcB9wFNAvgB+AFNAk4C+AFOAkQCTwIKAlACUAIKAgwCUAIMAg4CUAIOAlECUQIOAlICUgIOAlMCUwIOAg8CUwJUAqACUwIPAlQCVAIPAlUCVAJWAqACVAJXAlYCVAJVAlcC/AFXAlUCVwJYAlYC/AH9AVcC/QFZAlcCVwJZAloCVwJaAlgC/QH+AVkCWQL+AVoC/gEBAloCAQJbAloCAQIDAlsCAwIFAlsCBgJcAgUCBQJcAlsCBgIHAlwCXAJdAlsCXAIHAl0CBwIIAl0CXQJeAlsCXQJfAl4CXQIIAl8CYAJfAmECYQJfAmICCQIKAmQCCQJkAmMCTwJjAmQCTwJkAgoCCAITAl8CEwIVAmUCXwJlAmICXwITAmUCYgJlAmYCZQIVAmYCFQIWAmYCFwIJAmcCCQJjAmcCGAJoAhYCFgJoAmYCGQJqAmkCGQIXAmoCFwJrAmoCFwJnAmsCagJsAmsCagJsAmkCbAJtAmkCbAJuAm0CbAJvAm4CbAJrAm8CbgJvAnMCbgJwAm0CbgJzAnECbgJxAnACcQJyAnACcQJzAnICcgJ0AnUCcgJzAnQCcgJ1AnACdQJ2AnACGAJ2AnUCGAIbAnYCGAJoAnUCaAJ0AnUCGwJ3AnYCGwIdAncCHQJ4AncCHQIeAngCHgIhAngCHgIgAiECJgJpAigCbQIoAmkCbQJwAigCcAJ2AigCdgJ3AigCeAIoAncCeAIhAigCNQI2AnkCNgJ6AnkCNgIrAnoCKwIuAnoCegJ7AnkCLgIwAnwCLgJ8AnoCegJ8AnsCMAIxAnwCMQI3AnwCNwI4An0CNwJ9AnwCfAJ9AnsCfQJ+AnsCfQJ/An4CfQI4An8COAI5An8CfwKAAn4COQJ/AjoCfwKBAoACfwI6AoECgQI6AoACOgKAAjsCPAI1AoICNQJ5AoICgwKEAoUCPQKDAvEBgwKGAvEBgwKFAoYC8QGGAj4CPgKwAjsCgAI7ArACPAKHAj8CPAKCAocCSAKIAoQCSAJHAogCPQJIAoMCgwJIAoQChwKJAj8CQAI/AooCPwKJAooCQAKLAkkCQAKKAosCSQKLAowCSQKNAkECQQKNAo4CQQKOAkICjgKPAkICQgKPAkMCjwKQAkMCQwKQAkoCkAKRAkoCkQKQApICkQKSAkoCSgKSAksCkgKQApMCkgKTAksCSwKTAkwCkwKQApQCkwKUApUCkwKVAkwCTAKVAk0ClQKUApYClQKWAk0CTQKWAk4ClgKUAk4CTgKUAkQClAKXAkQCRAKXAkUClwKYAkUCRQKYAkYCRgKYApkCRgKZAkcCRwKZAogCTwKaApsCmgJPApwCTwJQApwCnAJQAp0CUAJRAp0CUQKeAp0CUQJSAp4CUgKfAp4CnwJSAqACUgJTAqACoAKhAp8CoAJWAqECVgJYAqECWgJbAlgCWAKiAqECWAJbAqICWwJeAqICXwJgAl4CXgJgAqICYQKjAmACYAKjAqICowJiAqQCowJhAmICYwJPAqUCTwKbAqUCYgJmAqYCYgKmAqQCZwJjAqcCYwKlAqcCaAKoAmYCZgKoAqYCqAJoAqkCZwKqAmsCZwKnAqoCawKqAm8CbwKqAqsCbwKrAnMCdAJzAmgCaAKrAnMCaAKpAqsCeQJ7AqwCewKtAqwCewKuAq0CewKvAq4CewJ+Aq8CfgKwAoACeQKsAoICrgKxAq0CrgKyArMCrgKzArEChQKzArIChQKEArMChQKyArQChQK0AoYCrwK0ArICrwKyAq4CrwKGArQCrwKGAj4CrwI+An4CfgKwAj4ChwKCArUChAKIArYChAK2ArMChwK3AokChwK1ArcCiQK3AuUCiQK4AooCiQLlArgCuAK5AosCuAKLAooCjAKNAkkCjQK6Ao4CjgK6ArsCjgK7Ao8ClwK8ApgCmAK8ApkCjwK7ApACkAK7ApQClAK7ArwClAK8ApcCmgK9ApsCvQKcAr4CvQKaApwCvgKcAp0CnQLxAr4CnQK/AvECnQKeAsACnQLAAr8CngKfAsECngLBAsACnwKhAsECoQLCAsECoQLDAsICoQLEAsMCoQKiAsUCoQLFAsQCogLGAsUCogKjAscCogLHAsYCowLIAscCowKkAsgCyALJAscCyALKAskCyAKkAsoCpQKbAssCpgLMAqQCpALNAsoCpALMAs0CpwKlAs4CpQLLAs4CzgLPAtACzwLRAtAC0QLSAtAC0gLTAtQCpgLUAtMCpgKoAtQCpgLTAswCzALTAtUCqALWAtQCqAKpAtYCzALVAs0CpwLOAqoC0AKqAs4C0gKrAqoC0gKqAtAC1AKrAtICqQLWAqsC1gKrAtQCggKsAtcC1wKsAtgCrALZAtgCrAKtAtkCrQLaAtkCrQLbAtoCrQLcAtsCrQLdAtwCrQKxAt0CsQLeAt0CsQLfAt4CsQKzAuACsQLgAt8C3wLhAuAC3wLhAuIC3wLiAt4C4QLjAuIC4QLjAuACggLXArUC4ALkAuMC4AKzAuQCswK2AuQC5QLmArgC5gK5ArgCuQLnAosC5wLoAosCiwLoAowCjALoAukCjALpAo0CmQLsAuoCmQLqAogCiALqArYCtgLqAusCtgLrAuQCjQLpAroCuwK6ArwCugLpArwCvALpAuwCmQK8AuwCvQLtApsC7QK+Au4C7QK9Ar4CvgLvAu4C7wK+AvACvgLxAvAC8QK/AvICvwLAAvMCvwLzAvICwALBAvMCwQLCAvQCwQL0AvMCwgLDAvUCwgL1AvQCwwL2AvUCwwL3AvYC9wL4AvYC9wL5AvgC9wL6AvkC9wLDAvoCwwLEAvoC+gL7AvkC+gL8AvsC+gLEAvwCxALFAv0CxAL9AvwCxQLGAv4CxQL+Av0CxgLHAv8CxgL/Av4CxwLJAgADxwIAA/8CyQIBAwADyQLKAgIDyQICAwEDmwLtAssCygLNAgMDygIDAwIDywIFA84CywIEAwUDzgLRAs8CzgIFA9EC0QLTAtIC1QIGA80CzQIGAwMDAwMGAwcDBgMHA9UCBQMEA9EC0QIEAwgD0QIIA9MC0wIIAwkD0wIJAwoD0wIKA9UCBwPVAgoD1wLYAgsD2AJUAwsD2ALZAlQD2QLaAgwD2QIMA1QD2gINAwwD2gIOAw0DDgMNAw8D2gLbAg4DDgMPAxADDgMQAxEDDgPbAhEDEQMQAxIDEQMSA1oDEQNaA9sC2wLcAhMD2wITA1oD3ALdAhMD3QIUAxMD3gLiAhUD3gIVA90C3QIVAxQDFQMWAxQDFQMXAxYDFQPiAhcD4gLjAhgD4gIYAxcDFwMYAxkDFwMZAxoDFwMaAxYDGQMbAxoDGQMYAxsDtQLXAhwD4wLkAh0D4wIdAxgDtQIeA7cCtQIcAx4DtwIfA+UCtwIeAx8D5QIgA+YC5QIfAyADIAMhA+YCIQMiA+YC5gIiA7kCIgMjA7kCuQIjA+cC5wIjAyQD5wIkA+gCJQPsAigD6gLsAiUDJQMmA+sCJQPrAuoC5ALrAiYD5AImAx0D6AIkA+kC6QIkA30D6QJ9AycD6QInA+wC7AInAygDKQPtAioD7QLuAioDKgPuAisD7gLvAisD7wLwAiwD7wIsAysD8ALxAiwD8QLyAi0D8QItAywD8gLzAi0D8wL0Ai0D9AIuAy0D9AIvAy4D9AL1AjAD9AIwAy8D9QIxAzAD9QIyAzED9QL2AjID9gL4AjID+AL5AjID+QI0AzMD+QL7AjQD/AI1AzYD+wI2AzQD+wL8AjYD/AL9AjcD/AI3AzUD/QI4AzcD/QL+AjgD/gI5AzgD/gL/AjkD/wIAAzoD/wI6AzkDAQM7AwADAAM7AzwDAAM8AzoDOwM9AzwDOwMBAz0DAQMCAz4DAQM+Az0DywLtAj8D7QIpAz8DQAMyAwgDMQMyA0ADMgP5AgkD+QIzA0ED+QJBAwkDMwNCA0EDMwM0A0IDNAM2A0MDNANDA0IDAgMDA0QDAgNEAz4DBAPLAkUDywI/A0UDQANHA0YDQANHAwgDMgMJAwgDQQNCA0gDQgNDA0kDQgNJA0gDAwMHA0oDAwNKA0QDRANKA0sDSgMHA0sDBANFA0wDBANMA00DBANNA0cDBANHAwgDRwNNA04DRwNOA0YDQQNIAwkDSANJA08DCQNIAwoDSANPAwoDCgNPA1ADCgNQAwcDBwNLA1ADUQNTA1IDUQNUA1MDUwNVA1IDUwNUA1YDUwNWA1cDWANZA1oDWANaAxMDWANcA1sDWAMTA10DWANdA1wDXANdA14DXANeA18DXANfA2EDXANhA2ADYANhA2MDYANjA2ID1wILA2QDUQNkAwsDVANRAwsDVgNUAwwDVgNlA2YDVgMMA2UDDANnA2UDDAMNA2cDDQMPA2cDVgNmA1cDDwNoA2cDDwMQA2gDEANpA2gDEANqA2kDEAMSA2oDWgNrA2wDEgNsA2oDEgNaA2wDWgNZA2sDXQMTAxQDFAMWA10DFgMaA20DFgNtA10DXgNdA20DXgNtA24DbQMaA24DGgMbA28DGgNvA24DbgNvA3ADXwNuA3ADXwNeA24DXwNwA28DYQNxA18DYwNhA3EDHAPXAnID1wJkA3IDZQNnA34DaANpA3MDaANzA38DaQN0A3MDaQNqA3QDagNsA3UDagN1A3QDGAMdA3YDGAN2AxsDGwN2A28DHAN3Ax4DHANyA3cDHgN3Ax8DHwN4AyADHwN3A3gDeAN5AyEDeAMhAyADIQN5A3oDIQN6AyIDegN7AyIDIgN7AyMDfAN9A+UDfAN+A30DZQN+A3wDZwN/A34DZwNoA38DcwN0A4ADdAOBA4ADdAN1A4EDggODAygDJQMoA4MDgwOEAyUDJQOEAyYDhAOFA4YDhAOGAyYDJgOGAx0DHQOGA3YDhgOFA3YDIwN7AyQDJAN7A30DfQN7A+UDfQN+AycDJwN+A38DcwMnA38DcwOAAycDgAOBAycDJwOCAygDJwOBA4IDKQMqA4cDKgOIA4cDKgMrA4gDiAMrA4kDKwMsA4kDiQMsA4oDLAMtA4oDLQMuA4oDLgOLA4oDLgOMA4sDLgONA4wDLgMvA44DLgOOA40DjQOOA48DjgOQA48DjgMvA5ADLwMwA5ADMAORA5ADMAMxA5EDNQOSAzYDNQM3A5IDkwOUA5UDNwOVA5IDNwOTA5UDNwM4A5YDNwOWA5MDkwOWA5cDkwOXA5QDlgOYA5cDlgM4A5gDOAOZA5gDOAM5A5oDOAOaA5kDOQM6A5oDPQObAzwDmwM+A5wDmwM9Az4DKQOdAz8DKQOHA50DkAOeA58DkAOgA54DQAOgAzEDMQOgA5EDkQOgA5ADNgOhA0MDNgOSA6EDkgOVA6EDPgNEA6IDPgOiA5wDRQM/A6MDpAOmA6UDngOkA58DngOgA6QDpAOgA6cDpAOnA6YDQAOnA6ADQANGA6cDQwOoA0kDQwOhA6gDSwOqA0QDSwOpA6oDRAOqA6IDqgOpA6sDRQOsA0wDRQOjA6wDTAOsA00DTQOsAxEETQMRBK0DTQOtA64DrwOuA7ADTQOuA68DTQOvA04DpQOmA68DpQOvA7ADpQOwA6QDpgOxA68DrwOxA04DTgOxA0YDRgOxA6cDpwOxA6YDSQOyA08DSQOoA7IDqAOzA7IDsgOzA08DqAOhA7MDTwOzAxMETwMTBFADUAMTBLQDUAO0A0sDSwO0A6kDqQO1A7QDqQO1A6sDUQO3A7YDtgO3A7gDtwO5A7gDtwNRA7kDUQNSA7kDuQO6A7gDuQNSA7oDugO7A7gDugO8A7sDugO9A7wDugO+A70DugNSA74DUgNVA74DvgO/A70DvgPAA78DvgPBA8ADvgNVA8EDVQPCA8EDVQNTA8IDUwNXA8IDwwPEA8UDWAPFA1kDWAPDA8UDWANbA8MDwwPGA8QDwwPHA8YDwwNbA8cDxwPIA8YDxwMtBMgDxwPJAy0ExwNbA8kDyQPKAy0EWwNcA8kDyQMwBMoDyQPLAzAEyQPMA8sDyQNcA8wDXANgA8wDzAPNA8sDzAPOA80DzAPPA84DzANgA88DYANiA88DzwNjA2IDZANRA9ADUQO2A9AD0QPTA9IDwQPRA9MDwQPTA8IDwQPRA9IDwQPSA8ADwgNmA9MD0wNmA9QD0wPUA9IDZgNlA9QDVwPCA2YDawPVA2wDawNZA9UDWQPFA9YDWQPWA9UDXwNvA9cDXwPXA9gDXwPYA3ED2APZA3EDcQPPA2MDcQPZA88DcgNkA9oDZAPQA9oD0gPUA9sDbAPcA3UDbAPVA9wD1QPdA9wD1QPWA90DbwN2A94D1wNvA94DcgPaA3cDdwPfA3gDdwPgA98D2gPgA3cDeAPfA3kDeQPfA+ED3wPgA+ED4QPiA3kDeQPiA3oD4gPjA3oDegPjA3sD4wPkA3sD5APlA3sD5APmA+UD5gPnA+UD2wPoA+cD5wPoA+UDfAPlA+gDfAPoA2UDZQPoA9QD1APoA9sDgQN1A+kDdQPcA+kD3APqA+kD6QPqA4ED6gPrA4ED3APdA+oD6gPsA+0D6gPtA+sD7QOCA+sD7QPuA4ID7gPvA4ID7wODA4IDgwPwA4QDhAPwA4UDhQPwA3YDdgPwA/EDdgPxA94DgQPrA4ID8gPzA4cDiAPyA4cD8gOJA/QD8gOIA4kDiQOKA/UDiQP1A/QDigOLA/UDiwP2A/UDiwP3A/YDiwP4A/cDiwOMA/gDjAP5A/gDjAONA/kDjQOPA/kDjwOQA/kDlAP6A5UDlAOXA/oDlwP7A/oDlwOYA/sDmAOZA/sDmQP8A/sDmQP9A/wDmQOaA/4DmQP+A/0DmgM6A/4DOgM8A/8DOgP/A/4DPAObA/8DmwMABP8DmwOcAwAEAAScAwEEAQScAwIEPwOdAwMEAwSdAwQEnQOHAwQEhwMFBAQEhwPzAwUE+AP5AwYEBgT5AwcE+QMLBAcEnwMLBPkDnwP5A5ADlQMMBKEDlQP6AwwE+gP7AwwEnAMIBAIEnAOiAwgEowM/AwkEPwMDBAkEBgQHBAoEpAMLBJ8D+wMNBAwEogOqAw4EqgOrAw4EogMOBAgErAOjAw8EowMJBA8EEAStAxEECgQSBBAEEAQSBK0DEgSuA60DEgQLBK4DBwQLBBIEBwQSBAoEsAOuAwsEsAMLBKQDswMMBKEDDAQNBLMDDQQTBLMDqwO1AxQEqwMUBA4EFAQVBA4EFAS1AxUErAMPBBYErAMWBBcErAMXBBEEEQQXBBgEEQQYBBAEEwQZBBoEEwQZBBsEEwQNBBoEEwQbBLQDtAMbBBwEtAMcBLUDtQMdBB4EtQMcBB0EtQMeBBUEFwQWBB8EIAQhBLgDIAQiBKUEIAS4AyIEIgS4AyMEIgQkBKUEIgQlBCQEIgQjBCUEJQQmBCQEJQQnBCYEJQQoBCcEKQQqBCsEKQQrBCwEKQQsBC0EKQQuBCoEKQSsBC4EKQQvBKwEKQQtBC8ELwQtBMoDLwTKAzAELwQxBKwELwQwBDIELwQyBDMELwQ0BDEELwQ1BDQELwQzBDUEtgM2BDcEtgO4AzgEtgM4BDYEIQQ4BLgDIQQ2BDgEIwS4A7sDIwS7AzkEuwO8AzoEuwM6BDkEIwQ6BCUEIwQ5BDoEJQQ6BDsEOgS8AzsEvAO9AzsEJQQ7BCgEvQM8BDsEvQM9BDwEvQM9BL8DvwM9BMADxAM+BMUDxAPGAz4ExgM/BD4ExgPIAz8ELAQrBD8EyAMsBD8EyAMtBEAEyANABCwELARABC0EywPNA0EEMARBBDIEMATLA0EEMgRBBEIEQQTNA0IEzQPOA0IEzgNCBEMEMgRDBDMEMgRCBEMEMwREBEUEMwRDBEQEQwREBM8DQwTPA84DMwRFBDUE0AO2A0YEtgM3BEYEOwQ8BEcERwQ8BEgEPAQ9BEgEPQRSBEgE0gNSBD0E0gM9BMADxQPdA9YDxQM+BN0DPgRJBN0DPwRJBD4E2ANKBNkD2APXA0oE2QNLBM8DzwNLBEQE0ANMBNoD0ANNBEwE0ANGBE0ETARNBE4ETAROBNoD2gNOBE8ETgRQBE8ERwRIBFEE2wNSBNIDSQRTBN0D1wNUBEoE1wPeA1QE2gNPBOAD4ANVBOEDTwRVBOADTwRQBFUEVQRWBOED4QNWBOID4gNWBFcEVwRYBOID4gNYBOMDWARZBOMD4wNZBOQDWQRaBOQDUQRbBFoEWgRbBOQD5ANbBOYD5gNbBFIESARSBFsESARbBFEE5gNSBOcD5wNSBNsD3QNcBOoD6gNcBOwD7ANcBF0E7ANdBO0DUwRdBFwEUwRcBN0DUwReBF0EXQReBO0D7QNeBO4DXgRfBO4DXwRgBO4D7gNgBO8D7wNgBIMDYARhBIMDgwNhBPADYQRiBPAD8ANiBPED8QNiBN4D3gNiBFQEYwRkBGUE8gNlBPMD8gNjBGUE8gNmBGMEYwRmBGcEZgT0A2cEZgTyA/QD9AP1A2cE9QP2A2gEaAT2A2kE9gNqBGkE9gP3A2oE9wNrBGoE9wP4A2sE/ANsBPsD/AP9A2wE/QNtBGwE/QP+A24E/QNuBG0E/wNvBP4DAAQBBG8EAARvBP8DbwQCBHAEbwQBBAIEAwQEBHEEcQQFBHIEcQQEBAUE8wNlBAUEZQRkBHIEZQRyBAUEagRrBHMEBgRrBPgD+wNsBA0EAgQIBHQEAgR0BHAECQQDBHUEAwR2BHUEAwRxBHYECgRrBAYEDgR3BAgECAR3BHQEDwQJBHgECQR1BHgEcwRrBH0EfQRrBHkEEAR5BGsEEARrBAoEDQRsBHoEDgQVBHsEDgR7BHcEFgQPBHwEDwR4BHwEfQR5BH8EfQR/BH4EGAR/BHkEGAR5BBAEGgSABBkEGgR6BIAEGgQNBHoEHgQdBIEEHgSBBBUEFQSBBHsEFgSCBIMEFgR8BIIEFgSDBB8EHwSDBIQEHwSGBIUEHwSEBIYEHwSFBBcEfgSFBIYEfgSGBH0EfgR/BIUEhQR/BBcEFwQYBH8EGQSHBBsEGQSHBIAEgASIBIcEgAR6BIgEhwSJBBsEhwSIBIkEGwSJBIoEGwSKBBwEHASKBIsEHASLBB0EHQSLBIEEggSNBIMEggSMBI0EgwSNBI4EjQSMBI4EgwSOBIQEhASOBI8EhASPBIYEkASIBJEEkASRBJIEiQSIBJAEiQSQBIoEigSQBJMEkASSBJQEkASUBJMEigSTBJUEkwSUBJUEigSVBIsEjASWBJcEjgSMBJcEjgSXBJgEjgSYBI8EmQSRBJoEkgSRBJkEkgSZBJsElASSBJsElASbBJwElAScBJUElgSdBJ4ElgSeBJ8ElwSWBJ8ElwSfBJgEoASaBKEEmQSaBKAEmwSZBKAEmwSgBKIEmwSiBKMEmwSjBJwEpASlBKYEnQSkBKYEnQSmBKcEpgSlBKcEngSdBKcEpwSlBCQEpwQkBKgEngSnBKgEnwSeBKgEqAQkBCYEqAQmBJ8EnwQmBKkEnwSpBJgEqgShBKsEqgSrBC4EqgQuBKwEqgSsBK0EoASqBK0EoAShBKoErQSsBDEErQQxBKIEoAStBKIEogQxBDQEogQ0BK4EogSuBKMEIASvBCEEIASlBK8EpASvBKUEJgSwBCcEJgSwBKkEJwSwBLEEJwSxBCgEKgQrBLIEKgQuBLIELgSrBLIENAQ1BLMENASzBK4ENgS0BDcENgQhBLQEIQSvBLQEsASxBLUEtQSxBLYEOwS2BLEEOwSxBCgEKwSyBD8ERQREBLcERQS3BDUENQS3BLMERgS5BLgERgQ3BLkENwS6BLkENwS0BLoEuQS6BLsEuQS7BLgERwS2BDsEPwSyBEkE2QNKBLwE2QO8BEsESwS8BL0ERARLBL0ERAS9BLcERgS4BE0EuAS+BE0ETQS+BE4ETgS+BFAEuAS/BL4EuAS7BL8EvgS/BMAEvgTABFAEtQS2BMEEwQS2BMIEUQTCBLYEUQS2BEcESQTDBFMESQSyBMMESgRUBMQESgTEBLwEUATFBFUEUATABMUExQRXBMYExQTGBFUEVQTGBFYEVgTGBFcEWATHBFkExwTIBFkEwQTCBMgEyATCBFkEWQTCBFoEWgTCBFEEUwTJBF4EUwTDBMkEwwTKBMkEyQTKBF4EXgTKBF8EygTLBF8EXwTLBGAEywRhBGAEYQTMBGIEzATNBFQEzARUBGIEVATNBMQEzgTPBAQFzgQEBWQEYwTOBGQEYwRnBM4EzgRnBM8EZwT1A9AE9QNoBNEE9QPRBNAEaATSBNEEaARpBNMEaATTBNIE0wTVBNQE0wRpBNUEaQRqBNUE1gTXBGwEbQTWBGwEbQRuBNgEbQTYBNYE2ARuBNkEbgT+A9kE/gNvBNoEbwTbBNoEbwRwBNsE3ARkBAQF3ARxBGQEcQRyBGQE1QTdBNQEcwTdBNUEcwTVBGoEdATeBHAEcATeBNsEdQR2BN8E4AThBN8EdgTgBN8EdgRxBOAEcQTcBOAE3AThBOAEbATXBHoE3gR0BOIEdAR3BOIEeAR1BOMEdQTfBOMEcwTkBN0EewTiBHcEfAR4BOUEeATjBOUEfQTkBHMEgQSLBHsEewSLBOIEggR8BOYEfATlBOYEhgTnBOQEhgTkBH0EegTXBIgEjASCBOYE5wToBOQE5wTpBOgEjwTpBOcEjwTnBIYEiATXBJEEiwSVBOIElgSMBOYE6QTtBOgE6QTqBO0EmATqBOkEmATpBI8EkQTrBJoEkQTXBOsElQTzBOIElQScBPMEnQSWBOwElgTmBOwE6gTuBO0EmATuBOoEmgTrBKEEnASjBPMEpASdBOwE7gTvBO0EqQTvBO4EqQTuBJgEowSuBPMErwSkBPAEpATsBPAEsATvBKkEoQTrBMMEqwTDBLIEqwShBMMErgSzBPMEtASvBPEErwTwBPEEtQTvBLAEtwTyBLMEswTyBPMEtATxBLoE8QT0BLoEugT0BLsEvAT1BL0EtwS9BPIEuwT2BL8EuwT0BPYE9gTABL8EwQT3BLUEtQT3BO8E7wT3BPgExAT5BLwEvAT5BPUEwAT6BMUEwAT2BPoE+gT7BMUExQT7BFcEVwT7BFgEWAT7BMcE+wT8BMcE/AT4BPcE/AT3BMcExwT3BMgEyAT3BMEEwwT9BMoEwwT+BP0EwwTrBP4E/QT/BAAF/QT+BP8E/QQABcoEygQABcsEAAVhBMsEYQQBBcwEAQXNBMwExATNBPkEAgUDBQQFAgXPBDAFAgUEBc8EzwRnBAUFzwQFBTAFZwTQBAUF0QQGBdAE0QQHBQYF0QTSBAcF0gTTBAcF0wTUBAcF1gQIBdcE1gTYBAgF2QQJBQgF2ATZBAgF/gPaBNkE2gTbBAoFCgXbBAsF3AQEBQwFAwUMBQQFBwUOBQ0FBwXUBA4F2wQ8BQsF2wTeBDwFDwUQBd8E4QQPBd8E4QTcBA8F3AQMBQ8F3gQRBRIF3gTiBBEF3gQSBTwF4wTfBBMF3wQQBRMF4gQUBREF5QTjBBUF4wQTBRUF3QTkBNQE5gTlBBYF5QQVBRYF5gQWBRcF5AToBNQE4gREBRQF7ATmBBcF6ATtBNQE6wTXBAgF7AQXBRgF4gTzBEQF7AQYBRkFDgXUBBwFHAXUBPgE7QT4BNQE7QTvBPgE6wQIBRoFCAUjBRoF8ATsBBsF7AQZBRsF8AQdBfEE8AQbBR0F8gQeBfME8wQeBUQF8QQfBfQE8QQdBR8FvQQgBSEFvQT1BCAF8gS9BB4FHgW9BCEF9AQiBfYE9AQfBSIF9QQkBSAF9QT5BCQFIgUlBfYE9gQlBSYF9gQnBfoE9gQmBScFJwX7BPoE+wQoBfwEKAUpBfwEHAX4BCkFKQX4BPwE6wQqBf4E6wQaBSoFGgUrBSoFKgX+BCsF/gQrBf8E/wQrBSwF/wQsBQAFGgUsBSsFGgUjBSwFLAVPBQAFTwUBBQAFAAUBBWEEAQUtBc0EzQQtBfkELQUkBfkEAgUuBQMFAgUvBS4FLwUCBTAF0AQGBTEFBgUyBTEFBgUHBTIFCQUzBTQFCQU0BQgFCQXZBDUFCQU1BTMF2QTaBDUF2gQKBTYFCgU3BTYFNwULBTgFNwUKBQsFDAUDBTkFDQU7BToFDQUOBTsFDQU6BQcFBwU6BTIFMgU6BTsFCwU8BTgFPQVYBRAFDwU9BRAFDwUMBT0FDAU5BT0FEgURBT4FEgU+BTwFEAVYBT8FEAU/BRMFEQUUBUAFEQVABT4FEwU/BUEFFQUTBUEFFQVBBRYFFwUWBUIFFgVBBUIFHAU7BQ4FCAU0BUMFFwVCBUUFCAVDBSMFFAVEBUAFFwVFBRgFGAVFBRkFGQVFBUYFGQVGBRsFHAVHBTsFGwVGBWAFGwVgBR0FSAVEBR4FHQVgBUkFHwUdBUkFIQUgBWMFHgUhBUgFIgUfBUoFHwVJBUoFIAVlBWMFIAUkBWUFIgVLBSUFIgVKBUsFSwVMBSUFJQVMBSYFJgVMBScFJwVNBfsE+wRNBSgFTQVHBSgFKAVHBSkFKQVHBRwFIwVOBSwFIwVDBU4FTgVPBSwFAQVQBS0FLQVQBSQFUAVuBSQFJAVuBWUFLgVRBQMFMAUFBVIFBQXQBFIF0AQxBVMFMQUyBVQFMwU1BVUFVQU1BXMFNQXaBFYFNQVWBXMF2gR0BVYF2gQ2BXQFNgU3BXQFNwU4BXYFOQUDBVcFAwVRBVcFOwVUBTIFOAU8BXgFOAV4BXYFPQVXBVgFPQU5BVcFPgVZBTwFPAVZBXgFWAVaBT8FMwVVBVsFPgVABVwFPgVcBVkFPwVaBUEFQQVdBUIFOwVeBVQFNAUzBUMFMwVbBUMFQAVEBVwFQgVdBUUFRwVeBTsFRAV/BVwFRQVdBV8FRQVfBUYFYQV/BUgFSAV/BUQFYAViBUkFSAUhBWEFSgVJBWQFSQViBWQFSgVmBUsFSgVkBWYFZgVnBUsFSwVnBUwFTAVnBWgFTAVoBScFJwVpBU0FaQVeBU0FTQVeBUcFQwVqBU4FQwVbBWoFagVrBU4FTgVrBU8FTwVrBWwFbAUBBU8FAQVtBVAFbQVuBVAFLgVvBVEFLgUvBW8FLwWkBW8FLwUwBaQFMAVSBaQFUgXQBHAF0ARTBXAFUwUxBXEFUwVxBXAFMQV7BXEFMQVUBXsFVQVzBXIFdAU3BXUFNwV2BXUFVwVRBXcFVwV3BVgFWQV5BXgFWAWQBVoFWAV3BZAFVAVeBXsFWwVVBXIFWQVcBXoFWQV6BXkFegVcBX8FQQVaBV0FXQVaBV8FegV/BXwFWwVyBX0FXgV+BXsFRgVfBZgFRgWYBWAFYQWABX8FfAV/BYAFYAWYBWIFgQVjBYIFIQVjBYEFIQWBBWEFYQWBBYAFZAViBYMFYwWbBYIFYwVlBZsFZAWDBWYFaAWEBScFhAWFBScFJwWFBWkFhQV+BV4FhQVeBWkFWwWGBWoFWwV9BYYFhgWHBWoFagWHBWsFawWHBWwFbAWIBQEFiAVtBQEFbQWiBW4FZQVuBaIFZQWiBZsFbwWjBVEFbwWJBaMFiQVvBaQFcQV7BYoFcgWLBYwFcgVzBYsFVgV0BY0FdAV1BY0FdQV2BY4FdwVRBY8FUQWjBY8FdgWsBY4FdgV4BawFdwWPBZAFeQWRBXgFeAWRBawFegWTBZIFegWSBXkFeQWSBZEFWgWQBV8FcgWMBX0FfAWTBXoFXwWQBZUFfQWMBZYFewV+BYoFigV+BZQFfAWXBZMFXwWVBZgFfAWABZcFmAWZBWIFgQWCBbQFYgWZBYMFfQWWBZoFggWbBbQFgwWcBWYFnAWdBWYFZgWdBWcFZwWdBZ4FZwWeBWgFngWEBWgFhAV+BYUFfQWaBYYFhgWfBYcFhwWfBWwFiAWgBW0FbQWgBaEFoQWiBW0FowWJBaQFcAVxBaUFcQWmBaUFcQWKBaYFiwWnBdMFiwXTBagFiwWoBYwFiwVzBacFcwVWBakFVgWqBakFVgWNBaoFjQV1BaoFqgWOBcwFqgV1BY4FjwWjBasFqAXTBYwFjgWsBcwFkQWtBawFkAWPBa4FjwWrBa4FkgWTBa0FkgWtBZEFjAXTBa8FlAWmBYoFkAWuBZUFlAWwBaYFjAWvBZYFmAWVBbEFgAWyBZcFmQWYBbMFmAWxBbMFgQW0BbIFgAWBBbIFgwWZBbUFmQWzBbUFlgWvBZoFtAWbBbwFgwW2BZwFgwW1BbYFtgW3BZwFnAW3BZ0FnQW3BZ4FngW4BYQFuAW5BYQFhAW5BX4FfgW5BZQFlAW5BbAFmgW6BYYFmgWvBboFugW7BYYFhgW7BZ8FuwWIBZ8FnwWIBWwFoAW8BaEFoQW8BaIFmwWiBbwFowW+Bb0FowWkBb4FpAVSBb4FcAXpBVIFcAWlBb8FcAW/BekFpQXABb8FpQWmBcAFpgXBBcAFwAXBBcIFwAXCBb8FwQXDBcIFwQWmBcMFxAXFBcYFxAXTBccFxAXHBcgFxAXIBcUFxwWnBcgFxwXTBacFpwVzBcgFcwXJBcgFcwWpBckFqQXKBckFqQXLBcoFqQXMBcsFqQWqBcwFqwWjBc0FowW9Bc0FywXMBc4FzgXMBawFqwXNBc8FzgWsBfkFrAWtBfkFrgWrBdAFqwXPBdAFrQXRBfkFrQWTBdEFxAXSBdMFxAXGBdIFlQWuBdQFrgXQBdQF0gXGBdUF0gWvBdMFlwXWBZMFkwXWBdEFpgWwBdcFpgXXBcMFlQXUBbEF1gWyBdgFsgXWBZcFswWxBdkF2gXYBbIF2gWyBbQFtQWzBdsFswXZBdsF0gXVBdwF2gW0Bd0F3QW0BbwFtQXbBbYF2wXeBbYFtgXeBbcFtwXeBZ4F2wWeBd4FCwa4BZ4FuAXfBbkFuQXfBbAFsAXfBeAFsAXgBdcF0gXhBa8F0gXcBeEFrwXhBeIFrwXiBboFugXiBbsF4gXjBbsFuwXjBYgF4wXkBYgF5AXlBYgFiAXlBaAFoAXlBbwF3QW8BeUF5gXnBb0FvgXmBb0FvgVSBeYF5gVSBegFUgXpBegF6QW/BeoFvwXCBeoFwgXrBeoFwgXsBesFwgXDBe0FwgXtBewF7AXtBe4F7AXuBesF7gX8BesF7gXtBfwF8AUhBu8F8AXFBSEG8AXxBcUFxQXxBcYFxQXIBSEGyAXJBSIGyQXyBSIGyQXKBfMFyQXzBfIFygX0BfMFygX1BfQFygXLBfUFvQXnBfYFvQX2Bc0F8QXwBcYFzgX3BcsFywX3BfUF9QX3BfgF9QX4BfQFzQX2Bc8FzgX5BfcF9wX5BfgF0AXPBfoF+QXRBf4FwwX7Be0F7QX7BfwF7wX9BfAF8AX9BcYF+wUHBvwF7wX/Bf0F0QUABv4F0QXWBQAG1AXQBQEG0AX6BQEG1wX7BcMF/QXVBcYFsQXUBQIG1AUBBgIG1gUFBgAG1gXYBQUGAgYDBrEFsQUDBtkFBAYFBtgFBAbYBdoF2QUDBgYG2QUGBtsF/QXcBdUF3QUJBggG3QUIBtoF2gUIBgQG2wUKBp4F2wUGBgoGCgYLBp4FCwYMBrgFuAUMBt8FDAYNBt8F3wUNBuAF4AUNBtcF1wUNBg4G1wUOBvsF/wUPBv0F/QUPBhAG3AURBuEF3AUQBhEG3AX9BRAGEQYSBuEF4QUSBuIFEgZJBuIF4gVJBuMF4wUTBuQFEwYJBhQGEwYUBuQF5AUUBuUF5QUUBt0F3QUUBgkG5gUVBucF5gXoBRUGFQboBRYG6AXpBRYG6wUXBuoF6gUXBhgGFwYZBhgGFwYaBhkGFwbrBRoG6wX8BRsG6wUbBhoGGgYwBhkGGgYbBjAGHAYfBh4GHAYgBh8G7wUfBiAG7wUhBh8GHwYhBh4GIgbyBSMG8gUkBiMG8gXzBSQGJAb0BWEGJAbzBfQF5wUlBvYF5wUVBiUG7wUgBiYGIAYcBiYG9AVkBmEG9AX4BWQG9gUnBs8FJQYnBvYF+QUoBvgF+AUoBmQGzwUpBioGzwUqBvoFzwUnBikG+QX+BSgG/AUrBhsGGwYrBjAGHAYsBiYG/AUHBisGHAYdBi0GHAYtBiwGLAYuBiYG7wUmBi4G+gUqBi8G+gUvBgEGKwY4BjAG/wXvBS4G/gUABnMGAQYxBjIGAQYyBgIGAQYvBjEGMwZzBgAGMwYABgUGAgY0BgMGAgYyBjQGNQZ3BjYGBAY1BgUGMwYFBjUGMwY1BjYGAwY3BgYGAwY0BjcGLAYtBjkGCAZLBncGCAYJBksGBAYIBjUGNQYIBncGBgY6BgoGBgY7BjoGBgY3BjsGOgY7BjwGOgY8BgoGCgY8BgsGPAYMBgsGDAY9Bg0GDQY9Bj4GDQY+Bg4GPgY/BkAGPgY9Bj8GPgZABg4GDgZABvsF+wVABgcGBwZABkEGBwZBBisGQAY/BkEGKwZBBkIGKwZCBjgGLAY5BkMGLAZDBkQG/wVFBg8G/wVGBkUG/wUuBkYGLgZEBkYGLgYsBkQGRQZIBkcGRQZGBkgGRQZHBg8GDwYQBkcGEAZHBkgGEAZIBhEGSAYSBhEG4wVKBhMGSgZLBgkGSgYJBhMGFQYWBkwGFgbpBU0G6gVOBukF6gUYBk4GGQZPBhgGGAZPBlAGGAZQBk4GGQYwBnAGGQZwBk8GTwZwBlEGTwZRBlAGUQZSBlAGUQZTBlIGUQZwBlMGUwZUBlIGVQZXBlYGVwZuBlgGVwZYBlkGVwZZBlYGWAZuBloGHQZYBloGHQYcBh4GHQYeBlgGWAYeBlkGHgYhBlsGHgZbBlkGIQbIBVwGIQZcBlsGyAUiBlwGIgZdBlwGIgYjBl4GIgZeBl0GIwZfBl4GIwZgBl8GIwZhBmAGIwYkBmEGFQZMBiUGHQZaBm4GYgZhBmQGYAZhBmIGYAZiBmMGYAZjBl8GJQZlBicGYgZkBmYGYgZmBmMGZAZnBmYGZAYoBmcGKQZoBioGZwZpBmYGZwb+BWkGKAb+BWcGUwZqBlQGVQaYBmsGaQb+BWwGUwZwBm0GUwZtBmoGHQZuBi0GVwYtBm4GKgZoBm8GKgZvBi8GVwZxBi0GVwZVBnEGbAb+BXMGMAY4BnoGMAZ6BnAGcAZ6Bm0GawaYBnIGVQZrBnEGMQZ0BjIGLwZvBjEGNAYyBnUGMgZ0BnUGdgZ4BjYGdgY2BncGMwY2BngGNAZ1BnkGNAZ5BjcGawZyBnsGOQYtBnEGfAZ3BksGdgZ3BnwGOwZ9BjwGNwZ9BjsGNwZ5Bn0GfQZ+BjwGfga2BjwGPAa2BgwGtgZ/BgwGDAZ/Bj0GPQZ/Bj8GPwZ/BoAGPwaABkEGgAaBBoIGgAZ/BoEGgAaCBkEGQQaCBkIGQgaCBjgGOAaCBoEGOAaBBnoGegaBBoMGbQaDBoQGbQZ6BoMGbQaEBoUGbQaFBmoGawZ7BoYGawaGBocGcQaHBogGcQZrBocGcQaIBokGOQaKBkMGOQaJBooGOQZxBokGigaMBosGigaJBowGigaLBkMGQwaLBkQGRAaLBowGRAaMBkYGRgaMBkgGjAaNBkgGSAaNBhIGEgaNBkkGSQaOBuMFjgaPBpAGjgaQBuMF4wWQBkoGSgaQBksGfAZLBpAGfAaQBo8GFgaRBkwGFgZNBpEGTQaSBpEGTQbpBZMGTQaTBpIGUgaUBlAGUgZUBpQGlAZUBpUGlAaVBpYGlAaWBpcGlwaWBpgGVQaXBpgGVQaZBpcGVQZWBpkGVgZZBpkGXAZdBpoGXQabBpoGXQZeBpsGXgZfBpsGTAacBiUGTAaRBpwGmwaeBp0GYwaeBl8GXwaeBpsGJwZlBp8GJQacBmUGnQahBqIGnQaiBqAGoQZmBqIGYwZmBqEGYwahBp4GngahBp0GKQajBmgGKQYnBqMGJwafBqMGogZmBqQGZgZpBqQGbAalBmkGlgZyBpgGVAawBrEGVAaxBpUGlQaxBpYGlgamBnIGpQZsBqcGagawBlQGsQamBpYGcwanBmwGMQaoBnQGMQZvBqgGqQZ4Bq4GMwZ4BqkGMwapBnMGcwapBqcGdAaoBqoGdAaqBnUGqwbhBqwGqwasBq0GdgatBqwGdgasBngGrAauBngGrAbhBq4GdQavBnkGdQaqBq8GpgayBnIGcgayBnsGqwatBrMGswatBnwGfAatBnYGeQa0Bn0GeQavBrQGrwa1BrQGtAa1Bn0GfQa1Bn4GtQa2Bn4Gfwa3BoEGtwa4BoEGgQa4BoMGgwa4BrkGgwa5BoQGuQa6BrsGuQa4BroGuQa7BoQGhAaFBrsGhQa7BmoGaga7BroGaga6BrAGsAa6BrEGsQa6BqYGpga6BrwGpga8BrIGsga8Br0Gewa+BoYGewa9Br4GewayBr0GvgbABr8Gvga9BsAGvga/BoYGhgaHBr8Ghwa/BsAGhwbABogGwAbBBogGiAbBBokGiQbBBowGwQbCBowGjAbCBo0GjQbDBkkGwwbEBsUGwwbFBkkGSQbFBo4GswbFBsQGswaPBsUGxQaPBo4GfAaPBrMGkgbGBpEGkgaTBsYGxgaTBscGkwbpBcgGkwbIBscG6QVOBsgGTgZQBskGUAaUBsoGUAbKBskGlAaXBvIGlwaZBssGlwbLBvIGmQZZBssGWQZbBswGXAbNBlsGXAb2Bs0GXAaaBvYG9gaaBpsGkQbOBpwGkQbGBs4GzwbQBvYGnQbPBpsGmwbPBvYGZQbRBp8GZQacBtEGnAbSBtEGzgbSBpwGnQagBtMGnQbTBs8GzwbTBtAGoAbUBtMGoAaiBtQGowbVBmgGnwbWBqMGnwbRBtYGogbXBtQGogakBtcG1AbXBtMGpAbYBtcGpAZpBtgGpQbYBmkGaAbVBm8GpQanBtgGbwbVBtkGqAZvBtoGbwbZBtoGqQauBuMGqAbbBqoGqAbcBtsG2gbcBqgG2wbcBt0G2wbdBqoG3gbfBg0H3gbgBt8GqwbgBt4GqwbeBuEG3gbiBuEG3gYNB+IG4QbjBq4G4QbiBuMGqgbkBq8GqgbdBuQG4AblBt8GswblBuAGswbgBqsGrwbmBrUGrwbkBuYG5gbkBucG5gbnBrUGtQbnBrYG5wboBrYG6AbpBrYGtgbpBn8G6Qa3Bn8GuAbqBroG6gbrBroGugbrBrwGvAbrBr0G6wbABr0GwQbsBsIGwgbtBo0G7QbuBo0GjQbuBsMGwwbuBu8G7gblBu8G7wblBsQG7wbEBsMGswbEBuUGxgbHBvAGxwbIBvAGyAbxBvAGyAZOBvEGygaUBvIGywZZBswGzAZbBvMGWwb0BvMGWwb1BvQGWwbNBvUG9QbNBvYGxgb3Bs4GxgbwBvcG+Ab5BvUG+Ab2BtAG9gb4BvUG0gb6BtEG0gbOBvoGzgb7BvoG9wb7Bs4G+AbQBvwG+Ab8BvkG0Ab9BvwG0AbTBv0Gowb+BtUG/gbWBv8G/gajBtYG1gbRBgAH1gYAB/8G0Qb6BgAH0wYBB/0G/QYBB/wG0wYxBwEH0wbXBgIH0wYCBzEH1wYEBwIH1wbYBgQH2QbVBv4G2Qb+BgMH2AanBgQHpwYFBwQH2QYGB9oG2QYDBwYHBgcHB9oGqQY3BwUHqQbjBjcHpwapBgUH2gYHB9wG3AYIB90G3AYJBwgH3AYHBwkHCAcJBwoHCAcKB90GCwcMBz8HCwffBgwHCwcNB98GCwcOBw0HDQcPB+IGDQcOBw8H4gY3B+MG4gYPBzcH3QYQB+QG3QYKBxAHDAcRBz8HDAflBhEHDAffBuUG5AYSB+cG5AYQBxIHEAcTBxIHEgcTB+cG5wYTB+gGEwcUB+gGFAfpBugG6QbqBrcGtwbqBrgG6wYVB8AGFQfsBsAGwAbsBsEG7AYWB8IGFgcXB8IGwgYXB+0G7QYXBxgHFwcRBxgHGAcRBxkHGAcZB+0G7QYZB+4G7gYZB+UGEQflBhkH8QYaB/AG8QYbBxoH8QZOBhsHTgYcBxsHTgbJBhwHywbMBh0HzAYeBx0HzAYfBx4HzAbzBh8HHwcgBx4HHwchByAHHwfzBiEH8wYiByEH8wb0BiIH9Ab1BiIH8AYjB/cG8AYaByMHIQclByQHIQciByUHIgcmByUHJgf1BvkGIgf1BiYH+wYnB/oG+wb3BicH9wYoBycH9wYjBykH9wYpBygHJQcqByQHJQcrBywHJQcsByoHJgf5BisHJgcrByUH+QYtBysH+Qb8Bi0H/gb/BjIH/wYABy4HAAf6Bi8HAAcvBy4H+gYnBy8H/AYwBy0HLQcsBysHLQcwBywH/AYBBzAH/gYyBzMHBQc0BwQH/gYzBwMHAwc1BwYHBgc1BwcHAwczBzUHNgc0BwUHNgcFBzcHBwc4BwkHCQc5BwoHCQc6BzkHCQc4BzoHOQc6BzsHOQc7BwoHPAc9Bz4HPgdABz8HPgdBB0AHPgc9B0EHCwc/B0AHCwdABw4HQAdCBw4HQAdBB0IHDgduBw8HDgdCB24HNgc3Bw8HNgcPB24HCgdDBxAHCgc7B0MHPAdFB0QHRQcRB0QHRQc/BxEHPgc/B0UHPgdFBzwHEAdGBxMHEAdDB0YHQwdHB0YHRgdHBxMHEwdHBxQHRwfpBhQH6QaEB+oGhAfrBuoGFQdIB+wGSAdJB+wGSQdKB+wG7AZKBxYHFgdKB0sHRAdLB0oHFgdLBxcHFwdLBxEHRAcRB0sHGwdMBxoHGwdNB0wHGwccB00HTgdPB00HHAdOB00HHAfJBk4HTgdQB08HTgfJBlAHyQbKBlAHywZRB/IGywZSB1EHywYdB1MHywZTB1IHUwcdB1QHHQceB1QHHgdVB1QHHgdWB1UHHgcgB1YHIAchB1YHGgdXByMHGgdMB1cHTAdYB1cHTQdYB0wHVAdVB1kHWQdVB1oHVQdWB1oHJAdaB1YHJAdWByEHKQdbBygHKQcjB1sHIwdXB1sHVwdcB1sHWAdcB1cHWgddB1kHWgdeB10HXgdfB10HJAdfB14HJAcqB18HJAdeB1oHKgdgB18HKgcsB2AH/wZhB6YH/wamBzIH/wYuB2IH/wZiB2EHLgcvB2IHLwcnB2MHLwdjB2IHJwcoB2MHKAdbB2MHXwdkB10HLAdlB2AHYAdkB18HYAdlB2QHLAcwB2UHMAcBB2YHMAdmB2UHAQdnB2YHAQcxB2cHMQcCB2gHMQdoB2cHaAcEB2kHaAcCBwQHBAc0B2kHMwemB2oHMgemBzMHNAdrB2kHNQczB2wHMwdqB2wHNgduB20HbQdrBzQHbQc0BzYHNQdsBwcHBwfnBzgHBwdsB+cHOAdvBzoHOAfnB28HOgdwBzsHOgdxB3AHOgdvB3EHOwdwB3IHcAdxB3MHcAdzB3QHcAd0B3IHdQd2B3cHdwd2B3gHdwd4B3kHdwd5B3oHPAd6B3kHPAd5Bz0HeQd7Bz0HeQd4B3sHPQd8B0EHPQd7B3wHQQd8B0IHQgd8B24HOwd9B0MHcgd+BzsHOwd+B30HdAd+B3IHdQeAB38Hdwd6B4AHdweAB3UHRAeAB3oHRAd6BzwHQwd9B0cHfQeBB0cHRweBB+kGfgeBB30HfgeCB4EHgQeCB+kGggeDB+kGgweEB+kGhAeFB+sG6waFBxUHhQeGBxUHhgeHBxUHhweIBxUHFQeIB0gHSAeIB4kHfweJB4gHSAeJB0kHSQeJB4oHgAeKB4kHgAeJB38HSQeKB0oHSgeKB0QHRAeKB4AHTweLB00HTweMB4sHTwdQB4wHUAfKBowHygaNB4wHjQePB44HjQfKBo8HygbyBo8HjweQB44HjwfyBpAHkAfyBpEH8gaSB5EH8gZRB5IHUQeTB5IHUQdSB5MHUgdTB5MHUwdUB5MHTQeUB1gHTQeLB5QHiweVB5QHiweMB5UHjAeWB5UHjAeXB5YHjAeNB5cHmAeZB5AHkQeYB5AHkQeaB5gHkgeaB5EHkgebB5oHkgeTB5sHWQebB5MHWQeTB1QHWwdcB5wHXAdYB5wHWAedB5wHWAeUB50HlAeeB50HlAeVB54HlQefB54HlgefB5UHlgeXB58HmAegB5kHmgegB5gHmgehB6AHmgeiB6EHmweiB5oHmwejB6IHogejB6QHWQekB6MHWQejB5sHWQelB6QHWQddB6UHYQdiB6cHYgeoB6cHYgdjB6gHWwepB2MHWwecB6oHWweqB6kHnQeqB5wHpAerB6IHpQddB6wHpQerB6QHpQesB6sHXQdkB6wHZAdlB6wHZQfiB6wHZQdmB+IHZgdnB60HZwdoB60HaAdpB60HrQdpB64HrgdpB2sHagemB68HbAdqB7AHagevB7AHsQduB7IHbQduB7EHbQexB64HrgdrB20HbAewB+cH5wezB28HbwezB3EHcQezB3MHdAdzB7QHcwe1B7QHcwezB7UHdAe0B7YHtAe1B7cHtAe3B7gHtAe4B7YHuAe3B7kHuAe5B7oHvQe+B78Hvwe+B8AHvwfAB8EHvwfBB8gHdQfIB8EHdQfBB3YHwQfCB3YHwQfAB8IHdgfDB3gHdgfCB8MHeAfDB3sHewfDB3wHfAeyB24HfAfDB7IHdAfEB34HdAe2B8QHtgfFB8QHuAfFB7YHugfFB7gHugfGB8UHxwf0B7wHuwfHB7wHvQfHB7sHvQfIB8cHxwfIB8kHvwfIB70HfwfJB8gHfwfIB3UHfgfEB4IHggfEB4MHgwfEB8oHxAfFB8oHgwfKB4QHxQfLB8oHygfLB4QHxQfGB8sHywfGB8wHywfMB4QHzAfGB/IHhAfMB4UHzAfyB/MHzAfzB/QHzAf0B80HzAfNB4UHxwfNB/QHhQfNB4YHxwfOB80HzQfOB4YHhgfOB4cHhwfOB8kHyQfOB8cHhwfJB4gHiAfJB38HjQeOB88HjgfQB88HjgeQB9AHjQfRB5cHjQfPB9EHzwfQB9EH0AeZB9EH0AeQB5kHngefB9IHnwfTB9IHnweXB9MHlwfUB9MHlwfVB9QHlwfRB9UH1QfWB9QH1QfXB9YH0QfXB9UH0QeZB9cH1wfYB9YHmQfYB9cHmQegB9gHoAfZB9gHoAehB9kHoQeiB9kHYQfaB6YHYQenB9oHpwfbB9oHpweoB9sHqAdjB6kHqQeqB9wHqgedB9wHnQeeB9wHngfSB90HngfdB9wH0wfdB9IH1AfdB9MH1AfeB90H1gfeB9QH1gffB94H2AffB9YH2AfZB+AH2AfgB98HogfgB9kHogerB+EHogfhB+AHqwesB+EHrAfiB+EH4gdmB+MHZgfkB+MHZgetB+QHrQflB+QHpgfaB68HrQeuB+UHsAevB+YH5gfnB7AHsQeyB+gHswf/B7UHtQf/B7cHtwf/B7kHuge5B+kHuQfqB+kHuQf/B+oHugfpB+sH6QfsB+sH6QftB+wH6QfqB+0H7AfuB+sH7Ae8B+4H7AfvB7wH7AfwB+8H7AftB/AHuwe8B+8HuwfvB70HvQfvB74H7wfxB74H7wfwB/EHvgfxB8AHwAfxB8IHwgfxB8MHwwfoB7IHxge6B+sH6wfyB8YH6wfzB/IH6wfuB/MH7gf0B/MH7ge8B/QH2wf2B/UH2gfbB/UH2weoB/YHqQfcB6gH3AfdB/cH3QfeB/cH3gffB/cH3wfgB/cH4AfhB/cH4QfiBwYI4gcHCAYI4gfjBwcI4wfkB/gH5Qf5B+QH5Af5B/gH5Qf6B/kHrwfaB/UHrgf6B+UHrwf1B/sHrwf7B+YH+wf8B+YH5gf8B+cH/QfoB/4HsQfoB/0HsQf9B64Hrgf9B/oH5wf/B7MH5wf8B/8H6gf/BwAI6gcACO0H7QcACPAH8AcACPEHwwf+B+gH9gcBCAII9gcCCPUH9geoBwMI9gcDCAEIqAfcBwMI9wfhBwUI4QcGCAUIBwjjBwgI4wf4BwgI+Qf6B/gH9QcCCAkI9QcJCPsH/Af7BwoI+wcJCAoICwj+BwwI/Qf+BwsI/QcLCPoHAAg5CPEH8Qc5CMMHwwc5CP4HAQgWCAIIAQgDCA0IAwgOCA0IAwjcBw4IBggHCBkIBwgICA8IBwgPCBkICAgQCA8ICAj4BxAI+Af6BxAI+gcRCBAIAggWCBIIAggSCAkICggJCBMICQgSCBMICwgUCBUICwgMCBQI+gcLCBEIEQgLCBUICggTCPwH/AcbCP8H/AcTCBsI/wc5CAAIOQgUCP4H/gcUCAwIAQgNCBYIFggNCBcIDQgYCBcIDQgOCBgI3Af3Bw4I9wcECA4IEwgSCBoIGggbCBMIFQgUCBwIOQgcCBQIFggXCCAIFwgYCCAIBQgGCB0IBggeCB0IBggZCB4IGQgPCB8IGQgfCB4IDwghCB8IDwgQCCEIFgggCCIIEAgqCCEIEggWCCIIEAgRCCoIEggiCBoIIggjCBoIGggjCBsIFQgkCCoIFQgcCCQIEQgVCCoIGwg5CP8HGwgjCDkIGAglCCwIGAgsCCAIGAgOCCYIGAgmCCUIHQgeCC8IHggfCCcIHggnCC8IHwgoCCcIHwghCCgIIAgsCCkIIAgpCCIIIQgqCCgIIggrCCMIIggpCCsIOQg7CBwIJAgcCDsIJQgmCC0IJggECC0IJggOCAQIBQgdCC4IHQgvCC4IKQgsCDAIKAgqCDEIKwgpCDIIKQgwCDIIJAgxCCoIKwg5CCMIKwgyCDkIJQgzCCwIJQgtCDMIMwgtCDQILQgECDQIBAj3BwUILggvCDUILwgnCDYILwg2CDUINggoCDcINggnCCgILAgzCDAIKAgxCDcIMggwCDgIOAg5CDIIJAg7CDoIOggxCCQIMwg0CDwIPAg0CD0INAgECD0IBAgFCE4INgg3CD4INwg/CD4IMwg8CEAINwgxCD8IMAgzCEAIMAhBCDgIMAhACEEIQQhACEIIQQhCCDgIOgg7CEoIOgg/CDEIOQg4CEIIOQhCCFsIOwg5CEoIPQhDCEYIPAg9CEYIPQgECEQIPQhECEMIBAhOCEQILgg1CEUINQg2CEUIRQg2CD4IPghLCEUIPgg/CEsIPAhGCEAIQAhGCEcIQAhICEIIQAhHCEgIOghKCEkIOghJCD8ISQhLCD8IQwhMCEYIQwhECE0IRAhOCE0IBQguCE8ILghFCFAIUAhFCEsIRghMCFIIRghSCEcIUAhTCFEIUAhLCFMISAhHCFQIRwhSCFQISQhKCF0IUwhLCEkISAhbCEIISAhUCFsIOQhdCEoIQwhVCEwIQwhNCFUITQhWCFUITQhOCFYILghXCE8ILghQCFcIUQhYCFAIUAhYCFcIUwhZCFEIUQhZCFgIVAhSCFoIWghbCFQISQhdCFwISQhcCFMIUwhcCFkIVQhiCEwIVgheCGIIVQhWCGIIVghOCF4ITghfCGgITggFCF8IWAhgCFcIWQhgCFgIWQhhCGAIUghMCGIIUghiCGMIUghkCFoIUghjCGQIYwhlCGQIZAhlCFoIWghlCFsIXAhdCG4IWQhcCGEIWwhlCH0IWwhvCDkIOQhuCF0IOQhvCG4IXghmCHAIXghwCGIIXghOCGcIXghnCGYITghoCGcITwhXCGkIYAhpCFcIYghwCGoIYghqCGMIYQhpCGAIYQhrCGkIZQhjCGwIYwhqCGwIXAhuCG0IXAhtCGEIYQhtCGsIZQhsCH0IfQhvCFsIZghnCHEIZwhoCHEIXwgFCHIIBQhPCHMIBQhzCHIITwhpCHMIbAhqCHQIbQhuCHUIdAh9CGwIbwh1CG4IZgh2CHAIZghxCHYIdghxCHcIcQhoCHcIaAhfCHgIcwhpCHkIaQh6CHkIaghwCHsIcAh2CHsIawh6CGkIagh8CHQIagh7CHwIfAh7CH0IfAh9CHQIbQh1CH4IbQh+CGsIawh+CHoIdwh/CIMIdgh3CIMIdwhoCIAIdwiACH8IaAh4CIAIXwhyCIEIcgiHCIEIcghzCIIIcgiCCIcIcwh5CIIIdgiDCIQIdgiECHsIewiFCH0IewiECIUIfQiFCJIIfQiSCG8IbwiZCHUIfgh1CJkIfwiACIYIgAh4CIYIhQiECIgIfgiZCIkIegh+CIkIhQiICJIIkgiYCG8IfwiKCIMIfwiGCIoIigiGCIsIhgh4CIsIXwiBCIwIgQihCIwIgQiHCKEIhwiCCI0IhwiNCKEIggiOCI0Iggh5CI4IgwiKCI8IegiQCI4IegiOCHkIgwiPCIQIiAiECJEIhAiPCJEIkQiPCJIIkQiSCIgIegiJCJAIiwiTCJUIigiLCJUIiwh4CJQIiwiUCJMIeAibCJQIeAhfCJsIigiVCI8IkAiXCI4IjwiVCJYIjwiYCJIIjwiWCJgIiQiZCK0IkAiJCJcIkwiUCJoIlAibCJoIjQiOCJwIjgiXCJwIlwidCJwImAiWCJ4IiQitCJ0IlwiJCJ0IbwitCJkIkwifCJUIkwiaCJ8InwiaCKAImgibCKAImwhfCKcIlQifCKIInQijCJwIlgiVCKIIngiWCKQIlgiiCKQIpAilCJ4IngilCJgInwigCKkIoAibCKYImwinCKYIXwiMCKgIjAihCKgInwipCKIIogipCKoIogirCKQIpAirCKUIogiqCKsInQitCKwInQisCKMIpQiuCJgIpQirCK4ImAiuCG8IrwiwCKkIoAivCKkIoAimCK8IrwimCLEIpginCLEIoQiNCLIIoQiyCKgIjQizCLIIjQicCLMIqQiwCKoInAijCLMIqgiwCLQIqwiqCLUIqgi0CLUIqwi1CK4IrQjICKwIrwi7CLAIrwixCLsIsQi2CLsIsQinCLcIsQi3CLYIpwi4CLcIXwioCLkIsgizCLoIsAi7CLwItAiwCLwIowi9CLMIswi9CLoItQi0CL4ItAi8CL4IvAi/CL4Ivgi/CLUIowisCL0ItQi/CK4IbwjICK0ItgjACLsItgi3CMAIwAi3CMEItwi4CMEIqAiyCMIIqAjCCLkIsgjDCMIIsgi6CMMIuwjECLwIuwjACMQIugi9CMMIvwi8CMUIvAjGCMUIvAjECMYIxQjGCK4IxQiuCL8IxwisCMgIrAjHCL0IwAjJCMoIwAjBCMkIwQi4CMsIwQjLCMkIywjMCMkIywi4CMwIuAinCM0IuAjNCMwIpwjOCM0IpwhfCM4IXwi5CM8IwgjDCNAIwAjKCNEIvQjSCMMIwwjSCNAIwAjRCMQIxAjTCMYIxgjTCK4I0wjUCK4IxAjRCNMI1AjTCNUI1AjVCK4IxwjICN4IvQjHCNIIrgjdCG8IyQjXCMoIyQjWCNcIyQjMCNYIzAjNCNgIzAjYCNYI2AjZCNYI2AjNCNkIzQjOCNkIuQjCCNoIuQjaCM8IwgjQCNoIygjXCNEI0QjXCNsI0QjcCNMI0wjcCNUI0QjbCNwI3AjdCNUIxwjeCNII1QjdCK4IbwjrCMgI3gjICOsI1gjgCNcI1gjfCOAI1gjZCN8I2QjOCN8I3wjOCOEI3wjhCOAIzgjiCOEIzgjjCOIIzghfCOMIzwjkCF8I2gjQCOUI1wjgCOcI0AjmCOUI1wjnCNsI0AjSCOYI2wjoCNwI3AjoCN0I2wjnCOgI6AjpCN0I6gjeCOsI3gjqCNII0gjqCOYI3QgjCW8I3QjpCCMJ4QjsCOAI4gjjCOEI4QjjCO0I4QjtCOwI4wjuCO0I4whfCO8I4wjvCO4I5AjPCPAIzwjxCPAIzwjyCPEIzwjaCPII8gjaCPMI8gjzCPEI2gj2CPMI2gj0CPYI2gjlCPQI9Aj1CPYI5Qj1CPQI4AjsCOcI5gj1COUI5wjsCPcI9Qj4CPYI5wj5COgI6Aj5COkI5wj3CPkI6gj6CPgI6gjrCPoI5gjqCPUI9QjqCPgIIwkmCW8Ibwj6COsIbwgNCfoI7Qj7COwI7gjvCO0I7QjvCPwI7Qj8CPsI7wj9CPwI7whfCP0IXwj+CP0IXwjkCP8IXwj/CP4I5AjwCAAJ5AgACf8I8AgBCQAJ8AgCCQEJ8AjxCAIJAgkDCQEJAgkECQMJAgnxCAQJ8QjzCAQJ8wj2CAQJBAkFCQgJBAkICQMJBAn2CAUJBQn2CAYJ7Aj7CAcJBQkJCQgJBQkGCQkJ9gj4CAYJ7AgHCfcI9wgKCfkI9wgHCQoJCwlvCAwJCwkNCW8ICwkZCQ4JCwkOCQ0JDgn6CA0JDgkGCfoICQkGCQ4JCQkOCRkJBgn4CPoI+QgKCekICgkeCekI6QghCSMJ6QgeCSEJJgkMCW8I+wj8CBcJ/AgPCRcJ/Aj9CA8JDwkRCRAJDwn9CBEJEQkSCRAJEQn9CBIJ/Qj+CBIJEgn+CBMJ/gj/CBMJ/wgUCRMJ/wgACRQJAAkDCRQJAAkBCQMJFQkWCRIJEwkVCRIJEwkUCRUJ+wgXCQcJFAkYCRUJFAkDCRkJBwkXCRoJFwkPCRoJFQkbCSQJFQkkCRYJFQkYCRsJCAkZCQMJCAkJCRkJGgkPCRwJFAkZCRgJBwkaCQoJGgkdCQoJCgkdCR4JHQkfCR4JHQkcCR8JGgkcCR0JHwkcCSAJHwkgCR4JIAkhCR4JIAkpCSIJIAkiCSEJIgkjCSEJIgkpCSQJIgkkCSUJIgklCSMJJQkmCSMJGwklCSQJGwknCSUJJQknCSYJJwkMCSYJGAknCRsJCwkMCScJCwknCRkJGAkZCScJDwkQCSgJEAkSCSgJDwkoCRwJHAkoCSkJKAkSCSQJJAkSCRYJKAkkCSkJHAkpCSAJ"]];
function fcArmRoot(i,Y){
 const [count,encoded]=fcArmRootData[i],alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=new Uint8Array(Math.floor(encoded.length*3/4));
 let b=0,bits=0,n=0;
 for(let j=0;j<encoded.length;j++){const c=alphabet.indexOf(encoded[j]);if(c<0)break;b=(b<<6)|c;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(b>>bits)&255}}
 const view=new DataView(bytes.buffer),vertices=[];
 for(let k=0;k<count;k++){
  const j=k*9;
  vertices.push([fcX+view.getInt16(j,true)/100,Y+view.getInt16(j+2,true)/100,fcZ+view.getInt16(j+4,true)/100,
   view.getInt8(j+6)/127,view.getInt8(j+7)/127,view.getInt8(j+8)/127,...fcCast]);
 }
 const B=[];for(let j=count*9;j<n;j+=2)B.push(...vertices[view.getUint16(j,true)]);
 return B;
}
function fcArmSpine(i,Y){
 const B=[],rh=i===0,stations=rh?
 // 015: nearly straight, more compact bearing platform, thicker root wing
 [[8,-1.25,3.45,1.58],[12,-1.45,3.95,2.18],[16,-1.7,4.5,2.61],[30,-2.3,4.7,3.2],[48,-2.4,4.8,3.25],[66,-2.5,4.9,3.2],[80,-2.6,4.9,3.05],[96,-2.7,4.8,2.9],[113,-2.9,4.25,2.65],[132,-2.9,3.5,2.50],[146,-2.0,2.9,2.20],[154,-.1,1.8,1.65],[156,.4,.4,.5]]:
 // 016: long smoothly bowed spine, flatter tail, taper along the longer shelf
 [[8,-1.25,3.55,1.7],[12,-1.27,4.22,2.22],[16,-1.3,4.9,2.75],[30,-1.5,5.20,3.6],[47,-1.3,5.45,3.75],[62,-1.4,5.5,3.70],[77,-1.8,5.25,3.55],[93,-2.4,4.95,3.4],[111,-3.0,4.6,3.25],[129,-3.1,3.75,2.8],[145,-2.5,3.0,2.3],[155,-.5,1.65,1.55],[158,.1,.38,.40]];
 const N=32,K=2/2.65,pt=(q,t)=>{const [u,w,h,y]=q,c=Math.cos(t),s=Math.sin(t);return [fcX-u,Y+y*Math.sign(c)*Math.abs(c)**K,fcZ+.17*u+w+h*Math.sign(s)*Math.abs(s)**K]};
 const grid=stations.map(q=>Array.from({length:N},(_,j)=>pt(q,TAU*j/N)));
 const normals=stations.map(q=>Array.from({length:N},(_,j)=>{const a=TAU*j/N,c=Math.cos(a),s=Math.sin(a),power=2/K-1,nz=Math.sign(s)*Math.abs(s)**power/q[2];return unit([.17*nz,Math.sign(c)*Math.abs(c)**power/q[3],nz])}));
 for(let k=0;k<grid.length-1;k++)for(let j=0;j<N;j++){
  const t=(j+1)%N,A=grid[k][j],C=grid[k][t],D=grid[k+1][t],E=grid[k+1][j];
  quad(B,A,E,D,C,fcCast,normals[k][j],normals[k+1][j],normals[k+1][t],normals[k][t]);
 }
 for(const [which,sg] of [[0,-1],[grid.length-1,1]]){const q=stations[which],center=[fcX-q[0],Y,fcZ+.17*q[0]+q[1]];for(let j=0;j<N;j++)tri(B,center,grid[which][j],grid[which][(j+1)%N],fcCast,[-sg,0,0])}
 return B;
}
for(let i=0;i<2;i++){
 const y=fcArmY[i],s=i?-1:1,arm=i?'fronttripleft':'fronttripright',G=[...fcNested,arm],rh=i===0,
  toWorld=([u,w])=>[fcX-u,fcZ+.17*u+w],move=[0,i?65:-65,5],whole={stage:'moving-front-arms',off:move,onlyGroup:true},
  rolls=fcArmRolls[i];
 // Two separate distal shelves, their positions match their individual
 // four bearing axes. The last roller is kept on the common contact line.
 const shelf=rh?
 [[76,-3.7],[79,3.3],[84,7.8],[89,9.65],[101,9.0],[122,8.9],[142,8.7],[150,8.4],[156,5.8],[158,1.8],[155,-3.1],[149,-5.1],[132,-6.5],[113,-7.0],[94,-6.8],[84,-5.7]]:
 [[60,-2.3],[64,4.0],[70,8.3],[74,9.7],[91,9.1],[115,8.7],[139,8.8],[149,8.5],[156,6.0],[159,2.9],[157,-2.6],[149,-5.5],[133,-6.9],[113,-7.4],[91,-6.7],[76,-5.4],[64,-4.8]];
 const H=rolls.map(([x,z])=>castCircle(x,z,fcTripThread+.13,64));
 const b=fcArmRoot(i,y);
 b.push(...fcArmSpine(i,y));
 b.push(...fcPlate(roundContour(shelf.map(toWorld),1.1),H,y-2.30,y+2.30,fcCast,.6));
 fcAdd('fc-trip-arm-'+i,arm,b,'moving-front-arms',move,G,[whole]);
 const mount=(geo,x,Y,z)=>fcTransform(geo.slice(),[x,Y,z],[0,s,0],[1,0,0],[0,0,s]);
 for(let j=0;j<rolls.length;j++){
  const [x,z]=rolls[j];
  // Bearing seats against the machined flat shelf and removes
  // individually, after its own screw and lockwasher.
  fcAdd('fc-trip-bearing-'+i+'-'+j,'triparmbearing',mount(fcTripWheel,x,y+s*6.20,z),'moving-front-roller-bearings',[0,s*(13+j*2),0],G,[whole]);
  fcAdd('fc-trip-screw-'+i+'-'+j,'triparmscrew',mount(fcTripBolt,x,y-s*2.78,z),'moving-front-roller-screws',[0,-s*(19+j*2),0],G,[whole]);
  fcAdd('fc-trip-washer-'+i+'-'+j,'triparmlockwasher',mount(fcTripWasher,x,y-s*2.78,z),'moving-front-roller-washers',[0,-s*(10+j*1.5),0],G,[whole]);
 }
}
// Same OEM clamp stud as on the rear casting. The relief faces the
// transverse pivot shaft; the threaded end points toward the Keps nut.
// One clamp stud on the RH/LH arms and one on the cast support lug
// as visible in OEM drawing; the two arm keys still drive the shaft.
for(const [j,y] of [[0,53],[1,154.4],[2,145.35]]){
 const x=fcX+4.8,z=fcZ-2.9;
 const b=fcTransform(clampStudMesh(fcDark),[x,y,z],[0,0,-1],[-1,0,0],[0,-1,0]);
 fcAdd('fc-clamp-'+j,'clampstud',b,'moving-front-clamps',[0,0,33]);
 const nut=fcTransform(runKeps(-4.8+6.5),[x,y,z-6.5],[0,0,-1],[1,0,0],[0,1,0]);
 fcAdd('fc-clamp-nut-'+j,'funnelkeps',nut,'moving-front-clamp-nuts',[0,0,-28]);
}
// Two original molded rubber stops under the bridge's front ears.
for(const [i,y] of fcYY.entries()){
 const side=i?1:-1,x=-675,Y=y-side*8.3;
 fcAdd('fc-bumper-'+i,'tripbumper',fcTransform(runBumper(),[x,Y,fcTubeZ(-675)+6.5],[0,0,1],[1,0,0],[0,-1,0]),'moving-front-bumpers',[0,0,-25]);
}
// Brass / yellow zinc-plated ball stud, #10-32 x .56. Brass ball
// profile and helical screw match the actual OEM 090004111 photo.
{
 const b=[],r=.190*fastIn/2,pitch=fastIn/32,root=r-.61*pitch,brass=[.68,.53,.26],edge=[.75,.62,.35],
  ballR=2.45,y0=48.4;
 for(let i=0;i<48;i++){
  const a=-PI/2+i*PI/48,c=-PI/2+(i+1)*PI/48;
  if(c>PI/2-.55)break;
  cylinder(b,ballR*Math.cos(a),ballR*Math.cos(c),ballR*Math.sin(a),ballR*Math.sin(c),brass);
 }
 const neckStart=ballR*Math.sin(PI/2-9*PI/48);
 const neckR=ballR*Math.cos(PI/2-9*PI/48);
 cylinder(b,neckR,1.08,neckStart,2.45,brass);
 cylinder(b,1.08,1.12,2.45,2.88,brass);
 cylinder(b,1.12,1.9,2.88,3.35,brass);
 const hexR=.3125*fastIn/Math.sqrt(3);
 ringSurface(b,3.35,5.1,(y,a)=>Math.min(polyR(a,hexR,6),hexR-.30+Math.min(y-3.35,5.1-y)*1.9),brass,10,96);
 annulus(b,hexR-.30,1.9,3.35,edge,false);annulus(b,hexR-.30,r,5.1,edge,true);
 fastMaleThread(b,5.1,5.1+.56*fastIn,root,r,pitch,5.1,brass);
 const x=-691,z=145.5;
 fcAdd('fc-ball-stud','ballstudfront',fcTransform(b,[x,y0,z],[0,1,0],[1,0,0],[0,0,1]),'moving-front-ball-stud',[0,-30,0]);
 const nut=fcTransform(fastFlexNut(root,r,pitch,5.1-(55.7-y0)),[x,55.7,z],[0,1,0],[1,0,0],[0,0,1]);
 fcAdd('fc-ball-stud-nut','flexnut1032',nut,'moving-front-ball-nut',[0,25,0]);
}
// Pin guides, 070-006-013: stainless steel wire with an upturned rear
// hook and an elongated front eye (not a fabricated rectangular rail).
function fcCurve(P,steps=10){
 const out=[P[0]];
 for(let i=0;i<P.length-1;i++){
  const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];
  for(let j=1;j<=steps;j++){
   const t=j/steps,t2=t*t,t3=t2*t;
   out.push(b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t2+(-a[k]+3*v-3*c[k]+d[k])*t3)));
  }
 }
 return out;
}
for(let i=0;i<2;i++){
 const s=i?1:-1,y=fcY+s*38.0,ey=i?131.4:76,cx=-666,ez=136.35,
  z0=55.178-.131955*(-430)+9.5;
 const path=fcCurve([[-430,y,z0-12],[-433,y,z0-2],[-438,y,z0+1.0],[-451,y,z0]],9);
 path.push([-634,y,ez+4]);
 path.push(...fcCurve([[-634,y,ez+4],[-652,y,ez+3],[-662,ey+s*4,ez]],8).slice(1));
 // elongated horizontal eye over the screw; the two wire legs do not
 // merge, and its inner opening clears the actual #10 fastener.
 const r=3.32;
 for(let j=0;j<=24;j++){
  const a=(i?PI/2:-PI/2)+(i?-1:1)*j*PI/24;
  path.push([cx-r*Math.cos(a),ey+r*Math.sin(a),ez]);
 }
 path.push([-655,ey-s*r,ez]);
 const b=[];springWireTube(b,path,1.36,fcWireCol);
 fcAdd('fc-pin-guide-'+i,'movingpinguide',b,'moving-guides',[0,s*47,30],fcGroup);
}
// Moving belt runner, a continuous shallow narrow channel and two
// welded clamp tabs wrapping the sliding longitudinal rods.
const fcRunnerLo=-668,fcRunnerHi=-301,fcRunnerClamp=-571;
{
 const b=[],y=fcY,a=17.5,z=x=>55.178-.131955*x-2.6;
 // Actual sheet thickness and bent rolled edges, each strip a continuous
 // extruded section of sheet steel. The mating tread surface lies at z(x).
 const C=[[-a,-2],[-a,0],[-a+2.2,0],[-a+2.2,-.55],[a-2.2,-.55],[a-2.2,0],[a,0],[a,-2]];
 for(let i=0;i<C.length-1;i++){
  const [u,w]=C[i],[U,W]=C[i+1],p=(x,Y,Z)=>[x,y+Y,z(x)+Z];
  quad(b,p(fcRunnerLo,u,w),p(fcRunnerHi,u,w),p(fcRunnerHi,U,W),p(fcRunnerLo,U,W),fcCast);
 }
 // underside of the formed channel and two truncated end returns
 quad(b,[fcRunnerLo,y-a,z(fcRunnerLo)-2],[fcRunnerLo,y+a,z(fcRunnerLo)-2],[fcRunnerHi,y+a,z(fcRunnerHi)-2],[fcRunnerHi,y-a,z(fcRunnerHi)-2],fcMach);
 for(const x of [fcRunnerLo,fcRunnerHi])for(let i=0;i<C.length-1;i++){
  const [u,w]=C[i],[U,W]=C[i+1];if(u===U)continue;
  quad(b,[x,y+u,z(x)+w],[x,y+U,z(x)+W],[x,y+U,z(x)-2],[x,y+u,z(x)-2],fcMach);
 }
 b.push(...fcTransform(fcShape([[-4.7,fcY-20],[-4.7,fcY+20],[4.7,fcY+20],[4.7,fcY-20]],[],z(fcRunnerClamp)-3.7,z(fcRunnerClamp)-2,fcDark,.22),[fcRunnerClamp,0,0],[0,0,1],[1,0,0],[0,1,0]));
 for(let i=0;i<2;i++){
  const Y=fcYY[i],s=i?1:-1,x=fcRunnerClamp,Z=fcTubeZ(x),
   tip=fcY+s*(a-1),C0=fcTubePt(x,Y);
  b.push(...fcTransform(fcDrilled(6.4,fcTubeR+.10,10,[0],runThreadMajor+.06,fcDark,fcMach),C0,fcT,fcV,[0,1,0]));
  const boss=C0.map((v,k)=>v+fcV[k]*8.65);
  b.push(...fcTransform(fcRing(3.9,runThreadMajor+.07,4.9,fcDark,fcMach,.25),boss,fcV,fcT,[0,1,0]));
  // Narrow diagonal steel strap from collar to underside of tray.
  const P=[[Y-s*4.4,Z+1],[Y+s*2,Z+3],[tip+s*2,z(x)-2],[tip-s*4,z(x)-2],[tip-s*5,z(x)-4]];
  b.push(...fcTransform(fcShape(P.map(([Y,Z])=>[Y,Z]),[],-2.2,2.2,fcCast,.22),[x,0,0],[1,0,0],[0,1,0],[0,0,1]));
 }
 fcAdd('fc-moving-runner','movingrunnersupport',b,'moving-runner',[0,0,47],fcGroup);
}
// Square-head rounded-point 806-249-060, 1/4-20 x 3/8 inch.
function fcSetScrew(){
 const b=[],L=.375*fastIn,r=runThreadMajor,R=.25*fastIn/Math.sqrt(2),H=.145*fastIn;
 fastMaleThread(b,.20,L-.85,runThreadRoot,r,runThreadPitch,.20,fastBlackCut);
 cylinder(b,runThreadRoot,runThreadRoot*.90,L-.85,L-.45,fcDark);
 cylinder(b,runThreadRoot*.90,.47,L-.45,L-.08,fcMach);cylinder(b,.47,0,L-.08,L,fcMach);
 ringSurface(b,-H,0,(y,a)=>Math.min(polyR(a,R,4),R-.23+Math.min(y+H,-y)*1.8),fcDark,10,96);
 radialFace(b,-H,()=>0,a=>polyR(a,R-.23,4),fcMach,96,false);
 radialFace(b,0,()=>r,a=>polyR(a,R-.23,4),fcMach,96,true);
 return b;
}
for(const [i,y] of fcYY.entries()){
 const p=fcTubePt(fcRunnerClamp,y).map((x,k)=>x+fcV[k]*(fcTubeR+.375*fastIn+.05));
 fcAdd('fc-runner-set-'+i,'movingrunnerset',fcTransform(fcSetScrew(),p,fcV.map(v=>-v),fcT,[0,-1,0]),'moving-runner-screws',fcV.map(v=>v*25),fcGroup);
}
// 070-006-137 bent sheet belt guard. OEM: elongated oval opening and
// a separate bent mounting flange with two through holes.
{
 const x=-668.0,z=116.0,B=[];
 const oval=runCapsule(76.5,z,130.9,z,16),inner=runCapsule(77.0,z,130.4,z,9.6).reverse();
 B.push(...fcTransform(fcPlate(oval,[inner],-1.0,1.0,[.63,.65,.66],.18),[x,0,0],[1,0,0],[0,1,0],[0,0,1]));
 const P=[[-668.0,72.7],[-665.2,72.7],[-662.4,76],[-662.4,131.4],[-665.2,134.7],[-668.0,134.7]];
 B.push(...fcTransform(fcShape(P,[[-666,76,1.88],[-666,131.4,1.88]],-1.0,1.0,[.63,.65,.66],.18),[0,0,124.0],[0,0,1],[1,0,0],[0,1,0]));
 fcAdd('fc-belt-guard','movingbeltguard',B,'moving-front-guard',[-38,0,-15],fcGroup);
}
function fcGuardSocket(){
 const L=fastIn,r=.190*fastIn/2,p=fastIn/24,root=r-.61*p,origin=0,B=[],
  headR=.3125*fastIn/2,headH=.190*fastIn,keyR=(5/32*fastIn)/Math.sqrt(3),key=a=>polyR(a,keyR,6);
 fastMaleThread(B,origin,L,root,r,p,origin,fastBlackCut);
 cylinder(B,headR-.22,headR,-headH,-headH+.22,fastBlackCut);
 cylinder(B,headR,headR,-headH+.22,-.14,fastBlack);
 cylinder(B,headR,headR-.14,-.14,0,fastBlackCut);
 radialFace(B,-headH,a=>key(a)+.10,()=>headR-.22,fastBlackCut,96,false);
 ringSurface(B,-headH,-headH+.13,(y,a)=>key(a)+.1*(1-(y+headH)/.13),fastBlackCut,1,96,true);
 ringSurface(B,-headH+.13,-headH+2.15,(_,a)=>key(a),fastBlackCut,1,96,true);
 radialFace(B,-headH+2.15,()=>0,key,fastBlack,96,false);
 annulus(B,headR-.14,r,0,fastBlackCut,true);
 return {B,r,p,root};
}
for(let i=0;i<2;i++){
 const y=i?131.4:76,x=-666,top=137.75,nutSeat=123.0,k=fcGuardSocket();
 fcAdd('fc-guard-screw-'+i,'movingguardscrew',fcTransform(k.B,[x,y,top],[0,0,-1],[1,0,0],[0,1,0]),'moving-front-guard-screws',[0,0,26],fcGroup);
 fcAdd('fc-guard-nut-'+i,'pulleynut',fcTransform(fastFlexNut(k.root,k.r,k.p,nutSeat-top),[x,y,nutSeat],[0,0,-1],[1,0,0],[0,1,0]),'moving-front-guard-nuts',[0,0,-23],fcGroup);
}
const frontCarriageCatalog=[
 {id:'frontcarriage',code:'070-006-837',name:'Front Carriage Assembly'},
 {id:'frontcasting',code:'070-006-832',name:'Front Casting Assembly, Carriage'},
 {id:'frontcarriagecasting',code:'070-006-055',name:'Carriage Casting, Front'},
 {id:'frontcarriagesleeve',code:'070-006-021',name:'Tube Assembly, Carriage Front'},
 {id:'frontpivotshaft',code:'070-006-014',name:'Trip Arm Pivot Shaft'},
 {id:'frontpivotkey',code:'907-000-100',name:'Key, High Profile'},
 {id:'clampstud',code:'070-006-116',name:'Clamp Stud'},
 {id:'fronttripleft',code:'070-006-016',name:'Trip Arm Assembly, Left'},
 {id:'fronttripright',code:'070-006-015',name:'Trip Arm Assembly, Right'},
 {id:'ballstudfront',code:'090-004-111',name:'Ball Stud #10-32 x .56'},
 {id:'flexnut1032',code:'840-040-002',name:'Nut #10-32, Flexloc'},
 {id:'movingcarriagetube',code:'070-006-004',name:'Tube, Carriage Assembly'},
 {id:'movingpinguide',code:'070-006-013',name:'Pin Guide'},
 {id:'movingrunnersupport',code:'070-006-009',name:'Belt Runner Support Assembly'},
 {id:'movingrunnerset',code:'806-249-060',name:'Set Screw, Square Head Round Point 1/4-20 x 3/8'},
 {id:'movingbeltguard',code:'070-006-137',name:'Belt Guard'},
 {id:'movingguardscrew',code:'810-239-160',name:'Screw, Hex Socket Head #10-24 x 1'},
 {id:'triparmbearing',code:'000-026-251',name:'Roller Bearing, Threaded (field replacement)'},
 {id:'triparmscrew',code:'813-540-082',name:'Screw, Truss Head #10-32 x 1/2'},
 {id:'triparmlockwasher',code:'957-100-002',name:'Lockwasher, External Tooth #10'}
];


for(const v of frontCarriageExtra)v.geo=new Float32Array(v.geo);
return {frontCarriageExtra,frontCarriageCatalog};
})();
const distributorRawCatalogue=[...externalDriveCatalog,...rearCarriageCatalog,...tripRodCatalog,...driveCamCatalog,...frontCarriageCatalog];
const distributorRawSpecs=[...externalDriveExtra,...rearCarriageExtra,...tripRodExtra,...driveCamRegistry,...frontCarriageExtra];
// Canonicalize by exact article: a repeated fastener, bearing or other
// article appears ONCE in the catalogue, but every real physical instance
// keeps its own unique key and its own assembly/removal transform.
const distributorCoreArticles=[{"id": "assembly", "code": "090-006-266"}, {"id": "plate", "code": "088-000-192"}, {"id": "pinion", "code": "070-006-686"}, {"id": "bushing", "code": "070-006-679"}, {"id": "sleeve", "code": "070-006-676"}, {"id": "friction", "code": "070-006-126"}, {"id": "washer", "code": "070-006-121"}, {"id": "driveplate", "code": "070-006-130"}, {"id": "worm", "code": "070-006-125"}, {"id": "spring", "code": "070-006-128"}, {"id": "nut", "code": "835-582-002"}, {"id": "thrust", "code": "088-005-119"}, {"id": "shaft", "code": "070-006-841"}, {"id": "shaftbody", "code": "070-006-077"}, {"id": "shaftrollpin", "code": "913-437-140"}, {"id": "shaftring", "code": "919-005-600"}, {"id": "hitch", "code": "088-000-184"}, {"id": "casting", "code": "070-007-138"}, {"id": "basecast", "code": "070-006-053"}, {"id": "castopen", "code": "070-006-076"}, {"id": "castclosed", "code": "070-006-075"}, {"id": "castthrust", "code": "070-006-074"}, {"id": "castwasher", "code": "070-006-073"}, {"id": "castspacer", "code": "070-006-064"}, {"id": "castball", "code": "000-024-679"}, {"id": "castringlarge", "code": "919-004-200"}, {"id": "castringmed", "code": "919-000-600"}, {"id": "castringsmall", "code": "919-005-300"}, {"id": "castpin", "code": "070-006-082"}, {"id": "castsleeve", "code": "000-026-081"}, {"id": "pulley", "code": "070-006-666"}, {"id": "pulleybolt", "code": "810-239-240"}, {"id": "pulleynut", "code": "840-039-002"}, {"id": "pulleywasher", "code": "948-745-082"}, {"id": "camshaft", "code": "070-006-061"}, {"id": "armshaft", "code": "070-006-049"}, {"id": "castshaftbolt", "code": "809-857-080"}, {"id": "castshaftwasher", "code": "948-761-112"}, {"id": "tube", "code": "070-006-120"}, {"id": "carriagepin", "code": "913-464-280"}, {"id": "frontsupport", "code": "070-006-838"}, {"id": "trackspring", "code": "000-026-031"}, {"id": "frontcast", "code": "070-006-688"}, {"id": "frontconcentric", "code": "070-006-117"}, {"id": "fronteccentric", "code": "070-006-118"}, {"id": "frontbearing", "code": "701-849-124"}, {"id": "frontbolt", "code": "809-849-165"}, {"id": "guidebolt", "code": "809-849-125"}, {"id": "frontcup", "code": "701-710-098"}, {"id": "postsleeve", "code": "070-006-111"}, {"id": "tightener", "code": "070-006-160"}, {"id": "tighttube", "code": "070-006-105"}, {"id": "tightspacer", "code": "070-006-108"}, {"id": "tightbolt", "code": "809-849-605"}, {"id": "tightnut", "code": "844-049-002"}, {"id": "tightroller", "code": "070-006-011"}, {"id": "tightbracket", "code": "070-006-106"}, {"id": "tightlink", "code": "070-006-109"}, {"id": "funnel10", "code": "088-001-511"}, {"id": "funnel7", "code": "088-001-512"}, {"id": "rearrunner", "code": "070-006-846"}, {"id": "funnelbolt", "code": "808-549-200"}, {"id": "funnelwasher", "code": "948-753-102"}, {"id": "funnelkeps", "code": "843-149-002"}, {"id": "tripbracket", "code": "070-006-084"}, {"id": "tripbumper", "code": "070-006-142"}, {"id": "tripspacer", "code": "088-001-548"}, {"id": "tripbolt", "code": "809-849-205"}, {"id": "runnerleft", "code": "070-006-103"}, {"id": "runnerright", "code": "070-006-104"}, {"id": "beltrunner", "code": "070-006-042"}, {"id": "runnerouter", "code": "088-001-578"}, {"id": "runnerinner", "code": "070-006-139"}, {"id": "runnerbolt", "code": "809-849-885"}, {"id": "runnerwasher", "code": "000-026-865"}];
const distributorCatalogueByCode=new Map(distributorCoreArticles.map(p=>[p.code,p.id]));
const distributorAliasById=new Map(distributorCoreArticles.map(p=>[p.id,p.id]));
const distributorCodeById=new Map(distributorCoreArticles.map(p=>[p.id,p.code]));
const distributorExtraCatalogue=[];
for(const p of distributorRawCatalogue){
 const byId=distributorCodeById.get(p.id);
 if(byId&&byId!==p.code)throw Error('Conflicting distributor id '+p.id);
 const known=distributorCatalogueByCode.get(p.code);
 if(known){distributorAliasById.set(p.id,known);continue}
 distributorCatalogueByCode.set(p.code,p.id);distributorAliasById.set(p.id,p.id);distributorCodeById.set(p.id,p.code);
 distributorExtraCatalogue.push(p);
}
const distributorExtraKeys=new Set();
const distributorExtraSpecs=distributorRawSpecs.map(s=>{
 if(distributorExtraKeys.has(s.key))throw Error('Repeated physical part '+s.key);
 distributorExtraKeys.add(s.key);
 if(!s.geo||!s.geo.length||s.geo.length%27)throw Error('Invalid triangulated part '+s.key);
 const id=distributorAliasById.get(s.id)||s.id;
 if(!distributorCodeById.has(id))throw Error('Missing catalogue id '+id+' ('+s.key+')');
 return {...s,id,groups:[...new Set((s.groups||[]).map(g=>distributorAliasById.get(g)||g))]};
});

// Keep geometry in compact typed buffers. Individual views upload only what they draw.
plate=new Float32Array(plate);
bracket=new Float32Array(bracket);
screws=new Float32Array(screws);
pinionSteel=new Float32Array(pinionSteel);
pinionBronze=new Float32Array(pinionBronze);
driveSleeve=new Float32Array(driveSleeve);
frictionDisc=new Float32Array(frictionDisc);
clutchWasher=new Float32Array(clutchWasher);
drivePlate=new Float32Array(drivePlate);
worm=new Float32Array(worm);
nut=new Float32Array(nut);
thrustWasher=new Float32Array(thrustWasher);
mainShaft=new Float32Array(mainShaft);
shaftRollPin=new Float32Array(shaftRollPin);
shaftRing=new Float32Array(shaftRing);
hitchPin=new Float32Array(hitchPin);
mainCasting=new Float32Array(mainCasting);
camShaft=new Float32Array(camShaft);
armShaft=new Float32Array(armShaft);
beltPulley=new Float32Array(beltPulley);
pulleyBolt=new Float32Array(pulleyBolt);
pulleyNut=new Float32Array(pulleyNut);
tripStopBracket=new Float32Array(tripStopBracket);
tripBumper=new Float32Array(tripBumper);
carriageTube=new Float32Array(carriageTube);
funnel10=new Float32Array(funnel10);
funnel7=new Float32Array(funnel7);
runnerGuideL=new Float32Array(runnerGuideL);
runnerGuideR=new Float32Array(runnerGuideR);
beltRunner=new Float32Array(beltRunner);
frontTensionSpring=new Float32Array(frontTensionSpring);
frontTensionFree=new Float32Array(frontTensionFree);
for(const [id,list] of Object.entries(castPieces))for(const piece of list)piece.geo=id==='basecast'?mainCasting:new Float32Array(piece.geo);
for(const list of Object.values(frontPieces))for(let i=0;i<list.length;i++)list[i]=new Float32Array(list[i]);
for(const [id,geo] of Object.entries(tightParts))tightParts[id]=new Float32Array(geo);
for(const list of [pulleyWashers,castShaftBolts,castShaftWashers,carriagePins,runnerOuterSpacers,runnerInnerSpacers,funnelBolts,funnelWashers,funnelNuts,tripArmSpacers,tripBracketBolts,tripBumperNuts,runnerBolts,runnerNuts,runnerWashers])for(let i=0;i<list.length;i++)list[i]=new Float32Array(list[i]);
// END EXTRA DISTRIBUTOR MODULES
const distributorExtraById=new Set(distributorExtraSpecs.map(p=>p.id));
const distributorExtraParents=new Set(distributorExtraSpecs.flatMap(p=>p.groups||[]));
const distributorExtraModes=new Set([...distributorExtraById,...distributorExtraParents]);
// Each group has a conservative independent removal phase. Modules
// provide ordered waypoints for items that require a two-axis exit.
const distributorExtraStageOrder=["external-drive-release", "external-drive-pins", "external-drive-clip", "external-drive-joint", "external-drive-balls", "external-drive-washers", "external-drive-spacers", "external-drive-dowel", "external-drive-body", "belt-pin", "belt-lacing", "belt-remove", "linear-spring", "tele-link", "tele-link-nut", "trip-release", "trip-withdraw", "trip-rod", "moving-carriage-slide", "moving-front-guard-nuts", "moving-front-guard-screws", "moving-front-guard", "moving-guides", "moving-runner-screws", "moving-runner", "moving-front-ball-nut", "moving-front-ball-stud", "moving-front-clamp-nuts", "moving-front-clamps", "moving-front-bumpers", "moving-front-arms", "moving-front-roller-screws", "moving-front-roller-washers", "moving-front-roller-bearings", "moving-front-keys", "moving-front-pivot", "moving-front-sleeve", "moving-front-pulley", "moving-rear-hardware", "moving-rear-link", "moving-rear-rollers", "moving-rear-rocker", "moving-rear-spring", "moving-rear-collar", "moving-rear-shaft", "moving-rear-tube", "moving-rear-pulley", "moving-tube-pins", "moving-front-cast", "moving-tubes", "moving-rear", "drive-link-nut", "drive-link", "drive-retainers", "drive-follower-nut", "drive-follower", "drive-circlips", "drive-bearings", "drive-arm", "drive-clamp", "cam-nut", "cam-washer", "cam-gear", "tele-post-nut", "tele-post", "tele-follower-nuts", "tele-followers", "tele-retainer-nut", "tele-spacer-outer", "tele-arm", "tele-spacer-inner", "extra-hardware", "extra-strip"];
const distributorExtraStageWeights={"external-drive-release": 1.2, "external-drive-pins": 0.65, "external-drive-clip": 0.65, "external-drive-joint": 0.65, "external-drive-balls": 0.65, "external-drive-washers": 0.65, "external-drive-spacers": 0.65, "external-drive-dowel": 0.65, "external-drive-body": 0.65, "belt-pin": 0.65, "belt-lacing": 0.65, "belt-remove": 1.2, "linear-spring": 0.65, "tele-link": 0.65, "trip-cable-unhook": 0.65, "trip-pivot-fasteners": 0.65, "trip-withdraw": 1.2, "trip-unit-release": 1.2, "trip-pivot-strip": 0.65, "trip-rod-fasteners": 0.65, "trip-rod-strip": 1.2, "moving-carriage-slide": 1.2, "moving-front-guard-nuts": 0.65, "moving-front-guard-screws": 0.65, "moving-front-guard": 0.65, "moving-guides": 1.2, "moving-runner-screws": 0.65, "moving-runner": 1.2, "moving-front-ball-nut": 0.65, "moving-front-ball-stud": 0.65, "moving-front-clamp-nuts": 0.65, "moving-front-clamps": 0.65, "moving-front-bumpers": 0.65, "moving-front-arms": 0.65, "moving-front-roller-screws": 0.65, "moving-front-roller-washers": 0.65, "moving-front-roller-bearings": 0.8, "moving-front-keys": 0.65, "moving-front-pivot": 0.65, "moving-front-sleeve": 0.65, "moving-front-pulley": 0.65, "moving-rear-hardware": 0.65, "moving-rear-link": 0.65, "moving-rear-rollers": 0.65, "moving-rear-rocker": 0.65, "moving-rear-spring": 0.65, "moving-rear-collar": 0.65, "moving-rear-shaft": 0.65, "moving-rear-tube": 0.65, "moving-rear-pulley": 0.65, "moving-tube-pins": 0.65, "moving-front-cast": 1.2, "moving-tubes": 1.2, "moving-rear": 1.2, "drive-link": 0.65, "drive-retainers": 0.65, "drive-follower": 0.65, "drive-circlips": 0.65, "drive-bearings": 0.65, "drive-arm": 1.2, "cam-retainers": 0.65, "cam-gear": 1.2, "tele-post": 0.65, "tele-followers": 0.65, "tele-retainers": 0.65, "tele-arm": 1.2, "extra-hardware": 0.65, "extra-strip": 0.65};
const distributorPostClutchStage=k=>/^(drive-|cam-|tele-)/.test(k)&&k!=='tele-link'&&k!=='tele-link-nut';
function distributorMoves(s){const m=s.moves||[];return m.some(p=>p.stage===(s.stage||'extra-strip'))?m:[...m,s]}
function distributorExtraMotion(s,q){
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 if(!q)return {off:[0,0,0],angle:0};
 const nodes=s.waypoints?(typeof s.waypoints[0]?.[1]==='number'?s.waypoints.map((off,i)=>[i/Math.max(1,s.waypoints.length-1),off]):s.waypoints):[[0,[0,0,0],0],[1,s.off||[0,0,0],s.turn||0]];
 const list=nodes[0][0]===0?nodes:[[0,[0,0,0],0],...nodes];
 let i=1;while(i<list.length&&q>list[i][0])i++;
 if(i===list.length){const n=list[list.length-1];return {off:n[1],angle:n[2]||0}}
 const a=list[i-1],b=list[i],t=smooth((q-a[0])/Math.max(.0001,b[0]-a[0]));
 return {off:a[1].map((x,k)=>x+(b[1][k]-x)*t),angle:(a[2]||0)+((b[2]||0)-(a[2]||0))*t};
}
const vertexShader=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat3 rot;uniform vec3 offset,partScale,partCenter,partAxis,partPivot;uniform float aspect,scale,partAngle;varying vec3 normal,color;vec3 turn(vec3 v){float cs=cos(partAngle),sn=sin(partAngle);return v*cs+cross(partAxis,v)*sn+partAxis*dot(partAxis,v)*(1.-cs);}void main(){vec3 pv=partCenter+(p-partCenter)*partScale;vec3 pp=partPivot+turn(pv-partPivot);vec3 nn=turn(n);vec3 v=rot*(pp+offset);normal=rot*nn;color=c;gl_Position=vec4(v.x*scale/aspect,v.y*scale,-v.z/1350.,1.);}`;
const fragmentShader=`precision mediump float;varying vec3 normal,color;void main(){vec3 n=normalize(normal);vec3 l=normalize(vec3(-.55,.8,.8));vec3 l2=normalize(vec3(.7,.18,.7));vec3 l3=normalize(vec3(.1,.9,-.65));float d=max(dot(n,l),0.);float f=max(dot(n,l2),0.);float r=max(dot(n,l3),0.);vec3 h=normalize(l+vec3(0.,0.,1.));vec3 h2=normalize(l2+vec3(0.,0.,1.));float spec=.33*pow(max(dot(n,h),0.),28.)+.16*pow(max(dot(n,h2),0.),12.);float fres=pow(1.-max(n.z,0.),3.);vec3 outc=color*(.43+.52*d+.19*f+.14*r)+vec3(spec+.055*fres);gl_FragColor=vec4(clamp(outc,0.,1.),1.);}`;
function rotation(yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);return [c,b*s,-a*s,0,a,b,s,-b*c,a*c]}

// Column-major rotations: all three camera axes are free, not coupled
// to the model's vertical shaft.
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

const upperIds=['funnel10','funnel7','rearrunner','funnelbolt','funnelwasher','funnelkeps','tripbracket','tripbumper','tripspacer','tripbolt','runnerleft','runnerright','beltrunner','runnerouter','runnerinner','runnerbolt','runnerwasher'];
const runnerIds=['runnerleft','runnerright','beltrunner','runnerouter','runnerinner','runnerbolt','runnerwasher','runnernut'];
const supportHardwareIds=['pulleybolt','pulleynut','pulleywasher','camshaft','armshaft','castshaftbolt','castshaftwasher'];
const modelOptions=[
 {id:'assembly',label:'Clutch'},
 {id:'plate',label:'088-000-192'},
 {id:'pinion',label:'070-006-686'},
 {id:'bushing',label:'070-006-679'},
 {id:'sleeve',label:'070-006-676'},
 {id:'friction',label:'070-006-126'},
 {id:'washer',label:'070-006-121'},
 {id:'driveplate',label:'070-006-130'},
 {id:'worm',label:'070-006-125'},
 {id:'spring',label:'070-006-128'},
 {id:'nut',label:'835-582-002'},
 {id:'thrust',label:'088-005-119'},
 {id:'shaft',label:'070-006-841'}, {id:'shaftbody',label:'070-006-077'}, {id:'shaftrollpin',label:'913-437-140'}, {id:'shaftring',label:'919-005-600'},
 {id:'hitch',label:'088-000-184'},
 {id:'casting',label:'070-007-138'},
 {id:'basecast',label:'070-006-053'},{id:'castopen',label:'070-006-076'},{id:'castclosed',label:'070-006-075'},{id:'castthrust',label:'070-006-074'},{id:'castwasher',label:'070-006-073'},{id:'castspacer',label:'070-006-064'},{id:'castball',label:'000-024-679'},{id:'castringlarge',label:'919-004-200'},{id:'castringmed',label:'919-000-600'},{id:'castringsmall',label:'919-005-300'},{id:'castpin',label:'070-006-082'},{id:'castsleeve',label:'000-026-081'},
 {id:'pulley',label:'070-006-666'}, {id:'pulleybolt',label:'810-239-240'}, {id:'pulleynut',label:'840-039-002'}, {id:'pulleywasher',label:'948-745-082'}, {id:'camshaft',label:'070-006-061'}, {id:'armshaft',label:'070-006-049'}, {id:'castshaftbolt',label:'809-857-080'}, {id:'castshaftwasher',label:'948-761-112'},
 {id:'tube',label:'070-006-120'}, {id:'carriagepin',label:'913-464-280'},
 {id:'frontsupport',label:'070-006-838'}, {id:'trackspring',label:'000-026-031'},
 {id:'frontcast',label:'070-006-688'},{id:'frontconcentric',label:'070-006-117'},{id:'fronteccentric',label:'070-006-118'},
 {id:'frontbearing',label:'701-849-124'},{id:'frontbolt',label:'809-849-165'},{id:'guidebolt',label:'809-849-125'},{id:'frontcup',label:'701-710-098'},{id:'postsleeve',label:'070-006-111'},
 {id:'tightener',label:'070-006-160'}, {id:'tighttube',label:'070-006-105'}, {id:'tightspacer',label:'070-006-108'}, {id:'tightbolt',label:'809-849-605'}, {id:'tightnut',label:'844-049-002'}, {id:'tightroller',label:'070-006-011'}, {id:'tightbracket',label:'070-006-106'}, {id:'tightlink',label:'070-006-109'},
 {id:'funnel10',label:'088-001-511'},
 {id:'funnel7',label:'088-001-512'},
 {id:'rearrunner',label:'070-006-846'},
 {id:'funnelbolt',label:'808-549-200'},
 {id:'funnelwasher',label:'948-753-102'},
 {id:'funnelkeps',label:'843-149-002'},
 {id:'tripbracket',label:'070-006-084'},
 {id:'tripbumper',label:'070-006-142'},
 {id:'tripspacer',label:'088-001-548'},
 {id:'tripbolt',label:'809-849-205'},
 {id:'runnerleft',label:'070-006-103'},
 {id:'runnerright',label:'070-006-104'},
 {id:'beltrunner',label:'070-006-042'},
 {id:'runnerouter',label:'088-001-578'},
 {id:'runnerinner',label:'070-006-139'},
 {id:'runnerbolt',label:'809-849-885'},
 {id:'runnerwasher',label:'000-026-865'}
];
const distributorCoreIds=new Set(modelOptions.map(p=>p.id));
for(const p of distributorExtraCatalogue)if(!distributorCoreIds.has(p.id)&&!modelOptions.some(q=>q.id===p.id))modelOptions.push({id:p.id,label:p.code});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const icon=(body)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
const faceIcon=(face)=>{
 const planes={top:'M12 3 21 8l-9 5-9-5Z',bottom:'M3 8l9 5 9-5v8l-9 5-9-5Z',left:'M3 8l9 5v8l-9-5Z',right:'M12 13l9-5v8l-9 5Z',front:'M3 8l9 5v8l-9-5Z',back:'M12 13l9-5v8l-9 5Z'};
 const base='<path d="m12 3 9 5v8l-9 5-9-5V8Zm0 10 9-5M12 13 3 8m9 5v8"/>';
 if(face==='iso')return icon(base);
 if(face==='top')return icon('<path d="'+planes.top+'" fill="currentColor" fill-opacity=".24"/>'+base);
 if(face==='bottom')return icon('<path d="m3 16 9 5 9-5-9-5Z" fill="currentColor" fill-opacity=".24"/>'+base);
 if(face==='front'||face==='back')return icon('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8v8H8Z" fill="currentColor" fill-opacity="'+(face==='front'?'.25':'.10')+'"/><path d="'+(face==='front'?'M12 9v6m-3-3h6':'M9 9l6 6m0-6-6 6')+'"/>');
 return icon('<path d="'+planes[face]+'" fill="currentColor" fill-opacity=".24"/>'+base);
};
function mount(root,options={}){
 const create=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
 const selectedSet=new Set((Array.isArray(options.selectedParts)?options.selectedParts:[]).filter(id=>id!=='assembly'&&modelOptions.some(x=>x.id===id)));
 const validMode=m=>m==='selection'&&selectedSet.size?'selection':modelOptions.some(x=>x.id===m)?m:'assembly';
 let mode=validMode(options.selection),spread=0,zoom=1,activeView='iso',disposed=false,panMode=false;
 const tightPerspective=()=>mode==='tightener'||tightIds.includes(mode)||mode==='selection'&&[...selectedSet].every(id=>id==='tightener'||tightIds.includes(id));
 const castingPerspective=()=>{const link=mode==='tightlink',d=unit(mode==='frontcarriagecasting'?[-.75,-.65,1.05]:mode==='frontpivotshaft'?[.95,-.32,.45]:mode==='frontpivotkey'?[.65,-.45,.9]:mode==='clampstud'?[-.95,-.45,.45]:mode==='flexnut1032'?[.55,.95,.6]:mode==='ballstudfront'?[.60,-.22,.65]:mode==='fronttripleft'?[.15,-.97,.38]:mode==='fronttripright'?[-.15,.97,.38]:mode==='triparmbearing'?[.55,.92,.64]:mode==='rockerspringcollar'?[.45,.96,.65]:mode==='rockerweld'?[.65,.92,.22]:mode==='shaftrollpin'?[.7,.45,.9]:mode==='shaftring'?[.4,-.85,.5]:mode==='carriagepin'?[.45,-.55,.9]:link?[.17,.985,.85]:mode==='tightbracket'?[-.882,.472,1.35]:mode==='frontsupport'?[-.83,.56,.8]:mode==='funnel7'?[-.60,.56,1.0]:['rearrunner','runnerleft','runnerright','beltrunner','funnel10'].includes(mode)?[-.60,-.56,1.0]:mode==='tripbracket'?[-.38,-.86,.75]:mode==='castclosed'?[-.68,-.48,-1.10]:mode==='castopen'?[-.68,-.48,1.10]:['castthrust','castwasher','castringlarge','castringsmall'].includes(mode)?[-.70,-.68,1.0]:[-.70,-.68,tightPerspective()?.50:.23]);let r=unit(cross(mode==='rockerspringcollar'?[1,0,0]:[0,0,1],d)),u=unit(cross(d,r));if(mode==='rockerweld'||mode==='fronttripleft'){r=r.map(x=>-x);u=u.map(x=>-x)}if(link){const old=r;r=u.map(x=>-x);u=old}if(mode==='tightbracket'){const a=12*PI/180,R=r.map(x=>-x),U=u.map(x=>-x);r=R.map((x,i)=>x*Math.cos(a)+U[i]*Math.sin(a));u=U.map((x,i)=>x*Math.cos(a)-R[i]*Math.sin(a))}if(mode==='tightbracket'){
 const turn=q=>[q[0]*trackingC+q[2]*trackingS,q[1],-q[0]*trackingS+q[2]*trackingC];
 const R=turn(r),U=turn(u),D=turn(d);return [R[0],U[0],D[0],R[1],U[1],D[1],R[2],U[2],D[2]]
 }return [r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]]};
 const usesCasting=()=>distributorExtraModes.has(mode)&&!distributorCoreIds.has(mode)||upperIds.includes(mode)||supportHardwareIds.includes(mode)||mode==='shaftrollpin'||mode==='shaftring'||mode==='casting'||castPieceIds.includes(mode)||mode==='tube'||mode==='carriagepin'||mode==='frontsupport'||frontPieceIds.includes(mode)||mode==='trackspring'||mode==='tightener'||tightIds.includes(mode)||mode==='selection'&&([...distributorExtraModes].some(id=>selectedSet.has(id))||upperIds.some(id=>selectedSet.has(id))||supportHardwareIds.some(id=>selectedSet.has(id))||selectedSet.has('casting')||castPieceIds.some(id=>selectedSet.has(id))||selectedSet.has('tube')||selectedSet.has('carriagepin')||selectedSet.has('frontsupport')||frontPieceIds.some(id=>selectedSet.has(id))||selectedSet.has('trackspring')||selectedSet.has('tightener')||tightIds.some(id=>selectedSet.has(id)));
 let orientation=usesCasting()?castingPerspective():matMul(axisRot([0,0,1],(mode==='assembly'||mode==='selection'||mode==='shaft'||mode==='shaftbody')?PI/2:0),rotation(-.35,.83));
 let focus=null,renderFocus=[0,0,0],cameraBaseScale=.016;
 const shell=create('div','smb3d-shell'),select=create('select','smb3d-select');
 select.setAttribute('aria-label','Выбрать 3D-модель');
 for(const item of modelOptions){const o=create('option','',item.label);o.value=item.id;select.append(o)}
 select.value=mode;if(!options.hideSelector){if(options.headerHost)options.headerHost.replaceChildren(select);else shell.append(select)}
 const area=create('div','smb3d-area'),viewport=create('div','smb3d-viewport'),cv=create('canvas','smb3d-canvas');cv.setAttribute('aria-label','Интерактивная визуальная 3D-модель; размеры ориентировочные. Вращение одним пальцем. Два пальца: перемещение, масштаб и поворот. ПК: правая кнопка — перемещение, колесо — масштаб.');cv.setAttribute('tabindex','0');
 const hint=create('div','smb3d-hint','');hint.hidden=true;
 viewport.append(cv,hint);
 const rail=create('div','smb3d-rail'),sliderBox=create('div','smb3d-slider-box');
 const sliderGlyph=create('div','smb3d-slider-glyph');sliderGlyph.innerHTML=icon('<path d="m5 7 7-4 7 4-7 4Zm0 5 7 4 7-4M5 17l7 4 7-4"/>');sliderGlyph.title='Разборка';
 const percent=create('output','smb3d-percent','0%'),sliderTrack=create('div','smb3d-slider-track'),slider=create('input','smb3d-slider');slider.type='range';slider.min='0';slider.max='100';slider.step='.2';slider.value='0';slider.setAttribute('aria-label','Разобрать сборку');slider.setAttribute('aria-orientation','vertical');slider.title='Разобрать сборку / собрать';sliderTrack.append(slider);sliderBox.append(sliderGlyph,percent,sliderTrack);
 const buttons=create('div','smb3d-buttons');const presets={iso:[-.35,.83],top:[0,PI/2],bottom:[PI,-PI/2],front:[0,0],back:[PI,0],left:[-PI/2,0],right:[PI/2,0]};const labels={iso:'Общий вид',top:'Вид сверху',bottom:'Вид снизу',front:'Вид спереди',back:'Вид сзади',left:'Вид слева',right:'Вид справа'};
 const viewButtons={};
 function button(label,svg,fn){
  const b=create('button','smb-header-action eq-tone-zoom smb3d-button');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=svg;b.addEventListener('click',fn);buttons.append(b);return b;
 }
 const horizontal=()=>mode==='assembly'||mode==='selection'||mode==='shaft'||mode==='shaftbody'||mode==='casting';
 function preset(k){if(usesCasting()){
  if(k==='iso')return castingPerspective();
  const eye={front:[0,-1,0],back:[0,1,0],left:[-1,0,0],right:[1,0,0],top:[0,0,1],bottom:[0,0,-1]}[k];
  const r=unit(cross(k==='top'||k==='bottom'?[0,1,0]:[0,0,1],eye)),u=unit(cross(eye,r));return [r[0],u[0],eye[0],r[1],u[1],eye[1],r[2],u[2],eye[2]]
 }const [y,p]=presets[k];return matMul(axisRot([0,0,1],horizontal()?PI/2:0),rotation(y,p))}
 function refreshButtons(){for(const [k,b] of Object.entries(viewButtons))b.setAttribute('aria-pressed',String(activeView===k))}
 function chooseView(k){orientation=preset(k);activeView=k;refreshButtons();render()}
 function changedView(){activeView='';refreshButtons()}
 function rect(){const q=cv.getBoundingClientRect?.();return q&&q.width>0&&q.height>0?q:{left:0,top:0,width:Math.max(1,cv.clientWidth),height:Math.max(1,cv.clientHeight)}}
 function exactFocus(){if(!focus)focus=[...renderFocus];return focus}
 function addViewDelta(v){
  const p=exactFocus(),d=viewToWorld(orientation,v);
  focus=p.map((x,i)=>x+d[i]);
 }
 function panBy(dx,dy){
  const r=rect(),scale=Math.max(1e-7,cameraBaseScale*zoom);
  addViewDelta([-2*dx/(r.height*scale),2*dy/(r.height*scale),0]);
 }
 function zoomTo(next,x,y){
  const r=rect(),old=zoom;next=clamp(next,.4,12);if(next===old)return;
  x=Number.isFinite(x)?x:r.left+r.width/2;y=Number.isFinite(y)?y:r.top+r.height/2;
  const nx=2*(x-r.left-r.width/2)/r.height,ny=-2*(y-r.top-r.height/2)/r.height;
  const delta=(1/old-1/next)/Math.max(1e-7,cameraBaseScale);
  addViewDelta([nx*delta,ny*delta,0]);zoom=next;
 }
 function rollBy(a){orientation=ortho(matMul(axisRot([0,0,1],a),orientation));changedView()}
 function setPanMode(v){
  panMode=v;panButton.setAttribute('aria-pressed',String(v));panButton.title=v?'Режим перемещения: включён':'Перемещение модели';cv.style.cursor=v?'move':'grab';
 }
 viewButtons.iso=button(labels.iso,faceIcon('iso'),()=>chooseView('iso'));
 const panButton=button('Перемещение модели',icon('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),()=>setPanMode(!panMode));panButton.setAttribute('aria-pressed','false');
 button('Повернуть на 90°',icon('<path d="M5 8a8 8 0 1 1-1 9M5 3v5h5"/><path d="m12 7 5 5-5 5-5-5Z"/>'),()=>{rollBy(PI/2);render()});
 button('Увеличить',icon('<path d="M12 5v14M5 12h14"/>'),()=>{zoomTo(zoom*1.25);render()});
 button('Уменьшить',icon('<path d="M5 12h14"/>'),()=>{zoomTo(zoom/1.25);render()});
 button('Сбросить вид',icon('<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3"/>'),()=>{orientation=preset('iso');zoom=1;focus=null;activeView='iso';setPanMode(false);refreshButtons();render()});
 for(const k of ['top','bottom','front','back','left','right'])viewButtons[k]=button(labels[k],faceIcon(k),()=>chooseView(k));
 rail.append(buttons,sliderBox);area.append(viewport,rail);shell.append(area);
 root.replaceChildren(shell);
 function updateMode(){slider.disabled=mode!=='assembly'&&mode!=='selection'&&mode!=='pinion'&&mode!=='tightener'&&mode!=='frontsupport'&&mode!=='casting'&&mode!=='shaft'&&mode!=='rearrunner'&&!distributorExtraParents.has(mode);sliderBox.classList.toggle('is-disabled',slider.disabled);percent.textContent=slider.disabled?'—':Math.round(spread*100)+'%';slider.setAttribute('aria-valuetext',Math.round(spread*100)+'%')}
 select.addEventListener('change',()=>{mode=validMode(select.value);spread=0;slider.value='0';zoom=1;focus=null;orientation=preset('iso');activeView='iso';setPanMode(false);refreshButtons();updateMode();options.onSelection?.(mode);render()});
 slider.addEventListener('input',()=>{spread=clamp(Number(slider.value)/100,0,1);percent.textContent=Math.round(spread*100)+'%';slider.setAttribute('aria-valuetext',percent.textContent);render()});
 updateMode();refreshButtons();
 const gl=cv.getContext('webgl',{antialias:true,alpha:false});
 if(!gl){hint.hidden=false;hint.textContent='WebGL недоступен в этом браузере.';return {destroy(){select.remove();root.replaceChildren()},selection:()=>mode}}
 function shader(kind,source){const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const vs=shader(gl.VERTEX_SHADER,vertexShader),fs=shader(gl.FRAGMENT_SHADER,fragmentShader),program=gl.createProgram();
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const p=gl.getAttribLocation(program,'p'),n=gl.getAttribLocation(program,'n'),c=gl.getAttribLocation(program,'c'),loc=k=>gl.getUniformLocation(program,k);
 function meshBounds(data){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<data.length;i+=9)for(let k=0;k<3;k++){const v=data[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}
  return data.length?{lo,hi}:{lo:[0,0,0],hi:[0,0,0]};
 }
 const mesh=data=>({b:gl.createBuffer(),count:data.length/9,bounds:meshBounds(data),source:data,loaded:false});
 const pm=[mesh(plate),mesh(bracket),mesh(screws)],gm=[mesh(pinionSteel),mesh(pinionBronze),mesh(driveSleeve),mesh(frictionDisc),mesh(clutchWasher),mesh(drivePlate),mesh(worm)],uniforms={rot:loc('rot'),aspect:loc('aspect'),scale:loc('scale'),offset:loc('offset'),partAngle:loc('partAngle'),partScale:loc('partScale'),partCenter:loc('partCenter'),partAxis:loc('partAxis'),partPivot:loc('partPivot')};
 const springBuffer=mesh([]),nutBuffer=mesh(nut),thrustBuffer=mesh(thrustWasher),shaftBuffer=mesh(mainShaft),shaftPinBuffer=mesh(shaftRollPin),shaftRingBuffer=mesh(shaftRing),hitchBuffer=mesh(hitchPin),castingBuffer=mesh(mainCasting),pulleyBuffer=mesh(beltPulley),tubeBuffer=mesh(carriageTube),carriagePinBuffers=carriagePins.map(mesh),frontTensionBuffer=mesh(frontTensionSpring),tightBuffers=Object.fromEntries(Object.entries(tightParts).map(([id,data])=>[id,mesh(data)]));const frontPieceBuffers=Object.fromEntries(Object.entries(frontPieces).map(([id,list])=>[id,list.map(mesh)]));const hardwareBuffers={pulleybolt:[mesh(pulleyBolt)],pulleynut:[mesh(pulleyNut)],pulleywasher:pulleyWashers.map(mesh),camshaft:[mesh(camShaft)],armshaft:[mesh(armShaft)],castshaftbolt:castShaftBolts.map(mesh),castshaftwasher:castShaftWashers.map(mesh)};const distributorExtraBuffers=distributorExtraSpecs.map(s=>({...s,m:null}));const upperBuffers={
  funnel10:[mesh(funnel10)],funnel7:[mesh(funnel7)],runnerleft:[mesh(runnerGuideL)],runnerright:[mesh(runnerGuideR)],beltrunner:[mesh(beltRunner)],
  runnerouter:runnerOuterSpacers.map(mesh),runnerinner:runnerInnerSpacers.map(mesh),
  funnelbolt:funnelBolts.map(mesh),funnelwasher:funnelWashers.map(mesh),funnelkeps:funnelNuts.map(mesh),
  tripbracket:[mesh(tripStopBracket)],tripbumper:[mesh(tripBumper)],tripspacer:tripArmSpacers.map(mesh),tripbolt:tripBracketBolts.map(mesh),tripnut:tripBumperNuts.map(mesh),
  runnerbolt:runnerBolts.map(mesh),runnerwasher:runnerWashers.map(mesh),runnernut:runnerNuts.map(mesh)
 };const castPieceBuffers=Object.fromEntries(Object.entries(castPieces).map(([id,list])=>[id,list.map(p=>({...p,m:id==='basecast'?castingBuffer:mesh(p.geo)}))]));let springCache='',springInfo,trackingCache=-1;
 function updateTrackingSpring(q,lift=0,hook=q,unthread=0,shift=0){
  q=springCl(q);hook=springCl(hook);const key=[q,lift,hook,unthread,shift].map(v=>v.toFixed(3)).join(':');if(key===trackingCache)return;trackingCache=key;
  const values=new Float32Array(q===0&&lift===0&&hook===0&&unthread===0&&shift===0?frontTensionSpring:q===1&&lift===0&&hook===1&&unthread===0&&shift===0?frontTensionFree:trackingSpringGeometry(q,lift,hook,unthread,shift));
  gl.bindBuffer(gl.ARRAY_BUFFER,frontTensionBuffer.b);gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW||gl.STATIC_DRAW);frontTensionBuffer.loaded=true;frontTensionBuffer.count=values.length/9;frontTensionBuffer.bounds=meshBounds(values);
 }
 function updateSpring(relaxed,lift,detach){
  const key=relaxed.toFixed(3)+':'+lift.toFixed(3)+':'+detach.toFixed(3);if(key===springCache)return;
  springInfo=springGeometry(relaxed,lift,detach);springCache=key;
  gl.bindBuffer(gl.ARRAY_BUFFER,springBuffer.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(springInfo.vertices),gl.DYNAMIC_DRAW||gl.STATIC_DRAW);springBuffer.loaded=true;springBuffer.count=springInfo.vertices.length/9;springBuffer.bounds=meshBounds(springInfo.vertices);
 }
 function groupMotion(v){
  const stages=[];if(selectedSet.has('hitch'))stages.push([0,.07]);
  if(selectedSet.has('spring'))stages.push([.07,.07+.93*.18]);
  if(selectedSet.has('nut'))stages.push([.07+.93*.18,.07+.93*.32]);
  stages.push([.07+.93*.32,1]);
  let distance=v*stages.reduce((sum,[a,b])=>sum+b-a,0);
  for(const [a,b] of stages){const len=b-a;if(distance<=len+1e-9)return fullClutchMotion(Math.min(b,a+distance));distance-=len}
  return fullClutchMotion(1);
 }
 // Build only phases which have visible components. Each phase starts after
 // its prerequisite has reached full clearance. Scrubbing backwards reverses
 // the exact same trajectory (no stateful physics or random offsets).
 function sequence(q, phases){
  const active=phases.filter(p=>p[1]>0),total=active.reduce((a,p)=>a+p[1],0);
  let cursor=0;const result={};
  for(const [name,duration] of active){
   const t=springCl((q*total-cursor)/duration);result[name]=t*t*(3-2*t);cursor+=duration;
  }
  return name=>result[name]||0;
 }
 const step=(q,a,b)=>{const t=springCl((q-a)/(b-a));return t*t*(3-2*t)};
 function castingRemoval(id,listIndex,part,q){
  const {dir,travel,stage}=part;
  // The closed upper needle bearing leaves only AFTER the drive pulley
  // has been withdrawn. The lower bearing waits for the whole thrust stack.
  let t=0,dx=0,dy=0,dz=0;
  if(id==='basecast')return [0,0,0];
  if(id==='castringlarge')t=step(q,.025,.16);
  else if(id==='castwasher')t=listIndex===1?step(q,.16,.30):step(q,.39,.53);
  else if(id==='castthrust')t=step(q,.30,.39);
  else if(id==='castopen'){t=step(q,.53,.68);return [0,0,-30*t]}
  else if(id==='castclosed'){t=step(q,.53,.71);return [0,0,55*t]}
  else if(id==='castringmed'){
   // Inside fork clips move into the now empty pulley bay; external
   // clips on all three shafts travel further out than their bearings.
   t=step(q,.04,.20);
   if(listIndex===1||listIndex===2)return [82*step(q,.20,.37),dir[1]*travel*t,0];
  }else if(id==='castball')t=step(q,.20,.48);
  else if(id==='castspacer')t=step(q,.48,.73);
  else if(id==='castringsmall'){
   if(listIndex===0){
    // Lift just past the end of the post, then out through the side.
    return [0,48*step(q,.10,.25),2.0*step(q,.035,.10)];
   }
   // The lower clip goes away from the bottom of the post and outboard.
   return [0,45*step(q,.10,.25),-4*step(q,.035,.10)];
  }else if(id==='castpin'){
   // Remove the shaft vertically BELOW the tab, not through the fork;
   // its pin must be entirely clear before the sleeve can move sideways.
   return [0,65*step(q,.46,.58),-26*step(q,.25,.46)];
  }else if(id==='castsleeve'){
   return [0,75*step(q,.58,.83),.45*step(q,.53,.58)];
  }else t=step(q,stage[0],stage[1]);
  return [dir[0]*travel*t,dir[1]*travel*t,dir[2]*travel*t];
 }
 function castingRingPose(id,j,m,q){
  let k=1,center=[0,0,0],axis='z';
  if(id==='castringmed'){
   k=1-.063*step(q,0,.04)*(1-step(q,.13,.20));axis='y';
   center=j<4?[0,0,0]:j<6?[-castCam[0],0,castCam[1]]:[-castArm[0],0,castArm[1]];
  }else if(id==='castringsmall'){
   k=1+.16*step(q,0,.035)*(1-step(q,.10,.22));center=[-springPostX,springPostY,0];
  }else if(id==='castringlarge'){
   k=1-(1-(castLargeSeat.throat-.10)/castLargeSeat.ringOuter)*step(q,0,.025)*(1-step(q,.085,.16));center=[2,pivotY,0];
  }
  return {scale:axis==='y'?[k,1,k]:[k,k,1],center};
 }
 let frame=0;
 function render(){
  if(disposed||!root.isConnected||frame)return;
  frame=requestAnimationFrame(()=>{frame=0;if(disposed||!root.isConnected)return;const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(cv.clientWidth*dpr)),h=Math.max(1,Math.round(cv.clientHeight*dpr));if(w<2||h<2)return;
   if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
   // Matte background; draw the parts in a single shared coordinate system.
   gl.viewport(0,0,w,h);gl.clearColor(.953,.959,.966,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.uniformMatrix3fv(uniforms.rot,false,new Float32Array(orientation));
   const isGroup=mode==='selection',isAssembly=mode==='assembly'||isGroup,show=id=>!isGroup||selectedSet.has(id),pinionOnly=mode==='pinion',bushingOnly=mode==='bushing',sleeveOnly=mode==='sleeve',frictionOnly=mode==='friction',washerOnly=mode==='washer',drivePlateOnly=mode==='driveplate',wormOnly=mode==='worm',plateOnly=mode==='plate',springOnly=mode==='spring',nutOnly=mode==='nut',thrustOnly=mode==='thrust',shaftOnly=mode==='shaft',hitchOnly=mode==='hitch',castingOnly=mode==='casting',hasCasting=isGroup&&show('casting'),castPieceOnly=castPieceIds.includes(mode),hasBaseCast=isGroup&&show('basecast'),pulleyOnly=mode==='pulley',hasPulley=isGroup&&show('pulley'),tubeOnly=mode==='tube',hasTube=isGroup&&show('tube'),frontOnly=mode==='frontsupport',hasFront=isGroup&&show('frontsupport'),frontPieceOnly=frontPieceIds.includes(mode),hasFrontCast=isGroup&&show('frontcast'),trackingOnly=mode==='trackspring',hasTracking=isGroup&&show('trackspring'),tightOnly=mode==='tightener',tightPartOnly=tightIds.includes(mode),hasTight=isGroup&&show('tightener'),hasTightParts=isGroup&&tightIds.some(id=>show(id));
   const castAll=castingOnly||hasCasting,frontAll=frontOnly||hasFront,
    upperOnly=upperIds.includes(mode),runnerOnly=mode==='rearrunner',runnerAll=runnerOnly||isGroup&&show('rearrunner'),
    upperSelected=isGroup&&upperIds.some(id=>show(id)),runnerSelected=runnerAll||isGroup&&runnerIds.some(id=>id!=='runnernut'&&show(id)),
    funnelSelected=isGroup&&['funnel10','funnel7','funnelbolt','funnelwasher','funnelkeps','tripbracket','tripbumper','tripspacer','tripbolt'].some(id=>show(id)),

    castSelected=castAll||hasBaseCast||isGroup&&castPieceIds.some(id=>show(id)),
    frontSelected=frontAll||hasFrontCast||isGroup&&frontPieceIds.some(id=>show(id)),
    fullTight=frontAll||tightOnly||hasTight,anyTight=fullTight||hasTightParts,
    clutchSelected=isGroup&&['plate','pinion','bushing','sleeve','friction','washer','driveplate','worm','spring','nut','thrust','hitch'].some(id=>show(id)),
    shaftAll=shaftOnly||isGroup&&show('shaft')||mode==='assembly',shaftPartOnly=shaftPieceIds.includes(mode),shaftSelected=isGroup&&(show('shaft')||show('shaftbody')),shaftFittings=isGroup&&(show('shaft')||show('shaftrollpin')||show('shaftring')),carriagePinOnly=mode==='carriagepin',carriagePinsSelected=isGroup&&show('carriagepin'),hardwareOnly=supportHardwareIds.includes(mode),pulleyHardware=isGroup&&['pulleybolt','pulleynut','pulleywasher'].some(id=>show(id)),castHardware=isGroup&&['castshaftbolt','castshaftwasher'].some(id=>show(id)),castShafts=isGroup&&(show('camshaft')||show('armshaft')),structural=isGroup&&(castSelected||hasPulley||hasTube||frontSelected||anyTight||hasTracking||carriagePinsSelected||pulleyHardware||castHardware||castShafts||upperSelected),
    guideRelease=isGroup&&runnerSelected&&(frontAll||hasFrontCast||show('guidebolt')||show('tightnut')),
    extraMode=distributorExtraModes.has(mode),extraParent=distributorExtraParents.has(mode),
    extraGroupSelected=isGroup&&[...distributorExtraModes].some(id=>show(id)),
    // The two motor shafts are alternatives, not two overlapping shafts.
    // A full distributor uses the odd/short shaft by default. A long-only
    // selection or long assembly card uses the even/long shaft.
    fullDistributor=isGroup&&(show('basecast')||show('casting')||show('tube')),
    longExplicit=mode==='driveshaftlong'||mode==='driveshaftbodylong'||isGroup&&(show('driveshaftlong')||show('driveshaftbodylong')),
    shortExplicit=mode==='driveshaftshort'||mode==='driveshaftbodyshort'||isGroup&&(show('driveshaftshort')||show('driveshaftbodyshort')),
    variantBoth=!fullDistributor&&isGroup&&longExplicit&&shortExplicit,
    selectedVariant=fullDistributor&&shortExplicit?'short':longExplicit?'long':'short',
    extraSeenIds=new Set(),
    extraVisible=distributorExtraBuffers.filter(s=>{
     if(s.variant&&!variantBoth&&s.variant!==selectedVariant)return false;
     const inGroup=isGroup&&(show(s.id)||(s.groups||[]).some(g=>show(g))),
      inParent=extraParent&&(s.id===mode||(s.groups||[]).includes(mode)),
      // Existing standalone SKU views keep their established original
      // representative geometry; only new standalone articles use extras.
      inSingle=!isGroup&&!extraParent&&!distributorCoreIds.has(s.id)&&mode===s.id&&s.standalone!==false;
     if(inGroup||inParent)return true;
     if(!inSingle||extraSeenIds.has(s.id))return false;
     extraSeenIds.add(s.id);return true;
    }),
    externalDriveActive=isGroup&&extraVisible.some(e=>e.variant),externalHitch=externalDriveActive&&selectedVariant==='short'&&show('hitch'),
    extraStageNames=[...new Set(extraVisible.flatMap(s=>distributorMoves(s).filter(m=>!m.onlyGroup||isGroup).map(m=>m.stage||'extra-strip')))],
    extraOrderedStages=[...distributorExtraStageOrder.filter(k=>extraStageNames.includes(k)),...extraStageNames.filter(k=>!distributorExtraStageOrder.includes(k))],
    extraPhases=extraOrderedStages.map(k=>[k,(extraParent||isGroup)?(distributorExtraStageWeights[k]||.8):0]),
    extraPrePhases=extraPhases.filter(([k])=>!distributorPostClutchStage(k)),extraPostPhases=extraPhases.filter(([k])=>distributorPostClutchStage(k)),
    staged=structural||shaftFittings||extraGroupSelected||extraParent,phases=sequence(spread,[['external-hitch',externalHitch?.65:0],...extraPrePhases,['upper-fasteners',funnelSelected?1.55:0],['guide-release',guideRelease?1.05:0],['upper-lift',upperSelected?1.6:0],['runner-strip',isGroup&&runnerSelected?1.7:0],['clutch',clutchSelected?2.5:0],...extraPostPhases,['pulley-fasteners',pulleyHardware?1.65:0],['shaft-fittings',shaftFittings?1.05:0],['shaft',shaftSelected&&structural?1.1:0],['wheel',hasPulley?1:0],['tube-pins',carriagePinsSelected?.85:0],
     ['front-release',frontSelected||anyTight||hasTracking?1.55:0],['front-slide',hasTube&&frontSelected?.85:0],
     ['tube',hasTube?.7:0],['cast-fasteners',castHardware?1:0],['cast-shafts',castShafts?1.1:0],['cast',castSelected?2.2:0],['front-strip',frontSelected||anyTight?2.5:0]]);
   const clutchQ=staged?phases('clutch'):spread,
    springPose=isGroup?groupMotion(clutchQ):fullClutchMotion(isAssembly?spread:1),coreSpread=isAssembly?springPose.core:spread;
   const qCast=castingOnly?spread:structural?phases('cast'):spread,
    qFront=frontOnly||tightOnly?spread:structural?phases('front-strip'):spread,
    qRelease=frontOnly?step(spread,0,.20):structural?phases('front-release'):spread;
   if(isAssembly||springOnly)updateSpring(isAssembly?springPose.relaxed:1,isAssembly?springPose.lift:0,isAssembly?springPose.detach:1);
   // After the spring is released, separate the other components simultaneously along their common axis.
   // At full coreSpread their free visual gaps are approximately the same.
   const discGap=isAssembly?36*coreSpread:0;
   const linerGap=(isAssembly||pinionOnly)?54*coreSpread:0;
   const sleeveGap=isAssembly?56*coreSpread:0;
   const washerGap=isAssembly?27*coreSpread:0,frictionGap=isAssembly?54*coreSpread:0,wormGap=isAssembly?81*coreSpread:0,washer2Gap=isAssembly?135*coreSpread:0;
   const thread=clutchThreadPose(isAssembly?coreSpread:0);
   const pull=isAssembly&&(!isGroup||shaftSelected||structural)?-(structural?390:234)*coreSpread:0;
   const discOffset=pull-discGap/2,steelOffset=pull+discGap/2,bronzeOffset=steelOffset+linerGap,sleeveOffset=bronzeOffset+sleeveGap,frictionOffset=discOffset-frictionGap,washerOffset=discOffset-washerGap,wormOffset=discOffset-wormGap,drivePlateOffset=isAssembly?wormOffset+thread.relative:0,washer2Offset=discOffset-washer2Gap+washer2Seat;
   const springOffset=isAssembly?pull+springPose.offset:0;
   const thrustOffset=isAssembly?pull+155*coreSpread:0;
   const nutOffset=isAssembly?pull-nutTravel*springPose.nutQ-162*coreSpread:0;
   const nutAngle=isAssembly?nutInitialAngle+TAU*nutTravel/nutPitch*springPose.nutQ:0;
   const springBottom=isAssembly?springInfo.clipY-springKeyT+springOffset:0;
   const hitchOffset=isAssembly?Math.min(springPose.hitchYoffset,(springBottom-19-hitchY)*springCl(springPose.local/.035)):0;
   const hitchBottom=isAssembly?hitchY+hitchOffset-hitchR:0;
   const center=hitchOnly?hitchY:shaftOnly?(shaftTip+shaftEnd)/2:nutOnly?(nutTop+nutBottom)/2:thrustOnly?(thrustHigh+thrustLow)/2:springOnly?(springInfo.clipY+springInfo.hookY)/2:plateOnly?5:isAssembly?(Math.max(shaftEnd,thrustHigh+thrustOffset,sleeveHigh+sleeveOffset)+Math.min(shaftTip,springBottom,nutBottom+nutOffset,hitchBottom,assemblyBottom+discOffset-washer2Gap))/2:wormOnly?(wormTop+wormBottom)/2:drivePlateOnly?(dpBottom+dpTop)/2:frictionOnly?(frictionBottom+frictionTop)/2:washerOnly?(washerBottom+washerTop)/2:sleeveOnly?(sleeveLow+sleeveHigh)/2:16.5+linerGap/2;
   const base=hitchOnly?.032:shaftOnly?.0068:(nutOnly||thrustOnly)?.077:springOnly?.023:washerOnly?.079:wormOnly?.052:(pinionOnly||bushingOnly||sleeveOnly)?.037:.016;
   const fit=isAssembly?Math.min(1,100/(100+Math.max(Math.abs(springInfo.slide)*1.1,Math.max(0,springPose.hitchX-50)*.85)),100/(Math.max(shaftEnd,thrustHigh+thrustOffset,sleeveHigh+sleeveOffset)-Math.min(shaftTip,springBottom,nutBottom+nutOffset,hitchBottom,assemblyBottom+discOffset-washer2Gap)+12*coreSpread)):pinionOnly?35/(35+linerGap):1;
   const items=[];
   const queue=(m,dy,angle=0,dx=0,dz=0,pose=null)=>items.push({m,dy,angle,dx,dz,pose});
   for(const e of extraVisible){
    if(!e.m)e.m=mesh(e.geo);
    const o=[0,0,0];let angle=0;
    for(const stepSpec of distributorMoves(e)){
     if(stepSpec.onlyGroup&&!isGroup)continue;
     const q=(isGroup||extraParent)?phases(stepSpec.stage||'extra-strip'):0,m=distributorExtraMotion(stepSpec,q);
     for(let k=0;k<3;k++)o[k]+=m.off[k];angle+=m.angle;
    }
    const park=variantBoth&&e.variant==='long'?160:0;
    queue(e.m,o[1],angle,o[0]+park,o[2],e.axis||e.pivot?{axis:e.axis||[0,-1,0],pivot:e.pivot||[0,0,0]}:null);
   }
   // Figure 6-9 / 6-10. The upper metalwork MUST clear the belt wheel
   // before it can lift out of the fork. Free the stop and the small
   // mounting fasteners, move funnels outboard, then raise the complete
   // runner. Its long transverse bolt is removed only in open space.
   const fastQ=funnelSelected?phases('upper-fasteners'):0,upperQ=upperSelected?phases('upper-lift'):0,
    runnerQ=runnerOnly?spread:runnerSelected?phases('runner-strip'):0;
   const uBump=step(fastQ,0,.12),uNutTurn=step(fastQ,.04,.17),uNutOut=step(fastQ,.17,.28),
    uNutPark=step(fastQ,.28,.38),uBoltTurn=step(fastQ,.38,.56),uBoltOut=step(fastQ,.56,.73),
    uBoltPark=step(fastQ,.73,.80),uWashOut=step(fastQ,.80,.93),uWashPark=step(fastQ,.93,1),
    qSide=step(upperQ,0,.40),qSheet=step(upperQ,.38,.81),qRunnerLift=step(upperQ,.55,1);
   const runnerLift=runnerOnly?0:200*qRunnerLift,thread14=25.4*gearScale/20;
   const qRunnerNut=step(runnerQ,0,.14),qRunnerNutOut=step(runnerQ,.14,.24),qRunnerNutPark=step(runnerQ,.24,.34),
    qRunnerBolt=step(runnerQ,.34,.54),qRunnerBoltPark=step(runnerQ,.54,.64),qGuide=step(runnerQ,.64,.78),
    qRunnerWasher=step(runnerQ,.78,.87),qRunnerSpacer=step(runnerQ,.87,.96),qRunnerInner=step(runnerQ,.94,1);
   const nutExtra=()=>isGroup&&show('tightnut');
   for(const [id,list] of Object.entries(upperBuffers)){
    const isRunner=runnerIds.includes(id),visible=mode===id||isGroup&&show(id)||isRunner&&runnerAll||
     (id==='tripnut'&&isGroup&&(show('tripbracket')||show('tripbolt')||show('tripbumper')||funnelSelected&&nutExtra()))||(id==='runnernut'&&isGroup&&(show('rearrunner')||show('runnerbolt')||runnerSelected&&nutExtra()));
    if(!visible)continue;
    const count=upperOnly&&!runnerOnly?1:isGroup&&(upperSelected||runnerAll)?list.length:runnerAll?list.length:1;
    for(let j=0;j<count;j++){
     const m=list[j],B=m.bounds,C=B.lo.map((n,k)=>(n+B.hi[k])/2),side=C[1]>103?1:-1,
      pivot=[C[0],0,C[2]],axis=[0,-1,0];
     let dx=0,dy=0,dz=isRunner?runnerLift:0,angle=0;
     if(id==='tripbumper')dz=44*uBump;
     else if(id==='funnelkeps'||id==='tripnut'){
      // Button-screw Keps nuts face in; bracket Stover nuts face out.
      const dir=id==='tripnut'?side:-side;
      dy=dir*(5.8*uNutTurn+17*uNutOut);angle=dir*TAU*5.8/thread14*uNutTurn;dz=100*uNutPark;dx=250*uNutPark;
     }else if(id==='tripbolt'){
      // The bracket slides off the freed screws. With the main wheel
      // present, pull the inward-facing screws only once clear of it.
      const w=hasPulley?phases('wheel'):fastQ,
       turn=hasPulley?step(w,.78,.84):uBoltTurn,out=hasPulley?step(w,.84,.95):uBoltOut,
       park=hasPulley?step(w,.95,1):uBoltPark;
      dy=-side*(12*turn+45*out);angle=-side*TAU*12/thread14*turn;dz=32*park;
     }else if(id==='funnelbolt'){
      dy=side*(12*uBoltTurn+45*uBoltOut);angle=side*TAU*12/thread14*uBoltTurn;dz=32*uBoltPark;
     }else if(id==='funnelwasher'){
      dy=side*34*uWashOut;dz=23*uWashPark;
     }else if(id==='tripbracket'){
      dy=side*85*qSide;dz=160*qSheet;
     }else if(id==='tripspacer'){
      dy=side*63*qSide;dz=135*qSheet;
     }else if(id==='funnel10'||id==='funnel7'){
      dy=side*105*qSide;dz=205*qSheet;
     }else if(id==='runnernut'){
      dy=-6*qRunnerNut-48*qRunnerNutOut;angle=-TAU*6/thread14*qRunnerNut;dz-=60*qRunnerNutPark;
     }else if(id==='runnerbolt'){
      dy=116*qRunnerBolt;dz+=70*qRunnerBoltPark;
     }else if(id==='runnerleft'||id==='runnerright'){
      dy=side*72*qGuide;
     }else if(id==='runnerwasher'){
      dy=side*50*qRunnerWasher;dz+=18*qRunnerWasher;
     }else if(id==='runnerouter'){
      dy=side*35*qRunnerSpacer;dz-=24*qRunnerSpacer;
     }else if(id==='runnerinner'){
      dz-=80*qRunnerInner;
     }
     queue(m,dy,angle,dx,dz,{axis,pivot});
    }
   }
   if((isAssembly||plateOnly)&&show('plate'))for(const m of pm)queue(m,discOffset);
   if((isAssembly||pinionOnly)&&show('pinion'))queue(gm[0],steelOffset);
   if((isAssembly||pinionOnly||bushingOnly)&&show('bushing'))queue(gm[1],bronzeOffset);
   if((isAssembly||sleeveOnly)&&show('sleeve'))queue(gm[2],sleeveOffset);
   if((isAssembly||frictionOnly)&&show('friction'))queue(gm[3],frictionOffset);
   if((isAssembly||washerOnly)&&show('washer'))queue(gm[4],washerOffset);
   if((isAssembly||drivePlateOnly)&&show('driveplate'))queue(gm[5],drivePlateOffset,isAssembly?thread.angle:0);
   if((isAssembly||wormOnly)&&show('worm'))queue(gm[6],wormOffset);
   if(isAssembly&&show('washer'))queue(gm[4],washer2Offset);
   if((isAssembly||springOnly)&&show('spring'))queue(springBuffer,springOffset,isAssembly?PI:0);
   if((isAssembly||nutOnly)&&show('nut'))queue(nutBuffer,nutOffset,nutAngle);
   if((isAssembly||thrustOnly)&&show('thrust'))queue(thrustBuffer,thrustOffset);
   // Shaft exits its bearing bores axially, THEN parks away from the
   // bearing-removal corridor. The wheel remains in the fork until the
   // entire shaft (including its inner end) has cleared the outer fork.
   const shaftQ=structural?phases('shaft'):0,
    shaftTravel=shaftSelected&&structural?195*step(shaftQ,0,.78):0,
    shaftPark=shaftSelected&&structural?120*step(shaftQ,.78,1):0,
    wheelQ=hasPulley?phases('wheel'):0,
    wheelLift=hasPulley?140*step(wheelQ,0,.72):0,
    wheelPark=hasPulley?98*step(wheelQ,.72,1):0;
   const shaftFittingQ=shaftOnly?spread:shaftFittings?phases('shaft-fittings'):0;
   // The transverse spring pin exits FIRST. Only then can the expanded
   // circlip leave the groove and clear the end. Park both off-axis so
   // the next phase's axial shaft withdrawal cannot pass through them.
   const pinOut=step(shaftFittingQ,0,.38),ringExpand=step(shaftFittingQ,.38,.46),
    ringPull=step(shaftFittingQ,.46,.70),ringPark=step(shaftFittingQ,.70,1),
    ringK=1+.075*ringExpand*(1-step(shaftFittingQ,.61,.70));
   if(shaftAll||mode==='shaftbody'||isGroup&&show('shaftbody'))queue(shaftBuffer,shaftTravel,0,shaftPark);
   if(shaftAll||mode==='shaftrollpin'||isGroup&&show('shaftrollpin'))queue(shaftPinBuffer,0,0,-51*pinOut,0);
   if(shaftAll||mode==='shaftring'||isGroup&&show('shaftring'))queue(shaftRingBuffer,37*ringPull,0,-85*ringPark,0,{scale:[ringK,1,ringK],center:[0,shaftRingY,0]});
   // The cross bolt actually locks pulley to shaft. Remove its thin
   // flexloc nut along the thread, then far washer, then bolt, then near
   // washer. No shaft or wheel movement can start before this phase ends.
   const qPulley=pulleyHardware?phases('pulley-fasteners'):0,qCastFast=castHardware?phases('cast-fasteners'):0,qCastShaft=castShafts?phases('cast-shafts'):0;
   // A bolt/nut removed radially cannot pass through the large pulley rim.
   // Withdraw just past the hub, slide out through the OPEN near face,
   // and only then park sideways outside the rim.
   const pNutTurn=step(qPulley,0,.14),pNutExit=step(qPulley,.14,.24),pNutPark=step(qPulley,.24,.30),
    pWashUnseat=step(qPulley,.30,.36),pWashExit=step(qPulley,.36,.43),pWashPark=step(qPulley,.43,.47),
    pBoltOut=step(qPulley,.47,.64),pBoltExit=step(qPulley,.64,.78),pBoltPark=step(qPulley,.78,.84),
    pNearWashOut=step(qPulley,.84,.89),pNearWashExit=step(qPulley,.89,.96),pNearWashPark=step(qPulley,.96,1);
   const nutPitch10=25.4*gearScale/24,nutTravel10=6.2;
   if((isGroup&&show('pulleynut'))||mode==='pulleynut'){
    queue(hardwareBuffers.pulleynut[0],-60*pNutExit,-TAU*nutTravel10/nutPitch10*pNutTurn,nutTravel10*pNutTurn+55*pNutPark,0,{axis:[1,0,0],pivot:[0,pulleyFixY,0]});
   }
   if((isGroup&&show('pulleybolt'))||mode==='pulleybolt')queue(hardwareBuffers.pulleybolt[0],-53*pBoltExit,0,-33*pBoltOut-38*pBoltPark,0);
   if((isGroup&&show('pulleywasher'))||mode==='pulleywasher'){
    queue(hardwareBuffers.pulleywasher[0],-37*pNearWashExit,0,-8*pNearWashOut-34*pNearWashPark,0);
    if(isGroup&&(hasPulley||shaftSelected||pulleyHardware))queue(hardwareBuffers.pulleywasher[1],-37*pWashExit,0,8*pWashUnseat+35*pWashPark,0);
   }
   // Cam and arm shafts: both retaining screws are backed out on their
   // real 5/16-18 threads, then washers separated; only then pull each
   // shaft out toward -Y and park it off the bearing removal axes.
   const castTurn=step(qCastFast,0,.34),castBoltOut=step(qCastFast,.34,.53),castBoltPark=step(qCastFast,.53,.68),
    castWashOut=step(qCastFast,.68,.87),castWashPark=step(qCastFast,.87,1),castShaftPull=step(qCastShaft,0,.72),castShaftPark=step(qCastShaft,.72,1),
    castThreadPitch=25.4*gearScale/18,castThreadTravel=10;
   if((isGroup&&show('castshaftbolt'))||mode==='castshaftbolt'){
    const count=isGroup&&(castSelected||castShafts||castHardware)?2:1;
    for(let j=0;j<count;j++){
     const C=j?castArm:castCam;
     queue(hardwareBuffers.castshaftbolt[j],castThreadTravel*castTurn+65*castBoltOut,TAU*castThreadTravel/castThreadPitch*castTurn,55*castBoltPark,0,{axis:[0,-1,0],pivot:[-C[0],0,C[1]]});
    }
   }
   if((isGroup&&show('castshaftwasher'))||mode==='castshaftwasher'){
    const count=isGroup&&(castSelected||castShafts||castHardware)?2:1;
    for(let j=0;j<count;j++)queue(hardwareBuffers.castshaftwasher[j],42*castWashOut,0,-43*castWashPark,0);
   }
   for(const id of ['camshaft','armshaft'])if((isGroup&&show(id))||mode===id)queue(hardwareBuffers[id][0],-100*castShaftPull,0,85*castShaftPark);
   // Bearing seats never travel with the bearing itself. Both an assembly
   // card and a multiselection have exactly the same local removal paths.
   for(const id of castPieceIds){
    if(!castAll&&mode!==id&&!(isGroup&&show(id)))continue;
    const list=castPieceBuffers[id],count=castAll||hasBaseCast?list.length:1;
    for(let j=0;j<count;j++){
     const part=list[j],q=castAll||hasBaseCast||isGroup?qCast:0;
     const [dx,dy,dz]=castingRemoval(id,j,part,q);
     queue(part.m,dy,0,dx,dz,castingRingPose(id,j,part.m,q));
    }
   }
   if(pulleyOnly||hasPulley)queue(pulleyBuffer,0,0,wheelPark,wheelLift);
   // Withdraw all selected transverse spring pins along their drilled
   // axis BEFORE either the carriage or the tube can move longitudinally.
   // In a single article view display one pin; show all four in the full assembly.
   if(carriagePinOnly||carriagePinsSelected){
    const idx=carriagePinOnly?[0]:hasTube||castSelected&&frontSelected?[0,1,2,3]:castSelected?[0,1]:frontSelected?[2,3]:[0],
      q=carriagePinsSelected?phases('tube-pins'):0;
    for(const j of idx)queue(carriagePinBuffers[j],(69+3*(j%2))*step(q,0,1));
   }
   // Remove the carriage from the tube before withdrawing the tube from
   // its root socket. Both travel along the actual inclined tube axis.
   const tubeTravel=hasTube?110*phases('tube'):0,
    frontTravel=frontSelected&&hasTube?105*phases('front-slide')+tubeTravel:0;
   if(tubeOnly||hasTube)queue(tubeBuffer,0,0,-carriageCos*tubeTravel,carriageSin*tubeTravel);
   const frontAx=frontTravel,fx=-carriageCos*frontAx,fz=carriageSin*frontAx;
   const rollerQ=frontOnly?step(spread,.20,1):qFront;
   const frontBoltQ=step(rollerQ,0,.18),rollerOut=step(rollerQ,.18,.37),cupOut=step(rollerQ,.18,.38);
   const lowerNutQ=step(rollerQ,0,.13),lowerBoltQ=step(rollerQ,.13,.33),
    lowerSleeveQ=step(rollerQ,.33,.44),lowerTubeQ=step(rollerQ,.65,.83);
   function frontQueue(m,id,j,animate){
    let dy=0,dx=fx,dz=fz,angle=0;
    const centerX=(m.bounds.lo[0]+m.bounds.hi[0])/2,centerZ=(m.bounds.lo[2]+m.bounds.hi[2])/2;
    const centerY=(m.bounds.lo[1]+m.bounds.hi[1])/2,side=centerY<carriageRootY?-1:1;
    if(animate){
     // The three guide-ear screws must be withdrawn BEFORE the
     // rear runner is lifted. The solitary 7-side locknut comes off first.
     if(guideRelease&&(id==='guidebolt'||id==='guidenut')){
      const q=phases('guide-release'),pitch=25.4*gearScale/20;
      dx=0;dz=0;
      if(id==='guidenut'){
       const turn=step(q,0,.16),out=step(q,.16,.32);
       dy=-side*(5.8*turn+23*out);angle=-side*TAU*5.8/pitch*turn;
       dz=-70*step(q,.32,.42);
      }else{
       const turn=step(q,.42,.64),out=step(q,.64,.90);
       dy=side*(12*turn+55*out);angle=side*TAU*12/pitch*turn;
      }
     }else if(id==='guidenut'){
      const turn=step(rollerQ,0,.12),out=step(rollerQ,.12,.24);
      dy=-side*(5.8*turn+30*out);angle=-side*TAU*5.8/(25.4*gearScale/20)*turn;dz-=40*step(rollerQ,.24,.32);
     }else if(id==='frontbolt'||id==='guidebolt'){
      const q=id==='guidebolt'?step(rollerQ,.24,.42):frontBoltQ,turn=step(q,0,.6);angle=side*TAU*10*turn;
      dy=side*(10*(25.4*gearScale/20)*turn+48*step(q,.6,1));
     }else if(['frontconcentric','fronteccentric','frontbearing'].includes(id))dy=-side*(38+6*j)*rollerOut;
     else if(id==='frontcup')dy=side*42*cupOut;
     else if(id==='lowerNut'){const turn=step(lowerNutQ,0,.6),travel=6*tightPitch*turn;angle=-TAU*6*turn;dy=-travel-95*step(lowerNutQ,.6,1);dz-=40*step(lowerNutQ,.82,1)}
     else if(id==='lowerBolt'){dy=110*step(lowerBoltQ,0,.78);dz-=75*step(lowerBoltQ,.78,1)}
     else if(id==='postsleeve'){dy=-44*step(lowerSleeveQ,0,.60);dz-=30*step(lowerSleeveQ,.60,1)}
     else if(id==='lowerSpacer')dy=-86*step(lowerTubeQ,0,.48);
     else if(id==='lowerTube')dy=92*step(lowerTubeQ,.48,1);
    }
    // Rotation axis is the screw's own bore, never the world origin.
    dx+=centerX-(centerX*Math.cos(angle)-centerZ*Math.sin(angle));
    dz+=centerZ-(centerX*Math.sin(angle)+centerZ*Math.cos(angle));
    queue(m,dy,angle,dx,dz);
   }
   for(const id of [...frontPieceIds,'lowerTube','lowerSpacer','lowerBolt','lowerNut']){
    const target={guidenut:'tightnut',lowerTube:'tighttube',lowerSpacer:'tightspacer',lowerBolt:'tightbolt',lowerNut:'tightnut'}[id]||id;
    const lower=id.startsWith('lower');
    if(!frontAll&&mode!==id&&!(isGroup&&show(target)&&(!lower||hasFrontCast)))continue;
    const list=frontPieceBuffers[id],count=frontAll||hasFrontCast?list.length:Math.min(1,list.length);
    for(let j=0;j<count;j++)frontQueue(list[j],id,j,frontAll||isGroup);
   }
   if(frontAll||trackingOnly||hasTracking){
    // Manual specifies freeing the casting end before the tracking
    // notch. The C-shaped free tip rotates out underneath the lip.
    const assembled=frontAll||frontSelected||anyTight,Q=assembled?qRelease:1,
     r=trackingRemovalPose(Q);
    updateTrackingSpring(assembled?r.relax:1,assembled?r.lift:0,assembled?r.hook:1,assembled?r.unthread:0,assembled?r.shift:0);
    queue(frontTensionBuffer,assembled?r.off[1]:0,0,fx+(assembled?r.off[0]:0),fz+(assembled?r.off[2]:0));
   }
   // Tightener disassembly: remove BOTH pin assemblies before either
   // link can leave. Park bolts off the link axes after axial extraction.
   const tightAll=frontAll||tightOnly||hasTight;
   const t=tightOnly?spread:frontOnly?step(spread,.20,1):qFront;
   const nutTurn=step(t,0,.10),nutRelease=step(t,.10,.16),
    boltPull=step(t,.16,.31),boltPark=step(t,.31,.37),
    linkPull=step(t,.44,.60),spacerPull=step(t,.60,.73),tubePull=step(t,.73,.86),free=step(t,.86,1);
   const offs={tightnut:-5*nutTurn-105*nutRelease,tightbolt:118*boltPull,tighttube:85*tubePull,tightspacer:-85*spacerPull,tightroller:0,tightbracket:0,tightlink:130*linkPull,tightlink2:-130*linkPull};
   for(const id of [...tightIds,'tightlink2']){
    const target=id==='tightlink2'?'tightlink':id;
    if(!(tightAll||(isGroup&&show(target))||mode===id))continue;
    if(id==='tightlink2'&&tightPartOnly)continue;
    const pairMove=['tightroller','tightbracket'].includes(id)?step(free,0,.55):0,
     lift=id==='tightbracket'?52*step(free,.55,1):0,
     park=id==='tightbolt'?75*boltPark:id==='tightnut'?-45*step(t,.16,.30):0;
    const spin=id==='tightnut'?-TAU*5/tightPitch*nutTurn:0;
    const pivot=carriageMap([uc,tS,tV]),cx=-pivot[0],cz=pivot[2];
    const dx=cx-(cx*Math.cos(spin)-cz*Math.sin(spin)),dz=cz-(cx*Math.sin(spin)+cz*Math.cos(spin));
    queue(tightBuffers[id],offs[id],spin,fx+90*pairMove+(-carriageCos*.98+carriageSin*.2)*lift+dx,fz+60*pairMove+(carriageSin*.98+carriageCos*.2)*lift+dz+park);
   }
   if((isAssembly||hitchOnly)&&show('hitch')&&!(externalDriveActive&&selectedVariant==='long')){if(externalHitch)queue(hitchBuffer,0,0,87*phases('external-hitch'));else queue(hitchBuffer,hitchOffset,0,isAssembly?springPose.hitchX:0);}
   let groupCenter=null,groupScale=0;
   if((isGroup||extraMode||upperOnly||hardwareOnly||shaftOnly||shaftPartOnly||castingOnly||castPieceOnly||pulleyOnly||tubeOnly||carriagePinOnly||frontOnly||frontPieceOnly||trackingOnly||tightOnly||tightPartOnly)&&items.length){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const {m,dy,angle,dx,dz,pose} of items){
     const B=m.bounds,a=Math.cos(angle),b=Math.sin(angle),axis=pose?.axis||[0,-1,0],pivot=pose?.pivot||[0,0,0],sc=pose?.scale||[1,1,1],ct=pose?.center||[0,0,0];
     for(const x of [B.lo[0],B.hi[0]])for(const z of [B.lo[2],B.hi[2]])for(const y of [B.lo[1],B.hi[1]]){
      const r=[x,y,z].map((n,k)=>ct[k]+(n-ct[k])*sc[k]-pivot[k]),cr=cross(axis,r),d=dot(axis,r),v=r.map((n,k)=>pivot[k]+n*a+cr[k]*b+axis[k]*d*(1-a)+[dx,dy,dz][k]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[j]);hi[j]=Math.max(hi[j],v[j])}
     }
    }
    groupCenter=lo.map((v,i)=>(v+hi[i])/2);const span=Math.max(12,...hi.map((v,i)=>v-lo[i]));groupScale=1.58/span;
   }
   cameraBaseScale=((isGroup||extraMode||upperOnly||hardwareOnly||shaftOnly||shaftPartOnly||castingOnly||castPieceOnly||pulleyOnly||tubeOnly||carriagePinOnly||frontOnly||frontPieceOnly||trackingOnly||tightOnly||tightPartOnly)&&groupScale?groupScale:base*fit)*Math.min(1,w/h);renderFocus=focus||groupCenter||[0,center,0];
   gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.scale,cameraBaseScale*zoom);
   for(const {m,dy,angle,dx,dz,pose} of items){
    gl.uniform3f(uniforms.partScale,...(pose?.scale||[1,1,1]));gl.uniform3f(uniforms.partCenter,...(pose?.center||[0,0,0]));gl.uniform3f(uniforms.partAxis,...(pose?.axis||[0,-1,0]));gl.uniform3f(uniforms.partPivot,...(pose?.pivot||[0,0,0]));
    gl.uniform1f(uniforms.partAngle,angle);gl.uniform3f(uniforms.offset,dx-renderFocus[0],dy-renderFocus[1],dz-renderFocus[2]);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);if(!m.loaded){gl.bufferData(gl.ARRAY_BUFFER,m.source instanceof Float32Array?m.source:new Float32Array(m.source),gl.STATIC_DRAW);m.loaded=true;}for(const [a,i] of [[p,0],[n,12],[c,24]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i)}gl.drawArrays(gl.TRIANGLES,0,m.count);
   }
  });
 }
 const points=new Map();
 const gesture=()=>{
  const [a,b]=points.values();if(!a||!b)return null;
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(-(b.y-a.y),b.x-a.x)};
 };
 let previousGesture=null,lastTap=null;
 cv.addEventListener('pointerdown',e=>{
  if(points.size>=2)return;cv.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,button:e.button,type:e.pointerType,time:Date.now(),multi:points.size>0});
  if(points.size===2){for(const p of points.values())p.multi=true;previousGesture=gesture();lastTap=null}
 });
 cv.addEventListener('pointermove',e=>{
  const p=points.get(e.pointerId);if(!p)return;const old={x:p.x,y:p.y};p.x=e.clientX;p.y=e.clientY;
  if(points.size===1){
   const dx=p.x-old.x,dy=p.y-old.y;
   if(panMode||p.button===1||p.button===2||e.shiftKey)panBy(dx,dy);
   else{const r=rect(),d=arcballDelta(arcballPoint(old.x,old.y,r),arcballPoint(p.x,p.y,r));if(d){orientation=ortho(matMul(d,orientation));changedView()}}
  }else if(points.size===2){
   const g=gesture(),oldG=previousGesture;
   if(oldG&&g){panBy(g.x-oldG.x,g.y-oldG.y);if(g.d>10&&oldG.d>10){let a=g.angle-oldG.angle;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>.001)rollBy(a);zoomTo(zoom*g.d/oldG.d,g.x,g.y)}}
   previousGesture=g;
  }
  render();
 });
 function focusAt(x,y){
  const r=rect();panBy(r.left+r.width/2-x,r.top+r.height/2-y);render();
 }
 function end(e){
  const p=points.get(e.pointerId);points.delete(e.pointerId);previousGesture=points.size===2?gesture():null;
  if(e.type==='pointerup'&&p?.type==='touch'&&!p.multi&&Math.hypot(p.x-p.sx,p.y-p.sy)<7&&Date.now()-p.time<270){
   if(lastTap&&Date.now()-lastTap.time<320&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<26){focusAt(p.x,p.y);lastTap=null}
   else lastTap={x:p.x,y:p.y,time:Date.now()};
  }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,end);
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('dblclick',e=>{e.preventDefault();focusAt(e.clientX,e.clientY)});
 cv.addEventListener('wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);render()},{passive:false});
 cv.addEventListener('keydown',e=>{
  const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','q','e','Q','E'].includes(k))return;e.preventDefault();
  if(k==='+'||k==='=')zoomTo(zoom*1.15);else if(k==='-')zoomTo(zoom/1.15);else if(k.toLowerCase()==='q'||k.toLowerCase()==='e')rollBy(k.toLowerCase()==='q'?.13:-.13);
  else if(e.shiftKey||panMode)panBy(k==='ArrowLeft'?-32:k==='ArrowRight'?32:0,k==='ArrowUp'?-32:k==='ArrowDown'?32:0);
  else{const axis=k==='ArrowLeft'||k==='ArrowRight'?[0,1,0]:[1,0,0],a=(k==='ArrowLeft'||k==='ArrowDown')?-.12:.12;orientation=ortho(matMul(axisRot(axis,a),orientation));changedView()}
  render();
 });
 const observer='ResizeObserver'in window?new ResizeObserver(render):null;observer?.observe(cv);window.addEventListener('resize',render);render();
 return {selection:()=>mode,destroy(){if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',render);for(const m of [...pm,...gm,springBuffer,nutBuffer,thrustBuffer,shaftBuffer,shaftPinBuffer,shaftRingBuffer,hitchBuffer,castingBuffer,pulleyBuffer,tubeBuffer,...carriagePinBuffers,frontTensionBuffer,...Object.values(hardwareBuffers).flat(),...Object.values(upperBuffers).flat(),...Object.values(tightBuffers),...Object.values(frontPieceBuffers).flat(),...Object.entries(castPieceBuffers).filter(([id])=>id!=='basecast').flatMap(([,list])=>list.map(p=>p.m))])gl.deleteBuffer(m.b);for(const e of distributorExtraBuffers)if(e.m)gl.deleteBuffer(e.m.b);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);select.remove();root.replaceChildren()}};
}
window.smbManual3d={mount};
})();

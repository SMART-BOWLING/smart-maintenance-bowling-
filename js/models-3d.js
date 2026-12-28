(function(){
'use strict';
/* 088-000-192, reconstructed visually from the exact part photo and drawing.
   Coordinates are proportional model units, not measured engineering dimensions. */
const PI=Math.PI,TAU=2*PI,H=33,R=50;
const METAL=[.69,.70,.71],EDGE=[.43,.45,.47],BLUE=[.065,.255,.61],FASTENER=[.69,.72,.74],DARK=[.19,.21,.24];
const plate=[],bracket=[],screws=[];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const m=Math.hypot(...v);return m?v.map(x=>x/m):[0,1,0]};
const pos=(r,a,y,x=0,z=0)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)],rad=(a,s=1)=>[s*Math.cos(a),0,s*Math.sin(a)];
function tri(buf,a,b,c,col,na=null,nb=na,nc=na){const n=unit(cross(sub(b,a),sub(c,a)));for(const [p,q] of [[a,na||n],[b,nb||n],[c,nc||n]])buf.push(...p,...q,...col)}
function quad(buf,a,b,c,d,col,na=null,nb=na,nc=na,nd=na){tri(buf,a,b,c,col,na,nb,nc);tri(buf,a,c,d,col,na,nc,nd)}
function cylinder(buf,r0,r1,y0,y1,col,inner=false,a0=0,a1=TAU,x=0,z=0){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*192)),sg=inner?-1:1,s=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N,na=unit([Math.cos(a)*sg,s*sg,Math.sin(a)*sg]),nb=unit([Math.cos(b)*sg,s*sg,Math.sin(b)*sg]);quad(buf,pos(r0,a,y0,x,z),pos(r0,b,y0,x,z),pos(r1,b,y1,x,z),pos(r1,a,y1,x,z),col,na,nb,nb,na)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU,x=0,z=0){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*192)),n=[0,top?1:-1,0];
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
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*192)),sign=inner?-1:1;
 const slope=(r0-r1)/(y1-y0||1);
 for(let i=0;i<N;i++){let a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N;let n=unit([Math.cos(a)*sign,slope*sign,Math.sin(a)*sign]),nn=unit([Math.cos(b)*sign,slope*sign,Math.sin(b)*sign]);quad(buf,pos(r0,a,y0),pos(r0,b,y0),pos(r1,b,y1),pos(r1,a,y1),col,n,nn,nn,n)}
}
function annulus(buf,ro,ri,y,col,top=true,a0=0,a1=TAU){
 const N=Math.max(1,Math.ceil((a1-a0)/TAU*192)),n=[0,top?1:-1,0];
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
const pinionSteel=[],pinionBronze=[];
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
const driveSleeve=[],sleeveMetal=[.26,.28,.30],sleeveEnd=[.38,.40,.42],sleeveInner=[.22,.24,.26];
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
const frictionDisc=[],frictionR=47.9,frictionBore=37.5,frictionTop=-.02,frictionBottom=frictionTop-4*gearScale,frictionBevel=.13;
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
const clutchWasher=[],washerR=1.06*25.4*gearScale/2,washerBore=.64*25.4*gearScale/2,washerTop=noseBottom-.02,washerBottom=washerTop-.05*25.4*gearScale,washerBevel=.07;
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
const drivePlate=[],dpR=49.0,dpTop=frictionBottom-.02,dpThickness=1.45,dpDepth=6.6,dpFloor=26.0,dpRim=38.7;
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
const worm=[],wormR=1.5*25.4*gearScale/2;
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
const nut=[],thrustWasher=[],mainShaft=[];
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
 const angles=Array.from({length:145},(_,i)=>i*TAU/144);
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
 for(let i=1;i<=12;i++)rows.push(bottom+bottomDepth*i/12);
 rows.push(top-crownDepth);
 for(let i=1;i<=24;i++)rows.push(top-crownDepth+crownDepth*i/24);
 wall(outer,rows,metal,false);
 const count=Math.ceil(height/pitch*24);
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
const shaftRollPin=[],shaftRing=[],shaftPieceIds=['shaftbody','shaftrollpin','shaftring'];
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
const hitchPin=[],hitchR=.148*25.4*gearScale/2,hitchY=shaftTip+3.1;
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
const mainCasting=[],castCol=[.67,.69,.70],castEdge=[.59,.61,.62],castMach=[.78,.79,.80],castSeal=[.20,.22,.23],castSteel=[.54,.57,.59];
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
const castLargeSeat={throat:20.62,groove:20.95,ringOuter:20.90,ringInner:19.1,width:1.10,ringT:1.00};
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
  Cz=g+.68*w,hole=.30*w;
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
  const at=mainCasting.length,bevel=Math.min(.055,w*.045),half=id==='shaftring'?shaftRingT/2:small?.23:.5;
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
 for(const [x,z] of [[-49,34],[-25,35],[40,46]])castTube(x,z,y-5.6,y+5.6,5.6,3.3,castCol,'y',.48);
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
// Central pivot and thrust-bearing collar. The video shows the casting ends
// at the collar; the long upright post below that collar is a different part.
castTube(-2,pivotY,-137,-74,19.3,9.3,castCol,'z',1.0);
// The thrust stack is recessed into the cast collar. At the underside
// the HOI ring occupies a real annular groove behind the mouth lip.
{
 const {throat:r,groove:g,width:w}=castLargeSeat,c=-145.4,a=c-w/2,b=c+w/2;
 const inner=[[r+.23,-146.9],[r,-146.67],[r,a-.08],[r+.08,a],[g,a],[g,b],[r+.08,b],[r,b+.08],
  [r,-140.08],[r-.08,-140],[9.3,-140],[9.3,-134.75],[9.50,-134.5]];
 const P=[[22.65,-146.9],[23.2,-146.35],[23.2,-135.10],[22.60,-134.5],...inner.reverse()];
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
  const R=9.26,track=8.83,needleR=.61,needlePitchR=track-needleR-.018,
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
  const n=40,needleLo=lo+.77,needleHi=hi-(closed?.96:.77);
  for(let j=0;j<n;j++){
   const a=j*TAU/n,cx=-2+needlePitchR*Math.cos(a),cy=pivotY+needlePitchR*Math.sin(a);
   castTube(cx,cy,needleLo,needleHi,needleR,0,rollers,'z',.10);
  }
 });
}
castNeedleCup('castopen',-137,-125,false,[0,0,-1]);
castNeedleCup('castclosed',-73,-60,true,[0,0,1]);
// A thrust roller cage is sandwiched between two hardened washers.
castPiece('castwasher',[0,0,-1],62,[.27,.55],()=>castTube(-2,pivotY,-141.4,-140,20.5,9.3,castSteel,'z',.12));
castPiece('castthrust',[0,0,-1],105,[.20,.48],()=>{
 const lo=-143.4,hi=-141.4;
 for(const [ro,ri] of [[20,18.9],[10.6,9.3]])castTube(-2,pivotY,lo+.3,hi-.3,ro,ri,castSeal,'z',.10);
 for(let j=0;j<37;j++){
  const a=j*TAU/37,cs=Math.cos(a),sn=Math.sin(a),at=mainCasting.length;
  castTube(0,0,10.65,18.9,.91,0,castMach,'y',.10);
  for(let i=at;i<mainCasting.length;i+=9){const [x,y,z,nx,ny,nz]=mainCasting.slice(i,i+6);
   const p=[-2+y*cs+x*sn,pivotY+y*sn-x*cs,(lo+hi)/2+z],n=[ny*cs+nx*sn,ny*sn-nx*cs,nz];
   for(let k=0;k<3;k++){mainCasting[i+k]=p[k];mainCasting[i+3+k]=n[k]}
  }
 }
});
castPiece('castwasher',[0,0,-1],150,[.09,.38],()=>castTube(-2,pivotY,-144.8,-143.4,20.5,9.3,castSteel,'z',.12));
castClip(-2,pivotY,-145.4,castLargeSeat.ringOuter,castLargeSeat.ringInner,'castringlarge','z',[0,0,-1],190,[0,.19]);
// Lateral support boss at the lower pivot, facing the clutch side.
castTube(-7,-128,pivotY-48,pivotY-15,9.0,4.6,castCol,'y',.55);
// Spring post 070-006-082 with sleeve 000-026-081 and retaining rings.
// The owner's highlighted side view and figure 6-12 show a thin tab
// extending toward the far side of the shaft; its roller sits ON TOP.
const springPostX=-2,springPostY=pivotY+33,postBottom=-106.5,postTop=-85.5;
castHorizontal([roundContour([[-10,pivotY+11],[7,pivotY+11],[8,pivotY+23],[6,pivotY+35],[3,pivotY+39],[-6,pivotY+39],[-10,pivotY+32],[-11,pivotY+21]],2.2),castCircle(springPostX,springPostY,3.55,32)],-103,-99.4);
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
const camShaft=[],armShaft=[],camArmShaftFace=castCamNear-3.95,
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
const beltPulley=[],pulleyMid=(castNear+castFar)/2,pulleyR=54.7,pulleyWidth=57,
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
 const N=96,tip=Math.min(.32,pitch*.42);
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
  const rows=Math.ceil((H-baseTop)/pitch*28),N=28;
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
const pulleyBolt=fastMap(pulleyBoltData.mesh,pulleyFastAxis,pulleyFastNormal);
const pulleyNut=fastMap(fastFlexNut(pulleyBoltData.root,pulleyBoltData.major,pulleyBoltData.pitch,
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
 const B=[],rub=[.18,.185,.19],r=3.18,neck=2.36,cap=4.8,H=1.45;
 const P=[[0,-H],[cap-.42,-H],[cap-.12,-H+.18],[cap,-H+.45],
   [cap,-.24],[cap-.24,0],[r,0],[r,1.65],[r+.26,3.3],[r+.16,4.9],
   [neck+.12,7.0],[neck,9.3],[neck-.2,9.5],[0,9.5]];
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
// 070006084, Fig. 6-9, revised using both exploded views and the OEM
// product photograph. The two mounting holes are in the flat base;
// the base descends BELOW the mounting axis and two unequal ears bend
// away from adjacent edges. The LONG horizontal ear seats the bumper;
// the short perpendicular ear retains the open through hole. The real
// bracket is on the opposite (7-pin-side) face, not the shaft-end face.
const runBracketInner=150.1,runBracketOuter=151.6,runStopX=43.5,runStopY=170.5,runStopZ=21.4;
function tripMirror(B){return fastMap(B,p=>[p[0],206-p[1],p[2]],n=>[n[0],-n[1],n[2]])}
const tripArmSpacers=[tripMirror(runTripSpacer(49,34,25,35,148.6,runBracketInner))];
const tripStopBracket=(()=>{
 const col=[.22,.225,.23],B=runPlate([[18.2,27.8],[18.0,37.0],[22.5,41.2],[49.3,40.1],
 [55.1,38.2],[57.1,34.2],[55.6,27.9],[52.2,26.3],[52.2,19.9],[35.5,19.9],
 [33.0,25.0],[24.0,25.4]],[[49,34,3.0],[25,35,3.0]],runBracketInner,runBracketOuter,col);
 // Long bent ear on the bottom of the mounting base, with the
 // rounded free end around the bumper's vertical push-in bore.
 const long=runPlate([[35.5,150.7],[52.2,150.7],[52.2,168.8],[50.9,173.8],
 [47.5,176.3],[42.1,176.7],[37.6,174.8],[35.5,170.2]],
 [[runStopX,runStopY,2.8]],19.9,runStopZ,col);
 fastMap(long,p=>[p[0],p[2],p[1]],n=>[n[0],n[2],n[1]]);
 for(const v of long)B.push(v);
 // Short return on the neighbouring edge; round end and genuine
 // through-hole, perpendicular to the bumper-carrying ear.
 const short=runPlate([[151.0,20.0],[162.6,20.0],[166.1,22.2],[167.8,25.4],
 [167.3,28.4],[164.7,30.4],[151,30.4]],[[163,25.4,2.7]],34.0,35.5,col);
 fastMap(short,p=>[p[1],p[0],p[2]],n=>[n[1],n[0],n[2]]);
 for(const v of short)B.push(v);
 return tripMirror(B);
})();
const tripBumper=tripMirror(fastMap(runBumper(),
 p=>[runStopX+p[0],runStopY+p[2],runStopZ-p[1]],n=>[n[0],n[2],-n[1]]));
// #4 and #5: button head Ø1/4 fastening both distributor funnels,
// along the front fork eye at x=-40, z=46. Head and washer outward.
const runWasherT=fastIn/16,runFunnelSeats=[{x:-40,z:46,out:54.4,inside:68.6,d:1},
 {x:-40,z:46,out:151.6,inside:137.4,d:-1}];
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
const carriageTube=[],carriageEnd=carriageStart+carriageLength,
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
const funnel10=[],funnel7=[],runnerGuideL=[],runnerGuideR=[],beltRunner=[],
 runnerOuterSpacers=[[],[]],runnerInnerSpacers=[[]],
 runnerGuideY7=55.15,runnerGuideY10=150.85,
 runnerCrossX=-315,runnerHeight=x=>34+(49-x)*(12/89),
 runnerCrossZ=runnerHeight(runnerCrossX)+7.4,
 runnerGuideStart=-33,runnerGuideEnd=-557,
 runnerCrossAxis=[0,1,0],runnerRearHole=[-40,46],
 runnerGeometryInfo={guide7:[54.4,55.9],guide10:[150.1,151.6],funnel7:[55.9,57.4],funnel10:[148.6,150.1],innerWasher7:[57.4,58.6],innerWasher10:[147.4,148.6],
  tray7:[70.5,72],tray10:[134,135.5],outerSpacer7:[58.6,70.5],outerSpacer10:[135.5,147.4],innerSpacer:[72,134],cross:[runnerCrossX,runnerCrossZ]};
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
 const y0=isRight?150.1:54.4,y1=y0+1.5,side=isRight?1:-1,
  t=runnerGuideStart,e=runnerGuideEnd,c=runnerCrossX,
  // Small difference from ordinary support rail: cross-bolt pierced
  // shoulder, LH one forward ear; RH two, as on sheet 6-10.
  earXs=isRight?[-407,-544]:[-470],
  // In the OEM both main webs taper into a broad integral shoulder,
  // rather than a small isolated rectangular cross-bolt ear.
  lower=[[t,-4.4],[-49,-4.4],[-92,-4.9],[-165,-7.0],[-245,-9.2],[c+9,-11],[c-10,-10.8],[c-73,3.2]];
 for(const x of earXs)lower.push([x+15,3.2],[x+8,-6.0],[x+4,-10.4],[x-4,-10.4],[Math.max(x-12,e),3.2]);
 if(lower[lower.length-1][0]>e)lower.push([e,3.2]); const outline=[[t,15.0],[e,15.0],...lower.slice().reverse()];
 const P=roundContour(outline,1.25).map(runnerWorldContour),
  holes=[castCircle(...runnerRearHole,2.50,52),castCircle(runnerCrossX,runnerCrossZ,2.50,52),...earXs.map(x=>castCircle(x,runnerHeight(x)-5,2.50,44))];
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
  contour=roundContour([[t,14.5],[e,14.5],[e,4.2],[-60,4.2],[-45,6.3],[t,6.3]],.65).map(runnerWorldContour),
  holes=[castCircle(t-29,runnerHeight(t-29)+7.4,2.55,48),castCircle(c,runnerCrossZ,2.55,48)];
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
 const side=is10?1:-1,y0=is10?148.6:55.9,y1=y0+1.5,y=(y0+y1)/2,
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
 const frontPieces={frontcast:[],frontconcentric:[],fronteccentric:[],frontbearing:[],frontbolt:[],frontcup:[],postsleeve:[],lowerTube:[],lowerSpacer:[],lowerBolt:[],lowerNut:[]};
 const frontPieceIds=['frontcast','frontconcentric','fronteccentric','frontbearing','frontbolt','frontcup','postsleeve'];
 function takeFrontPiece(id,at){const b=frontLocal.splice(at);if(b.length)frontPieces[id].push(b)}

function frontScrew(s,v,side,face,depth=16.0){
 const at=frontLocal.length,outer=face+side*6.5,r=2.31,root=1.93,
  pitch=25.4*gearScale/20,L=25.4*gearScale,th0=6.0,b=[];
 // 809-849-165 is the real 1/4-20 × 1 inch hex-head screw.
 // Keep the actual thread rather than a smooth cylinder when opened.
 frontCylinder(b,r,r,0,th0,frontSteel);frontCylinder(b,root,root,th0,L-.35,frontSteel);
 frontCylinder(b,root,1.68,L-.35,L,frontSteel);frontAnnulus(b,1.68,0,L,frontSteel,true);
 const N=Math.ceil((L-th0-.35)/pitch*28);
 const P=(t,j)=>{const y=th0+(L-th0-.35)*t,a=(y-th0)*TAU/pitch,rad=j===1?root+(r-root)*Math.min(1,(L-y)/.55,(y-th0+.25)/.55):root;return pos(rad,a,y+(j-1)*pitch*.32)};
 for(let i=0;i<N;i++)for(let j=0;j<2;j++)quad(b,P(i/N,j),P((i+1)/N,j),P((i+1)/N,j+1),P(i/N,j+1),frontSteel);
 frontMapMesh(b,p=>[outer-side*p[1],s+p[0],v+p[2]],n=>[-side*n[1],n[0],n[2]]);
 for(const x of b)frontLocal.push(x);
 const end=outer+side*2.8;frontHex(s,v,Math.min(outer,end),Math.max(outer,end),4.1,[.48,.50,.51]);
 takeFrontPiece('frontbolt',at);
}
// Split locations [outer running body, inner threaded hub] in each complete
// roller mesh. The bearings are sealed assemblies, not additional catalogue parts.
// The actual fixed hub is distinct from the rotating tyre/race.
const frontRollerBreaks={frontconcentric:[],fronteccentric:[],frontbearing:[]};
function frontRoller(s,v,side,u,kind){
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
 frontScrew(s,v,side,u,6.5+gap+w-.8);
 frontGuideRollers.push({s:rollerS,v:rollerV,u:m,kind,side,boltS:s,boltV:v});
}

const armStations=[
 {s:carriageEnd-19,h:77,side:1,kind:'concentric',eye:true},
 {s:carriageEnd+86,h:61,side:1,kind:'eccentric',eye:false},
 {s:carriageEnd+33.5,h:69,side:-1,kind:'steel',eye:false}
];
for(const {s,h,side,kind,eye} of armStations){
 // OEM 070-006-688 has an open, cast channel section: two
 // continuous perimeter flanges on BOTH faces, a recessed web
 // between them, and circular mounting lands around the drilled
 // bores. The flanges sweep into the sleeve instead of ending at a
 // square seam. Preserve the existing bearing axes and pin holes.
 const U=side>0?53:39,inner=U-6.5,join=21,baseW=7.7,rib=2.30,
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
 for(const V of [h,lower])frontRing(s+lean(V),V,u0,u1,4.55,2.55,frontCast,.38);
 frontRoller(lowerS,lower,side,face,kind);
 if(kind!=='steel')frontRoller(upperS,h,side,face,'eccentric');
 else frontScrew(upperS,h,side,face,8.2);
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
const frontTensionSpring=trackingSpringGeometry(0),frontTensionFree=trackingSpringGeometry(1);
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
 {id:'frontbearing',label:'701-849-124'},{id:'frontbolt',label:'809-849-165'},{id:'frontcup',label:'701-710-098'},{id:'postsleeve',label:'070-006-111'},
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
 const castingPerspective=()=>{const link=mode==='tightlink',d=unit(mode==='shaftrollpin'?[.7,.45,.9]:mode==='shaftring'?[.4,-.85,.5]:mode==='carriagepin'?[.45,-.55,.9]:link?[.17,.985,.85]:mode==='tightbracket'?[-.882,.472,1.35]:mode==='frontsupport'?[-.83,.56,.8]:mode==='funnel7'?[-.60,.56,1.0]:['rearrunner','runnerleft','runnerright','beltrunner','funnel10'].includes(mode)?[-.60,-.56,1.0]:mode==='tripbracket'?[-.38,-.86,.75]:mode==='castclosed'?[-.68,-.48,-1.10]:mode==='castopen'?[-.68,-.48,1.10]:['castthrust','castwasher','castringlarge','castringsmall'].includes(mode)?[-.70,-.68,1.0]:[-.70,-.68,tightPerspective()?.50:.23]);let r=unit(cross([0,0,1],d)),u=unit(cross(d,r));if(link){const old=r;r=u.map(x=>-x);u=old}if(mode==='tightbracket'){const a=12*PI/180,R=r.map(x=>-x),U=u.map(x=>-x);r=R.map((x,i)=>x*Math.cos(a)+U[i]*Math.sin(a));u=U.map((x,i)=>x*Math.cos(a)-R[i]*Math.sin(a))}if(mode==='tightbracket'){
 const turn=q=>[q[0]*trackingC+q[2]*trackingS,q[1],-q[0]*trackingS+q[2]*trackingC];
 const R=turn(r),U=turn(u),D=turn(d);return [R[0],U[0],D[0],R[1],U[1],D[1],R[2],U[2],D[2]]
 }return [r[0],u[0],d[0],r[1],u[1],d[1],r[2],u[2],d[2]]};
 const usesCasting=()=>upperIds.includes(mode)||supportHardwareIds.includes(mode)||mode==='shaftrollpin'||mode==='shaftring'||mode==='casting'||castPieceIds.includes(mode)||mode==='tube'||mode==='carriagepin'||mode==='frontsupport'||frontPieceIds.includes(mode)||mode==='trackspring'||mode==='tightener'||tightIds.includes(mode)||mode==='selection'&&(upperIds.some(id=>selectedSet.has(id))||supportHardwareIds.some(id=>selectedSet.has(id))||selectedSet.has('casting')||castPieceIds.some(id=>selectedSet.has(id))||selectedSet.has('tube')||selectedSet.has('carriagepin')||selectedSet.has('frontsupport')||frontPieceIds.some(id=>selectedSet.has(id))||selectedSet.has('trackspring')||selectedSet.has('tightener')||tightIds.some(id=>selectedSet.has(id)));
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
 const percent=create('output','smb3d-percent','0%'),sliderTrack=create('div','smb3d-slider-track'),slider=create('input','smb3d-slider');slider.type='range';slider.min='0';slider.max='100';slider.step='.5';slider.value='0';slider.setAttribute('aria-label','Разобрать сборку');slider.setAttribute('aria-orientation','vertical');slider.title='Разобрать сборку / собрать';sliderTrack.append(slider);sliderBox.append(sliderGlyph,percent,sliderTrack);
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
 function updateMode(){slider.disabled=mode!=='assembly'&&mode!=='selection'&&mode!=='pinion'&&mode!=='tightener'&&mode!=='frontsupport'&&mode!=='casting'&&mode!=='shaft'&&mode!=='rearrunner';sliderBox.classList.toggle('is-disabled',slider.disabled);percent.textContent=slider.disabled?'—':Math.round(spread*100)+'%';slider.setAttribute('aria-valuetext',Math.round(spread*100)+'%')}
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
 const mesh=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,count:data.length/9,bounds:meshBounds(data)}};
 const pm=[mesh(plate),mesh(bracket),mesh(screws)],gm=[mesh(pinionSteel),mesh(pinionBronze),mesh(driveSleeve),mesh(frictionDisc),mesh(clutchWasher),mesh(drivePlate),mesh(worm)],uniforms={rot:loc('rot'),aspect:loc('aspect'),scale:loc('scale'),offset:loc('offset'),partAngle:loc('partAngle'),partScale:loc('partScale'),partCenter:loc('partCenter'),partAxis:loc('partAxis'),partPivot:loc('partPivot')};
 const springBuffer=mesh([]),nutBuffer=mesh(nut),thrustBuffer=mesh(thrustWasher),shaftBuffer=mesh(mainShaft),shaftPinBuffer=mesh(shaftRollPin),shaftRingBuffer=mesh(shaftRing),hitchBuffer=mesh(hitchPin),castingBuffer=mesh(mainCasting),pulleyBuffer=mesh(beltPulley),tubeBuffer=mesh(carriageTube),carriagePinBuffers=carriagePins.map(mesh),frontTensionBuffer=mesh(frontTensionSpring),tightBuffers=Object.fromEntries(Object.entries(tightParts).map(([id,data])=>[id,mesh(data)]));const frontPieceBuffers=Object.fromEntries(Object.entries(frontPieces).map(([id,list])=>[id,list.map(mesh)]));const hardwareBuffers={pulleybolt:[mesh(pulleyBolt)],pulleynut:[mesh(pulleyNut)],pulleywasher:pulleyWashers.map(mesh),camshaft:[mesh(camShaft)],armshaft:[mesh(armShaft)],castshaftbolt:castShaftBolts.map(mesh),castshaftwasher:castShaftWashers.map(mesh)};const upperBuffers={
  funnel10:[mesh(funnel10)],funnel7:[mesh(funnel7)],runnerleft:[mesh(runnerGuideL)],runnerright:[mesh(runnerGuideR)],beltrunner:[mesh(beltRunner)],
  runnerouter:runnerOuterSpacers.map(mesh),runnerinner:runnerInnerSpacers.map(mesh),
  funnelbolt:funnelBolts.map(mesh),funnelwasher:funnelWashers.map(mesh),funnelkeps:funnelNuts.map(mesh),
  tripbracket:[mesh(tripStopBracket)],tripbumper:[mesh(tripBumper)],tripspacer:tripArmSpacers.map(mesh),tripbolt:tripBracketBolts.map(mesh),tripnut:tripBumperNuts.map(mesh),
  runnerbolt:runnerBolts.map(mesh),runnerwasher:runnerWashers.map(mesh),runnernut:runnerNuts.map(mesh)
 };const castPieceBuffers=Object.fromEntries(Object.entries(castPieces).map(([id,list])=>[id,list.map(p=>({...p,m:id==='basecast'?castingBuffer:mesh(p.geo)}))]));let springCache='',springInfo,trackingCache=-1;
 function updateTrackingSpring(q,lift=0,hook=q,unthread=0,shift=0){
  q=springCl(q);hook=springCl(hook);const key=[q,lift,hook,unthread,shift].map(v=>v.toFixed(3)).join(':');if(key===trackingCache)return;trackingCache=key;
  const values=new Float32Array(q===0&&lift===0&&hook===0&&unthread===0&&shift===0?frontTensionSpring:q===1&&lift===0&&hook===1&&unthread===0&&shift===0?frontTensionFree:trackingSpringGeometry(q,lift,hook,unthread,shift));
  gl.bindBuffer(gl.ARRAY_BUFFER,frontTensionBuffer.b);gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW||gl.STATIC_DRAW);frontTensionBuffer.count=values.length/9;frontTensionBuffer.bounds=meshBounds(values);
 }
 function updateSpring(relaxed,lift,detach){
  const key=relaxed.toFixed(3)+':'+lift.toFixed(3)+':'+detach.toFixed(3);if(key===springCache)return;
  springInfo=springGeometry(relaxed,lift,detach);springCache=key;
  gl.bindBuffer(gl.ARRAY_BUFFER,springBuffer.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(springInfo.vertices),gl.DYNAMIC_DRAW||gl.STATIC_DRAW);springBuffer.count=springInfo.vertices.length/9;springBuffer.bounds=meshBounds(springInfo.vertices);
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
   k=1-.027*step(q,0,.025)*(1-step(q,.085,.16));center=[2,pivotY,0];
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
    staged=structural||shaftFittings,phases=sequence(spread,[['upper-fasteners',funnelSelected?1.55:0],['upper-lift',upperSelected?1.6:0],['runner-strip',isGroup&&runnerSelected?1.7:0],['clutch',clutchSelected?2.5:0],['pulley-fasteners',pulleyHardware?1.65:0],['shaft-fittings',shaftFittings?1.05:0],['shaft',shaftSelected&&structural?1.1:0],['wheel',hasPulley?1:0],['tube-pins',carriagePinsSelected?.85:0],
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
     (id==='tripnut'&&funnelSelected&&nutExtra())||(id==='runnernut'&&runnerSelected&&nutExtra());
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
   // shaft out toward +Y and park it off the bearing removal axes.
   const castTurn=step(qCastFast,0,.34),castBoltOut=step(qCastFast,.34,.53),castBoltPark=step(qCastFast,.53,.68),
    castWashOut=step(qCastFast,.68,.87),castWashPark=step(qCastFast,.87,1),castShaftPull=step(qCastShaft,0,.72),castShaftPark=step(qCastShaft,.72,1),
    castThreadPitch=25.4*gearScale/18,castThreadTravel=10;
   if((isGroup&&show('castshaftbolt'))||mode==='castshaftbolt'){
    const count=isGroup&&(castSelected||castShafts||castHardware)?2:1;
    for(let j=0;j<count;j++){
     const C=j?castArm:castCam;
     queue(hardwareBuffers.castshaftbolt[j],-castThreadTravel*castTurn-65*castBoltOut,-TAU*castThreadTravel/castThreadPitch*castTurn,55*castBoltPark,0,{axis:[0,-1,0],pivot:[-C[0],0,C[1]]});
    }
   }
   if((isGroup&&show('castshaftwasher'))||mode==='castshaftwasher'){
    const count=isGroup&&(castSelected||castShafts||castHardware)?2:1;
    for(let j=0;j<count;j++)queue(hardwareBuffers.castshaftwasher[j],-42*castWashOut,0,-43*castWashPark,0);
   }
   for(const id of ['camshaft','armshaft'])if((isGroup&&show(id))||mode===id)queue(hardwareBuffers[id][0],100*castShaftPull,0,85*castShaftPark);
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
     // Screws unscrew toward the outer side. The roller slides inwards
     // only when its screw has completely cleared the hub and mounting arm.
     if(id==='frontbolt'){
      const turn=step(frontBoltQ,0,.6);angle=side*TAU*10*turn;
      dy=side*(10*(25.4*gearScale/20)*turn+48*step(frontBoltQ,.6,1));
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
    const target={lowerTube:'tighttube',lowerSpacer:'tightspacer',lowerBolt:'tightbolt',lowerNut:'tightnut'}[id]||id;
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
   if((isAssembly||hitchOnly)&&show('hitch'))queue(hitchBuffer,hitchOffset,0,isAssembly?springPose.hitchX:0);
   let groupCenter=null,groupScale=0;
   if((isGroup||upperOnly||hardwareOnly||shaftOnly||shaftPartOnly||castingOnly||castPieceOnly||pulleyOnly||tubeOnly||carriagePinOnly||frontOnly||frontPieceOnly||trackingOnly||tightOnly||tightPartOnly)&&items.length){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const {m,dy,angle,dx,dz,pose} of items){
     const B=m.bounds,a=Math.cos(angle),b=Math.sin(angle),axis=pose?.axis||[0,-1,0],pivot=pose?.pivot||[0,0,0],sc=pose?.scale||[1,1,1],ct=pose?.center||[0,0,0];
     for(const x of [B.lo[0],B.hi[0]])for(const z of [B.lo[2],B.hi[2]])for(const y of [B.lo[1],B.hi[1]]){
      const r=[x,y,z].map((n,k)=>ct[k]+(n-ct[k])*sc[k]-pivot[k]),cr=cross(axis,r),d=dot(axis,r),v=r.map((n,k)=>pivot[k]+n*a+cr[k]*b+axis[k]*d*(1-a)+[dx,dy,dz][k]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[j]);hi[j]=Math.max(hi[j],v[j])}
     }
    }
    groupCenter=lo.map((v,i)=>(v+hi[i])/2);const span=Math.max(12,...hi.map((v,i)=>v-lo[i]));groupScale=1.58/span;
   }
   cameraBaseScale=((isGroup||upperOnly||hardwareOnly||shaftOnly||shaftPartOnly||castingOnly||castPieceOnly||pulleyOnly||tubeOnly||carriagePinOnly||frontOnly||frontPieceOnly||trackingOnly||tightOnly||tightPartOnly)&&groupScale?groupScale:base*fit)*Math.min(1,w/h);renderFocus=focus||groupCenter||[0,center,0];
   gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.scale,cameraBaseScale*zoom);
   for(const {m,dy,angle,dx,dz,pose} of items){
    gl.uniform3f(uniforms.partScale,...(pose?.scale||[1,1,1]));gl.uniform3f(uniforms.partCenter,...(pose?.center||[0,0,0]));gl.uniform3f(uniforms.partAxis,...(pose?.axis||[0,-1,0]));gl.uniform3f(uniforms.partPivot,...(pose?.pivot||[0,0,0]));
    gl.uniform1f(uniforms.partAngle,angle);gl.uniform3f(uniforms.offset,dx-renderFocus[0],dy-renderFocus[1],dz-renderFocus[2]);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [a,i] of [[p,0],[n,12],[c,24]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i)}gl.drawArrays(gl.TRIANGLES,0,m.count);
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
 return {selection:()=>mode,destroy(){if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',render);for(const m of [...pm,...gm,springBuffer,nutBuffer,thrustBuffer,shaftBuffer,shaftPinBuffer,shaftRingBuffer,hitchBuffer,castingBuffer,pulleyBuffer,tubeBuffer,...carriagePinBuffers,frontTensionBuffer,...Object.values(hardwareBuffers).flat(),...Object.values(upperBuffers).flat(),...Object.values(tightBuffers),...Object.values(frontPieceBuffers).flat(),...Object.entries(castPieceBuffers).filter(([id])=>id!=='basecast').flatMap(([,list])=>list.map(p=>p.m))])gl.deleteBuffer(m.b);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);select.remove();root.replaceChildren()}};
}
window.smbManual3d={mount};
})();

// Regenerate every catalogue thumbnail from the actual viewer draw calls.
// Usage from repo root: node tools/generate-3d-previews.cjs
// Requires Node.js, g++, and Python 3 with Pillow.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path'),os=require('os'),cp=require('child_process');
const rootDir=path.resolve(process.argv[2]||process.cwd()),source=fs.existsSync(path.join(rootDir,'js/models-3d.js'))?path.join(rootDir,'js/models-3d.js'):path.join(rootDir,'models-3d.js'),catalogPath=fs.existsSync(path.join(rootDir,'pages/manuals.html'))?path.join(rootDir,'pages/manuals.html'):path.join(rootDir,'manuals.html'),output=fs.existsSync(path.join(rootDir,'assets'))?path.join(rootDir,'assets/models3d-preview.webp'):path.join(rootDir,'models3d-preview.webp');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'smb3d-preview-'));
process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.events={};this.attributes={};this.style={};this.value='';this.isConnected=true;this.clientWidth=900;this.clientHeight=650;const active=new Set();this.classList={toggle:(c,on)=>on?active.add(c):active.delete(c),contains:c=>active.has(c)}}
 append(...xs){for(const x of xs){x.parent=this;this.children.push(x)}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
 replaceChildren(...xs){this.children=[];this.append(...xs)}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]}
 addEventListener(k,f){(this.events[k]??=[]).push(f)}
 emit(k,more={}){for(const f of this.events[k]??[])f({target:this,preventDefault(){},...more})}
 setPointerCapture(){}
 getContext(){return gl}
}
const meshData=new Map();let draws=[],offset=0,offset3=[0,0,0],partScale=[1,1,1],partCenter=[0,0,0],partAxis=[0,-1,0],partPivot=[0,0,0],scale=0,rotation=null,partAngle=0,nextBuffer=0,buffer=null;const gl={
 VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,COLOR_BUFFER_BIT:8,DEPTH_BUFFER_BIT:16,DEPTH_TEST:17,CULL_FACE:18,FLOAT:19,TRIANGLES:20,
 createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,useProgram(){},getAttribLocation:(_,k)=>k,getUniformLocation:(_,k)=>k,createBuffer:()=>++nextBuffer,bindBuffer:(_,b)=>{buffer=b},bufferData(_,a){meshData.set(buffer,a)},viewport(){},clearColor(){},clear(){draws=[]},enable(){},disable(){},uniformMatrix3fv:(_,__,r)=>rotation=Array.from(r),uniform1f:(k,v)=>{if(k==='scale')scale=v;if(k==='partAngle')partAngle=v},uniform3f:(k,x,y,z)=>{if(k==='offset'){offset=y;offset3=[x,y,z]}if(k==='partScale')partScale=[x,y,z];if(k==='partCenter')partCenter=[x,y,z];if(k==='partAxis')partAxis=[x,y,z];if(k==='partPivot')partPivot=[x,y,z]},enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays:(_,__,n)=>draws.push({buffer,offset,offset3:[...offset3],n,partAngle,partScale:[...partScale],partCenter:[...partCenter],partAxis:[...partAxis],partPivot:[...partPivot]}),deleteBuffer(){},deleteProgram(){},deleteShader(){}
};let raf=[],events={};
const ctx={document:{createElement:t=>new Element(t)},window:{devicePixelRatio:1,addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]},ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame:f=>{raf.push(f);return raf.length},cancelAnimationFrame(){},console,Float32Array,Math};
const src=fs.readFileSync(source,'utf8').replace('const vertexShader=',"globalThis.geom={mainShaft,shaftRollPin,shaftRing,carriagePins,carriageTubeHoles,carriageMap,carriagePinR,carriageHoleR,shaftGrooveR,shaftRingInner,shaftRingT,shaftGrooveW,frontRollerBreaks,frontPieces,frontAxisOffset,carriageRootX,carriageRootY,carriageRootZ,carriageCos,carriageSin,modelOptions:()=>modelOptions};const vertexShader=").replace('let springCache=',"globalThis.partsMap=Object.fromEntries([...Object.entries(castPieceBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.m.b,k+i])),...Object.entries(frontPieceBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.b,k+i])),...Object.entries(tightBuffers).map(([k,p])=>[p.b,k]),...carriagePinBuffers.map((p,i)=>[p.b,'carriagepin'+i]),...Object.entries(upperBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.b,k+i])),...Object.entries(hardwareBuffers).flatMap(([k,l])=>l.map((p,i)=>[p.b,k+i])),...[['shaftbody',shaftBuffer],['shaftrollpin',shaftPinBuffer],['shaftring',shaftRingBuffer],['pulley',pulleyBuffer],['tube',tubeBuffer],['spring',springBuffer],['tracking',frontTensionBuffer],['nut',nutBuffer],['thrust',thrustBuffer],['hitch',hitchBuffer],...pm.map((p,i)=>['plate'+i,p]),...gm.map((p,i)=>['clutch'+i,p])].map(([k,p])=>[p.b,k])]);let springCache=");vm.runInNewContext(src.replace('if(!e.m)e.m=mesh(e.geo);','if(!e.m){e.m=mesh(e.geo);globalThis.partsMap[e.m.b]=e.key;}'),ctx);
const flush=()=>{const f=raf;raf=[];for(const cb of f)cb()};
const find=(el,fn)=>fn(el)?el:el.children.map(c=>find(c,fn)).find(Boolean);

const root=new Element('main');
const mount=(selection,selectedParts=[])=>{const inst=ctx.window.smbManual3d.mount(root,{selection,selectedParts,hideSelector:true});flush();return inst};
const byId=k=>draws.find(d=>ctx.partsMap[d.buffer]===k);
const close=(a,b)=>Math.abs(a-b)<1e-5;
function set(v){let slider=find(root,e=>e.className==='smb3d-slider');slider.value=String(v);slider.emit('input');flush();return slider}
function offsets(base){return draws.map(d=>({id:ctx.partsMap[d.buffer],off:d.offset3.map((x,k)=>x-base[k]),angle:d.partAngle,s:d.partScale,center:d.partCenter,axis:d.partAxis,pivot:d.partPivot}))}

const all=ctx.geom.modelOptions();
const html=fs.readFileSync(catalogPath,'utf8');
const catalog=[...html.matchAll(/\{id:'([^']+)',code:'([^']+)',name:'[^']*',preview:(\d+)\}/g)].map(m=>({id:m[1],code:m[2],index:Number(m[3])}));
assert.equal(catalog.length,all.length,'catalog and viewer modes must agree');
assert.equal(new Set(catalog.map(p=>p.index)).size,catalog.length,'atlas index collision');
assert.deepEqual([...catalog.map(p=>p.index)].sort((a,b)=>a-b),Array.from({length:catalog.length},(_,i)=>i),'atlas index gap');
const inst=ctx.window.smbManual3d.mount(root,{selection:'assembly',hideSelector:false});flush();
const select=find(root,e=>e.tagName==='select');assert(select);
const manifest=[];
for(const p of catalog){
  const option=all.find(x=>x.id===p.id);assert(option,p.id);if(p.id!=='assembly')assert.equal(option.label,p.code);
  select.value=p.id;select.emit('change');flush();assert.equal(inst.selection(),p.id);
  assert(draws.length>0,p.id+' empty model');assert(rotation&&rotation.length===9);
  const R=rotation, count=draws.reduce((n,d)=>n+d.n,0), out=new Float32Array(count*9);let j=0;
  const names=[];
  for(const d of draws){
    const v=meshData.get(d.buffer),A=d.partAxis,C=d.partCenter,S=d.partScale,P=d.partPivot,O=d.offset3,cs=Math.cos(d.partAngle),sn=Math.sin(d.partAngle),one=1-cs;
    assert(v&&v.length===d.n*9,p.id);names.push(ctx.partsMap[d.buffer]||'unlabelled');
    const ax=A[0],ay=A[1],az=A[2];
    const M=[cs+ax*ax*one,ax*ay*one-az*sn,ax*az*one+ay*sn,ay*ax*one+az*sn,cs+ay*ay*one,ay*az*one-ax*sn,az*ax*one-ay*sn,az*ay*one+ax*sn,cs+az*az*one];
    for(let i=0;i<v.length;i+=9){
      const x=C[0]+(v[i]-C[0])*S[0]-P[0],y=C[1]+(v[i+1]-C[1])*S[1]-P[1],z=C[2]+(v[i+2]-C[2])*S[2]-P[2],
      X=P[0]+O[0]+M[0]*x+M[1]*y+M[2]*z,Y=P[1]+O[1]+M[3]*x+M[4]*y+M[5]*z,Z=P[2]+O[2]+M[6]*x+M[7]*y+M[8]*z;
      const nx=v[i+3],ny=v[i+4],nz=v[i+5],NX=M[0]*nx+M[1]*ny+M[2]*nz,NY=M[3]*nx+M[4]*ny+M[5]*nz,NZ=M[6]*nx+M[7]*ny+M[8]*nz;
      out[j++]=R[0]*X+R[3]*Y+R[6]*Z;out[j++]=R[1]*X+R[4]*Y+R[7]*Z;out[j++]=R[2]*X+R[5]*Y+R[8]*Z;
      out[j++]=R[0]*NX+R[3]*NY+R[6]*NZ;out[j++]=R[1]*NX+R[4]*NY+R[7]*NZ;out[j++]=R[2]*NX+R[5]*NY+R[8]*NZ;
      out[j++]=v[i+6];out[j++]=v[i+7];out[j++]=v[i+8];
    }
  }
  assert.equal(j,out.length);
  fs.writeFileSync(path.join(tmp,p.index+'.bin'),Buffer.from(out.buffer));
  manifest.push({...p,draws:draws.length,vertices:count,meshes:names});
  console.log(p.index,p.code,p.id,draws.length,count,names.join(','));
}
inst.destroy();
fs.writeFileSync(path.join(tmp,'manifest.json'),JSON.stringify(manifest,null,2));if(process.env.SMB_PREVIEW_MANIFEST){fs.mkdirSync(path.dirname(process.env.SMB_PREVIEW_MANIFEST),{recursive:true});fs.writeFileSync(process.env.SMB_PREVIEW_MANIFEST,JSON.stringify(manifest,null,2))}
console.log('Generated all '+manifest.length+' preview meshes (including hidden clutch assembly).');

const renderer=path.join(tmp,'render-preview');
cp.execFileSync('g++',['-O3',path.join(__dirname,'render-3d-preview.cpp'),'-o',renderer],{stdio:'inherit'});
for(const p of manifest)cp.execFileSync(renderer,['0','0',path.join(tmp,p.index+'.ppm'),path.join(tmp,p.index+'.bin')]);
const compose=`
from PIL import Image, ImageChops, ImageStat
from pathlib import Path
import json, sys
root=Path(sys.argv[1]); m=json.loads((root/'manifest.json').read_text())
cols=4; rows=(len(m)+cols-1)//cols; size=176
atlas=Image.new('RGB',(cols*size,rows*size),(243,245,246))
for p in m:
 i=p['index']; tile=Image.open(root/f'{i}.ppm').convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
 assert ImageChops.difference(tile,Image.new('RGB',tile.size,(243,245,246))).getbbox(),p
 atlas.paste(tile,((i%cols)*size,(i//cols)*size))
out=root/'atlas.webp';atlas.save(out,quality=93,method=6)
check=Image.open(out).convert('RGB');assert check.size==atlas.size
for p in m:
 i=p['index'];x=(i%cols)*size;y=(i//cols)*size;box=(x,y,x+size,y+size)
 assert max(ImageStat.Stat(ImageChops.difference(atlas.crop(box),check.crop(box))).mean)<4,p
print(f'{len(m)} verified preview tiles')
`;
cp.execFileSync('python3',['-c',compose,tmp],{stdio:'inherit'});
fs.copyFileSync(path.join(tmp,'atlas.webp'),output);
console.log('Updated '+output);

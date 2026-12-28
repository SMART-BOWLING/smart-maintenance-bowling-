/* Regression guard for the MAIN root entry. Run: node tools/verify-release-router.cjs index.html */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const main=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];
assert(main&&main.includes('smb_release_state')&&main.includes('document.write(page)'),'Main must be a release router, not an application shell.');
assert(!html.replace(/<script>[\s\S]*?<\/script>/gi,'').includes('id="menuButton"'),'Do not overwrite root index.html with an application shell.');
const fixture='<!doctype html><html><head><link rel="manifest" href="manifest.webmanifest"></head><body><button id="menuButton"></button><script src="js/app.js"></script></body></html>';
const BASE='https://example.test/smb/';
const live={active:'beta-current',candidate:null,owner:false,version_number:132};
function response(value,ok=true){return {ok,json:async()=>value,text:async()=>value};}
async function scenario({url=BASE+'#bowling-centers',states=[live],app=fixture,token=null}={}){
 let written='',error='',requests=[],links=[],stateIndex=0,busy=true;
 const box={set textContent(x){error=x},append(...items){links.push(...items.filter(x=>x.href))}};
 const document={body:{removeAttribute(){busy=false}},getElementById(){return box},createElement(){return {}},open(){},write(s){written=s},close(){}};
 const fetch=async(u,opts)=>{u=String(u);requests.push({u,opts});if(u.includes('/rpc/smb_release_state')){
  const v=states[stateIndex++];if(v instanceof Error)throw v;if(v===false)return response({},false);return response(v);
 }return response(app)};
 const result=vm.runInNewContext(main,{URL,location:{href:url},localStorage:{getItem:()=>JSON.stringify(token)},document,fetch,AbortController,setTimeout,clearTimeout,Date,Error});
 await result;return {written,error,requests,links,busy};
}
(async()=>{
 const t=await scenario();assert(t.written.includes('href="'+BASE+'releases/beta-current/"'));assert(t.written.includes('"loaded":"beta-current"'));assert(t.written.includes('"mode":"live"'));assert(t.requests[1].u===BASE+'releases/beta-current/index.html');assert(t.requests.every(x=>x.opts.cache==='no-store'));
 const fail=await scenario({states:[new Error('offline')]});assert.equal(fail.written,'');assert.equal(fail.requests.length,1);assert(fail.error.includes('текущую версию'));assert(fail.links[0].href.includes('#bowling-centers'));
 const invalid=await scenario({states:[{active:'../bad'}]});assert.equal(invalid.requests.length,1);assert.equal(invalid.written,'');
 const explicit=await scenario({states:[{active:'root',version_number:26}]});assert.equal(explicit.requests[1].u,BASE+'index.live.html');assert(explicit.written.includes('"loaded":"root"'));
 const owner=await scenario({url:BASE+'?beta=1#settings',states:[{...live,owner:true,candidate:'beta-next',candidate_version_number:133}]});assert(owner.written.includes('"mode":"beta"'));assert(owner.written.includes('"loaded":"beta-next"'));assert(owner.written.indexOf('beta-runtime.js')<owner.written.indexOf('js/app.js'));
 const noBeta=await scenario({url:BASE+'?beta=1#settings'});assert(!noBeta.written);assert.equal(noBeta.requests.length,1);
 const stale=await scenario({states:[false,live],token:{access_token:'test-token',expires_at:Math.floor(Date.now()/1000)+600}});assert.equal(stale.requests.length,3);assert(stale.written.includes('"loaded":"beta-current"'));
 const wrong=await scenario({app:'<!doctype html><head></head>'});assert.equal(wrong.written,'');assert(wrong.error.includes('опубликованную'));
 console.log('OK: active release, preserved hash, explicit historic root only, fail-closed offline, owner Beta, denied Beta, auth fallback and invalid entry');
})().catch(e=>{console.error(e);process.exitCode=1});

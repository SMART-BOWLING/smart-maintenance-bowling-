/* All SMB pages obtain authorization from the verified parent session.
   The games iframe is only a compatibility source for legacy accounts. */
(()=>{'use strict';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function siteDataToken(){
 const deadline=Date.now()+10000;
 do {
  const profiles=window.smbProfiles,personal=profiles?.personalAuthState?.(),auth=window.siteAuthState?.();
  if(personal?.ready&&!personal.checking&&typeof profiles.personalToken==='function'){
   const token=await profiles.personalToken();
   if(typeof token==='string'&&token)return token;
   throw Error('Не удалось восстановить вход. Повторите загрузку.');
  }
  // A personal session that is being verified must never fall back to a legacy account.
  if(!personal){
   const account=window.siteAccount?.();
   if(account?.login&&auth?.ready&&!auth.checking){
    let api=null;try{api=document.getElementById('gameFrame')?.contentWindow}catch{}
    if(typeof api?.gameManualToken==='function'){
     const token=await api.gameManualToken();
     if(typeof token==='string'&&token)return token;
    }
   }else if(auth&&!auth.checking&&!auth.busy&&!account?.login){
    throw Error('Войдите в аккаунт.');
   }
  }
  if(Date.now()>=deadline)break;
  await delay(60);
 }while(true);
 throw Error('Не удалось восстановить подключение. Повторите загрузку.');
}
window.siteDataToken=siteDataToken;
})();

const attempt=fn=>{try{return fn()}catch{return undefined}};
let script;
function loadSDK(doc){
  if(script)return script;
  script=new Promise(resolve=>{
    const tag=doc.createElement('script');
    const cancel=setTimeout(()=>done(false),7000);
    function done(ok){clearTimeout(cancel);tag.onload=null;tag.onerror=null;resolve(ok)}
    tag.src='/sdk.js';
    tag.onload=()=>done(true);tag.onerror=()=>done(false);
    doc.head.append(tag);
  });
  return script;
}
export async function connect(w=window,{standalone=false}={}){
  const local=['localhost','127.0.0.1','[::1]',''].includes(w.location.hostname);
  const localSdk=new URLSearchParams(w.location.search).get('sdk')==='1';
  if(!w.YaGames && !standalone && (!local||localSdk))
    await loadSDK(w.document);
  if(!w.YaGames?.init)return null;
  let timeout;
  try {
    return await Promise.race([w.YaGames.init(),new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),7000)})]);
  }catch{return null}finally{clearTimeout(timeout)}
}
export function platform(sdk,{pause,resume,changed},timeLimit=120000){
  let ready=false, playing=false, busy=false;
  const off = (evt,fn) => attempt(()=>sdk?.off?.(evt,fn));
  const remotePause=()=>pause('platform'),remoteResume=()=>resume('platform');
  attempt(()=>sdk?.on?.('game_api_pause',remotePause));
  attempt(()=>sdk?.on?.('game_api_resume',remoteResume));
  return {
    lang:sdk?.environment?.i18n?.lang,
    get available(){return typeof sdk?.adv?.showRewardedVideo==='function'},
    get busy(){return busy},
    ready(){if(!ready){ready=true;attempt(()=>sdk?.features?.LoadingAPI?.ready())}},
    playing(on){
      on=!!on;if(on===playing)return;playing=on;
      attempt(()=>on?sdk?.features?.GameplayAPI?.start():sdk?.features?.GameplayAPI?.stop());
    },
    reward(onReward){
      if(this.busy||!this.available)return Promise.resolve(false);
      busy=true;pause('advert');changed();
      return new Promise(resolve=>{
        let granted=false,ended=false;
        const timer=setTimeout(()=>finish(),timeLimit);
        function finish(){if(ended)return;ended=true;clearTimeout(timer);busy=false;resume('advert');changed();resolve(granted);}
        try{
          const ads=sdk.adv.showRewardedVideo({callbacks:{
            onOpen:()=>{if(!ended)pause('advert')},
            onRewarded:()=>{if(!granted&&!ended){granted=true;onReward();}},
            onClose:finish,onError:finish
          }});
          if(ads&&typeof ads.catch==='function')ads.catch(finish);
        }catch{finish()}
      });
    },
    dispose(){off('game_api_pause',remotePause);off('game_api_resume',remoteResume);}
  };
}

import sharedStore from './store-page';
import sharedSession from './session';
import Device from '@system.device';
import Router from '@system.router';
import layout from './layout';
function app(p){if(p&&p.$vm&&p.$vm.$app&&p.$vm.$app.$def)return p.$vm.$app.$def;if(p&&p.$app&&p.$app.$def)return p.$app.$def;if(typeof $app!=='undefined'&&$app)return $app.$def||$app;return null;}
function params(p){var a=app(p);if(a&&typeof a.getLiubaiParams==='function'){var v=a.getLiubaiParams();if(v&&typeof v==='object')return v;}return {};}
function nav(p,page,values){var now=Date.now();if(p&&p.navAt&&now-p.navAt<200)return;if(p)p.navAt=now;if(!values||typeof values!=='object')values={};var a=app(p);if(a&&typeof a.setLiubaiParams==='function')a.setLiubaiParams(values);Router.replace({uri:'pages/'+page+'/'+page,params:values});}
function init(p,cb){
 p.ready=false;p.message='\u6b63\u5728\u8bfb\u53d6\u8bbe\u5907';p.deviceFailed=false;
 var token=(p.deviceGen||0)+1;p.deviceGen=token;clearTimeout(p.deviceTimer);
 var settled=false;
 function stop(){settled=true;clearTimeout(p.deviceTimer);}
 function failed(message){if(p.deviceGen!==token||settled)return;stop();p.deviceFailed=true;p.ready=false;p.w=0;p.h=0;p.info=null;p.message=message;}
 p.deviceTimer=setTimeout(function(){if(p.deviceGen===token&&!settled&&!p.ready){settled=true;p.deviceFailed=true;p.w=0;p.h=0;p.info=null;p.message='\u8bbe\u5907\u4fe1\u606f\u8d85\u65f6\uff0c\u70b9\u6309\u91cd\u8bd5';}},6000);
 try{
  Device.getInfo({
   success:function(d){if(p.deviceGen!==token||settled)return;var ok=false;try{ok=layout.valid(d)!==false;}catch(e){ok=false;}if(!ok){stop();p.deviceFailed=true;p.ready=false;p.w=0;p.h=0;p.info=null;p.message='\u8bbe\u5907\u5c3a\u5bf8\u65e0\u6548\uff0c\u70b9\u6309\u91cd\u8bd5';return;}stop();p.deviceFailed=false;p.info=d;p.w=d.windowWidth;p.h=d.windowHeight;p.ready=true;p.message='';if(typeof cb==='function'){try{cb(d);}catch(e){p.ready=false;p.w=0;p.h=0;p.info=null;p.message='\u9875\u9762\u521d\u59cb\u5316\u5931\u8d25\uff0c\u70b9\u6309\u91cd\u8bd5';}}},
   fail:function(){failed('\u8bbe\u5907\u4fe1\u606f\u5931\u8d25\uff0c\u70b9\u6309\u91cd\u8bd5');}
  });
 }catch(e){failed('\u8bbe\u5907\u4fe1\u606f\u5931\u8d25\uff0c\u70b9\u6309\u91cd\u8bd5');}
}
function focus(p){if(p&&p.hidden)return;clearTimeout(p.focusTimer);p.focusTimer=setTimeout(function(){if(p)p.focusTimer=null;if(p&&p.hidden)return;try{var r=p.$refs&&p.$refs.crown;if(r&&r.rotation)r.rotation({focus:true});}catch(e){}},70);}
function clear(p){clearTimeout(p.focusTimer);try{if(p.$refs&&p.$refs.crown&&p.$refs.crown.rotation)p.$refs.crown.rotation({focus:false});}catch(e){}}
function cancel(p){p.deviceGen=(p.deviceGen||0)+1;clearTimeout(p.deviceTimer);clear(p);}
function ensure(p,cb){var a=app(p);if(a&&typeof a.whenLiubaiReady==='function'){if(typeof a.getStore==='function')sharedStore.bind(a.getStore());if(typeof a.getSession==='function')sharedSession.bind(a.getSession());a.whenLiubaiReady(cb);}else cb(new Error('App store readiness unavailable'));}
export default {init:init,params:params,nav:nav,focus:focus,clear:clear,cancel:cancel,ensure:ensure};

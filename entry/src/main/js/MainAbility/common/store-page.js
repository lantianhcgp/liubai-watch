var target=null;
var names=['list','load','save','flag','draftGet','draftPut','draftClear','settingGet','settingPut'];
function bind(t){if(!t||typeof t!=='object')return false;target=t;return true;}
function has(name){return !!target&&typeof target[name]==='function';}
function call(name,args){var cb=args[args.length-1];if(!has(name)){if(typeof cb==='function')cb(new Error(target?'Store method unavailable: '+name:'Store unavailable'));return;}return target[name].apply(target,args);}
var api={bind:bind};
function method(name){api[name]=function(){return call(name,arguments);};}
for(var i=0;i<names.length;i++)method(names[i]);
export default api;

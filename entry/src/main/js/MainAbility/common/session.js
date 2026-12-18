import utf8 from './utf8';
var current=null,clips=[];
function set(s){current=s;}
function get(){return current;}
function clear(){current=null;}
function put(s){if(typeof s!=='string'||!s||!utf8.valid(s)||utf8.bytes(s)>3072)return false;var text=s;for(var i=clips.length-1;i>=0;i--)if(clips[i]===text)clips.splice(i,1);clips.unshift(text);if(clips.length>8)clips.pop();var total=0;for(var j=0;j<clips.length;j++)total+=utf8.bytes(clips[j]);while(total>8192&&clips.length>1){var last=clips.pop();total-=utf8.bytes(last);}return true;}
function cp(s,i){var c=s.charCodeAt(i);return c>=55296&&c<=56319?((c-55296)*1024+s.charCodeAt(i+1)-56320+65536):c;}
function combining(c){return c>=768&&c<=879||c>=65024&&c<=65039||c>=127995&&c<=127999||c>=917760&&c<=917999||c>=2304&&c<=2307||c>=2366&&c<=2381||c===8419;}
function endCluster(s,i){var c=cp(s,i),j=utf8.next(s,i);if(c===13){if(cp(s,j)===10)return utf8.next(s,j);return j;}if(c===10)return j;if(c>=127462&&c<=127487&&cp(s,j)>=127462&&cp(s,j)<=127487)j=utf8.next(s,j);while(j<s.length){c=cp(s,j);if(combining(c))j=utf8.next(s,j);else if(c===8205){j=utf8.next(s,j);if(j>=s.length)break;var n=cp(s,j);if(n===10||n===13)break;j=utf8.next(s,j);}else break;}return j;}
function title(s){var j=0;while(j<s.length){var k=endCluster(s,j);if(k>20)break;j=k;}if(j===0&&s.length>20)return s.slice(0,utf8.bound(s,20));return s.slice(0,j);}
function clip(i){return clips[i||0]||'';}
function list(){var a=[];for(var i=0;i<clips.length;i++)a.push({index:i,title:title(clips[i]),bytes:utf8.bytes(clips[i])});return a;}
var names=['set','get','clear','clipboardPut','clipboardGet','clipboardList','clipboardValues'];
var api={set:set,get:get,clear:clear,clipboardPut:put,clipboardGet:clip,clipboardList:list,clipboardValues:function(){return clips.slice();}};
api.bind=function(t){if(!t||t===api)return;for(var i=0;i<names.length;i++)if(typeof t[names[i]]==='function')api[names[i]]=t[names[i]];};
export default api;

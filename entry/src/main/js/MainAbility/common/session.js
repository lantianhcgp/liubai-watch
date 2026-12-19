import utf8 from './utf8';
import grapheme from './grapheme';
var current=null,clips=[];
function set(s){current=s;}
function get(){return current;}
function clear(){current=null;}
function put(s){if(typeof s!=='string'||!s||!utf8.valid(s)||utf8.bytes(s)>3072)return false;var text=s;for(var i=clips.length-1;i>=0;i--)if(clips[i]===text)clips.splice(i,1);clips.unshift(text);if(clips.length>8)clips.pop();var total=0;for(var j=0;j<clips.length;j++)total+=utf8.bytes(clips[j]);while(total>8192&&clips.length>1){var last=clips.pop();total-=utf8.bytes(last);}return true;}
function title(s){var j=0;while(j<s.length){var k=grapheme.next(s,j);if(k>20)break;j=k;}if(j===0&&s.length>20)return s.slice(0,utf8.bound(s,20));return s.slice(0,j);}
function clip(i){return clips[i||0]||'';}
function list(){var a=[];for(var i=0;i<clips.length;i++)a.push({index:i,title:title(clips[i]),bytes:utf8.bytes(clips[i])});return a;}
var names=['set','get','clear','clipboardPut','clipboardGet','clipboardList','clipboardValues'];
var api={set:set,get:get,clear:clear,clipboardPut:put,clipboardGet:clip,clipboardList:list,clipboardValues:function(){return clips.slice();}};
api.bind=function(t){if(!t||t===api)return;for(var i=0;i<names.length;i++)if(typeof t[names[i]]==='function')api[names[i]]=t[names[i]];};
export default api;

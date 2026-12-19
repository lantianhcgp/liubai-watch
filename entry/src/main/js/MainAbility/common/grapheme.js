import utf8 from './utf8';
function cp(s,i){var c=s.charCodeAt(i);return c>=55296&&c<=56319?((c-55296)*1024+s.charCodeAt(i+1)-56320+65536):c;}
function combining(c){return c>=768&&c<=879||c>=65024&&c<=65039||c>=127995&&c<=127999||c>=917760&&c<=917999||c>=2304&&c<=2307||c>=2366&&c<=2381||c===8419;}
function next(s,i){var c=cp(s,i),j=utf8.next(s,i);if(c===13){if(cp(s,j)===10)return utf8.next(s,j);return j;}if(c===10)return j;if(c>=127462&&c<=127487&&cp(s,j)>=127462&&cp(s,j)<=127487)j=utf8.next(s,j);while(j<s.length){c=cp(s,j);if(combining(c))j=utf8.next(s,j);else if(c===8205){j=utf8.next(s,j);if(j>=s.length)break;var n=cp(s,j);if(n===10||n===13)break;j=utf8.next(s,j);}else break;}return j;}
function bound(s,i){i=Math.max(0,Math.min(s.length,Math.floor(Number(i)||0)));var j=0,k;while(j<i){k=next(s,j);if(k>i)return j;j=k;}return j;}
function prev(s,i){i=bound(s,i);if(i<=0)return 0;var j=0,k;while(j<i){k=next(s,j);if(k>=i)return j;j=k;}return 0;}
export default {cp:cp,combining:combining,next:next,bound:bound,prev:prev};

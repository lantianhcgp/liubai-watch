import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../entry/src/main/js/MainAbility/',import.meta.url));
const layout=loadFile(root+'/common/layout.js',{});
function loadFile(file,imports){let result;const code=fs.readFileSync(file,'utf8').replace(/^import (\w+) from ['"]([^'"]+)['"];?$/gm,(_,n,p)=>'var '+n+'=imports['+JSON.stringify(p)+'];').replace('export default','result=');const c={imports,result,console,setTimeout,clearTimeout,Date,Math,JSON};vm.runInNewContext(code,c);return c.result;}
function fixture(name='index',params={},options={}){
 const calls=[],pending=[],readyPending=[];const settings=options.settings||{};let draft=options.draft||null;
 const store={init(cb){calls.push(['init']);cb(null);},list(q,cb){calls.push(['list',q]);pending.push(cb);},draftGet(cb){calls.push(['draftGet']);cb(null,draft);},draftPut(d,cb){calls.push(['draftPut',d]);draft=d;cb(null);},draftClear(cb){calls.push(['draftClear']);draft=null;cb(null);},load(id,cb){calls.push(['load',id]);cb(null,{id,body:'complete body',pinned:false,revision:1});},flag(id,f,cb){calls.push(['flag',id,f]);cb(null);},settingGet(k,cb){cb(null,settings[k]||null);},settingPut(k,v,cb){calls.push(['settingPut',k,v]);settings[k]=v;cb(null);}};
 const info=options.info===undefined?{windowWidth:412,windowHeight:484,screenShape:'rect'}:options.info;
 const shell={init(p,cb){p.ready=false;try{layout.valid(info);}catch(e){p.message='device unavailable';return;}p.w=info.windowWidth;p.h=info.windowHeight;p.ready=true;cb(info);},ensure(p,cb){if(options.waitReady)readyPending.push(cb);else cb(options.readyError||null);},params(){return params;},nav(p,n,v){calls.push(['nav',n,v]);},focus(){},clear(){}};
 const utf8=loadFile(root+'/common/utf8.js',{}),session=loadFile(root+'/common/session.js',{'./utf8':utf8});
 const realPut=session.clipboardPut;session.clipboardPut=s=>{calls.push(['clipboard',s]);return realPut(s);};
 if(params.mode==='tool'||params.mode==='exit')session.set(options.session===undefined?{id:params.id||'',text:'complete body',cursor:4,type:2,pinyin:'zh',open:false,viewAnchor:2,created:123,original:'base',revision:2}:options.session);
 const file=root+'/common/list-page.js';assert.ok(fs.existsSync(file),'native list controller is not implemented');
 const list=loadFile(file,{'./store-page':store,'./shell':shell,'./layout':layout});
 const pageFile=root+'/pages/'+name+'/'+name+'.js';assert.ok(fs.existsSync(pageFile),name+' native page missing');
 const p=loadFile(pageFile,{'../../common/list-page':list,'../../common/store-page':store,'../../common/shell':shell,'../../common/layout':layout,'../../common/session':session});Object.assign(p,JSON.parse(JSON.stringify(p.data)));p.onInit();return {p,store,shell,list,calls,pending,session,readyPending,settings};
}
const meta=(id,date='2026-11-01')=>({id,date,time:'12:00',created:1,title:'Title '+id,preview:'short preview',pinned:false,deleted:false,revision:1,bytes:20});
test('lists request bounded metadata and never load record body',()=>{const f=fixture();assert.equal(f.calls[0][0],'list');assert.equal(f.calls[0][1].limit,3);assert.equal(f.calls[0][1].filter,'all');f.pending.shift()(null,{items:[meta('a'),meta('b'),meta('c')],hasMore:true});assert.equal(f.p.rows.length,3);assert.equal(f.p.hasMore,true);assert.ok(f.p.rows.every(x=>x.body===undefined));assert.equal(f.calls.filter(c=>c[0]==='load').length,0);});
test('old filter callback cannot paint over fresh pinned query',()=>{const f=fixture();const old=f.pending.shift();f.p.toggleFilter();assert.equal(f.calls.at(-1)[1].filter,'pinned');f.pending.shift()(null,{items:[meta('pin')],hasMore:false});old(null,{items:[meta('old')],hasMore:true});assert.equal(f.p.rows[0].id,'pin');});
test('pagination replaces rows; failure preserves last page, retry never skips',()=>{const f=fixture();f.pending.shift()(null,{items:[meta('a'),meta('b'),meta('c')],hasMore:true});f.p.next();assert.equal(f.calls.at(-1)[1].offset,3);f.pending.shift()(new Error('disk error'));assert.equal(f.p.offset,0);assert.equal(f.p.rows[0].id,'a');assert.ok(f.p.message);f.p.next();assert.equal(f.calls.at(-1)[1].offset,3);f.pending.shift()(null,{items:[meta('d')],hasMore:false});assert.equal(f.p.offset,3);assert.equal(f.p.rows.length,1);f.p.prev();assert.equal(f.calls.at(-1)[1].offset,0);});
test('malformed store response cannot claim empty or successful list',()=>{const f=fixture();f.pending.shift()(null,{items:[{...meta('a'),body:'forbidden'}],hasMore:false});assert.ok(f.p.message);assert.equal(f.p.rows.length,0);});
test('destroyed page ignores late I/O',()=>{const f=fixture();const cb=f.pending.shift();f.p.onDestroy();cb(null,{items:[meta('late')],hasMore:false});assert.equal(f.p.rows.length,0);});
test('hide and show keep the list page alive until destroy',()=>{const f=fixture();const cb=f.pending.shift();f.p.onHide();assert.equal(f.p.alive,true);f.p.onShow();cb(null,{items:[meta('a')],hasMore:false});assert.equal(f.p.rows.length,1);assert.equal(f.p.rows[0].id,'a');f.p.onDestroy();assert.equal(f.p.alive,false);});
test('list actions are inert before readiness and after destroy',()=>{const f=fixture('index',{}, {waitReady:true});f.p.hasMore=true;f.p.hasPrev=true;f.p.next();f.p.prev();f.p.open({id:'a'});assert.equal(f.calls.length,0);f.readyPending.shift()(null);assert.equal(f.calls.length,1);const cb=f.pending.shift();f.p.onDestroy();f.p.rows=[meta('a')];f.p.hasMore=true;f.p.hasPrev=true;const before=f.calls.length;f.p.next();f.p.prev();f.p.open({id:'a'});assert.equal(f.calls.length,before);cb(null,{items:[meta('b')],hasMore:false});assert.equal(f.p.rows[0].id,'a');});
test('month navigation refuses before readiness',()=>{const f=fixture('history',{}, {waitReady:true});f.p.monthPrev();f.p.monthNext();f.p.open({id:'2026-11-01',date:'2026-11-01'});assert.equal(f.calls.length,0);});
test('broken empty draft object never opens editor',()=>{const f=fixture('menu',{mode:'app'});f.store.draftGet=cb=>cb(null,{});f.p.choose('draft');assert.ok(f.p.message);assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);});
test('device unavailable leaves loading state, never fake width',()=>{const f=fixture();f.p.onDestroy();f.shell.init=(p)=>{p.ready=false;p.message='device unavailable';};f.p.w=0;f.p.onInit();assert.equal(f.p.ready,false);assert.equal(f.p.w,0);});
test('valid-but-unfittable window keeps list and menu failed and retryable without fake geometry',()=>{const info={windowWidth:100,windowHeight:100,screenShape:'rect'};const f=fixture('index',{}, {info});assert.equal(f.p.ready,false);assert.equal(f.p.w,0);assert.equal(f.p.h,0);assert.match(f.p.message,/尺寸不可用/);assert.equal(f.calls.length,0);const m=fixture('menu',{mode:'app'}, {info});assert.equal(m.p.ready,false);assert.equal(m.p.w,0);assert.equal(m.p.info,null);assert.match(m.p.message,/尺寸不可用/);assert.equal(m.calls.length,0);m.p.mode='app';m.p.onInit();assert.equal(m.p.ready,false);const r=fixture('menu',{mode:'app'});assert.equal(r.p.allowed,true);r.shell.init=(p,cb)=>cb(info);r.p.onShow();assert.equal(r.p.ready,false);assert.equal(r.p.allowed,false);assert.equal(r.p.info,null);assert.match(r.p.message,/尺寸不可用/);});
test('date math validates source tokens and year rollover',()=>{const f=fixture();assert.equal(f.list.shiftMonth('2026-12',1),'2027-01');assert.equal(f.list.shiftMonth('2026-01',-1),'2025-12');assert.throws(()=>f.list.shiftMonth('2026-1',1));assert.throws(()=>f.list.validDay('2026-02-30'));});
test('day page preserves multiple records and date filter',()=>{const f=fixture('day',{day:'2026-11-01'});assert.equal(f.calls[0][1].filter,'day');assert.equal(f.calls[0][1].day,'2026-11-01');f.pending.shift()(null,{items:[meta('a'),meta('b')],hasMore:false});assert.equal(f.p.rows.length,2);f.p.open(f.p.rows[1]);assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'b'}]);});
test('trash failure does not navigate or drop recoverable metadata',()=>{const f=fixture('trash');f.pending.shift()(null,{items:[{...meta('a'),deleted:true}],hasMore:false});f.store.flag=(id,flags,cb)=>cb(new Error('disk full'));f.p.open(f.p.rows[0]);assert.equal(f.calls.filter(c=>c[0]==='nav').length,0);assert.equal(f.p.rows[0].id,'a');assert.ok(f.p.message);});
test('delete confirmation is required, failures remain visible, double taps fenced',()=>{const f=fixture('menu',{mode:'record',id:'a'});f.p.choose('delete-confirm');assert.equal(f.calls.filter(c=>c[0]==='flag').length,0);assert.equal(f.calls.at(-1)[2].mode,'confirm');const c=fixture('menu',{mode:'confirm',id:'a'});let done;c.store.flag=(id,flags,cb)=>{c.calls.push(['flag',id,flags]);done=cb;};c.p.choose('delete');c.p.choose('delete');assert.equal(c.calls.filter(x=>x[0]==='flag').length,1);done(new Error('disk full'));assert.ok(c.p.message);assert.equal(c.calls.filter(x=>x[0]==='nav').length,0);});
test('copy uses full body only once, application clipboard, never router body',()=>{const f=fixture('menu',{mode:'record',id:'a'});f.p.choose('copy');assert.equal(f.calls.filter(x=>x[0]==='load').length,1);assert.equal(f.calls.find(x=>x[0]==='clipboard')[1],'complete body');for(const c of f.calls.filter(x=>x[0]==='nav'))assert.equal(c[2].body,undefined);});
test('read options preserve exact original operation order',()=>{const f=fixture('menu',{mode:'read',id:'a',anchor:17,revision:2});assert.deepEqual(Array.from(f.p.rows,x=>x.action),['reader-start','edit','record']);assert.deepEqual(Array.from(f.p.fonts,x=>x.key),['compact','normal','large']);f.p.choose('edit');assert.equal(f.calls.at(-1)[1],'edit');assert.equal(f.calls.at(-1)[2].id,'a');assert.equal(f.calls.at(-1)[2].anchor,17);});
test('tool and exit use the real parent edit action tokens without mutating session',()=>{const modes={tool:['left','right','home','end','type','copy','paste'],exit:['continue','draft','discard','save']};const parent=fs.readFileSync(root+'/pages/edit/edit.js','utf8');for(const mode of Object.keys(modes)){const f=fixture('menu',{mode,id:'a'});assert.deepEqual(Array.from(f.p.rows,x=>x.action),modes[mode]);for(const action of modes[mode]){const q=fixture('menu',{mode,id:'a'}),s=q.session.get(),before=JSON.stringify(s);q.p.choose(action);const nav=q.calls.at(-1);assert.equal(nav[0],'nav');assert.equal(nav[1],'edit');assert.equal(nav[2].id,'a');assert.equal(nav[2].action,action==='continue'?'':action);if(action!=='continue')assert.ok(parent.includes("a==='"+action+"'"),action+' must exist in parent edit');assert.equal(nav[2].body,undefined);assert.equal(nav[2].text,undefined);assert.equal(q.session.get(),s);assert.equal(JSON.stringify(s),before);assert.equal(q.calls.filter(x=>['load','save','draftPut','draftClear'].includes(x[0])).length,0);}}});
test('list initialization waits for app readiness and never reinitializes store',()=>{const f=fixture('index',{}, {waitReady:true});assert.equal(f.calls.length,0);assert.equal(f.readyPending.length,1);assert.equal(f.p.loading,true);f.p.toggleFilter();assert.equal(f.calls.length,0);f.readyPending.shift()(null);assert.equal(f.calls.length,1);assert.equal(f.calls[0][0],'list');});
test('readiness failure remains visible and retry waits again without store init',()=>{const f=fixture('index',{}, {waitReady:true});f.readyPending.shift()(new Error('init failed'));assert.ok(f.p.message);assert.equal(f.calls.length,0);f.p.retry();assert.equal(f.readyPending.length,1);f.readyPending.shift()(null);assert.equal(f.calls[0][0],'list');});
test('destroy and repeated init reject stale readiness callbacks',()=>{const f=fixture('index',{}, {waitReady:true});const first=f.readyPending.shift();f.p.onInit();const second=f.readyPending.shift();first(null);assert.equal(f.calls.length,0);f.p.onDestroy();second(null);assert.equal(f.calls.length,0);});
test('menu cannot dispatch writes or navigation before readiness',()=>{const f=fixture('menu',{mode:'confirm',id:'a'},{waitReady:true});f.p.choose('delete');assert.equal(f.calls.length,0);f.readyPending.shift()(null);f.p.choose('delete');assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(x=>x[0]==='flag'))),['flag','a',{deleted:true}]);assert.equal(f.calls.at(-1)[1],'index');});
test('read font controls preserve anchor and persist object via public callback',()=>{const f=fixture('menu',{mode:'read',id:'a',anchor:17,revision:2,font:'normal'});assert.equal(f.calls.filter(x=>x[0]==='load').length,0);f.p.setFont('large');assert.equal(f.p.font,'large');assert.equal(f.settings['read-a'].font,'large');assert.equal(f.settings['read-a'].anchor,17);assert.equal(f.settings['read-a'].revision,2);assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);f.p.back();assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'a',anchor:17,font:'large'}]);const g=fixture('menu',{mode:'read',id:'a',anchor:17});g.p.choose('reader-start');assert.equal(g.calls.at(-1)[2].anchor,0);assert.equal(g.calls.at(-1)[2].fromStart,true);});
test('font write failure retains old selection and record pin failure retains options',()=>{const f=fixture('menu',{mode:'read',id:'a',font:'normal'});f.store.settingPut=(k,v,cb)=>cb(new Error('disk full'));f.p.setFont('large');assert.equal(f.p.font,'normal');assert.ok(f.p.message);assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);const g=fixture('menu',{mode:'record',id:'a'});g.store.flag=(id,v,cb)=>cb(new Error('disk full'));g.p.choose('pin');assert.ok(g.p.message);assert.equal(g.calls.filter(x=>x[0]==='nav').length,0);});
test('app draft uses only id and draft flag; missing or broken draft never opens empty editor',()=>{const f=fixture('menu',{mode:'app'},{draft:{id:'a',body:'full draft',text:'full draft',pinyin:'zh'}});f.p.choose('draft');assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','edit',{id:'a',draft:true}]);const g=fixture('menu',{mode:'app'});g.p.choose('draft');assert.ok(g.p.message);assert.equal(g.calls.filter(x=>x[0]==='nav').length,0);g.store.draftGet=cb=>cb(new Error('disk error'));g.p.choose('draft');assert.equal(g.calls.filter(x=>x[0]==='nav').length,0);});
test('copy and pin failures or double taps never produce false success',()=>{const f=fixture('menu',{mode:'record',id:'a'});let done;f.store.load=(id,cb)=>{f.calls.push(['load',id]);done=cb;};f.p.choose('copy');f.p.choose('copy');assert.equal(f.calls.filter(x=>x[0]==='load').length,1);done(new Error('disk failure'));assert.ok(f.p.message);assert.equal(f.session.clipboardGet(),'');assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);const g=fixture('menu',{mode:'record',id:'a'});g.p.choose('pin');assert.deepEqual(JSON.parse(JSON.stringify(g.calls.find(x=>x[0]==='flag'))),['flag','a',{pinned:true}]);});
test('failed menu operations retry through real callbacks and clear stale errors',()=>{
 const font=fixture('menu',{mode:'read',id:'a',anchor:17,revision:2,font:'normal'});
 let put=0;font.store.settingPut=(k,v,cb)=>{font.calls.push(['settingPut',k,v]);if(put++===0)return cb(new Error('disk full'));font.settings[k]=v;cb(null);};
 font.p.setFont('large');assert.equal(font.p.font,'normal');assert.match(font.p.message,/disk full/);assert.equal(font.calls.filter(x=>x[0]==='nav').length,0);
 font.p.setFont('large');assert.equal(font.p.font,'large');assert.equal(font.p.message,'');assert.equal(font.settings['read-a'].font,'large');assert.equal(font.settings['read-a'].anchor,17);assert.equal(font.settings['read-a'].revision,2);
 const copy=fixture('menu',{mode:'record',id:'a'});
 let load=0;copy.store.load=(id,cb)=>{copy.calls.push(['load',id]);if(load++===0)return cb(new Error('read failed'));cb(null,{id,body:'complete body',pinned:false,revision:1});};
 copy.p.choose('copy');assert.match(copy.p.message,/read failed/);assert.equal(copy.session.clipboardGet(),'');assert.equal(copy.calls.filter(x=>x[0]==='nav').length,0);
 copy.p.choose('copy');assert.equal(copy.session.clipboardGet(),'complete body');assert.equal(copy.calls.at(-1)[1],'read');
 const pin=fixture('menu',{mode:'record',id:'a'});
 let flag=0;pin.store.flag=(id,flags,cb)=>{pin.calls.push(['flag',id,flags]);if(flag++===0)return cb(new Error('write failed'));cb(null);};
 pin.p.choose('pin');assert.match(pin.p.message,/write failed/);assert.equal(pin.calls.filter(x=>x[0]==='nav').length,0);
 pin.p.choose('pin');assert.equal(pin.calls.filter(x=>x[0]==='flag').length,2);assert.equal(pin.calls.at(-1)[1],'read');
 const del=fixture('menu',{mode:'confirm',id:'a'});
 let dflag=0;del.store.flag=(id,flags,cb)=>{del.calls.push(['flag',id,flags]);if(dflag++===0)return cb(new Error('write failed'));cb(null);};
 del.p.choose('delete');assert.match(del.p.message,/write failed/);assert.equal(del.calls.filter(x=>x[0]==='nav').length,0);
 del.p.choose('delete');assert.equal(del.calls.filter(x=>x[0]==='flag').length,2);assert.equal(del.calls.at(-1)[1],'index');
 const draft=fixture('menu',{mode:'app'});
 let get=0;draft.store.draftGet=(cb)=>{draft.calls.push(['draftGet']);if(get++===0)return cb(new Error('draft read failed'));cb(null,{id:'a',body:'full draft',text:'full draft',pinyin:''});};
 draft.p.choose('draft');assert.match(draft.p.message,/draft read failed/);assert.equal(draft.calls.filter(x=>x[0]==='nav').length,0);
 draft.p.choose('draft');assert.deepEqual(JSON.parse(JSON.stringify(draft.calls.at(-1))),['nav','edit',{id:'a',draft:true}]);
});
test('tool missing cached session or wrong id refuses action rather than loading saved body',()=>{for(const s of [null,{id:'b',text:'unsaved'}]){const f=fixture('menu',{mode:'tool',id:'a'},{session:s});f.p.choose('left');assert.ok(f.p.message);assert.equal(f.calls.length,0);}});
test('menu async operations ignore destroyed page results',()=>{const f=fixture('menu',{mode:'record',id:'a'});let done;f.store.load=(id,cb)=>{done=cb;};f.p.choose('copy');f.p.onDestroy();done(null,{id:'a',body:'late',pinned:false});assert.equal(f.session.clipboardGet(),'');assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);});
test('menu invalid params and invalid device never fabricate a ready page',()=>{for(const info of [null,{windowWidth:0,windowHeight:484,screenShape:'rect'},{windowWidth:412,windowHeight:NaN,screenShape:'rect'}]){const f=fixture('menu',{mode:'app'},{info});assert.equal(f.p.ready,false);assert.equal(f.p.w,0);assert.ok(f.p.message);assert.equal(f.calls.length,0);}const f=fixture('menu',{mode:'unknown'});assert.equal(f.p.ready,false);assert.ok(f.p.message);});
test('menu geometry is safe on rectangular and round device inputs and all hits are 44+',()=>{for(const [w,h,screenShape] of [[412,484,'rect'],[336,480,'rect'],[280,456,'rect'],[454,454,'circle'],[390,390,'circle']])for(const mode of ['app','read','record','confirm','tool','exit']){const f=fixture('menu',{mode,id:'a'},{info:{windowWidth:w,windowHeight:h,screenShape}});assert.equal(f.p.ready,true);assert.ok(f.p.rowH>=50);assert.ok(f.p.hit>=44);assert.ok(f.p.fontW>=44);assert.ok(f.p.listY+f.p.listH<=f.p.dockY);assert.ok(f.p.dockY+f.p.hit<=h);assert.ok(f.p.contentX>=0);assert.ok(f.p.contentX+f.p.contentW<=w);const b=layout.shapeBand(w,h,screenShape==='circle',f.p.listY,f.p.listY+f.p.listH,0);assert.ok(f.p.contentX>=b.x);assert.ok(f.p.contentX+f.p.contentW<=b.x+b.width);}});
test('all page templates use legal native tags, ASCII text bindings and 44+ geometry',()=>{for(const n of ['index','history','day','trash','menu']){const f=fixture(n,n==='day'?{day:'2026-11-01'}:{});assert.ok(f.p.hit>=44);const h=fs.readFileSync(root+'/pages/'+n+'/'+n+'.hml','utf8');const css=fs.readFileSync(root+'/pages/'+n+'/'+n+'.css','utf8');assert.doesNotMatch(h,/[^\x00-\x7f]/);for(const m of h.matchAll(/<\/?([a-z][\w-]*)/g))assert.ok(['stack','div','text','list','list-item','image'].includes(m[1]),m[1]);assert.match(css,/HYQiHei-65S/);assert.match(css,/#060808/);assert.match(h,/ref="crown"/);}});
test('tool clipboard menu lists newest entries and pastes only the selected valid index',()=>{
 const f=fixture('menu',{mode:'clipboard',id:'a'});
 f.session.clipboardPut('\u65e7\u6761\u76ee\n\u7b2c\u4e8c\u884c');f.session.clipboardPut('\u65b0\u6761\u76ee');
 f.session.set({id:'a',text:'draft body',cursor:0,type:0,pinyin:'',open:true});
 f.p.retry();
 assert.equal(f.p.ready,true);assert.equal(f.p.allowed,true);
 assert.deepEqual(Array.from(f.p.rows,x=>x.action),['paste:0','paste:1']);
 assert.deepEqual(Array.from(f.p.rows,x=>x.title),['\u65b0\u6761\u76ee','\u65e7\u6761\u76ee\n\u7b2c\u4e8c\u884c']);
 const before=JSON.stringify(f.session.get());
 let navs=f.calls.filter(x=>x[0]==='nav').length;
 f.p.choose('paste:2');assert.ok(f.p.message);assert.equal(f.calls.filter(x=>x[0]==='nav').length,navs);
 f.p.choose('paste:1x');assert.equal(f.calls.filter(x=>x[0]==='nav').length,navs);
 f.p.choose('paste:1');
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','edit',{id:'a',action:'paste:1'}]);
 assert.equal(JSON.stringify(f.session.get()),before);
 assert.equal(f.calls.filter(x=>['load','save','draftPut','draftClear'].includes(x[0])).length,0);
 f.session.set({id:'b',text:'other'});
 const stale=f.calls.filter(x=>x[0]==='nav').length;
 f.p.choose('paste:0');assert.match(f.p.message,/\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);assert.equal(f.calls.filter(x=>x[0]==='nav').length,stale);
});
test('clipboard rows count LF, CRLF and lone CR line breaks with equal height',()=>{
 const lines=['one','two','three','four'];
 const expected=lines.length*22*1.4+20;
 for(const sep of ['\n','\r\n','\r']){
  const f=fixture('menu',{mode:'clipboard',id:'a'});
  f.session.clipboardPut(lines.join(sep));
  f.p.retry();
  assert.equal(f.p.rows.length,1);
  assert.equal(f.p.displayRows.length,1);
  assert.ok(Math.abs(f.p.displayRows[0].height-expected)<1e-6,'height for separator '+JSON.stringify(sep));
  assert.ok(Math.abs(f.p.displayRows[0].textH-(expected-20))<1e-6);
 }
 const g=fixture('menu',{mode:'clipboard',id:'a'});
 g.session.clipboardPut('short');
 g.p.retry();
 assert.equal(g.p.displayRows[0].height,70);
});
test('record copy over clipboard limit stays on menu with a real failure message',()=>{
 const f=fixture('menu',{mode:'record',id:'a'});
 f.store.load=(id,cb)=>cb(null,{id,body:'x'.repeat(3073),pinned:false});
 f.p.choose('copy');
 assert.equal(f.session.clipboardValues().length,0);
 assert.equal(f.p.busy,false);
 assert.match(f.p.message,/\u590d\u5236\u8d85\u51fa\u5e94\u7528\u5185\u4e0a\u9650/);
 assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
 const g=fixture('menu',{mode:'clipboard',id:'a'});
 assert.equal(g.p.empty,true);
 assert.equal(g.p.rows.length,0);
 assert.equal(g.p.displayRows.length,0);
});
export {fixture,loadFile,root};
test('month switch failure drops stale day rows and blocks stale paging until retry',()=>{
  const f=fixture('history',{month:'2026-12'});
  f.pending.shift()(null,{items:[meta('d1','2026-12-01'),meta('d2','2026-12-02'),meta('d3','2026-12-03'),meta('d4','2026-12-04'),meta('d5','2026-12-05')],hasMore:false});
  assert.equal(f.p.days.length,5);
  assert.equal(f.p.hasMore,true);
  f.p.monthPrev();
  assert.equal(f.p.month,'2026-11');
  assert.equal(f.p.monthLabel,'2026 年 11 月');
  f.pending.shift()(new Error('disk error'));
  assert.equal(f.p.rows.length,0);
  assert.equal(f.p.days.length,0);
  assert.equal(f.p.hasMore,false);
  assert.equal(f.p.hasPrev,false);
  assert.ok(f.p.message);
  const before=f.calls.length;
  f.p.next();f.p.prev();
  assert.equal(f.calls.length,before);
  f.p.retry();
  assert.equal(f.calls.length,before+1);
  assert.equal(f.calls.at(-1)[1].month,'2026-11');
  f.pending.shift()(null,{items:[meta('n1','2026-11-05')],hasMore:false});
  assert.equal(f.p.days.length,1);
  assert.equal(f.p.rows[0].id,'2026-11-05');
  assert.equal(f.p.message,'');
});
test('month navigation refuses out-of-range years without throwing or querying',()=>{
  const low=fixture('history',{month:'0001-01'});
  low.pending.shift()(null,{items:[],hasMore:false});
  const lowCalls=low.calls.length;
  low.p.monthPrev();
  assert.equal(low.p.month,'0001-01');
  assert.equal(low.p.monthLabel,'1 年 1 月');
  assert.match(low.p.message,/超出/);
  assert.equal(low.calls.length,lowCalls);
  const high=fixture('history',{month:'9999-12'});
  high.pending.shift()(null,{items:[],hasMore:false});
  const highCalls=high.calls.length;
  high.p.monthNext();
  assert.equal(high.p.month,'9999-12');
  assert.equal(high.p.monthLabel,'9999 年 12 月');
  assert.match(high.p.message,/超出/);
  assert.equal(high.calls.length,highCalls);
});
test('leap-year day validation and month rollover boundaries are exact',()=>{
 const f=fixture();
 assert.equal(f.list.validDay('2024-02-29'),'2024-02-29');
 assert.equal(f.list.validDay('2000-02-29'),'2000-02-29');
 assert.equal(f.list.validDay('2024-04-30'),'2024-04-30');
 assert.equal(f.list.validDay('2024-12-31'),'2024-12-31');
 for(const bad of ['2023-02-29','1900-02-29','2100-02-29','2024-02-30','2024-04-31','2024-01-00','2024-00-10','2024-13-01','0000-02-29','2024-2-29','2024-02-29x',null,undefined,'']){
  assert.throws(()=>f.list.validDay(bad),'must reject '+JSON.stringify(bad));
 }
 assert.equal(f.list.shiftMonth('2024-02',1),'2024-03');
 assert.equal(f.list.shiftMonth('2024-03',-1),'2024-02');
 assert.equal(f.list.shiftMonth('2023-12',1),'2024-01');
 assert.equal(f.list.shiftMonth('2024-01',-1),'2023-12');
 assert.equal(f.list.shiftMonth('0001-01',1),'0001-02');
 assert.equal(f.list.shiftMonth('9999-12',-1),'9999-11');
 assert.throws(()=>f.list.shiftMonth('2024-02',2));
 assert.throws(()=>f.list.shiftMonth('0001-01',-1));
 assert.throws(()=>f.list.shiftMonth('9999-12',1));
});
test('history month aggregates leap day across store pages and paginates by day',()=>{
 const f=fixture('history',{month:'2024-02'});
 assert.equal(f.calls[0][0],'list');
 assert.equal(f.calls[0][1].offset,0);
 assert.equal(f.calls[0][1].limit,12);
 assert.equal(f.calls[0][1].filter,'month');
 assert.equal(f.calls[0][1].month,'2024-02');
 const page1=[];
 for(const day of ['29','28','27','26','25','24'])for(const n of ['a','b'])page1.push(meta('p1-'+day+n,'2024-02-'+day));
 f.pending.shift()(null,{items:page1,hasMore:true});
 assert.equal(f.calls.length,2);
 assert.equal(f.calls[1][1].offset,12);
 assert.equal(f.calls[1][1].month,'2024-02');
 assert.equal(f.p.days.length,0,'month is not painted until the final page arrives');
 f.pending.shift()(null,{items:[meta('p2-01','2024-02-01')],hasMore:false});
 assert.deepEqual(Array.from(f.p.days,x=>x.date),['2024-02-29','2024-02-28','2024-02-27','2024-02-26','2024-02-25','2024-02-24','2024-02-01']);
 assert.equal(f.p.days[0].num,'29');
 assert.equal(f.p.days[0].title,'02 月 29 日');
 assert.equal(f.p.days[0].count,2);
 assert.match(f.p.days[0].meta,/^2 \u6761 \u00b7 /);
 const slots=f.p.slots;
 assert.equal(f.p.rows.length,slots);
 assert.equal(f.p.rows[0].date,'2024-02-29');
 assert.equal(f.p.hasPrev,false);
 assert.equal(f.p.hasMore,true);
 const seen=[];
 for(let guard=0;guard<20&&f.p.rows.length;guard++){
  for(const r of f.p.rows)seen.push(r.date);
  if(!f.p.hasMore)break;
  f.p.next();
 }
 assert.deepEqual(seen,Array.from(f.p.days,x=>x.date));
 assert.equal(f.p.hasMore,false);
 f.p.prev();
 assert.equal(f.p.hasPrev,true);
 f.p.open(f.p.rows[0]);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','day',{day:f.p.rows[0].date,month:'2024-02'}]);
});
test('history rejects impossible metadata dates and mismatched month pages honestly',()=>{
 const impossible=fixture('history',{month:'2023-02'});
 impossible.pending.shift()(null,{items:[meta('bad','2023-02-29')],hasMore:false});
 assert.equal(impossible.p.days.length,0);
 assert.equal(impossible.p.rows.length,0);
 assert.ok(impossible.p.message);
 const mismatch=fixture('history',{month:'2024-02'});
 mismatch.pending.shift()(null,{items:[meta('x','2024-03-01')],hasMore:true});
 assert.equal(mismatch.p.days.length,0);
 assert.ok(mismatch.p.message);
 assert.equal(mismatch.calls.length,1,'mismatched month page must not continue scanning');
 const short=fixture('history',{month:'2024-02'});
 short.pending.shift()(null,{items:[meta('y','2024-02-29')],hasMore:true});
 assert.equal(short.p.days.length,0);
 assert.ok(short.p.message);
 assert.equal(short.calls.length,1,'short hasMore page must not continue scanning');
});
test('day and history pages reject invalid calendar parameters without querying store',()=>{
 for(const day of ['2023-02-29','1900-02-29','2024-02-30','2024-04-31','2024-13-01','2024-00-01','2024-02-29x','']){
  const f=fixture('day',{day,month:'2024-02'});
  assert.equal(f.p.ready,false,day);
  assert.equal(f.p.w,0);
  assert.equal(f.p.rows.length,0);
  assert.match(f.p.message,/\u65e5\u671f\u53c2\u6570\u65e0\u6548/);
  assert.equal(f.calls.length,0,day+' must not query store');
  f.p.next();f.p.prev();f.p.open({id:'x',date:day});
  assert.equal(f.calls.length,0);
 }
 for(const month of ['2024-13','2024-00','0000-01','2024-2','2024-02x']){
  const f=fixture('history',{month});
  assert.equal(f.p.ready,false,month);
  assert.equal(f.p.w,0);
  assert.equal(f.p.days.length,0);
  assert.match(f.p.message,/\u65e5\u671f\u53c2\u6570\u65e0\u6548/);
  assert.equal(f.calls.length,0,month+' must not query store');
 }
 const defaulted=fixture('history',{});
 assert.equal(defaulted.p.ready,true);
 assert.equal(defaulted.p.month,defaulted.p.today.slice(0,7));
 assert.equal(defaulted.calls[0][1].month,defaulted.p.month);
 const leap=fixture('day',{day:'2024-02-29',month:'2024-02'});
 assert.equal(leap.p.ready,true);
 assert.equal(leap.calls[0][1].filter,'day');
 assert.equal(leap.calls[0][1].day,'2024-02-29');
 assert.equal(leap.p.monthLabel,'2024 \u5e74 2 \u6708');
 leap.pending.shift()(null,{items:[meta('l1','2024-02-29')],hasMore:false});
 assert.equal(leap.p.rows.length,1);
 leap.p.back();
 assert.deepEqual(JSON.parse(JSON.stringify(leap.calls.at(-1))),['nav','history',{month:'2024-02'}]);
});
test('history month navigation crosses leap February and March while clearing old days',()=>{
 const f=fixture('history',{month:'2024-02'});
 f.pending.shift()(null,{items:[meta('a','2024-02-29')],hasMore:false});
 assert.deepEqual(Array.from(f.p.days,x=>x.date),['2024-02-29']);
 f.p.monthNext();
 assert.equal(f.p.month,'2024-03');
 assert.equal(f.p.monthLabel,'2024 \u5e74 3 \u6708');
 assert.equal(f.p.days.length,0,'old month days are cleared while loading');
 assert.equal(f.p.rows.length,0);
 assert.equal(f.calls.at(-1)[1].month,'2024-03');
 f.pending.shift()(null,{items:[meta('b','2024-03-31'),meta('c','2024-03-01')],hasMore:false});
 assert.deepEqual(Array.from(f.p.days,x=>x.date),['2024-03-31','2024-03-01']);
 assert.equal(f.p.days[0].num,'31');
 f.p.monthPrev();
 assert.equal(f.p.month,'2024-02');
 assert.equal(f.p.monthLabel,'2024 \u5e74 2 \u6708');
 assert.equal(f.calls.at(-1)[1].month,'2024-02');
 f.pending.shift()(null,{items:[meta('a','2024-02-29')],hasMore:false});
 assert.deepEqual(Array.from(f.p.days,x=>x.date),['2024-02-29']);
});
test('filter switch failure resets pagination flags so stale offsets are never requested',()=>{
  const f=fixture();
  f.pending.shift()(null,{items:[meta('a'),meta('b'),meta('c')],hasMore:true});
  assert.equal(f.p.hasMore,true);
  f.p.toggleFilter();
  assert.equal(f.calls.at(-1)[1].filter,'pinned');
  assert.equal(f.calls.at(-1)[1].offset,0);
  f.pending.shift()(new Error('disk error'));
  assert.equal(f.p.rows.length,0);
  assert.equal(f.p.hasMore,false);
  assert.equal(f.p.hasPrev,false);
  assert.ok(f.p.message);
  const before=f.calls.length;
  f.p.next();f.p.prev();
  assert.equal(f.calls.length,before);
  f.p.retry();
  assert.equal(f.calls.at(-1)[1].filter,'pinned');
  assert.equal(f.calls.at(-1)[1].offset,0);
  f.pending.shift()(null,{items:[meta('pin')],hasMore:false});
  assert.equal(f.p.rows.length,1);
  assert.equal(f.p.filter,'pinned');
});
test('menu sanitizes anchor and revision before settings writes and navigation',()=>{
 const cases=[[3.9,2.7,3,2],[-5,-1,0,0],['17','2',0,0],[NaN,Infinity,0,0],[12,3,12,3]];
 for(const [rawAnchor,rawRev,anchor,rev] of cases){
  const f=fixture('menu',{mode:'read',id:'a',anchor:rawAnchor,revision:rawRev,font:'normal'});
  assert.equal(f.p.anchor,anchor);
  assert.equal(f.p.revision,rev);
  f.p.setFont('large');
  assert.equal(f.settings['read-a'].font,'large');
  assert.equal(f.settings['read-a'].anchor,anchor);
  assert.equal(f.settings['read-a'].revision,rev);
  f.p.choose('edit');
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','edit',{id:'a',anchor:anchor}]);
  f.p.choose('record');
  const nav=f.calls.at(-1);
  assert.equal(nav[1],'menu');
  assert.equal(nav[2].anchor,anchor);
  assert.equal(nav[2].revision,rev);
  f.p.back();
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'a',anchor:anchor,font:'large'}]);
 }
 const g=fixture('menu',{mode:'record',id:'a',anchor:9.8,revision:4});
 g.p.choose('pin');
 assert.deepEqual(JSON.parse(JSON.stringify(g.calls.find(x=>x[0]==='flag'))),['flag','a',{pinned:true}]);
 assert.equal(g.calls.at(-1)[1],'read');
 assert.equal(g.calls.at(-1)[2].anchor,9);
 const h=fixture('menu',{mode:'record',id:'a'});
 h.p.setFont('large');
 assert.equal(h.calls.filter(x=>x[0]==='settingPut').length,0);
 assert.equal(h.p.font,'normal');
 const k=fixture('menu',{mode:'read',id:'a',font:'normal'});
 k.p.setFont('huge');
 assert.equal(k.calls.filter(x=>x[0]==='settingPut').length,0);
 assert.equal(k.p.font,'normal');
});
test('menu invalid mode clears stale geometry and loading before retry',()=>{
 const f=fixture('menu',{mode:'app'});
 assert.equal(f.p.ready,true);
 assert.notEqual(f.p.w,0);assert.notEqual(f.p.info,null);
 const before=f.calls.length;
 f.p.params.mode='bogus';
 f.p.onInit();
 assert.equal(f.p.ready,false);
 assert.equal(f.p.loading,false);
 assert.equal(f.p.allowed,false);
 assert.equal(f.p.busy,false);
 assert.equal(f.p.w,0);assert.equal(f.p.h,0);assert.equal(f.p.info,null);
 assert.equal(f.p.message,'Invalid menu mode');
 assert.equal(f.p.rows.length,0);
 assert.equal(f.calls.length,before,'invalid mode must not query or wait in loading state');
});
test('pending trash restore fences paging actions without freezing busy',()=>{
 const f=fixture('trash');
 f.pending.shift()(null,{items:[{...meta('a'),deleted:true}],hasMore:false});
 let release=null;
 f.store.flag=(id,flags,cb)=>{f.calls.push(['flag',id,flags]);release=cb;};
 f.p.busy=false;f.p.hasMore=true;f.p.hasPrev=true;
 const beforeList=f.calls.filter(x=>x[0]==='list').length;
 f.p.open(f.p.rows[0]);
 assert.equal(f.p.busy,true);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(x=>x[0]==='flag'))),['flag','a',{deleted:false}]);
 f.p.next();f.p.prev();f.p.open(f.p.rows[0]);
 assert.equal(f.calls.filter(x=>x[0]==='list').length,beforeList,'busy restore must not start stale list queries');
 assert.equal(f.calls.filter(x=>x[0]==='flag').length,1);
 release(null);
 assert.equal(f.p.busy,false);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'a',notice:'restored'}]);
 f.p.hasMore=true;f.p.hasPrev=true;
 f.p.next();
 assert.equal(f.calls.filter(x=>x[0]==='list').length,beforeList+1,'paging resumes after restore finishes');
 f.pending.shift()(null,{items:[meta('b')],hasMore:false});
});
test('trash restore pending blocks retry refresh so busy never freezes',()=>{
 const f=fixture('trash');
 f.pending.shift()(null,{items:[{...meta('a'),deleted:true}],hasMore:false});
 let release=null;
 f.store.flag=(id,flags,cb)=>{f.calls.push(['flag',id,flags]);release=cb;};
 const beforeList=f.calls.filter(x=>x[0]==='list').length;
 f.p.open(f.p.rows[0]);
 assert.equal(f.p.busy,true);
 f.p.retry();
 assert.equal(f.calls.filter(x=>x[0]==='list').length,beforeList,'retry must not orphan the pending restore');
 assert.equal(f.p.busy,true);
 release(null);
 assert.equal(f.p.busy,false);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'a',notice:'restored'}]);
 f.p.hasMore=true;
 f.p.next();
 assert.equal(f.calls.filter(x=>x[0]==='list').length,beforeList+1);
 f.pending.shift()(null,{items:[meta('b')],hasMore:false});
});
test('busy page refuses paging, filter and month switches across list kinds',()=>{
 const idx=fixture();
 idx.pending.shift()(null,{items:[meta('a'),meta('b'),meta('c')],hasMore:true});
 idx.p.busy=true;
 const before=idx.calls.length;
 idx.p.next();idx.p.prev();idx.p.toggleFilter();
 assert.equal(idx.calls.length,before);
 idx.p.busy=false;
 idx.p.toggleFilter();
 assert.equal(idx.calls.at(-1)[1].filter,'pinned');
 const hist=fixture('history',{month:'2026-12'});
 hist.pending.shift()(null,{items:[meta('d','2026-12-01')],hasMore:false});
 hist.p.busy=true;
 const hBefore=hist.calls.length;
 hist.p.monthPrev();hist.p.monthNext();
 assert.equal(hist.calls.length,hBefore);
 assert.equal(hist.p.month,'2026-12');
 hist.p.busy=false;
 hist.p.monthPrev();
 assert.equal(hist.p.month,'2026-11');
 assert.equal(hist.calls.at(-1)[1].month,'2026-11');
});
test('menu rejects cached session without string text for tool, exit, clipboard and paste',()=>{
 for(const mode of ['tool','exit']){
  for(const s of [{id:'a',text:42},{id:'a'},[],{id:'a',text:null}]){
   const f=fixture('menu',{mode,id:'a'},{session:s});
   f.p.choose(mode==='tool'?'left':'save');
   assert.match(f.p.message,/\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);
   assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
   assert.equal(f.calls.filter(x=>['load','save','draftPut','draftClear'].includes(x[0])).length,0);
  }
 }
 const t=fixture('menu',{mode:'tool',id:'a'},{session:{id:'a',text:7}});
 t.p.activate('paste');
 assert.match(t.p.message,/\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);
 assert.equal(t.calls.filter(x=>x[0]==='nav').length,0);
 const c=fixture('menu',{mode:'clipboard',id:'a'});
 c.session.clipboardPut('entry');
 c.session.set({id:'a',text:{bad:true}});
 c.p.choose('paste:0');
 assert.match(c.p.message,/\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);
 assert.equal(c.calls.filter(x=>x[0]==='nav').length,0);
});
test('menu ignores corrupt draft metadata in app rows and refuses to open it',()=>{
 for(const draft of [{id:'x',body:42},{id:'x'},{id:'x',text:9},[],null]){
  const f=fixture('menu',{mode:'app'},{draft});
  assert.deepEqual(Array.from(f.p.rows,x=>x.action),['trash']);
  f.p.choose('draft');
  assert.match(f.p.message,/\u6ca1\u6709\u8349\u7a3f/);
  assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
 }
 const ok=fixture('menu',{mode:'app'},{draft:{id:'d1',body:'saved draft'}});
 assert.deepEqual(Array.from(ok.p.rows,x=>x.action),['trash','draft']);
 ok.p.choose('draft');
 assert.deepEqual(JSON.parse(JSON.stringify(ok.calls.at(-1))),['nav','edit',{id:'d1',draft:true}]);
});
test('menu draft validation matches editor shape and sanitizes draft id',()=>{
 for(const draft of [{id:'x',body:'a',text:'b'},{id:'x',pinyin:'zh'},{id:'x',pinyin:5},{id:'x',body:'',text:''}]){
  const f=fixture('menu',{mode:'app'},{draft});
  assert.deepEqual(Array.from(f.p.rows,x=>x.action),['trash']);
  f.p.choose('draft');
  assert.match(f.p.message,/\u6ca1\u6709\u8349\u7a3f/);
  assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
 }
 for(const draft of [{id:'d1',body:'saved draft'},{id:7,body:'numeric id'},{id:'d2',body:'',text:'',pinyin:'zh'}]){
  const ok=fixture('menu',{mode:'app'},{draft});
  assert.deepEqual(Array.from(ok.p.rows,x=>x.action),['trash','draft']);
  ok.p.choose('draft');
  assert.deepEqual(JSON.parse(JSON.stringify(ok.calls.at(-1))),['nav','edit',{id:typeof draft.id==='string'?draft.id:'',draft:true}]);
 }
});
test('menu tool icon ignores invalid session type and non-string actions are inert',()=>{
 for(const [type,key] of [[1.5,'1'],[3.9,'0'],[7,'0'],[-1,'0'],[NaN,'0'],['2','0'],[null,'0'],[2,'2'],[3,'3']]){
  const f=fixture('menu',{mode:'tool',id:'a'},{session:{id:'a',text:'t',type}});
  assert.equal(f.p.typeImage,'/common/keyboard/common/key'+key+'.png');
 }
 const f=fixture('menu',{mode:'tool',id:'a'});
 const before=f.calls.length;
 f.p.choose(undefined);f.p.choose(12);f.p.choose({});f.p.choose('');
 assert.equal(f.calls.length,before);
 assert.equal(f.p.busy,false);
});
test('menu pinned param only treats boolean true as pinned',()=>{
 for(const raw of ['false',1,'true',{},null]){
  const f=fixture('menu',{mode:'record',id:'a',pinned:raw});
  assert.equal(f.p.rows[0].title,'\u7f6e\u9876\u8bb0\u5f55');
  f.p.choose('pin');
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(x=>x[0]==='flag'))),['flag','a',{pinned:true}]);
 }
 const t=fixture('menu',{mode:'record',id:'a',pinned:true});
 assert.equal(t.p.rows[0].title,'\u53d6\u6d88\u7f6e\u9876');
 t.p.choose('pin');
 assert.deepEqual(JSON.parse(JSON.stringify(t.calls.find(x=>x[0]==='flag'))),['flag','a',{pinned:false}]);
});
test('menu exit missing or corrupt session refuses actions without writes and back recovers',()=>{
 for(const s of [null,{id:'a'},{id:'b',text:'x'},{id:'a',text:5}]){
  for(const action of ['continue','draft','discard','save']){
   const f=fixture('menu',{mode:'exit',id:'a'},{session:s});
   f.p.choose(action);
   assert.match(f.p.message,/\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);
   assert.equal(f.calls.filter(x=>['nav','load','save','draftPut','draftClear','flag'].includes(x[0])).length,0);
  }
  const f=fixture('menu',{mode:'exit',id:'a'},{session:s});
  f.p.activate('draft');f.p.activate('discard');
  assert.match(f.p.message,/\u7f16\u8f91\u72b6\u6001\u4e0d\u53ef\u7528/);
  assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
  f.p.back();
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','edit',{id:'a'}]);
 }
});
test('index metadata rejects malformed time, revision, bytes and flag fields',()=>{
 const bads=[
  {time:undefined},{time:''},{time:'9:05'},{time:'24:00'},{time:'12:60'},{time:'12:00x'},{time:1200},
  {revision:undefined},{revision:'1'},{revision:-1},{revision:1.5},{revision:NaN},{revision:Infinity},
  {bytes:undefined},{bytes:'20'},{bytes:-1},{bytes:2.5},{bytes:NaN},{bytes:Infinity},
  {pinned:'true'},{pinned:1},{deleted:0},{deleted:'false'}
 ];
 for(const patch of bads){
  const f=fixture();
  f.pending.shift()(null,{items:[{...meta('a'),...patch}],hasMore:false});
  assert.equal(f.p.rows.length,0,'malformed metadata must not paint rows: '+JSON.stringify(patch));
  assert.equal(f.p.empty,false);
  assert.ok(f.p.message,'malformed metadata must show failure: '+JSON.stringify(patch));
 }
 const ok=fixture();
 const base=meta('a');delete base.pinned;delete base.deleted;
 ok.pending.shift()(null,{items:[base],hasMore:false});
 assert.equal(ok.p.rows.length,1);
 assert.equal(ok.p.message,'');
 assert.equal(ok.p.rows[0].pinned,false);
 assert.equal(ok.p.rows[0].deleted,false);
 const hist=fixture('history',{month:'2024-02'});
 hist.pending.shift()(null,{items:[{...meta('b','2024-02-29'),time:'25:00'}],hasMore:false});
 assert.equal(hist.p.days.length,0);
 assert.ok(hist.p.message);
});
test('day page back returns to the month containing its day and ignores unrelated month params',()=>{
 const f=fixture('day',{day:'2024-02-29'});
 assert.equal(f.p.ready,true);
 assert.equal(f.p.month,'2024-02');
 f.pending.shift()(null,{items:[meta('a','2024-02-29')],hasMore:false});
 f.p.back();
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','history',{month:'2024-02'}]);
 const bad=fixture('day',{day:'2024-02-29',month:'2024-13'});
 assert.equal(bad.p.ready,true);
 assert.equal(bad.p.month,'2024-02');
 assert.equal(bad.calls[0][1].day,'2024-02-29');
 const idx=fixture('index',{month:'not-a-month'});
 assert.equal(idx.p.ready,true);
 assert.equal(idx.p.month,idx.p.today.slice(0,7));
 assert.equal(idx.calls[0][0],'list');
});
test('menu onShow failure revokes readiness and drops pending operation results until retry',()=>{
 const f=fixture('menu',{mode:'record',id:'a'});
 assert.equal(f.p.allowed,true);
 f.p.onShow();
 assert.equal(f.p.ready,true);
 assert.equal(f.p.allowed,true);
 let done;
 f.store.load=(id,cb)=>{f.calls.push(['load',id]);done=cb;};
 f.p.choose('copy');
 assert.equal(f.p.busy,true);
 f.shell.init=(p,cb)=>{p.ready=false;p.w=0;p.h=0;p.info=null;p.message='device failed';};
 f.p.onShow();
 assert.equal(f.p.ready,false);
 assert.equal(f.p.allowed,false);
 done(null,{id:'a',body:'late',pinned:false});
 assert.equal(f.p.busy,false);
 assert.equal(f.session.clipboardGet(),'');
 assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
 assert.equal(f.p.message,'device failed');
 f.shell.init=(p,cb)=>{p.ready=true;p.w=412;p.h=484;cb({windowWidth:412,windowHeight:484,screenShape:'rect'});};
 f.p.retry();
 assert.equal(f.p.ready,true);
 assert.equal(f.p.allowed,true);
});
test('menu onShow measurement discarded after hide restores prior usable state',()=>{
 const f=fixture('menu',{mode:'app'});
 let pending=null,focuses=0;
 f.shell.focus=()=>{focuses++;};
 f.shell.init=(p,cb)=>{p.ready=false;p.message='\u6b63\u5728\u8bfb\u53d6\u8bbe\u5907';pending=cb;};
 f.p.onShow();
 assert.equal(f.p.allowed,false);
 assert.equal(pending!==null,true);
 f.p.onHide();
 assert.equal(f.p.ready,true);
 assert.equal(f.p.allowed,true);
 assert.equal(f.p.message,'');
 const before=focuses;
 pending({windowWidth:412,windowHeight:484,screenShape:'rect'});
 assert.equal(focuses,before);
 assert.equal(f.p.ready,true);
 assert.equal(f.p.allowed,true);
 let fresh=null;
 f.shell.init=(p,cb)=>{fresh=cb;};
 f.p.onShow();
 assert.equal(fresh!==null,true);
 fresh({windowWidth:336,windowHeight:480,screenShape:'rect'});
 assert.equal(f.p.w,336);
 assert.equal(f.p.allowed,true);
 assert.equal(f.p.ready,true);
});
test('menu repeated onShow while measuring ignores stale callback and applies latest geometry',()=>{
 const f=fixture('menu',{mode:'app'});
 const cbs=[];
 f.shell.init=(p,cb)=>{p.ready=false;p.message='\u6b63\u5728\u8bfb\u53d6\u8bbe\u5907';cbs.push(cb);};
 f.p.onShow();
 f.p.onShow();
 assert.equal(cbs.length,2);
 assert.equal(f.p.allowed,false);
 cbs[0]({windowWidth:412,windowHeight:484,screenShape:'rect'});
 assert.equal(f.p.allowed,false);
 assert.equal(f.p.ready,false);
 f.p.ready=true;f.p.message='';
 cbs[1]({windowWidth:336,windowHeight:480,screenShape:'rect'});
 assert.equal(f.p.allowed,true);
 assert.equal(f.p.ready,true);
 assert.equal(f.p.w,336);
});
test('list error retry clears stale failure text while waiting and after success',()=>{
 const f=fixture('index',{}, {waitReady:true});
 assert.equal(f.readyPending.length,1);
 f.readyPending.shift()(new Error('init failed'));
 assert.match(f.p.message,/没读到/);
 assert.match(f.p.errorDetail,/init failed/);
 assert.equal(f.p.allowed,false);
 assert.equal(f.p.loading,false);
 f.p.retry();
 assert.equal(f.readyPending.length,1);
 assert.equal(f.p.loading,true);
 assert.equal(f.p.message,'');
 assert.equal(f.p.errorDetail,'');
 const before=f.calls.filter(x=>x[0]==='list').length;
 f.readyPending.shift()(null);
 assert.equal(f.calls.filter(x=>x[0]==='list').length,before+1);
 f.pending.shift()(new Error('disk error'));
 assert.equal(f.p.loading,false);
 assert.match(f.p.message,/\u6ca1\u8bfb\u5230/);
 assert.match(f.p.errorDetail,/disk error/);
 f.p.retry();
 assert.equal(f.p.loading,true);
 assert.equal(f.p.message,'');
 assert.equal(f.p.errorDetail,'');
 f.pending.shift()(null,{items:[meta('a')],hasMore:false});
 assert.equal(f.p.loading,false);
 assert.equal(f.p.message,'');
 assert.equal(f.p.errorDetail,'');
 assert.equal(f.p.rows.length,1);
 assert.equal(f.p.empty,false);
});
test('list empty states use distinct copy and clear stale errors',()=>{
 const cases=[
  ['index',{},'\u4eca\u5929\u60f3\u7559\u4e0b\u4ec0\u4e48\uff1f'],
  ['history',{month:'2026-12'},'\u8fd9\u6708\u8fd8\u6ca1\u6709\u8bb0\u5f55'],
  ['day',{day:'2026-11-01'},'\u8fd9\u5929\u8fd8\u6ca1\u6709\u8bb0\u5f55'],
  ['trash',{},'\u6ca1\u6709\u5220\u6389\u7684\u8bb0\u5f55']
 ];
 for(const [name,params,text] of cases){
  const f=fixture(name,params);
  assert.equal(f.calls[0][0],'list');
  f.pending.shift()(null,{items:[],hasMore:false});
  assert.equal(f.p.rows.length,0,name);
  assert.equal(f.p.days.length,0,name);
  assert.equal(f.p.empty,true,name);
  assert.equal(f.p.message,'',name);
  assert.equal(f.p.errorDetail,'',name);
  assert.equal(f.p.loading,false,name);
  assert.equal(f.p.hasMore,false,name);
  assert.equal(f.p.hasPrev,false,name);
  assert.equal(f.p.emptyText,text,name);
 }
 const pinned=fixture('index');
 pinned.pending.shift()(null,{items:[meta('a')],hasMore:false});
 assert.equal(pinned.p.empty,false);
 pinned.p.toggleFilter();
 pinned.pending.shift()(null,{items:[],hasMore:false});
 assert.equal(pinned.p.filter,'pinned');
 assert.equal(pinned.p.empty,true);
 assert.equal(pinned.p.message,'');
 assert.equal(pinned.p.sectionTitle,'\u7f6e\u9876\u8bb0\u5f55');
 assert.equal(pinned.p.emptyText,'\u8fd8\u6ca1\u6709\u7f6e\u9876\u7684\u8bb0\u5f55');
 const recovered=fixture('trash');
 recovered.pending.shift()(new Error('disk error'));
 assert.match(recovered.p.message,/\u6ca1\u8bfb\u5230/);
 recovered.p.retry();
 recovered.pending.shift()(null,{items:[],hasMore:false});
 assert.equal(recovered.p.message,'');
 assert.equal(recovered.p.errorDetail,'');
 assert.equal(recovered.p.empty,true);
 assert.equal(recovered.p.emptyText,'\u6ca1\u6709\u5220\u6389\u7684\u8bb0\u5f55');
});
test('record copy rejects malformed loaded records without touching clipboard or navigating', () => {
  for (const bad of [null, {}, { id: 'other', body: 'secret' }, { id: 'a' }, { id: 'a', body: 5 }, { id: 'a', body: '' }]) {
    const f = fixture('menu', { mode: 'record', id: 'a' });
    f.store.load = (id, cb) => cb(null, bad);
    f.p.choose('copy');
    assert.equal(f.p.busy, false);
    assert.equal(f.session.clipboardValues().length, 0);
    assert.equal(f.calls.filter(x => x[0] === 'nav').length, 0);
    assert.match(f.p.message, /记录数据损坏/);
  }
});
test('list retry after failed pagination resumes requested offset across list kinds',()=>{
  for(const [name,params,filter] of [['index',{},'all'],['day',{day:'2026-11-01'},'day'],['trash',{},'trash']]){
    const f=fixture(name,params);
    const slots=f.p.slots, first=Array.from({length:slots},(_,i)=>meta('p'+i));
    f.pending.shift()(null,{items:first,hasMore:true});
    assert.equal(f.p.offset,0);
    f.p.next();
    assert.equal(f.calls.at(-1)[1].offset,slots);
    f.pending.shift()(new Error('disk error'));
    assert.equal(f.p.offset,0);
    assert.equal(f.p.rows[0].id,'p0');
    assert.ok(f.p.message);
    assert.equal(f.p.loading,false);
    const before=f.calls.length;
    f.p.retry();
    assert.equal(f.calls.length,before+1,name);
    assert.equal(f.calls.at(-1)[1].offset,slots,name);
    assert.equal(f.calls.at(-1)[1].filter,filter,name);
    assert.equal(f.p.loading,true,name);
    assert.equal(f.p.message,'',name);
    f.pending.shift()(new Error('disk error'));
    assert.equal(f.p.rows[0].id,'p0',name);
    f.p.retry();
    assert.equal(f.calls.at(-1)[1].offset,slots,name);
    f.pending.shift()(null,{items:[meta('d')],hasMore:false});
    assert.equal(f.p.offset,slots,name);
    assert.equal(f.p.rows.length,1,name);
    assert.equal(f.p.rows[0].id,'d',name);
    assert.equal(f.p.hasPrev,true,name);
    assert.equal(f.p.hasMore,false,name);
    assert.equal(f.p.message,'',name);
    assert.equal(f.p.loading,false,name);
  }
});
test('list retry after malformed page response retries the same offset',()=>{
  const f=fixture('index');
  f.pending.shift()(null,{items:[meta('a'),meta('b'),meta('c')],hasMore:true});
  f.p.next();
  f.pending.shift()(null,{items:[meta('d')],hasMore:true});
  assert.equal(f.p.offset,0);
  assert.equal(f.p.rows[0].id,'a');
  assert.match(f.p.message,/\u6ca1\u8bfb\u5230/);
  assert.match(f.p.errorDetail,/Incomplete index page/);
  f.p.retry();
  assert.equal(f.calls.at(-1)[1].offset,3);
  f.pending.shift()(null,{items:[meta('d'),meta('e'),meta('f')],hasMore:false});
  assert.equal(f.p.offset,3);
  assert.deepEqual(Array.from(f.p.rows,x=>x.id),['d','e','f']);
});
test('list refresh is fenced while a list query is already loading',()=>{
  const f=fixture('index');
  assert.equal(f.p.loading,true);
  const before=f.calls.filter(x=>x[0]==='list').length;
  f.p.retry();
  f.p.retry();
  assert.equal(f.calls.filter(x=>x[0]==='list').length,before,'loading refresh must not orphan the in-flight query');
  f.pending.shift()(null,{items:[meta('a')],hasMore:false});
  assert.equal(f.p.rows[0].id,'a');
  f.p.hasMore=true;
  f.p.next();
  const after=f.calls.filter(x=>x[0]==='list').length;
  assert.equal(f.p.loading,true);
  f.p.retry();
  assert.equal(f.calls.filter(x=>x[0]==='list').length,after);
  f.pending.shift()(null,{items:[meta('b')],hasMore:false});
  assert.equal(f.p.rows[0].id,'b');
});
test('trash restore failure retry refreshes the current page offset after successful paging',()=>{
  const f=fixture('trash');
  const slots=f.p.slots, first=Array.from({length:slots},(_,i)=>({...meta('t'+i),deleted:true}));
  f.pending.shift()(null,{items:first,hasMore:true});
  f.p.next();
  f.pending.shift()(null,{items:[{...meta('d'),deleted:true}],hasMore:false});
  assert.equal(f.p.offset,slots);
  f.store.flag=(id,flags,cb)=>{f.calls.push(['flag',id,flags]);cb(new Error('disk full'));};
  f.p.open(f.p.rows[0]);
  assert.equal(f.p.busy,false);
  assert.match(f.p.message,/没读到/);
  assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
  f.p.retry();
  assert.equal(f.calls.at(-1)[0],'list');
  assert.equal(f.calls.at(-1)[1].offset,slots);
  f.pending.shift()(null,{items:[{...meta('d'),deleted:true}],hasMore:false});
  assert.equal(f.p.rows[0].id,'d');
  assert.equal(f.p.offset,slots);
});
test('font change finishing during menu onShow measurement is deferred and applied after success',()=>{
  const f=fixture('menu',{mode:'read',id:'a',anchor:17,revision:2,font:'normal'});
  let putCb=null;
  f.store.settingPut=(k,v,cb)=>{f.calls.push(['settingPut',k,v]);f.settings[k]=v;putCb=cb;};
  f.p.setFont('large');
  assert.equal(f.p.busy,true);
  let deviceCb=null;
  f.shell.init=(p,cb)=>{p.ready=false;p.message='正在读取设备';deviceCb=function(info){p.ready=true;cb(info);};};
  f.p.onShow();
  assert.equal(f.p.allowed,false);
  putCb(null);
  assert.equal(f.p.busy,false);
  assert.equal(f.p.font,'normal','font must wait for measurement to settle');
  assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
  deviceCb({windowWidth:336,windowHeight:480,screenShape:'rect'});
  assert.equal(f.p.allowed,true);
  assert.equal(f.p.font,'large');
  assert.equal(f.p.message,'');
  f.p.back();
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'a',anchor:17,font:'large'}]);
});
test('menu write success during onShow measurement navigates after success and drops on hide or failure',()=>{
  const g=fixture('menu',{mode:'record',id:'a'});
  let flagCb=null;
  g.store.flag=(id,fl,cb)=>{g.calls.push(['flag',id,fl]);flagCb=cb;};
  g.p.choose('pin');
  let deviceCb=null;
  g.shell.init=(p,cb)=>{p.ready=false;p.message='正在读取设备';deviceCb=function(info){p.ready=true;cb(info);};};
  g.p.onShow();
  flagCb(null);
  assert.equal(g.p.busy,false);
  assert.equal(g.calls.filter(x=>x[0]==='nav').length,0,'navigation waits for measurement');
  deviceCb({windowWidth:412,windowHeight:484,screenShape:'rect'});
  assert.equal(g.p.allowed,true);
  assert.equal(g.calls.at(-1)[1],'read');
  const h=fixture('menu',{mode:'record',id:'a'});
  let hFlag=null;
  h.store.flag=(id,fl,cb)=>{h.calls.push(['flag',id,fl]);hFlag=cb;};
  h.p.choose('delete-confirm');
  const c=fixture('menu',{mode:'confirm',id:'a'});
  let cFlag=null;
  c.store.flag=(id,fl,cb)=>{c.calls.push(['flag',id,fl]);cFlag=cb;};
  c.p.choose('delete');
  let cDev=null;
  c.shell.init=(p,cb)=>{p.ready=false;p.message='正在读取设备';cDev=function(info){p.ready=true;cb(info);};};
  c.p.onShow();
  cFlag(null);
  assert.equal(c.p.busy,false);
  assert.equal(c.calls.filter(x=>x[0]==='nav').length,0);
  c.p.onHide();
  cDev({windowWidth:412,windowHeight:484,screenShape:'rect'});
  assert.equal(c.calls.filter(x=>x[0]==='nav').length,0,'hide drops deferred navigation');
  assert.equal(hFlag,null);
});
test('deferred menu write error surfaces after measurement success and clears on retry',()=>{
  const f=fixture('menu',{mode:'read',id:'a',font:'normal'});
  let putCb=null;
  f.store.settingPut=(k,v,cb)=>{f.calls.push(['settingPut',k,v]);putCb=cb;};
  f.p.setFont('large');
  let deviceCb=null;
  f.shell.init=(p,cb)=>{p.ready=false;p.message='正在读取设备';deviceCb=function(info){p.ready=true;cb(info);};};
  f.p.onShow();
  putCb(new Error('disk full'));
  deviceCb({windowWidth:412,windowHeight:484,screenShape:'rect'});
  assert.equal(f.p.font,'normal');
  assert.match(f.p.message,/disk full/);
  assert.equal(f.p.allowed,true);
});
test('trash restore completing while page hidden defers navigation until onShow',()=>{
 const f=fixture('trash');
 f.pending.shift()(null,{items:[{...meta('a'),deleted:true}],hasMore:false});
 let release=null;
 f.store.flag=(id,flags,cb)=>{f.calls.push(['flag',id,flags]);release=cb;};
 f.p.open(f.p.rows[0]);
 f.p.onHide();
 release(null);
 assert.equal(f.p.busy,false);
 assert.equal(f.calls.filter(x=>x[0]==='nav').length,0,'hidden page must not navigate on restore completion');
 f.p.onShow();
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['nav','read',{id:'a',notice:'restored'}]);
});
test('hidden trash restore error stays visible and destroy drops pending navigation',()=>{
 const f=fixture('trash');
 f.pending.shift()(null,{items:[{...meta('a'),deleted:true}],hasMore:false});
 let release=null;
 f.store.flag=(id,flags,cb)=>{f.calls.push(['flag',id,flags]);release=cb;};
 f.p.open(f.p.rows[0]);
 f.p.onHide();
 release(new Error('disk full'));
 assert.ok(f.p.message,'hidden restore error remains visible');
 assert.match(f.p.errorDetail,/disk full/);
 assert.equal(f.calls.filter(x=>x[0]==='nav').length,0);
 f.p.onShow();
 assert.equal(f.calls.filter(x=>x[0]==='nav').length,0,'failed restore never navigates on show');
 const g=fixture('trash');
 g.pending.shift()(null,{items:[{...meta('b'),deleted:true}],hasMore:false});
 let drop=null;
 g.store.flag=(id,flags,cb)=>{g.calls.push(['flag',id,flags]);drop=cb;};
 g.p.open(g.p.rows[0]);
 g.p.onHide();
 drop(null);
 g.p.onDestroy();
 g.p.onShow();
 assert.equal(g.calls.filter(x=>x[0]==='nav').length,0,'destroyed page drops pending restore navigation');
});
test('menu store operation completing while hidden defers until onShow remeasure',()=>{
 const f=fixture('menu',{mode:'record',id:'a'});
 let flagCb=null;
 f.store.flag=(id,fl,cb)=>{f.calls.push(['flag',id,fl]);flagCb=cb;};
 f.p.choose('pin');
 f.p.onHide();
 flagCb(null);
 assert.equal(f.p.busy,false);
 assert.equal(f.calls.filter(x=>x[0]==='nav').length,0,'hidden menu must not navigate when op completes');
 f.p.onShow();
 assert.equal(f.p.allowed,true);
 assert.equal(f.calls.at(-1)[1],'read');
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1)[2])),{id:'a',anchor:0,font:'normal'});
});
test('hidden menu error surfaces after onShow and show without readiness drops deferred op',()=>{
 const f=fixture('menu',{mode:'read',id:'a',font:'normal'});
 let putCb=null;
 f.store.settingPut=(k,v,cb)=>{f.calls.push(['settingPut',k,v]);putCb=cb;};
 f.p.setFont('large');
 f.p.onHide();
 putCb(new Error('disk full'));
 assert.equal(f.p.message,'','hidden error waits for onShow');
 f.p.onShow();
 assert.equal(f.p.font,'normal');
 assert.match(f.p.message,/disk full/);
 const g=fixture('menu',{mode:'record',id:'a'});
 let gFlag=null;
 g.store.flag=(id,fl,cb)=>{g.calls.push(['flag',id,fl]);gFlag=cb;};
 g.p.choose('pin');
 g.p.onHide();
 gFlag(null);
 g.p.allowed=false;g.p.showPending=false;
 g.p.onShow();
 assert.equal(g.p.deferred,null);
 assert.equal(g.calls.filter(x=>x[0]==='nav').length,0,'unready page drops deferred navigation');
});

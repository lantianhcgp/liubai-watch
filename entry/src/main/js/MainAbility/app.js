import Store from './common/store';
import Session from './common/session';

var routeParams = {};
// Store operations stay callback-based. Pages remain free to render while init runs.
var state = 'idle', initError = null, listeners = [], gen = 0, retrying = false;
function broadcast(waiting) {
  for (var i = 0; i < waiting.length; i++) {
    try { waiting[i](initError); } catch (e) { /* page callback errors never corrupt readiness */ }
  }
}
function notify(err, token) {
  if (token !== gen || state === 'destroyed') return;
  retrying = false;
  state = err ? 'failed' : 'ready'; initError = err || null;
  var waiting = listeners; listeners = [];
  broadcast(waiting);
}
function startInit() {
  var token = gen, settled = false;
  function done(err) { if (settled) return; settled = true; notify(err, token); }
  try {
    Store.init(done);
  } catch (e) {
    done(e);
  }
}
export default {
  onCreate: function () {
    gen++; routeParams = {}; state = 'loading'; initError = null; listeners = []; retrying = false;
    startInit();
  },
  getLiubaiParams: function () { return routeParams; },
  setLiubaiParams: function (p) { routeParams = p && typeof p === 'object' ? p : {}; },
  getStore:function(){return Store;},
  getSession:function(){return Session;},
  getLiubaiStoreState: function () { return state; },
  whenLiubaiReady: function (callback) {
    if (typeof callback !== 'function') return;
    if (state === 'ready') { callback(initError); return; }
    if (state === 'destroyed') { callback(new Error('Application destroyed')); return; }
    if (state === 'failed') {
      listeners.push(callback);
      if (!retrying) { retrying = true; state = 'loading'; initError = null; startInit(); }
      return;
    }
    listeners.push(callback);
    if (state === 'idle') { state = 'loading'; initError = null; startInit(); }
  },
  onDestroy: function () {
    gen++; state = 'destroyed'; listeners = []; routeParams = {}; retrying = false;
    Store.dispose();
  }
};

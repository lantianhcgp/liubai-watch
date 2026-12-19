/******/ (function() { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 732:
/***/ (function(module, __unused_webpack_exports, __webpack_require__) {

var $app_template$ = __webpack_require__(12)
var $app_style$ = __webpack_require__(736)
var $app_script$ = __webpack_require__(548)
var options=$app_script$
 if ($app_script$.__esModule) {

      options = $app_script$.default;
 }
options.styleSheet=$app_style$
options.render=$app_template$;
module.exports=new ViewModel(options);

/***/ }),

/***/ 736:
/***/ (function(module) {

module.exports = {"classSelectors":{"container":{"width":"100%","height":"100%","flexDirection":"column","backgroundColor":724500},"header-bar":{"width":"100%","height":56,"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingLeft":24,"paddingRight":24},"title":{"fontSize":30,"color":15791098},"subtitle":{"fontSize":18,"color":10068408},"endpoint-bar":{"width":"100%","height":26,"paddingLeft":24,"paddingRight":24,"flexDirection":"row","alignItems":"center"},"endpoint-text":{"fontSize":16,"color":6449792},"probe-list":{"width":"100%","height":176,"flexDirection":"column"},"probe-item":{"width":"100%","height":44,"justifyContent":"center","alignItems":"center"},"probe-bg":{"width":372,"height":40,"backgroundColor":1514280,"borderRadius":16,"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingLeft":14,"paddingRight":14},"probe-name":{"fontSize":21,"color":15791098},"probe-status":{"fontSize":18},"detail-box":{"width":"100%","height":52,"paddingLeft":24,"paddingRight":24,"flexDirection":"column","justifyContent":"center"},"detail-text":{"fontSize":17,"color":10068408},"bottom-bar":{"width":"100%","height":66,"paddingBottom":12,"flexDirection":"row","justifyContent":"center","alignItems":"center"},"nav-btn":{"width":150,"height":52,"backgroundColor":7103487,"borderRadius":26,"justifyContent":"center","alignItems":"center","marginLeft":10,"marginRight":10},"nav-btn-alt":{"width":150,"height":52,"backgroundColor":1975091,"borderRadius":26,"justifyContent":"center","alignItems":"center","marginLeft":10,"marginRight":10},"nav-btn-text":{"fontSize":24,"color":15265012}}}

/***/ }),

/***/ 12:
/***/ (function(module) {

module.exports = function (vm) { var _vm = vm || this; return _c('div', {'staticClass' : ["container"]} , [_c('div', {'staticClass' : ["header-bar"]} , [_c('text', {'attrs' : {'value' : "同步"},'staticClass' : ["title"]} ),_c('text', {'attrs' : {'value' : "课表"},'staticClass' : ["subtitle"]} )] ),_c('div', {'staticClass' : ["endpoint-bar"]} , [_c('text', {'attrs' : {'value' : function () {return _vm.endpoint}},'staticClass' : ["endpoint-text"]} )] ),_c('list', {'staticClass' : ["probe-list"]} , [_l((function () {return _vm.rows}),function(item,idx){return _c('list-item', {'staticClass' : ["probe-item"],'onBubbleEvents' : {'click' : function (evt) {_vm.onRowClick(idx,evt)}}} , [_c('div', {'staticClass' : ["probe-bg"]} , [_c('text', {'attrs' : {'value' : function () {return item.name}},'staticClass' : ["probe-name"]} ),_c('text', {'attrs' : {'value' : function () {return item.status}},'staticClass' : ["probe-status"],'dynamicStyle' :{'color' : function () {return item.color}}} )] )] )})] ),_c('div', {'staticClass' : ["detail-box"]} , [_c('text', {'attrs' : {'value' : function () {return _vm.detail}},'staticClass' : ["detail-text"]} )] ),_c('div', {'staticClass' : ["bottom-bar"]} , [_c('div', {'staticClass' : ["nav-btn-alt"],'onBubbleEvents' : {'click' : _vm.onBack}} , [_c('text', {'attrs' : {'value' : "返回"},'staticClass' : ["nav-btn-text"]} )] ),_c('div', {'staticClass' : ["nav-btn"],'onBubbleEvents' : {'click' : _vm.onPull}} , [_c('text', {'attrs' : {'value' : "拉取课表"},'staticClass' : ["nav-btn-text"]} )] )] )] ) }

/***/ }),

/***/ 706:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _store = _interopRequireDefault(__webpack_require__(546));
var coursesCache = null;
var settingsCache = null;
var docCache = null;
var loading = false;
var loadWaiters = [];
function ensureLoaded(cb) {
  if (docCache) {
    cb();
    return;
  }
  loadWaiters.push(cb);
  if (loading) {
    return;
  }
  loading = true;
  _store["default"].load(function (err, doc) {
    docCache = doc;
    coursesCache = doc.courses;
    settingsCache = doc.settings;
    loading = false;
    var q = loadWaiters;
    loadWaiters = [];
    for (var i = 0; i < q.length; i++) {
      q[i]();
    }
  });
}
function commit(nextCourses, nextSettings, callback) {
  ensureLoaded(function () {
    if (nextCourses) {
      coursesCache = nextCourses;
      docCache.courses = nextCourses;
    }
    if (nextSettings) {
      settingsCache = nextSettings;
      docCache.settings = nextSettings;
    }
    _store["default"].persist(docCache, function (code) {
      if (callback) {
        callback(code === undefined || code === null);
      }
    });
  });
}
function loadCourses(callback) {
  ensureLoaded(function () {
    callback(coursesCache);
  });
}
function saveCourses(courses, callback) {
  commit(courses, null, callback);
}
function addCourse(course, callback) {
  loadCourses(function (c) {
    var l = c.slice();
    l.push(course);
    saveCourses(l, callback);
  });
}
function updateCourse(upd, callback) {
  loadCourses(function (c) {
    var l = c.slice();
    for (var i = 0; i < l.length; i++) {
      if (l[i].id === upd.id) {
        l[i] = upd;
        break;
      }
    }
    saveCourses(l, callback);
  });
}
function deleteCourse(id, callback) {
  loadCourses(function (c) {
    var r = [];
    for (var i = 0; i < c.length; i++) {
      if (c[i].id !== id) {
        r.push(c[i]);
      }
    }
    saveCourses(r, callback);
  });
}
function findCourse(id, callback) {
  loadCourses(function (c) {
    var f = null;
    for (var i = 0; i < c.length; i++) {
      if (c[i].id === id) {
        f = c[i];
        break;
      }
    }
    callback(f);
  });
}
function getCoursesForDay(dayOfWeek, currentWeek, callback) {
  loadCourses(function (c) {
    var r = [];
    for (var i = 0; i < c.length; i++) {
      var x = c[i];
      if (x.dayOfWeek !== dayOfWeek) {
        continue;
      }
      if (x.weekType === 'all') {
        r.push(x);
      } else if (x.weekType === 'odd' && currentWeek % 2 === 1) {
        r.push(x);
      } else if (x.weekType === 'even' && currentWeek % 2 === 0) {
        r.push(x);
      }
    }
    r.sort(function (a, b) {
      var diff = a.startPeriod - b.startPeriod;
      if (diff !== 0) {
        return diff;
      }
      if (a.startTime < b.startTime) {
        return -1;
      }
      if (a.startTime > b.startTime) {
        return 1;
      }
      return 0;
    });
    callback(r);
  });
}
function loadSettings(callback) {
  ensureLoaded(function () {
    callback(settingsCache);
  });
}
function saveSettings(settings, callback) {
  commit(null, settings, callback);
}
function clearCache() {
  coursesCache = null;
  settingsCache = null;
  docCache = null;
  loading = false;
  loadWaiters = [];
}
var _default = {
  loadCourses: loadCourses,
  saveCourses: saveCourses,
  addCourse: addCourse,
  updateCourse: updateCourse,
  deleteCourse: deleteCourse,
  findCourse: findCourse,
  getCoursesForDay: getCoursesForDay,
  loadSettings: loadSettings,
  saveSettings: saveSettings,
  clearCache: clearCache,
  getDoc: function getDoc(callback) {
    ensureLoaded(function () {
      callback(docCache);
    });
  },
  replaceDoc: function replaceDoc(doc, callback) {
    docCache = doc;
    coursesCache = doc.courses;
    settingsCache = doc.settings;
    _store["default"].persist(docCache, function (code) {
      if (callback) {
        callback(code === undefined || code === null);
      }
    });
  }
};
exports["default"] = _default;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 699:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _system = _interopRequireDefault(requireModule("@system.file"));
var CHUNK = 4096;
function readFile(uri, cb) {
  _system["default"].get({
    uri: uri,
    success: function success(meta) {
      var len = Number(meta && meta.length) || 0;
      var count = Math.ceil(len / CHUNK);
      if (count <= 0) {
        cb(undefined, '');
        return;
      }
      var temp = '';
      var idx = 0;
      var done = false;
      var step = function step() {
        if (done) {
          return;
        }
        if (idx >= count) {
          done = true;
          cb(undefined, temp);
          temp = null;
          return;
        }
        _system["default"].readText({
          uri: uri,
          position: idx * CHUNK,
          length: CHUNK,
          success: function success(d) {
            temp += d && d.text ? d.text : '';
            if (d) {
              d.text = null;
            }
            idx++;
            step();
          },
          fail: function fail(d, code) {
            if (idx === 0) {
              done = true;
              cb(code, d);
            } else {
              idx++;
              step();
            }
          }
        });
      };
      step();
    },
    fail: function fail(meta, code) {
      cb(code, meta);
    }
  });
}
function writeFile(uri, text, cb) {
  _system["default"].writeText({
    uri: uri,
    text: text,
    success: function success() {
      cb(undefined, true);
    },
    fail: function fail(d, code) {
      cb(code, d);
    }
  });
}
function backup(uri, text, cb) {
  writeFile(uri, text, function () {
    if (cb) {
      cb();
    }
  });
}
var _default = {
  readFile: readFile,
  writeFile: writeFile,
  backup: backup,
  rawApi: _system["default"]
};
exports["default"] = _default;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 595:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _system = _interopRequireDefault(requireModule("@system.router"));
var currentUri = '';
var _default = {
  replace: function replace(obj) {
    currentUri = obj.uri;
    _system["default"].replace(obj);
  },
  push: function push(obj) {
    currentUri = obj.uri;
    _system["default"].replace(obj);
  },
  back: function back() {
    _system["default"].replace({
      uri: 'pages/index/index'
    });
  },
  getParams: function getParams() {
    return _system["default"].getParams();
  }
};
exports["default"] = _default;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 546:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _typeof2 = _interopRequireDefault(__webpack_require__(642));
var _fs = _interopRequireDefault(__webpack_require__(699));
var URI = 'internal://app/schedule.json';
var BAD_URI = 'internal://app/schedule.bad.json';
var SEED_URI = 'internal://app/rawfile/seed-schedule.json';
var SCHEMA = 'elcton.schedule';
var VERSION = 1;
function num(v, d) {
  var n = Number(v);
  return isNaN(n) ? d : n;
}
function str(v) {
  return v === undefined || v === null ? '' : String(v);
}
function stripBom(s) {
  s = String(s);
  return s.charCodeAt(0) === 0xFEFF ? s.substring(1) : s;
}
function isArray(v) {
  return Object.prototype.toString.call(v) === '[object Array]';
}
function normSettings(s) {
  s = s || {};
  return {
    semesterStart: str(s.semesterStart) || '2026-09-01',
    currentWeek: num(s.currentWeek, 1),
    vibrationEnabled: s.vibrationEnabled === undefined ? true : !!s.vibrationEnabled,
    reminderMinutes: num(s.reminderMinutes, 5)
  };
}
function normCourse(c) {
  if (!c || (0, _typeof2["default"])(c) !== 'object' || !c.id) {
    return null;
  }
  var weeks = [];
  if (isArray(c.weeks)) {
    for (var i = 0; i < c.weeks.length; i++) {
      weeks.push(num(c.weeks[i], 0));
    }
  }
  return {
    id: str(c.id),
    name: str(c.name),
    location: str(c.location),
    teacher: str(c.teacher),
    dayOfWeek: num(c.dayOfWeek, 1),
    startPeriod: num(c.startPeriod, 1),
    endPeriod: num(c.endPeriod, 1),
    startTime: str(c.startTime),
    endTime: str(c.endTime),
    weekType: str(c.weekType) || 'all',
    weeks: weeks,
    colorIndex: num(c.colorIndex, 0)
  };
}
function normCourses(list) {
  var out = [];
  if (!isArray(list)) {
    return out;
  }
  for (var i = 0; i < list.length; i++) {
    var c = normCourse(list[i]);
    if (c) {
      out.push(c);
    }
  }
  return out;
}
function parseDoc(text) {
  var p = null;
  try {
    p = JSON.parse(stripBom(text));
  } catch (e) {
    return null;
  }
  if (!p || (0, _typeof2["default"])(p) !== 'object' || p.schema !== SCHEMA) {
    return null;
  }
  return {
    schema: SCHEMA,
    version: num(p.version, VERSION),
    rev: num(p.rev, 1),
    updatedAt: num(p.updatedAt, 0),
    settings: normSettings(p.settings),
    courses: normCourses(p.courses)
  };
}
function newDoc() {
  return {
    schema: SCHEMA,
    version: VERSION,
    rev: 0,
    updatedAt: 0,
    settings: normSettings(null),
    courses: []
  };
}
function courseCmp(a, b) {
  if (a.dayOfWeek !== b.dayOfWeek) {
    return a.dayOfWeek - b.dayOfWeek;
  }
  if (a.startPeriod !== b.startPeriod) {
    return a.startPeriod - b.startPeriod;
  }
  if (a.startTime !== b.startTime) {
    return a.startTime < b.startTime ? -1 : a.startTime > b.startTime ? 1 : 0;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
function courseJSON(c) {
  return {
    id: c.id,
    name: c.name,
    location: c.location,
    teacher: c.teacher,
    dayOfWeek: c.dayOfWeek,
    startPeriod: c.startPeriod,
    endPeriod: c.endPeriod,
    startTime: c.startTime,
    endTime: c.endTime,
    weekType: c.weekType,
    weeks: c.weeks,
    colorIndex: c.colorIndex
  };
}
function serialize(doc) {
  var courses = doc.courses.slice().sort(courseCmp);
  var out = {
    schema: SCHEMA,
    version: VERSION,
    rev: doc.rev,
    updatedAt: doc.updatedAt,
    settings: {
      semesterStart: doc.settings.semesterStart,
      currentWeek: doc.settings.currentWeek,
      vibrationEnabled: doc.settings.vibrationEnabled,
      reminderMinutes: doc.settings.reminderMinutes
    },
    courses: []
  };
  for (var i = 0; i < courses.length; i++) {
    out.courses.push(courseJSON(courses[i]));
  }
  return JSON.stringify(out);
}
function seed(cb) {
  _fs["default"].readFile(SEED_URI, function (code, text) {
    var doc = null;
    if (code === undefined || code === null) {
      doc = parseDoc(text);
    }
    if (!doc) {
      doc = newDoc();
    }
    doc.rev = 0;
    doc.updatedAt = 0;
    persist(doc, function () {
      cb(undefined, doc);
    });
  });
}
function load(cb) {
  _fs["default"].readFile(URI, function (code, text) {
    if (code !== undefined && code !== null) {
      seed(cb);
      return;
    }
    var doc = parseDoc(text);
    if (!doc) {
      _fs["default"].backup(BAD_URI, String(text), function () {
        console.error('schedule.json 损坏，原文已备份到 schedule.bad.json');
        seed(cb);
      });
      return;
    }
    cb(undefined, doc);
  });
}
var wQueue = [];
var wBusy = false;
function pump() {
  if (wBusy) {
    return;
  }
  var item = wQueue.shift();
  if (!item) {
    return;
  }
  wBusy = true;
  _fs["default"].writeFile(URI, item.text, function (code) {
    wBusy = false;
    if (item.cb) {
      item.cb(code);
    }
    pump();
  });
}
function persist(doc, cb) {
  doc.rev = num(doc.rev, 0) + 1;
  doc.updatedAt = new Date().getTime();
  var text = serialize(doc);
  wQueue.push({
    text: text,
    cb: cb
  });
  pump();
}
var _default = {
  URI: URI,
  BAD_URI: BAD_URI,
  SEED_URI: SEED_URI,
  SCHEMA: SCHEMA,
  VERSION: VERSION,
  newDoc: newDoc,
  parseDoc: parseDoc,
  serialize: serialize,
  load: load,
  persist: persist
};
exports["default"] = _default;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 548:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _typeof2 = _interopRequireDefault(__webpack_require__(642));
var _router = _interopRequireDefault(__webpack_require__(595));
var _data = _interopRequireDefault(__webpack_require__(706));
var _fs = _interopRequireDefault(__webpack_require__(699));
var SITE = 'http://kebiao.qingyun3.com/';
var LEGACY = 'http://listenword.qingyun3.com/elcton/';
var CODE_URI = 'internal://app/sync.code.txt';
var SCHEDULE_URL = LEGACY + 'schedule.json';
var HEALTH_URL = SITE + 'health.txt';
var SCHEMA = 'elcton.schedule';
var VERSION = 1;
var WATCHDOG_MS = 15000;
function brief(v, n) {
  if (v === undefined || v === null) {
    return '';
  }
  var s;
  if ((0, _typeof2["default"])(v) === 'object') {
    try {
      s = JSON.stringify(v);
    } catch (e) {
      s = null;
    }
    if (typeof s !== 'string') {
      try {
        s = String(v);
      } catch (e2) {
        s = '[unstringifiable]';
      }
    }
  } else {
    s = String(v);
  }
  var out = '';
  for (var i = 0; i < s.length; i++) {
    var cc = s.charCodeAt(i);
    out += cc === 10 || cc === 13 || cc === 9 ? ' ' : s.charAt(i);
  }
  return out.length > n ? out.substring(0, n) + '…' : out;
}
function str(v) {
  return v === undefined || v === null ? '' : String(v);
}
function num(v, d) {
  var n = Number(v);
  return isNaN(n) ? d : n;
}
function sig(doc) {
  var list = doc.courses.slice().sort(function (a, b) {
    return str(a.id) < str(b.id) ? -1 : str(a.id) > str(b.id) ? 1 : 0;
  });
  var s = '';
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    s += str(c.id) + '|' + str(c.name) + '|' + num(c.dayOfWeek, 0) + '|' + num(c.startPeriod, 0) + '|' + num(c.endPeriod, 0) + '|' + str(c.startTime) + '|' + str(c.endTime) + '|' + str(c.weekType) + ';';
  }
  return s;
}
function normalize(remote) {
  var s = remote.settings && (0, _typeof2["default"])(remote.settings) === 'object' ? remote.settings : {};
  var out = {
    schema: SCHEMA,
    version: num(remote.version, VERSION),
    rev: num(remote.rev, 0),
    updatedAt: num(remote.updatedAt, 0),
    settings: {
      semesterStart: str(s.semesterStart) || '2026-09-01',
      currentWeek: num(s.currentWeek, 1),
      vibrationEnabled: s.vibrationEnabled === undefined ? true : !!s.vibrationEnabled,
      reminderMinutes: num(s.reminderMinutes, 5)
    },
    courses: []
  };
  var list = remote.courses && remote.courses.length ? remote.courses : [];
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (!c || (0, _typeof2["default"])(c) !== 'object' || !c.id) {
      continue;
    }
    var weeks = [];
    if (c.weeks && c.weeks.length) {
      for (var k = 0; k < c.weeks.length; k++) {
        weeks.push(num(c.weeks[k], 0));
      }
    }
    out.courses.push({
      id: str(c.id),
      name: str(c.name),
      location: str(c.location),
      teacher: str(c.teacher),
      dayOfWeek: num(c.dayOfWeek, 1),
      startPeriod: num(c.startPeriod, 1),
      endPeriod: num(c.endPeriod, 1),
      startTime: str(c.startTime),
      endTime: str(c.endTime),
      weekType: str(c.weekType) || 'all',
      weeks: weeks,
      colorIndex: num(c.colorIndex, 0)
    });
  }
  return out;
}
function mk(name, status, color) {
  return {
    name: name,
    status: status,
    color: color
  };
}
var _default = {
  data: {
    rows: [],
    detail: '',
    endpoint: 'kebiao.qingyun3.com'
  },
  onInit: function onInit() {
    var self = this;
    self.dead = false;
    self.running = false;
    self.gen = 0;
    self.wdTimer = null;
    self.fetchApi = null;
    self.localRev = 0;
    self.localCount = 0;
    self.pendingForce = false;
    try {
      self.fetchApi = requireModule('@system.fetch');
    } catch (e) {
      self.fetchApi = null;
    }
    self.rows = [mk('本地课表', '读取中…', '#6c6c80'), mk('云端课表', '待拉取', '#6c6c80'), mk('取件码', '读取中…', '#6c6c80'), mk('连通自检', '待测', '#6c6c80')];
    self.pickupCode = '';
    self.detail = '读取取件码中…';
    self.loadCode(function () {
      self.detail = '云端 ' + self.scheduleUrl();
      self.endpoint = self.pickupCode.length === 6 ? 'kebiao.qingyun3.com（取件码）' : 'listenword.qingyun3.com/elcton（个人）';
      self.refreshLocal(function () {
        self.health();
      });
    });
  },
  onDestroy: function onDestroy() {
    this.dead = true;
    this.gen++;
    try {
      clearTimeout(this.wdTimer);
    } catch (e) {}
    this.wdTimer = null;
  },
  onBack: function onBack() {
    _router["default"].back();
  },
  onRowClick: function onRowClick(idx) {
    var r = this.rows[idx];
    if (!r) {
      return;
    }
    if (idx === 2) {
      _router["default"].push({
        uri: 'pages/code/code'
      });
      return;
    }
    if (idx === 3) {
      this.detail = '重跑自检…';
      this.health();
      return;
    }
    if (idx === 0) {
      this.detail = '刷新本地…';
      this.refreshLocal(function () {});
      return;
    }
    this.detail = r.name + '：' + r.status;
  },
  setRow: function setRow(i, status, color) {
    var list = this.rows.slice();
    if (!list[i]) {
      return;
    }
    list[i] = {
      name: list[i].name,
      status: status,
      color: color
    };
    this.rows = list;
  },
  loadCode: function loadCode(cb) {
    var self = this;
    var done = function done(v) {
      self.pickupCode = v;
      if (v.length === 6) {
        self.setRow(2, '已设置 ' + v, '#4caf50');
      } else {
        self.setRow(2, '未设置 · 点这里填', '#ffc107');
      }
      if (cb) {
        cb();
      }
    };
    try {
      _fs["default"].readFile(CODE_URI, function (err, text) {
        if (self.dead) {
          return;
        }
        var v = '';
        if (err === undefined || err === null) {
          var t = String(text === undefined || text === null ? '' : text);
          for (var i = 0; i < t.length; i++) {
            var cc = t.charCodeAt(i);
            if (cc >= 48 && cc <= 57 && v.length < 6) {
              v += t.charAt(i);
            }
          }
        }
        done(v);
      });
    } catch (e) {
      done('');
    }
  },
  scheduleUrl: function scheduleUrl() {
    if (this.pickupCode && this.pickupCode.length === 6) {
      return SITE + 'api.php?action=get&pickup=' + this.pickupCode;
    }
    return LEGACY + 'schedule.json';
  },
  refreshLocal: function refreshLocal(cb) {
    var self = this;
    try {
      _data["default"].getDoc(function (doc) {
        if (!self.dead && doc) {
          self.localRev = num(doc.rev, 0);
          self.localCount = doc.courses && doc.courses.length ? doc.courses.length : 0;
          self.setRow(0, 'rev ' + self.localRev + ' · ' + self.localCount + ' 门', '#7c86e0');
        }
        if (cb) {
          cb();
        }
      });
    } catch (e) {
      self.setRow(0, '读取异常', '#f44336');
      if (cb) {
        cb();
      }
    }
  },
  httpGet: function httpGet(url, gen, cb) {
    var self = this;
    if (!self.fetchApi || !self.fetchApi.fetch) {
      cb(false, '@system.fetch 不可用', -100);
      return;
    }
    var done = false;
    var finish = function finish(ok, payload, code) {
      if (done || self.dead || gen !== self.gen) {
        return;
      }
      done = true;
      try {
        clearTimeout(self.wdTimer);
      } catch (e) {}
      cb(ok, payload, code);
    };
    try {
      self.wdTimer = setTimeout(function () {
        finish(false, '看门狗 ' + WATCHDOG_MS / 1000 + 's 到点，无回调', -99);
      }, WATCHDOG_MS);
    } catch (e) {}
    try {
      self.fetchApi.fetch({
        url: url,
        method: 'GET',
        header: {
          'Accept': 'application/json, text/plain'
        },
        success: function success(res) {
          try {
            var body = res && res.data !== undefined && res.data !== null ? String(res.data) : '';
            finish(true, body, res ? res.code : 0);
          } catch (e) {
            finish(false, 'success 抛出 ' + brief(e, 40), -98);
          }
        },
        fail: function fail(res, code) {
          try {
            finish(false, brief(res, 70), code === undefined || code === null ? -97 : code);
          } catch (e) {
            finish(false, 'fail 抛出 ' + brief(e, 40), -96);
          }
        }
      });
    } catch (e) {
      finish(false, '发起异常 ' + brief(e, 50), -95);
    }
  },
  health: function health() {
    var self = this;
    if (self.running) {
      return;
    }
    if (!self.fetchApi) {
      self.setRow(3, 'fetch 模块不可用', '#f44336');
      self.detail = '@system.fetch 加载失败';
      return;
    }
    self.running = true;
    self.gen++;
    var gen = self.gen;
    self.setRow(3, '测试中…', '#ffc107');
    self.httpGet(HEALTH_URL, gen, function (ok, payload, code) {
      self.running = false;
      if (ok && String(payload).indexOf('ok') >= 0) {
        self.setRow(3, '✓ 通 ' + code, '#4caf50');
        self.detail = '自检 ' + brief(payload, 40);
      } else if (ok) {
        self.setRow(3, '✓ 通但内容异常', '#ffc107');
        self.detail = 'HTTP ' + code + ' body=' + brief(payload, 50);
      } else {
        self.setRow(3, '✗ ' + code, '#f44336');
        self.detail = '自检失败 code=' + brief(code, 8) + ' data=' + brief(payload, 60);
      }
    });
  },
  onPull: function onPull() {
    var self = this;
    if (self.running) {
      self.detail = '上一个请求还在跑，等它回来';
      return;
    }
    if (!self.fetchApi) {
      self.setRow(1, 'fetch 模块不可用', '#f44336');
      self.detail = '@system.fetch 加载失败';
      return;
    }
    self.running = true;
    self.gen++;
    var gen = self.gen;
    var url = self.scheduleUrl();
    self.setRow(1, '拉取中…', '#ffc107');
    self.detail = 'GET ' + url;
    self.httpGet(url, gen, function (ok, payload, code) {
      if (!ok) {
        self.running = false;
        self.setRow(1, '✗ ' + code, '#f44336');
        self.detail = '拉取失败 code=' + brief(code, 8) + ' data=' + brief(payload, 60);
        return;
      }
      if (code >= 400) {
        self.running = false;
        self.setRow(1, '✗ HTTP ' + code, '#f44336');
        self.detail = '服务端返回 HTTP ' + code + ' body=' + brief(payload, 50);
        return;
      }
      var remote = null;
      try {
        remote = JSON.parse(payload);
      } catch (e) {
        remote = null;
      }
      if (!remote || (0, _typeof2["default"])(remote) !== 'object') {
        self.running = false;
        self.setRow(1, '✗ 不是合法 JSON', '#f44336');
        self.detail = '解析失败 body=' + brief(payload, 60);
        return;
      }
      if (!remote.schema && remote.doc && (0, _typeof2["default"])(remote.doc) === 'object') {
        remote = remote.doc;
      }
      if (remote.schema !== SCHEMA) {
        self.running = false;
        self.setRow(1, '✗ schema 不匹配', '#f44336');
        self.detail = 'schema=' + brief(remote.schema, 30) + '，不是课表文档，拒绝导入';
        return;
      }
      if (num(remote.version, 0) > VERSION) {
        self.running = false;
        self.setRow(1, '✗ 云端格式更新', '#f44336');
        self.detail = '云端 version=' + remote.version + ' > 本端 v' + VERSION + '，按规范禁止导入，请升级手表端';
        return;
      }
      var normalized = normalize(remote);
      self.decide(normalized, gen);
    });
  },
  decide: function decide(remote, gen) {
    var self = this;
    try {
      _data["default"].getDoc(function (local) {
        if (self.dead || gen !== self.gen) {
          return;
        }
        if (!local) {
          self.running = false;
          self.setRow(1, '✗ 本地读取失败', '#f44336');
          self.detail = 'getDoc 返回空，先看本地课表是否损坏';
          return;
        }
        var same = false;
        try {
          same = sig(local) === sig(remote);
        } catch (e) {
          same = false;
        }
        if (same) {
          self.running = false;
          self.pendingForce = false;
          self.setRow(1, '✓ 已是最新 rev ' + remote.rev, '#4caf50');
          self.detail = '内容与本地完全一致（' + remote.courses.length + ' 门），无需导入';
          return;
        }
        var localRev = num(local.rev, 0);
        if (remote.rev <= localRev && !self.pendingForce) {
          self.running = false;
          self.pendingForce = true;
          self.setRow(1, '本地有改动', '#ffc107');
          self.detail = '本地 rev ' + localRev + ' ≥ 云端 rev ' + remote.rev + ' 且内容不同。再点一次「拉取」= 强制用云端覆盖本地';
          return;
        }
        self.apply(remote, gen);
      });
    } catch (e) {
      self.running = false;
      self.setRow(1, '✗ 异常', '#f44336');
      self.detail = '比对阶段抛出 ' + brief(e, 60);
    }
  },
  apply: function apply(remote, gen) {
    var self = this;
    try {
      _data["default"].replaceDoc(remote, function (ok) {
        if (self.dead || gen !== self.gen) {
          return;
        }
        self.running = false;
        if (ok) {
          self.pendingForce = false;
          self.setRow(1, '✓ 已导入 rev ' + remote.rev, '#4caf50');
          self.detail = '导入 ' + remote.courses.length + ' 门课；落盘后本地 rev 自增（规范 §四.3）';
          self.refreshLocal(function () {
            self.setRow(1, '✓ 已导入 · 本地 rev ' + self.localRev, '#4caf50');
          });
        } else {
          self.setRow(1, '✗ 落盘失败', '#f44336');
          self.detail = 'replaceDoc 回调 false：文件写入失败（空间不足或文件被占用）';
        }
      });
    } catch (e) {
      self.running = false;
      self.setRow(1, '✗ 异常', '#f44336');
      self.detail = '导入阶段抛出 ' + brief(e, 60);
    }
  },
  onRetry: function onRetry() {
    var self = this;
    self.pendingForce = false;
    self.gen++;
    try {
      clearTimeout(self.wdTimer);
    } catch (e) {}
    self.running = false;
    self.setRow(1, '待拉取', '#6c6c80');
    self.setRow(3, '待测', '#6c6c80');
    self.refreshLocal(function () {
      self.health();
    });
  }
};
exports["default"] = _default;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 143:
/***/ (function(module) {

"use strict";


function _interopRequireDefault(obj) {
  return obj && obj.__esModule ? obj : {
    "default": obj
  };
}
module.exports = _interopRequireDefault, module.exports.__esModule = true, module.exports["default"] = module.exports;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 642:
/***/ (function(module) {

"use strict";


function _typeof(obj) {
  "@babel/helpers - typeof";

  return (module.exports = _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (obj) {
    return typeof obj;
  } : function (obj) {
    return obj && "function" == typeof Symbol && obj.constructor === Symbol && obj !== Symbol.prototype ? "symbol" : typeof obj;
  }, module.exports.__esModule = true, module.exports["default"] = module.exports), _typeof(obj);
}
module.exports = _typeof, module.exports.__esModule = true, module.exports["default"] = module.exports;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module is referenced by other modules so it can't be inlined
/******/ 	var __webpack_exports__ = __webpack_require__(732);
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
//# sourceMappingURL=sync.js.map
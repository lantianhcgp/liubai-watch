/******/ (function() { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 237:
/***/ (function(module, __unused_webpack_exports, __webpack_require__) {

var $app_template$ = __webpack_require__(634)
var $app_style$ = __webpack_require__(140)
var $app_script$ = __webpack_require__(869)
var options=$app_script$
 if ($app_script$.__esModule) {

      options = $app_script$.default;
 }
options.styleSheet=$app_style$
options.render=$app_template$;
module.exports=new ViewModel(options);

/***/ }),

/***/ 140:
/***/ (function(module) {

module.exports = {"classSelectors":{"page":{"width":"100%","height":"100%","flexDirection":"column","backgroundColor":724500},"main":{"width":"100%","height":"100%","flexDirection":"column"},"header-bar":{"width":"100%","height":56,"justifyContent":"center","alignItems":"center"},"page-title":{"fontSize":30,"color":16777215},"color-bar":{"width":"100%","height":4},"detail-list":{"width":"100%","height":352},"detail-name-item":{"width":"100%","height":72,"justifyContent":"center","alignItems":"center"},"detail-name":{"fontSize":34,"color":16777215},"detail-item":{"width":"100%","height":52,"backgroundColor":1514280,"marginLeft":16,"marginRight":16,"marginBottom":2,"borderRadius":12},"detail-row":{"width":"100%","height":52,"flexDirection":"row","alignItems":"center","paddingLeft":28,"paddingRight":28},"detail-label":{"fontSize":22,"color":10068408,"width":70},"detail-value":{"fontSize":24,"color":15791098,"marginLeft":14},"action-item":{"width":"100%","height":64,"justifyContent":"center","alignItems":"center"},"action-btn":{"width":"80%","height":50,"borderRadius":25,"justifyContent":"center","alignItems":"center"},"del-btn":{"backgroundColor":15026253},"action-btn-text":{"fontSize":24,"color":16777215},"bottom-bar":{"width":"100%","height":72,"justifyContent":"center","alignItems":"center"},"back-btn":{"width":150,"height":48,"backgroundColor":1975091,"borderRadius":24,"justifyContent":"center","alignItems":"center"},"back-btn-text":{"fontSize":24,"color":12173524},"overlay":{"width":"100%","height":"100%","backgroundColor":"rgba(0,0,0,0.75)","justifyContent":"center","alignItems":"center"},"dialog":{"width":"82%","flexDirection":"column","backgroundColor":1710638,"borderRadius":22,"height":180,"paddingTop":30,"paddingRight":30,"paddingBottom":30,"paddingLeft":30,"alignItems":"center"},"dialog-title":{"fontSize":30,"color":15263984,"marginBottom":24,"height":46},"dialog-row":{"flexDirection":"row","width":258,"justifyContent":"space-between","height":50},"dialog-cancel":{"marginRight":22,"backgroundColor":2763326},"dialog-btn":{"width":118,"height":50,"borderRadius":25,"justifyContent":"center","alignItems":"center"},"dialog-confirm":{"backgroundColor":15684432},"dialog-btn-text":{"fontSize":25,"color":16777215,"height":40}}}

/***/ }),

/***/ 634:
/***/ (function(module) {

module.exports = function (vm) { var _vm = vm || this; return _c('div', {'staticClass' : ["page"],'onBubbleEvents' : {'swipe' : _vm.onSwipe}} , [_i((function () {return !_vm.showDeleteConfirm}),function(){return _c('div', {'staticClass' : ["main"]} , [_c('div', {'staticClass' : ["header-bar"]} , [_c('text', {'attrs' : {'value' : "课程详情"},'staticClass' : ["page-title"]} )] ),_c('div', {'staticClass' : ["color-bar"],'dynamicStyle' :{'backgroundColor' : function () {return _vm.color}}} ),_c('list', {'staticClass' : ["detail-list"]} , [_c('list-item', {'staticClass' : ["detail-name-item"]} , [_c('text', {'attrs' : {'value' : function () {return _vm.courseName}},'staticClass' : ["detail-name"]} )] ),_c('list-item', {'staticClass' : ["detail-item"]} , [_c('div', {'staticClass' : ["detail-row"]} , [_c('text', {'attrs' : {'value' : "星期"},'staticClass' : ["detail-label"]} ),_c('text', {'attrs' : {'value' : function () {return _vm.dayName}},'staticClass' : ["detail-value"]} )] )] ),_c('list-item', {'staticClass' : ["detail-item"]} , [_c('div', {'staticClass' : ["detail-row"]} , [_c('text', {'attrs' : {'value' : "时间"},'staticClass' : ["detail-label"]} ),_c('text', {'attrs' : {'value' : function () {return (_vm.timeRange)+ decodeURI('') +decodeURI('%20(')+ decodeURI('') +(_vm.periodText)+ decodeURI('') +decodeURI(')')}},'staticClass' : ["detail-value"]} )] )] ),_c('list-item', {'staticClass' : ["detail-item"]} , [_c('div', {'staticClass' : ["detail-row"]} , [_c('text', {'attrs' : {'value' : "教师"},'staticClass' : ["detail-label"]} ),_c('text', {'attrs' : {'value' : function () {return _vm.teacher}},'staticClass' : ["detail-value"]} )] )] ),_c('list-item', {'staticClass' : ["detail-item"]} , [_c('div', {'staticClass' : ["detail-row"]} , [_c('text', {'attrs' : {'value' : "周次"},'staticClass' : ["detail-label"]} ),_c('text', {'attrs' : {'value' : function () {return _vm.weekTypeText}},'staticClass' : ["detail-value"]} )] )] ),_c('list-item', {'staticClass' : ["action-item"],'onBubbleEvents' : {'click' : _vm.onDelete}} , [_c('div', {'staticClass' : ["action-btn","del-btn"]} , [_c('text', {'attrs' : {'value' : "删除"},'staticClass' : ["action-btn-text"]} )] )] )] ),_c('div', {'staticClass' : ["bottom-bar"]} , [_c('div', {'staticClass' : ["back-btn"],'onBubbleEvents' : {'click' : _vm.onBack}} , [_c('text', {'attrs' : {'value' : "返回"},'staticClass' : ["back-btn-text"]} )] )] )] )}),_i((function () {return _vm.showDeleteConfirm}),function(){return _c('div', {'staticClass' : ["overlay"]} , [_c('div', {'staticClass' : ["dialog"]} , [_c('text', {'attrs' : {'value' : "确认删除？"},'staticClass' : ["dialog-title"]} ),_c('div', {'staticClass' : ["dialog-row"]} , [_c('div', {'staticClass' : ["dialog-btn","dialog-cancel"],'onBubbleEvents' : {'click' : _vm.onCancelDelete}} , [_c('text', {'attrs' : {'value' : "取消"},'staticClass' : ["dialog-btn-text"]} )] ),_c('div', {'staticClass' : ["dialog-btn","dialog-confirm"],'onBubbleEvents' : {'click' : _vm.onConfirmDelete}} , [_c('text', {'attrs' : {'value' : "删除"},'staticClass' : ["dialog-btn-text"]} )] )] )] )] )})] ) }

/***/ }),

/***/ 598:
/***/ (function(__unused_webpack_module, exports) {

"use strict";


Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports.WEEK_TYPES = exports.PERIOD_TIMES = exports.PERIOD_RANGE = exports.KEY_VERSION = exports.KEY_SETTINGS = exports.KEY_COURSES = exports.DAY_RANGE = exports.DAY_NAMES_SHORT = exports.DAY_NAMES = exports.COURSE_COLORS = void 0;
var COURSE_COLORS = ['#6C63FF', '#00D9FF', '#FF6B6B', '#51CF66', '#FFD43B', '#CC5DE8', '#20C997', '#FF922B'];
exports.COURSE_COLORS = COURSE_COLORS;
var PERIOD_TIMES = [{
  period: 1,
  start: '08:00',
  end: '08:45'
}, {
  period: 2,
  start: '08:55',
  end: '09:40'
}, {
  period: 3,
  start: '10:00',
  end: '10:45'
}, {
  period: 4,
  start: '10:55',
  end: '11:40'
}, {
  period: 5,
  start: '14:00',
  end: '14:45'
}, {
  period: 6,
  start: '14:55',
  end: '15:40'
}, {
  period: 7,
  start: '16:00',
  end: '16:45'
}, {
  period: 8,
  start: '16:55',
  end: '17:40'
}, {
  period: 9,
  start: '19:00',
  end: '19:45'
}, {
  period: 10,
  start: '19:55',
  end: '20:40'
}];
exports.PERIOD_TIMES = PERIOD_TIMES;
var DAY_NAMES = ['', "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D", "\u5468\u65E5"];
exports.DAY_NAMES = DAY_NAMES;
var DAY_NAMES_SHORT = ['', "\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u65E5"];
exports.DAY_NAMES_SHORT = DAY_NAMES_SHORT;
var WEEK_TYPES = [{
  value: 'all',
  label: "\u5168\u90E8"
}, {
  value: 'odd',
  label: "\u5355\u5468"
}, {
  value: 'even',
  label: "\u53CC\u5468"
}];
exports.WEEK_TYPES = WEEK_TYPES;
var PERIOD_RANGE = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
exports.PERIOD_RANGE = PERIOD_RANGE;
var DAY_RANGE = ["\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D", "\u5468\u65E5"];
exports.DAY_RANGE = DAY_RANGE;
var KEY_COURSES = 'schedule_courses';
exports.KEY_COURSES = KEY_COURSES;
var KEY_SETTINGS = 'schedule_settings';
exports.KEY_SETTINGS = KEY_SETTINGS;
var KEY_VERSION = 'schedule_version';
exports.KEY_VERSION = KEY_VERSION;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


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

/***/ 869:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _router = _interopRequireDefault(__webpack_require__(595));
var _data = _interopRequireDefault(__webpack_require__(706));
var _system = _interopRequireDefault(requireModule("@system.storage"));
var _constants = __webpack_require__(598);
var _default = {
  data: {
    courseId: '',
    courseName: '',
    teacher: '',
    dayName: '',
    timeRange: '',
    periodText: '',
    weekTypeText: '',
    color: '',
    showDeleteConfirm: false,
    source: 'main'
  },
  onInit: function onInit() {
    this.readNavData();
  },
  onShow: function onShow() {
    this.readNavData();
  },
  readNavData: function readNavData() {
    var self = this;
    _system["default"].get({
      key: 'nav_courseId',
      "default": '',
      success: function success(cid) {
        _system["default"].get({
          key: 'nav_source',
          "default": 'main',
          success: function success(src) {
            self.source = src;
            if (cid) {
              if (self.courseId === cid && self._courseLoaded) {
                return;
              }
              self.courseId = cid;
              self._courseLoaded = true;
              self.loadCourse();
            }
          }
        });
      }
    });
  },
  loadCourse: function loadCourse() {
    if (!this.courseId) return;
    var page = this;
    _data["default"].findCourse(page.courseId, function (course) {
      if (!course) return;
      page.courseName = course.name;
      page.teacher = course.teacher || '-';
      page.dayName = _constants.DAY_NAMES[course.dayOfWeek];
      page.timeRange = course.startTime + '-' + course.endTime;
      page.periodText = course.startPeriod + '-' + course.endPeriod + "\u8282";
      var wt = "\u5168\u90E8";
      for (var i = 0; i < _constants.WEEK_TYPES.length; i++) {
        if (_constants.WEEK_TYPES[i].value === course.weekType) {
          wt = _constants.WEEK_TYPES[i].label;
          break;
        }
      }
      page.weekTypeText = wt;
      page.color = _constants.COURSE_COLORS[course.colorIndex || 0];
    });
  },
  onDelete: function onDelete() {
    this.showDeleteConfirm = true;
  },
  onConfirmDelete: function onConfirmDelete() {
    var page = this;
    _data["default"].deleteCourse(page.courseId, function (success) {
      if (success) {
        if (page.source === 'week') {
          _router["default"].push({
            uri: 'pages/week/week'
          });
        } else {
          _router["default"].push({
            uri: 'pages/index/index'
          });
        }
      }
    });
  },
  onCancelDelete: function onCancelDelete() {
    this.showDeleteConfirm = false;
  },
  onBack: function onBack() {
    if (this.source === 'week') {
      _router["default"].push({
        uri: 'pages/week/week'
      });
    } else {
      _router["default"].push({
        uri: 'pages/index/index'
      });
    }
  },
  onSwipe: function onSwipe(e) {
    if (e.direction === 'right' && e.distance >= 150) {
      this.onBack();
    }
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
/******/ 	var __webpack_exports__ = __webpack_require__(237);
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
//# sourceMappingURL=detail.js.map
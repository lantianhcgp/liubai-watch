/******/ (function() { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 256:
/***/ (function(module, __unused_webpack_exports, __webpack_require__) {

var $app_template$ = __webpack_require__(561)
var $app_style$ = __webpack_require__(848)
var $app_script$ = __webpack_require__(487)
var options=$app_script$
 if ($app_script$.__esModule) {

      options = $app_script$.default;
 }
options.styleSheet=$app_style$
options.render=$app_template$;
module.exports=new ViewModel(options);

/***/ }),

/***/ 848:
/***/ (function(module) {

module.exports = {"classSelectors":{"container":{"width":"100%","height":"100%","flexDirection":"column","backgroundColor":724500},"header-bar":{"width":"100%","height":56,"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingLeft":22,"paddingRight":22},"page-title":{"fontSize":28,"color":15791098},"week-label":{"fontSize":21,"color":10068408},"day-tabs":{"width":"100%","height":52,"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingLeft":16,"paddingRight":16},"day-tab":{"width":44,"height":38,"backgroundColor":7103487,"borderRadius":19,"justifyContent":"center","alignItems":"center"},"day-tab-text":{"fontSize":22,"color":16777215},"day-tab-inactive":{"width":44,"height":38,"justifyContent":"center","alignItems":"center"},"day-tab-text-off":{"fontSize":22,"color":6449792},"course-list":{"width":"100%","height":304},"item":{"width":"100%","height":92,"justifyContent":"center","alignItems":"center"},"item-bg":{"width":372,"height":78,"backgroundColor":1514280,"borderRadius":16,"flexDirection":"row","alignItems":"center","justifyContent":"space-between","paddingLeft":18,"paddingRight":18},"item-left":{"flexDirection":"row","alignItems":"center","width":210,"height":56},"status-dot":{"width":10,"height":10,"borderRadius":5,"marginRight":14},"item-main":{"flexDirection":"column","width":186,"height":56,"justifyContent":"center"},"item-name":{"fontSize":25,"color":15791098,"height":30},"item-teacher":{"fontSize":18,"color":10068408,"marginTop":2,"height":22},"item-time":{"fontSize":19,"color":10068408},"empty-text":{"fontSize":26,"color":6449792},"empty-bottom":{"width":"100%","height":80},"bottom-bar":{"width":"100%","height":72,"flexDirection":"row","justifyContent":"center","alignItems":"center"},"action-btn":{"height":48,"borderRadius":24,"justifyContent":"center","alignItems":"center","marginLeft":10,"marginRight":10},"back-btn":{"width":150,"backgroundColor":1975091},"back-btn-text":{"fontSize":24,"color":12173524},"sync-btn":{"width":150,"backgroundColor":7103487},"sync-btn-text":{"fontSize":24,"color":16777215}}}

/***/ }),

/***/ 561:
/***/ (function(module) {

module.exports = function (vm) { var _vm = vm || this; return _c('div', {'staticClass' : ["container"]} , [_c('div', {'staticClass' : ["header-bar"]} , [_c('text', {'attrs' : {'value' : "周视图"},'staticClass' : ["page-title"]} ),_c('text', {'attrs' : {'value' : function () {return _vm.weekDisplay}},'staticClass' : ["week-label"]} )] ),_c('div', {'staticClass' : ["day-tabs"]} , [_i((function () {return _vm.selectedDay===1}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(1,evt)}}} , [_c('text', {'attrs' : {'value' : "一"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==1}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(1,evt)}}} , [_c('text', {'attrs' : {'value' : "一"},'staticClass' : ["day-tab-text-off"]} )] )}),_i((function () {return _vm.selectedDay===2}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(2,evt)}}} , [_c('text', {'attrs' : {'value' : "二"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==2}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(2,evt)}}} , [_c('text', {'attrs' : {'value' : "二"},'staticClass' : ["day-tab-text-off"]} )] )}),_i((function () {return _vm.selectedDay===3}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(3,evt)}}} , [_c('text', {'attrs' : {'value' : "三"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==3}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(3,evt)}}} , [_c('text', {'attrs' : {'value' : "三"},'staticClass' : ["day-tab-text-off"]} )] )}),_i((function () {return _vm.selectedDay===4}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(4,evt)}}} , [_c('text', {'attrs' : {'value' : "四"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==4}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(4,evt)}}} , [_c('text', {'attrs' : {'value' : "四"},'staticClass' : ["day-tab-text-off"]} )] )}),_i((function () {return _vm.selectedDay===5}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(5,evt)}}} , [_c('text', {'attrs' : {'value' : "五"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==5}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(5,evt)}}} , [_c('text', {'attrs' : {'value' : "五"},'staticClass' : ["day-tab-text-off"]} )] )}),_i((function () {return _vm.selectedDay===6}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(6,evt)}}} , [_c('text', {'attrs' : {'value' : "六"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==6}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(6,evt)}}} , [_c('text', {'attrs' : {'value' : "六"},'staticClass' : ["day-tab-text-off"]} )] )}),_i((function () {return _vm.selectedDay===7}),function(){return _c('div', {'staticClass' : ["day-tab"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(7,evt)}}} , [_c('text', {'attrs' : {'value' : "日"},'staticClass' : ["day-tab-text"]} )] )}),_i((function () {return _vm.selectedDay!==7}),function(){return _c('div', {'staticClass' : ["day-tab-inactive"],'onBubbleEvents' : {'click' : function (evt) {_vm.onDaySelect(7,evt)}}} , [_c('text', {'attrs' : {'value' : "日"},'staticClass' : ["day-tab-text-off"]} )] )})] ),_c('list', {'attrs' : {'ref' : "courseList"},'staticClass' : ["course-list"]} , [_l((function () {return _vm.dayCourses}),function(item,idx){return _c('list-item', {'staticClass' : ["item"],'onBubbleEvents' : {'click' : function (evt) {_vm.onCourseClick(item.id,evt)}}} , [_c('div', {'staticClass' : ["item-bg"]} , [_c('div', {'staticClass' : ["item-left"]} , [_c('div', {'staticClass' : ["status-dot"],'dynamicStyle' :{'backgroundColor' : function () {return item.statusColor}}} ),_c('div', {'staticClass' : ["item-main"]} , [_c('text', {'attrs' : {'value' : function () {return item.name}},'staticClass' : ["item-name"]} ),_c('text', {'attrs' : {'value' : function () {return item.teacher}},'staticClass' : ["item-teacher"]} )] )] ),_c('text', {'attrs' : {'value' : function () {return item.timeRange}},'staticClass' : ["item-time"]} )] )] )}),_i((function () {return _vm.isEmpty}),function(){return _c('list-item', {'staticClass' : ["item"]} , [_c('div', {'staticClass' : ["item-bg"]} , [_c('text', {'attrs' : {'value' : "这天没有课程"},'staticClass' : ["empty-text"]} )] )] )}),_c('list-item', {'staticClass' : ["empty-bottom"]} )] ),_c('div', {'staticClass' : ["bottom-bar"]} , [_c('div', {'staticClass' : ["action-btn","back-btn"],'onBubbleEvents' : {'click' : _vm.onBack}} , [_c('text', {'attrs' : {'value' : "返回"},'staticClass' : ["back-btn-text"]} )] ),_c('div', {'staticClass' : ["action-btn","sync-btn"],'onBubbleEvents' : {'click' : _vm.onSyncClick}} , [_c('text', {'attrs' : {'value' : "同步"},'staticClass' : ["sync-btn-text"]} )] )] )] ) }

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

/***/ 236:
/***/ (function(__unused_webpack_module, exports) {

"use strict";


Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
function getDayOfWeek() {
  var d = new Date().getDay();
  return d === 0 ? 7 : d;
}
function timeToMinutes(timeStr) {
  var parts = timeStr.split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
}
function getCurrentMinutes() {
  var now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}
function isCourseActive(course) {
  var now = getCurrentMinutes();
  var start = timeToMinutes(course.startTime);
  var end = timeToMinutes(course.endTime);
  return getDayOfWeek() === course.dayOfWeek && now >= start && now < end;
}
function isCourseInWeek(course, currentWeek) {
  if (course.weekType === 'all') return true;
  if (course.weekType === 'odd') return currentWeek % 2 === 1;
  if (course.weekType === 'even') return currentWeek % 2 === 0;
  return true;
}
function getNextCourseCountdown(courses, currentWeek) {
  var now = getCurrentMinutes();
  var today = getDayOfWeek();
  var nextCourse = null;
  var minDiff = 9999;
  for (var i = 0; i < courses.length; i++) {
    var c = courses[i];
    if (!isCourseInWeek(c, currentWeek)) continue;
    if (c.dayOfWeek !== today) continue;
    var start = timeToMinutes(c.startTime);
    var diff = start - now;
    if (diff > 0 && diff < minDiff) {
      minDiff = diff;
      nextCourse = c;
    }
  }
  return {
    course: nextCourse,
    minutesLeft: minDiff
  };
}
function formatCountdown(minutes) {
  if (minutes < 0) return '';
  if (minutes < 60) return minutes + "\u5206\u949F\u540E";
  var h = Math.floor(minutes / 60);
  var m = minutes % 60;
  return h + "\u65F6" + (m > 0 ? m + "\u5206" : '') + "\u540E";
}
function generateId() {
  return 'c_' + Date.now();
}
function calculateCurrentWeek(semesterStart) {
  if (!semesterStart) return 1;
  var start = new Date(semesterStart);
  var now = new Date();
  var diffMs = now.getTime() - start.getTime();
  var diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 1;
  return Math.floor(diffDays / 7) + 1;
}
function getDateString() {
  var now = new Date();
  return now.getMonth() + 1 + "\u6708" + now.getDate() + "\u65E5";
}
var _default = {
  getDayOfWeek: getDayOfWeek,
  timeToMinutes: timeToMinutes,
  getCurrentMinutes: getCurrentMinutes,
  isCourseActive: isCourseActive,
  isCourseInWeek: isCourseInWeek,
  getNextCourseCountdown: getNextCourseCountdown,
  formatCountdown: formatCountdown,
  generateId: generateId,
  calculateCurrentWeek: calculateCurrentWeek,
  getDateString: getDateString
};
exports["default"] = _default;

function requireModule(moduleName) {
  return requireNative(moduleName.slice(1));
}


/***/ }),

/***/ 487:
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
var _utils = _interopRequireDefault(__webpack_require__(236));
var _constants = __webpack_require__(598);
var _default = {
  data: {
    currentWeek: 1,
    weekDisplay: '',
    selectedDay: 1,
    dayCourses: [],
    isEmpty: true
  },
  onInit: function onInit() {
    this.selectedDay = _utils["default"].getDayOfWeek();
    this.loadData();
  },
  onShow: function onShow() {
    this.loadData();
    this.enableRotation('courseList', true);
  },
  onHide: function onHide() {
    this.enableRotation('courseList', false);
  },
  onDestroy: function onDestroy() {
    this.enableRotation('courseList', false);
  },
  enableRotation: function enableRotation(ref, value) {
    var r = this.$refs[ref];
    if (r && r.rotation) {
      r.rotation({
        focus: value
      });
    }
  },
  onDaySelect: function onDaySelect(day) {
    this.selectedDay = day;
    this.loadDayCourses();
  },
  loadData: function loadData() {
    var self = this;
    _data["default"].loadSettings(function (settings) {
      self.currentWeek = _utils["default"].calculateCurrentWeek(settings.semesterStart);
      self.weekDisplay = "\u7B2C" + self.currentWeek + "\u5468";
      self.loadDayCourses();
    });
  },
  loadDayCourses: function loadDayCourses() {
    var self = this;
    _data["default"].getCoursesForDay(self.selectedDay, self.currentWeek, function (courses) {
      var list = [];
      var now = _utils["default"].getCurrentMinutes();
      var today = _utils["default"].getDayOfWeek();
      for (var i = 0; i < courses.length; i++) {
        var c = courses[i];
        var startMin = _utils["default"].timeToMinutes(c.startTime);
        var endMin = _utils["default"].timeToMinutes(c.endTime);
        var statusColor = '#4caf50';
        if (self.selectedDay < today || self.selectedDay === today && now >= endMin) {
          statusColor = '#f44336';
        } else if (self.selectedDay === today && now >= startMin && now < endMin) {
          statusColor = '#ffc107';
        }
        list.push({
          id: c.id,
          name: c.name,
          teacher: c.teacher,
          timeRange: c.startTime + ' - ' + c.endTime,
          periodText: c.startPeriod + '-' + c.endPeriod + "\u8282",
          color: _constants.COURSE_COLORS[c.colorIndex || 0],
          statusColor: statusColor
        });
      }
      var key = self.selectedDay + ':' + JSON.stringify(list);
      if (self._dayKey === key) {
        return;
      }
      self._dayKey = key;
      self.dayCourses = list;
      self.isEmpty = list.length === 0;
    });
  },
  onSyncClick: function onSyncClick() {
    _router["default"].push({
      uri: 'pages/sync/sync'
    });
  },
  onCourseClick: function onCourseClick(courseId) {
    if (!courseId) return;
    _system["default"].set({
      key: 'nav_courseId',
      value: courseId,
      success: function success() {
        _system["default"].set({
          key: 'nav_source',
          value: 'week',
          success: function success() {
            _router["default"].push({
              uri: 'pages/detail/detail'
            });
          }
        });
      }
    });
  },
  onBack: function onBack() {
    _router["default"].push({
      uri: 'pages/index/index'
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
/******/ 	var __webpack_exports__ = __webpack_require__(256);
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
//# sourceMappingURL=week.js.map
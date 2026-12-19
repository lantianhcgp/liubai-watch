/******/ (function() { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 435:
/***/ (function(module, __unused_webpack_exports, __webpack_require__) {

var $app_template$ = __webpack_require__(186)
var $app_style$ = __webpack_require__(881)
var $app_script$ = __webpack_require__(341)
var options=$app_script$
 if ($app_script$.__esModule) {

      options = $app_script$.default;
 }
options.styleSheet=$app_style$
options.render=$app_template$;
module.exports=new ViewModel(options);

/***/ }),

/***/ 881:
/***/ (function(module) {

module.exports = {"classSelectors":{"container":{"width":"100%","height":"100%","flexDirection":"column","backgroundColor":724500},"header-bar":{"width":"100%","height":56,"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingLeft":24,"paddingRight":24},"title":{"fontSize":30,"color":15791098},"subtitle":{"fontSize":17,"color":10068408},"display":{"width":"100%","height":52,"justifyContent":"center","alignItems":"center","paddingLeft":24,"paddingRight":24},"digits":{"fontSize":36,"color":15791098,"letterSpacing":6},"hintbox":{"width":"100%","height":20,"justifyContent":"center","alignItems":"center","paddingLeft":24,"paddingRight":24},"hint":{"fontSize":15,"color":14263361},"pad":{"width":"100%","height":218,"paddingLeft":24,"paddingRight":24,"flexDirection":"row","flexWrap":"wrap","justifyContent":"space-between","alignContent":"space-between"},"key":{"width":116,"height":50,"backgroundColor":2040884,"borderRadius":14,"justifyContent":"center","alignItems":"center"},"keytext":{"fontSize":26,"color":15265012},"bottom-bar":{"width":"100%","height":66,"paddingBottom":12,"flexDirection":"row","justifyContent":"center","alignItems":"center"},"nav-btn":{"width":150,"height":52,"backgroundColor":7103487,"borderRadius":26,"justifyContent":"center","alignItems":"center","marginLeft":10,"marginRight":10},"nav-btn-alt":{"width":150,"height":52,"backgroundColor":1975091,"borderRadius":26,"justifyContent":"center","alignItems":"center","marginLeft":10,"marginRight":10},"nav-btn-text":{"fontSize":24,"color":15265012}}}

/***/ }),

/***/ 186:
/***/ (function(module) {

module.exports = function (vm) { var _vm = vm || this; return _c('div', {'staticClass' : ["container"]} , [_c('div', {'staticClass' : ["header-bar"]} , [_c('text', {'attrs' : {'value' : "取件码"},'staticClass' : ["title"]} ),_c('text', {'attrs' : {'value' : "6 位数字"},'staticClass' : ["subtitle"]} )] ),_c('div', {'staticClass' : ["display"]} , [_c('text', {'attrs' : {'value' : function () {return _vm.digits}},'staticClass' : ["digits"]} )] ),_c('div', {'staticClass' : ["hintbox"]} , [_c('text', {'attrs' : {'value' : function () {return _vm.hint}},'staticClass' : ["hint"]} )] ),_c('div', {'staticClass' : ["pad"]} , [_l((function () {return _vm.keys}),function(item,idx){return _c('div', {'staticClass' : ["key"],'onBubbleEvents' : {'click' : function (evt) {_vm.onKey(idx,evt)}}} , [_c('text', {'attrs' : {'value' : function () {return item}},'staticClass' : ["keytext"]} )] )})] ),_c('div', {'staticClass' : ["bottom-bar"]} , [_c('div', {'staticClass' : ["nav-btn-alt"],'onBubbleEvents' : {'click' : _vm.onCancel}} , [_c('text', {'attrs' : {'value' : "返回"},'staticClass' : ["nav-btn-text"]} )] ),_c('div', {'staticClass' : ["nav-btn"],'onBubbleEvents' : {'click' : _vm.onOk}} , [_c('text', {'attrs' : {'value' : "确定"},'staticClass' : ["nav-btn-text"]} )] )] )] ) }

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

/***/ 341:
/***/ (function(__unused_webpack_module, exports, __webpack_require__) {

"use strict";


var _interopRequireDefault = __webpack_require__(143);
Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _fs = _interopRequireDefault(__webpack_require__(699));
var _router = _interopRequireDefault(__webpack_require__(595));
var URI = 'internal://app/sync.code.txt';
function digitsOnly(s) {
  var out = '';
  s = String(s === undefined || s === null ? '' : s);
  for (var i = 0; i < s.length; i++) {
    var cc = s.charCodeAt(i);
    if (cc >= 48 && cc <= 57 && out.length < 6) {
      out += s.charAt(i);
    }
  }
  return out;
}
var _default = {
  data: {
    digits: '· · · · · ·',
    hint: '在网页上建好课表，把 6 位取件码输在这里',
    keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '删除', '0', '']
  },
  onInit: function onInit() {
    this.dead = false;
    this.value = '';
    var self = this;
    try {
      _fs["default"].readFile(URI, function (code, text) {
        if (self.dead) {
          return;
        }
        if (code === undefined || code === null) {
          self.value = digitsOnly(text);
          if (self.value.length === 6) {
            self.hint = '已填入之前保存的取件码，可直接改';
          }
        }
        self.paint();
      });
    } catch (e) {
      self.paint();
    }
    this.paint();
  },
  onDestroy: function onDestroy() {
    this.dead = true;
  },
  paint: function paint() {
    var s = '';
    for (var i = 0; i < 6; i++) {
      s += i < this.value.length ? this.value.charAt(i) : '·';
      if (i < 5) {
        s += ' ';
      }
    }
    this.digits = s;
  },
  onKey: function onKey(idx) {
    var k = this.keys[idx];
    if (k === undefined || k === null || k === '') {
      return;
    }
    if (k === '删除') {
      this.value = this.value.substring(0, this.value.length - 1);
    } else if (this.value.length < 6) {
      this.value = this.value + k;
    }
    if (this.value.length === 6) {
      this.hint = '填好了，点「确定」保存';
    } else {
      this.hint = '还差 ' + (6 - this.value.length) + ' 位';
    }
    this.paint();
  },
  onCancel: function onCancel() {
    _router["default"].push({
      uri: 'pages/sync/sync'
    });
  },
  onOk: function onOk() {
    var self = this;
    if (self.value.length !== 6) {
      self.hint = '取件码是 6 位数字，还差 ' + (6 - self.value.length) + ' 位';
      return;
    }
    self.hint = '保存中…';
    try {
      _fs["default"].writeFile(URI, self.value, function (code) {
        if (self.dead) {
          return;
        }
        if (code !== undefined && code !== null) {
          self.hint = '写入失败 code=' + code;
          return;
        }
        _router["default"].push({
          uri: 'pages/sync/sync'
        });
      });
    } catch (e) {
      self.hint = '异常：写入抛错';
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
/******/ 	var __webpack_exports__ = __webpack_require__(435);
/******/ 	
/******/ 	return __webpack_exports__;
/******/ })()
;
//# sourceMappingURL=code.js.map
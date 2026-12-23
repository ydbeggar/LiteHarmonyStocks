import Session from '../../common/session.js';
import Store from '../../common/store.js';
import Screen from '../../common/screen.js';
import Layout from '../../common/layout.js';
import Gesture from '../../common/gesture.js';
import Nav from '../../common/nav.js';

var VERSION_TEXT = '轻鸿股票 v1.1.0 (1100)';
var KEEP_ON_BG = '#0091FF';
var KEEP_OFF_BG = '#1C1C1E';
var KEEP_ON_FG = '#FFFFFF';
var KEEP_OFF_FG = '#8C8C8C';

export default {
  data: {
    g: {},
    ready: false,
    redUpBg: '#1C1C1E',
    greenUpBg: '#141416',
    redUpBorder: '#0091FF',
    greenUpBorder: '#2C2C2E',
    redUpMark: '已选',
    greenUpMark: '',
    kOnBg: KEEP_ON_BG,
    kOffBg: KEEP_OFF_BG,
    kOnFg: KEEP_ON_FG,
    kOffFg: KEEP_OFF_FG,
    versionText: VERSION_TEXT
  },

  onInit() {
    var that = this;
    this._active = false;
    this._state = Session.get();
    this.g = Layout.geometry(null);
    this.applySchemeUI();
    this.applyKeepUI();
    Layout.init(function (profile) {
      that.g = Layout.geometry(profile);
      that.ready = true;
    });
    Session.ensure(function () {
      that.applySchemeUI();
      that.applyKeepUI();
      if (that._active) {
        Screen.apply(that._state.keepOn);
      }
    });
  },

  onShow() {
    this._active = true;
    Screen.apply(this._state.keepOn);
  },

  onHide() {
    this._active = false;
  },

  onDestroy() {
    this.onHide();
  },

  applySchemeUI() {
    var redUp = this._state.redUp === true;
    this.redUpBg = redUp ? '#1C1C1E' : '#141416';
    this.greenUpBg = redUp ? '#141416' : '#1C1C1E';
    this.redUpBorder = redUp ? '#0091FF' : '#2C2C2E';
    this.greenUpBorder = redUp ? '#2C2C2E' : '#0091FF';
    this.redUpMark = redUp ? '已选' : '';
    this.greenUpMark = redUp ? '' : '已选';
  },

  applyKeepUI() {
    var on = this._state.keepOn === true;
    this.kOnBg = on ? KEEP_ON_BG : KEEP_OFF_BG;
    this.kOffBg = on ? KEEP_OFF_BG : KEEP_ON_BG;
    this.kOnFg = on ? KEEP_ON_FG : KEEP_OFF_FG;
    this.kOffFg = on ? KEEP_OFF_FG : KEEP_ON_FG;
  },

  onScheme(redUp) {
    var st = this._state;
    st.redUp = redUp === true;
    this.applySchemeUI();
    Store.saveScheme(st.redUp, function (ok) {
      if (!ok) {
        st.statusText = '配色保存失败';
      }
    });
  },

  onKeep(on) {
    var st = this._state;
    var next = on === true;
    st.keepOn = next;
    this.applyKeepUI();
    Screen.apply(next);
    Store.saveKeepOn(next, function (ok) {
      if (!ok) {
        st.statusText = '常亮设置保存失败';
      }
    });
  },

  onBack() {
    Nav.go(Nav.HOME);
  },

  onSwipe(event) {
    if (Gesture.swipeDir(event) === 'right') {
      this.onBack();
    }
  },

  onTouchStart(event) {
    Gesture.remember(this, event);
  },

  onTouchEnd(event) {
    if (Gesture.take(this, event) === 'right') {
      this.onBack();
    }
  }
};

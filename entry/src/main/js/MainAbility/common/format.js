/**
 * 页面间共享的轻量展示工具（纯 ES5、零正则）。
 * 拆分多页后，颜色/涨跌格式化在各页复用，避免重复代码撑大单页 JS。
 */
var RED = '#FF4245';
var GREEN = '#30D158';
var GREY = '#BFBFBF';

function validNumber(value) {
  return typeof value === 'number' && isFinite(value);
}

function changeColor(change, redUp) {
  if (!validNumber(change) || change === 0) {
    return GREY;
  }
  var up = change > 0;
  if (redUp) {
    return up ? RED : GREEN;
  }
  return up ? GREEN : RED;
}

function pad(value) {
  return value < 10 ? '0' + value : String(value);
}

function clock() {
  var now = new Date();
  return pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}

function inputValue(event) {
  if (event === null || event === undefined) {
    return '';
  }
  if (typeof event === 'string') {
    return event;
  }
  if (typeof event.value === 'string') {
    return event.value;
  }
  if (typeof event.text === 'string') {
    return event.text;
  }
  return '';
}

export default {
  RED: RED,
  GREEN: GREEN,
  GREY: GREY,
  validNumber: validNumber,
  changeColor: changeColor,
  pad: pad,
  clock: clock,
  inputValue: inputValue
};
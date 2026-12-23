/**
 * 多页路由：FIT 408×480 与 GT 466×466 各有一套静态 CSS 页面目录，
 * 运行时按 Layout 判定的形态选择对应目录；参数仍走 common/session.js。
 */
import router from '@system.router';
import Layout from './layout.js';

var MAP = {
  home: { fit: 'pages/index/index', round: 'pages/index_r/index_r' },
  detail: { fit: 'pages/detail/detail', round: 'pages/detail_r/detail_r' },
  full: { fit: 'pages/fullchart/fullchart', round: 'pages/fullchart_r/fullchart_r' },
  add: { fit: 'pages/add/add', round: 'pages/add_r/add_r' },
  settings: { fit: 'pages/settings/settings', round: 'pages/settings_r/settings_r' }
};

function target(kind) {
  var entry = MAP[kind];
  if (!entry) {
    return kind;
  }
  return Layout.isRound() ? entry.round : entry.fit;
}

function go(kind) {
  try {
    router.replace({ uri: target(kind) });
  } catch (err) {
    /* 导航异常不阻断页面逻辑 */
  }
}

export default {
  HOME: 'home',
  DETAIL: 'detail',
  FULL: 'full',
  ADD: 'add',
  SETTINGS: 'settings',
  target: target,
  go: go
};

// Android WebView overlay. Loaded after app.js so desktop files stay unchanged.
;(() => {
  // app.js has already saved the initial defaults before this script runs.
  if (!cfg.phoneSetup) {
    cfg.phoneSetup = true;
    cfg.quality = 0;
    cfg.auto = 1;
    persist();
  }

  const pedals = $('touch').lastElementChild;
  const gas = throttleKey;
  gas.hidden = !!cfg.auto;
  const left = $('touch').firstElementChild;
  left.firstElementChild.setAttribute('aria-label','左转');
  left.lastElementChild.setAttribute('aria-label','右转');
  pedals.querySelector('[data-key="ShiftLeft"]').setAttribute('aria-label','氮气');

  const view = document.createElement('button');
  view.id = 'changeView';
  view.setAttribute('aria-label','切换驾驶视角');
  view.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="4"/></svg>';
  view.onclick = () => {
    if (state !== 'race' || paused || updating) return;
    cfg.view = (cfg.view + 1) % cameras.length;
    persist();
    run.tell(cameras[cfg.view], .72);
  };
  $('hud').appendChild(view);

  // Use the existing routing, state and options. Only adjust the Android panel
  // content and scroll boundaries. The primary action stays in reach on short phones.
  const originalPopup = popup;
  const article = $('overlay').querySelector('article');
  const sheet = $('sheet');
  popup = function (type) {
    $('overlay').dataset.panel = type;
    const previousTop = modal === type ? article.scrollTop : 0;
    const previousBrief = modal === type ? sheet.querySelector('.brief')?.scrollTop : 0;
    originalPopup(type);
    if (type === 'controls') {
      sheet.innerHTML = row('起步',cfg.auto ? '自动油门已开启' : '按住右侧油门')
        + row('转向','按住左侧方向键，可滑动换向')
        + row('漂移','转向时按住漂移')
        + row('氮气','按住 N₂O 冲刺')
        + row('切换驾驶视角','点右上角相机')
        + row('拍照','暂停后进入摄影模式')
        + '<p>车速超过 58 km/h 后可以漂移。入弯前刹车，出弯时松开漂移并按住氮气。贴近前车跟跑可补充氮气。</p>'
        + action('back','知道了',true);
    } else if (type === 'prefs') {
      gas.hidden = !!cfg.auto;
      sheet.querySelector('p').textContent = '关闭自动油门后，右下角会显示油门键。进度保存在本机。';
    } else if (type === 'pause') {
      sheet.querySelector('[data-act="photo"]').textContent = '进入摄影模式';
    } else if (type === 'error') {
      sheet.querySelector('p').textContent = '请确认设备支持 WebGL，并更新 Android 系统 WebView 后重试。';
    } else if (type === 'event' || type === 'tour') {
      const detail = sheet.querySelector('.rightPane');
      const brief = document.createElement('div');
      brief.className = 'brief scrollbox';
      const pilot = detail.querySelector('.pilot');
      while (detail.firstElementChild && detail.firstElementChild !== pilot) {
        brief.appendChild(detail.firstElementChild);
      }
      detail.prepend(brief);
      brief.scrollTop = previousBrief || 0;
    }
    article.scrollTop = previousTop;
  };
})();

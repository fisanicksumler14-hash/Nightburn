// These hooks are supplied only to the game's isolated WebView.
(() => {
  let pending = false;
  function saved(result) {
    pending = false;
    $('saveStill').disabled = false;
    $('saveStill').textContent = result > 0 ? '再次保存' : result === 0 ? '保存照片' : '请重试';
  }
  function save() {
    if (pending || !takingPhoto()) return;
    pending = true;
    $('saveStill').disabled = true;
    $('saveStill').textContent = '正在导出';
    try {
      shootFrame();
      $('game').toBlob(blob => {
        if (!blob) { saved(-1); return; }
        const reader = new FileReader();
        reader.onerror = () => saved(-1);
        reader.onload = () => {
          try {
            // Bound bridge messages so high-resolution photos fit even on low-memory devices.
            const b64 = reader.result.split(',')[1];
            if (b64.length > 16*1024*1024 || !NativeAlbum.begin()) throw Error();
            for (let i=0; i<b64.length; i+=65536) {
              if (!NativeAlbum.chunk(b64.slice(i,i+65536))) throw Error();
            }
            NativeAlbum.chooseDestination();
          } catch { saved(-1); }
        };
        reader.readAsDataURL(blob);
      },'image/png');
    } catch { saved(-1); }
  }
  function background() {
    clearKeys();
    if (!takingPhoto()) pause();
    if (audio.ctx?.state === 'running') audio.ctx.suspend().catch(()=>{});
  }
  function foreground() {
    if (lostGraphics) return;
    prev=performance.now();
    if (audio.ctx?.state === 'suspended') audio.ctx.resume().catch(()=>{});
  }
  window.NightburnHost = {
    save, saved, background, foreground,
    back() {
      if (lostGraphics) { location.reload(); return true; }
      if (updating) return true;
      if (!modal && state === 'home') return false;
      back(); return true;
    }
  };
  document.addEventListener('visibilitychange', () => document.hidden ? background() : foreground());
})();

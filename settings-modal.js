(() => {
  if (window.__greenrootSettingsPopup) return;
  window.__greenrootSettingsPopup = true;
  const style = document.createElement('style');
  style.textContent = `
    .gr-settings-overlay{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(8,25,16,.68);backdrop-filter:blur(5px)}
    .gr-settings-overlay.is-open{display:flex}
    .gr-settings-dialog{position:relative;width:min(900px,96vw);height:min(850px,92vh);background:#f6f6ee;border:1px solid #dce5d7;border-radius:20px;box-shadow:0 24px 80px rgba(0,0,0,.3);overflow:hidden;display:flex;flex-direction:column}
    .gr-settings-toolbar{height:54px;flex:0 0 54px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:#153c2b;color:#fff;font:600 14px system-ui,sans-serif}
    .gr-settings-close{width:34px;height:34px;border:0;border-radius:50%;background:#ffffff20;color:#fff;font-size:24px;line-height:1;cursor:pointer}
    .gr-settings-frame{width:100%;height:100%;border:0;background:#f6f6ee}
    body.gr-settings-lock{overflow:hidden}
    @media(max-width:600px){.gr-settings-overlay{padding:0}.gr-settings-dialog{width:100vw;height:100dvh;max-height:100dvh;border:0;border-radius:0}.gr-settings-toolbar{height:50px;flex-basis:50px}}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.className = 'gr-settings-overlay';
  overlay.innerHTML = '<section class="gr-settings-dialog" role="dialog" aria-modal="true" aria-label="GREENROOT Settings"><div class="gr-settings-toolbar"><span>GREENROOT Settings</span><button class="gr-settings-close" type="button" aria-label="Close settings">×</button></div><iframe class="gr-settings-frame" title="GREENROOT Settings" src="about:blank"></iframe></section>';
  document.body.appendChild(overlay);
  const frame = overlay.querySelector('iframe');
  const closeBtn = overlay.querySelector('button');
  let previousFocus = null;
  function close(){overlay.classList.remove('is-open');document.body.classList.remove('gr-settings-lock');frame.src='about:blank';if(previousFocus)previousFocus.focus();}
  function open(trigger){previousFocus=trigger||document.activeElement;frame.src='/settings.html';overlay.classList.add('is-open');document.body.classList.add('gr-settings-lock');closeBtn.focus();}
  closeBtn.addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay.classList.contains('is-open'))close()});
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href]');
    if(!link)return;
    const url=new URL(link.href,location.href);
    if(url.origin===location.origin && /\/settings\.html\/?$/.test(url.pathname)){
      e.preventDefault();e.stopPropagation();open(link);
    }
  },true);
  frame.addEventListener('load',()=>{
    try{
      frame.contentDocument.addEventListener('click',e=>{
        const a=e.target.closest('a[href]');
        if(!a)return;
        const url=new URL(a.href,frame.contentWindow.location.href);
        if(url.origin===location.origin && (url.pathname==='/'||url.pathname==='/index.html')){e.preventDefault();close();}
      },true);
    }catch(_){/* Same-origin frame is expected; browser security remains in force. */}
  });
})();

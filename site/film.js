/* the film: one big button to start, the browser's own controls after that */
{ const v = document.getElementById('film'), b = document.getElementById('play');
  b.onclick = () => { v.controls = true; b.hidden = true; v.focus({ preventScroll: true }); v.play().catch(() => {}); };
  v.onended = () => { v.controls = false; v.load(); b.hidden = false; }; }

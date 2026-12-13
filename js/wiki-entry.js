// A Wiki experimental não aparece no compêndio enquanto estiver desativada.
(() => {
  if (typeof document === 'undefined' || typeof location === 'undefined') return;
  const link = document.getElementById('wiki-entry');
  if (!link || !['http:','https:'].includes(location.protocol)) return;
  fetch('/api/wiki/public?op=status',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(3000)})
    .then(r=>r.ok?r.json():null).then(data=>{if(data?.ok&&data.available===true)link.hidden=false;}).catch(()=>{});
})();

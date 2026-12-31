// Nel <head> senza defer: il tema si decide prima del disegno, così non lampeggia. Senza scelta segue il sistema.
(function () {
  var r = document.documentElement, buio = matchMedia('(prefers-color-scheme: dark)'), scelta = null;
  r.dataset.js = '';
  try { scelta = localStorage.getItem('luce'); } catch (e) { /* memoria chiusa */ }
  function adesso() { return r.dataset.luce || (buio.matches ? 'scura' : 'chiara'); }
  function barra() { document.querySelectorAll('meta[name=theme-color]').forEach(function (m) { m.content = adesso() === 'scura' ? '#151517' : '#f9faf9'; }); }
  if (scelta === 'chiara' || scelta === 'scura') { r.dataset.luce = scelta; barra(); }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.querySelector('.luce'), m = document.querySelector('.menu');
    function stato() { b.setAttribute('aria-pressed', adesso() === 'scura'); }
    if (b) {
      stato(); buio.addEventListener('change', stato);
      b.addEventListener('click', function () {
        r.dataset.luce = adesso() === 'scura' ? 'chiara' : 'scura'; stato(); barra();
        try { localStorage.setItem('luce', r.dataset.luce); } catch (e) { /* memoria chiusa */ }
      });
    }
    if (m) {
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); } });
      document.addEventListener('click', function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
    }
    document.querySelectorAll('.copia').forEach(function (c) {
      var prima = c.textContent, torna;
      function di(t) { c.textContent = t; clearTimeout(torna); torna = setTimeout(function () { c.textContent = prima; }, 2000); }
      c.addEventListener('click', function () {
        var pre = c.closest('.comando').querySelector('pre');
        function amano() { getSelection().selectAllChildren(pre); di(c.dataset.no); }
        if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(function () { di(c.dataset.si); }, amano); else amano();
      });
    });
  });
})();

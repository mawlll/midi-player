// Accende il rullo della testata. Se il modulo non arriva, la fascia nera sparisce e restano i testi.
const tela = document.querySelector('#rullo'), pulsante = document.querySelector('#suona'), d = pulsante.dataset;
try {
  const { rullo } = await import('./rullo.js');
  await rullo({ tela, pulsante, testi: { suona: d.suona, ferma: d.ferma }, base: '/motore/' });
} catch (x) { document.querySelector('.scena').classList.add('ferma'); console.error(x); }

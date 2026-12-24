// Pacote A · A4b (limpeza-montar falhava às vezes com TimeoutError em [data-cilsub="montar"]): a ajuda pasta-ficticia entra gravando a sessão
// no navegador, e a casca só a percebe na consulta seguinte, a cada 1 s. Antes de perceber, a casca não sabe o perfil e usa a visão V1, em que
// a única aba da Linha 360° é Limpeza e organização: o módulo abria nela e, quando a sessão chegava, a casca o levava para a Planta (a aba
// inicial da visão completa). O teste que clicava em Montar nesse meio perdia o botão. Aqui a consulta da casca fica lenta (6 s, só neste
// teste) para o atraso ficar visível sempre: a ajuda só pode entregar o quadro depois de a casca conhecer a pessoa, e a aba não muda sozinha
// depois disso. Pasta fictícia; sem internet.
const assert = require('assert/strict');
const lenta = () => { if (window !== top) return; const si = window.setInterval; window.setInterval = (fn, ms, ...a) => si(fn, ms === 1e3 ? 6e3 : ms, ...a); };
require('./pasta-ficticia.cjs')('linha', 'Módulo Linha 360°', async (f, p, erros) => {
  const av = () => p.evaluate(() => document.querySelector('.avatar')?.textContent || ''), t0 = await f.evaluate(() => App.tab), a0 = await av();
  await p.waitForTimeout(7000);
  const t1 = await f.evaluate(() => App.tab), a1 = await av();
  assert.notEqual(a0, 'VC', 'o quadro só vem depois de a casca conhecer a pessoa (avatar ' + a0 + ')');
  assert.equal(t1, t0, 'a aba do quadro não muda sozinha depois de entregue: ' + t0 + ' → ' + t1);
  assert.equal(t0, 'mapa', 'com a pessoa conhecida (visão completa), a Linha 360° abre na Planta');
  assert.notEqual(a1, 'VC'); assert.deepEqual(erros, []);
  console.log('ok pasta fictícia: a casca já conhece a pessoa quando o quadro é entregue; a aba não muda sozinha depois');
}, { init: lenta }).catch(e => { console.error(e.message || e); process.exit(1); });

// ESPERA-PASTA e LEITURA-VELHA (01/01/2027) · os demais módulos.
//   1 Sincronizar (ou Gravar agora) com a pasta parada: em 10 s a tela diz o que está esperando; a faixa #vacDemora sai quando a pasta volta. Antes: nada
//   2 a base não pôde ser lida: nunca diz "Sincronizado". Antes, Paradas, Equipamentos, Iniciativas, Linha 360° e Gel diziam
//   3 a leitura que saiu antes de uma gravação desta página e chega depois dela não diz "outra estação gravou por cima" nem grava de novo (Paradas, Equipamentos,
//     Iniciativas e Linha 360°; Waste e Gel já leem e gravam em fila). A leitura é presa e solta pelo teste. Dados fictícios. Uso: node espera-modulos.cjs [módulo]
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [], BT = { paradas: '#btnSync', equip: '#cSave', inic: '#cSave', linha: '#btnSync', perdas: '#btnSync', gel: '#btnSync' };
const prepara = ([arq]) => {
  const P = FileSystemFileHandle.prototype, gf = P.getFile, E = window.__E = {}, D = FileSystemDirectoryHandle.prototype;
  P.getFile = async function () { if (E.copia && /_teste\.json$/.test(this.name)) { E.copiaPresa = true; await E.copia; } if (this.name === arq) { if (E.erro) throw new DOMException('falha fictícia', 'NotReadableError'); if (E.para) { E.presa = true; await E.para; }
    const k = E.uma; if (k && !k.foi) { k.foi = true; const r = await gf.call(this), c = new File([await r.text()], r.name, { lastModified: r.lastModified }); k.chegou(); await k.porta; return c; } } return gf.call(this); };   /* o que foi lido, como na memória da página */
  E.prende = () => { const k = {}; k.porta = new Promise(r => { k.solta = r; }); k.entrou = new Promise(r => { k.chegou = r; }); return E.uma = k; };
  E.parar = () => { E.presa = false; E.para = new Promise(r => { E.volta = () => { E.para = null; r(); }; }); };
  window.__av = []; const t0 = toast; window.toast = toast = (...a) => { __av.push(String(a[0])); return t0(...a); };
  const si = window.setInterval; window.setInterval = setInterval = (fn, ms, ...a) => si(fn, ms === 1000 ? 60 : ms, ...a);
};
(async () => {
  for (const mod of abas.MOD) { if (process.argv[2] && process.argv[2] !== mod[0]) continue; const nome = mod[0], bt = BT[nome];
    await abas(mod, 1, async (T, [A]) => {
      await A.f.waitForFunction(() => !document.querySelector('.modal.on'), null, { timeout: 5000 }).catch(() => { }); await A.f.evaluate(prepara, [mod[2]]);
      const caso = async (n, fn) => { await A.f.evaluate(() => { __av.length = 0; }); try { await fn(); console.log('ok    ' + nome + ': ' + n); } catch (e) { falhas.push(nome + ': ' + n); console.error('FALHA ' + nome + ': ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } await A.f.evaluate(() => { __E.erro = false; if (__E.volta) __E.volta(); if (__E.uma) __E.uma.solta(); __E.uma = null; }); await A.p.waitForTimeout(700); };
      const avisos = () => A.f.evaluate(() => __av.join(' | ')), clica = async () => { if (!await A.f.evaluate(s => !!document.querySelector(s), bt)) { await A.f.evaluate(() => { App.tab = 'config'; if (App.render) App.render(); else render(); }); await A.f.locator(bt).waitFor({ state: 'attached', timeout: 8000 }); } await A.f.evaluate(s => document.querySelector(s).click(), bt); };
      await caso('pasta parada: avisa em 10 s e a faixa sai quando ela volta', async () => { await A.f.evaluate(() => __E.parar()); await clica(); await A.f.waitForFunction(() => __E.presa, null, { timeout: 15000 });
        await A.f.waitForFunction(() => /não respondeu em 10 segundos.*(Sincronizar|Gravar)/.test((document.getElementById('vacDemora') || {}).textContent || ''), null, { timeout: 8000 }); assert.doesNotMatch(await avisos(), /Sincronizado|Base atualizada|já está atualizada/);
        await A.f.evaluate(() => __E.volta()); await A.f.waitForFunction(() => !document.getElementById('vacDemora'), null, { timeout: 15000 }); await A.f.waitForFunction(() => /Sincronizado|atualizada/.test(__av.join(' | ')), null, { timeout: 8000 }); });
      await caso('base que não pôde ser lida: não diz "Sincronizado"', async () => { await A.f.evaluate(() => { __E.erro = true; }); await clica(); await A.p.waitForTimeout(6000); assert.doesNotMatch(await avisos(), /Sincronizado|Base atualizada|já está atualizada/); assert.match(await A.f.evaluate(() => __av.join(' | ') + document.body.innerText), /não (consegui|foi possível|deu para) ler|não sincronizou|falha fictícia/i); });
      if (['paradas', 'equip', 'inic', 'linha'].includes(nome)) await caso('leitura que saiu antes da gravação: sem aviso falso e sem gravar de novo', async () => {
        const r = await A.f.evaluate(async faz => { const ocioso = async () => { for (let i = 0; i < 500 && (Store.saving || Store._lendoN || Store.queue.length); i++) await new Promise(r => setTimeout(r, 20)); }; await ocioso(); const k = __E.prende(), rel = Store.reload(); await k.entrou;
          const [id] = await eval('(' + faz + ')')('lv' + Math.random().toString(36).slice(2, 7)); clearTimeout(Store.t); await Store.save(); for (let i = 0; i < 300 && Store.saving; i++) await new Promise(r => setTimeout(r, 20)); const naFila = Store.queue.length, rev = Store.data.rev; k.solta(); await rel; await new Promise(r => setTimeout(r, 400)); await ocioso(); return { id, naFila, rev, depois: Store.data.rev, tela: Store.data.auditoria.some(a => a.id === id), avisos: __av.filter(a => /por cima/.test(a)) }; }, mod[3].toString());
        assert.deepEqual([r.naFila, r.avisos, r.depois - r.rev, r.tela], [0, [], 0, true], JSON.stringify(r)); assert.equal(T.vezes(await T.ler(T.P1), r.id), 1); });
      /* a cópia escolhida para restaurar também é lida da pasta: presa, a tela diz (antes, nada) */
      if (['perdas', 'gel'].includes(nome)) await caso('restaurar com a leitura da cópia parada: avisa em 10 s', async () => {
        await A.p.evaluate(async ([arq, dir]) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), t = await (await (await (await r.getDirectoryHandle('00. Bases')).getFileHandle(arq)).getFile()).text(); let h = r; for (const p of dir.split('/')) h = await h.getDirectoryHandle(p, { create: true }); const w = await (await h.getFileHandle(arq.replace('.json', '') + '_2026-11-14_teste.json', { create: true })).createWritable(); await w.write(t); await w.close(); }, [mod[2], await A.f.evaluate(() => PAGE.backupDir)]);
        await A.f.evaluate(async n => { window.confirm = () => false; window.alert = () => { }; const prende = () => { const E = __E; E.copiaPresa = false; E.copia = new Promise(r => { E.soltaCopia = () => { E.copia = null; r(); }; }); };   /* só depois da lista, que também lê o arquivo */
          if (n === 'perdas') { showTab('config'); await renderBackups(); const b = [...document.querySelectorAll('#bkList tr')].find(t => /_teste\.json/.test(t.textContent)).querySelector('[data-bkr]'); prende(); b.click(); }
          else { const h = await backupListHtml(), el = document.createElement('div'); document.body.append(el); el.innerHTML = h; backupListWire(); const i = ui.bkList.findIndex(x => /_teste\.json/.test(x.n)); prende(); document.querySelector(`[data-bkrs="${i}"]`).click(); } }, nome);
        try { await A.f.waitForFunction(() => __E.copiaPresa, null, { timeout: 8000 }); await A.f.waitForFunction(() => /não respondeu em 10 segundos.*(Restaurar|Conferir o backup)/.test((document.getElementById('vacDemora') || {}).textContent || ''), null, { timeout: 8000 }); } finally { await A.f.evaluate(() => __E.soltaCopia()); }
        await A.f.waitForFunction(() => !document.getElementById('vacDemora'), null, { timeout: 15000 }); });
    }); }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok espera-modulos');
})().catch(e => { console.error(e); process.exit(1); });

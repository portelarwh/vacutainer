// ADM-RESTAURA-F5 e ADM-SEM-ESPACO (25/12/2026), Administração (portal-base.json), com o botão Restaurar cópia de verdade.
//   1 restauração escrita, outra estação grava por cima antes da conferência e a página recarrega: a cópia é baixada e o aviso cita a restauração.
//   2 recarregada antes de escrever, base igual: a restauração é gravada ao voltar.   3 outra estação grava antes da escrita, sem F5: "Nada foi restaurado" e
//     nada fica pendente neste navegador.   4 alteração comum, mesma parada do caso 1: o aviso cita a alteração.
//   5 pasta fora + F5, base igual (restauração): gravada como prometido, sem "a base da pasta mudou" e sem download.   5b a base mudou de verdade, com a mesma
//     revisão: nada é gravado por cima e o aviso cita a restauração.
//   6 navegador sem espaço + pasta fora: avisa na hora, a faixa oferece Baixar (com a alteração) e não diz que ficou neste computador; depois do F5 não diz
//     "foram gravadas".   7 sem espaço e a pasta volta com a página aberta: grava e a faixa sai.   8 sem espaço com a pasta no ar: grava normal, sem faixa.
// Uma estação na pasta fictícia (OPFS); a outra é escrita direta no arquivo. Dados fictícios.
const assert = require('assert/strict'), fs = require('fs'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
const N = 'portal-base.json', so = process.argv[2] ? process.argv[2].split(',') : ['1', '3', '4'], roda = n => !so || so.includes(n);
(async () => {
  await duas('portal', 'Módulo Administração', async A => {
    const baixou = []; A.p.on('download', async d => { const f = await d.path().catch(() => null); baixou.push({ n: d.suggestedFilename(), t: f ? fs.readFileSync(f, 'utf8') : '' }); });
    const prep = () => A.f.evaluate(() => { window.__av = []; });
    /* os avisos da abertura também contam: o toast é gravado no elemento, então guarda todo texto que aparece */
    await A.p.context().addInitScript(() => { const L = window.__tx = []; new MutationObserver(ms => { for (const m of ms) for (const n of [m.target, ...m.addedNodes]) { const t = (n.nodeType === 3 ? n.data : n.innerText || n.textContent || ''); if (t && t.length < 1500 && /restaura|gravad|mudou|computador|espaço/i.test(t)) L.push(t); } }).observe(document, { childList: true, subtree: true, characterData: true }); });
    const textos = () => A.f.evaluate(() => (window.__tx || []).join(' | '));
    const pronto = () => A.f.waitForFunction(() => window.vacPagina?.pronto() && Store.mode === 'pasta', null, { timeout: 60000 });
    const abre = async () => { await A.p.reload(); await A.p.evaluate(() => { location.hash = '#/portal'; }); A.f = await quadro(A.p, 'Módulo Administração'); await pronto(); await A.p.evaluate(async () => { window.fixtureDir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); }); await A.p.waitForTimeout(1800); await prep(); };
    const ler = () => A.p.evaluate(async n => JSON.parse(await (await (await fixtureDir.getFileHandle(n)).getFile()).text()), N);
    const poe = d => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, [N, JSON.stringify(d)]);
    const restaura = async (d, espera = true) => { await A.f.evaluate(() => { window.confirm = () => true; App.show('config'); }); await A.f.locator('#cRest').waitFor({ state: 'attached', timeout: 15000 }); await A.f.locator('#cRest').setInputFiles({ name: 'copia-zz.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); if (espera) { await A.p.waitForTimeout(700); await A.f.evaluate(() => Store._q); await A.p.waitForTimeout(500); } };
    const copia = async m => { const d = await ler(); return { ...d, config: { ...d.config, zzR: m }, audit: [{ t: '2026-11-01T10:00:00Z', u: 'x', a: 'Antiga', d: m }] }; };
    const est = () => A.f.evaluate(async () => ({ pend: Store.pending, idb: (await Store.idb.get('pending') || {}).p, faixa: (document.getElementById('admGuarda') || { innerText: '' }).innerText }));
    /* a escrita de portal-base.json: 'depois' prende logo depois de gravar; 'antes' prende antes; 'cai' falha */
    const escrita = modo => A.f.evaluate(([N, modo]) => { const w0 = window.__w0 = window.__w0 || Store.writeFile; window.__presa = 0; Store.writeFile = async function (d, n, ...x) { if (n !== N) return w0.call(this, d, n, ...x); if (modo === 'cai') throw new DOMException('a pasta caiu (teste)', 'NetworkError'); if (modo === 'antes') { window.__presa = 1; await new Promise(r => { window.__solta = r; }); } const r = await w0.call(this, d, n, ...x); if (modo === 'depois') { window.__presa = 1; await new Promise(() => {}); } return r; }; }, [N, modo]);
    const presa = () => A.f.waitForFunction(() => window.__presa === 1, null, { timeout: 20000 });
    /* navegador sem espaço para a base: toda transação que grava 'base' falha */
    const cheio = () => A.f.evaluate(() => { const P = IDBObjectStore.prototype, put = window.__put = window.__put || P.put; P.put = function (v, k) { const r = put.apply(this, arguments); if (k === 'base') this.transaction.abort(); return r; }; });
    const sara = () => A.f.evaluate(() => { if (window.__put) IDBObjectStore.prototype.put = __put; if (window.__w0) Store.writeFile = __w0; });
    await pronto(); await abre();

    if (roda('1')) { const base0 = await ler(), d = await copia('zz1'); baixou.length = 0; await escrita('depois'); await restaura(d, false); await presa(); const g = (await ler()).config.zzR; await poe({ ...base0, rev: base0.rev + 1, config: { ...base0.config, zzOutra: 1 }, audit: base0.audit.concat({ t: '2026-11-15T12:00:00Z', u: 'B', a: 'y', d: '' }) }); await abre();
      const t = await textos(), b = await ler(); caso(g === 'zz1' && b.config.zzOutra === 1 && b.config.zzR !== 'zz1' && baixou.some(x => /_NAO-GRAVADO_/.test(x.n) && x.t.includes('zz1')) && /Base restaurada de cópia \(copia-zz\.json\)/.test(t), '1 restauração coberta antes da conferência + F5: cópia baixada e o aviso cita a restauração', { g, baixou: baixou.map(x => x.n), t: t.slice(0, 400) }); }
    if (roda('2')) { const d = await copia('zz2'); baixou.length = 0; await escrita('antes'); await restaura(d, false); await presa(); await abre(); const b = await ler(), e = await est();
      caso(b.config.zzR === 'zz2' && !e.pend && !baixou.length, '2 recarregada antes de escrever, base igual: gravada ao voltar', { r: b.config.zzR, e, baixou: baixou.map(x => x.n) }); }
    if (roda('3')) { const b0 = await ler(), d = await copia('zz3'); await escrita('antes'); await restaura(d, false); await presa(); await poe({ ...b0, rev: b0.rev + 1, config: { ...b0.config, zzOutra: 3 }, audit: b0.audit.concat({ t: '2026-11-15T12:00:01Z', u: 'B', a: 'y3', d: '' }) }); await A.f.evaluate(() => { Store.writeFile = __w0; __solta(); }); await A.p.waitForTimeout(2500); const t = await textos(), e = await est(); await abre(); const b = await ler(), e2 = await est();
      caso(/Nada foi restaurado/.test(t) && !e.pend && !e.idb && b.config.zzR !== 'zz3' && b.config.zzOutra === 3 && !e2.pend, '3 outra estação antes da escrita, sem F5: nada restaurado e nada pendente', { e, e2, r: b.config.zzR }); }
    if (roda('4')) { const b0 = await ler(); baixou.length = 0; await escrita('depois'); await A.f.evaluate(() => { Store.commit('Alteração zz4', b => { b.config.zz4 = 1; }); }); await presa(); await poe({ ...b0, rev: b0.rev + 1, audit: b0.audit.concat({ t: '2026-11-15T12:00:02Z', u: 'B', a: 'y4', d: '' }) }); await abre(); const t = await textos();
      caso(/Alteração zz4/.test(t) && baixou.some(x => x.t.includes('zz4')), '4 alteração comum coberta antes da conferência + F5: o aviso cita a alteração', { baixou: baixou.map(x => x.n), t: t.slice(0, 300) }); }
    if (roda('5')) { const d = await copia('zz5'); baixou.length = 0; await escrita('cai'); await restaura(d); const e = await est(); await abre(); const b = await ler(), t = await textos();
      caso(e.pend && b.config.zzR === 'zz5' && !baixou.length && !/base da pasta mudou/.test(t), '5 pasta fora + F5 com a base igual: a restauração é gravada como prometido', { e, r: b.config.zzR, baixou: baixou.map(x => x.n), t: t.slice(0, 300) }); }
    if (roda('5b')) { const b0 = await ler(), d = await copia('zz5b'); baixou.length = 0; await escrita('cai'); await restaura(d); await poe({ ...b0, config: { ...b0.config, zzOutra: 5 }, audit: b0.audit.slice(0, -1).concat({ t: '2026-11-15T12:00:03Z', u: 'B', a: 'y5', d: '' }) }); await abre(); const b = await ler(), t = await textos();
      caso(b.config.zzOutra === 5 && b.config.zzR !== 'zz5b' && baixou.some(x => x.t.includes('zz5b')) && /Base restaurada de cópia/.test(t), '5b a base mudou com a mesma revisão: nada por cima e o aviso cita a restauração', { r: b.config.zzR, t: t.slice(0, 300) }); }
    if (roda('6')) { const d = await copia('zz6'); baixou.length = 0; await cheio(); await escrita('cai'); await A.f.evaluate(() => { window.__tx.length = 0; }); await restaura(d); const e = await est(), t0 = await textos(); await A.f.evaluate(() => { const b = document.querySelector('#admGuarda [data-baixar]'); if (b) b.click(); }); await A.p.waitForTimeout(700); const bx = baixou.some(x => x.t.includes('zz6')); await abre(); const t = await textos(), b = await ler();
      caso(/sem espaço/.test(e.faixa) && bx && !/ficou neste computador|aplicada neste computador/.test(t0) && !/foram gravadas|pendentes gravadas/.test(t) && b.config.zzR !== 'zz6', '6 sem espaço + pasta fora: avisa na hora, Baixar traz a alteração, e o F5 não diz "foram gravadas"', { e, bx, t0: t0.slice(0, 400), t: t.slice(0, 200) }); }
    if (roda('7')) { const d = await copia('zz7'); await cheio(); await escrita('cai'); await restaura(d); const e = await est(); await A.f.evaluate(() => { Store.writeFile = __w0; return Store.sync(true); }); await A.p.waitForTimeout(500); const e2 = await est(), b = await ler(); await sara();
      caso(e.faixa && !e2.faixa && !e2.pend && b.config.zzR === 'zz7', '7 sem espaço e a pasta volta com a página aberta: grava e a faixa sai', { e, e2, r: b.config.zzR }); }
    if (roda('8')) { await cheio(); await A.f.evaluate(() => Store.commit('Alteração zz8', b => { b.config.zz8 = 1; })); const e = await est(), b = await ler(); await sara(); await abre(); const e2 = await est(), b2 = await ler();
      caso(!e.faixa && !e.pend && b.config.zz8 === 1 && b2.config.zz8 === 1 && !e2.pend, '8 sem espaço com a pasta no ar: grava, sem faixa', { e, e2 }); }
    assert.deepEqual(A.erros, [], 'erros de página');
  }, ['A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('ADM-RESTAURA-F5: ok');
})().catch(e => { console.error(e); process.exit(1); });

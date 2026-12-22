// Grava, pelas janelas da própria página, barris bloqueados como uma versão ANTERIOR da Gestão de Gel os deixava na base (dados fictícios).
// Rodar numa cópia da versão anterior, com este arquivo em testes/plataforma: node testes/plataforma/gravar-gel-anterior.cjs <saida.json>
// O resultado de 3.2.152 (Gel 3.0.3, o mesmo da 3.2.150) está em dados-gel/gel-3.0.3.json e é lido por gel-restaura.cjs.
const duas = require('./duas-estacoes.cjs'), fs = require('fs');
(async () => { await duas('gel', 'Módulo Gestão de Gel', async A => {
  const f = A.f; await f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy);
  const hora = t => A.p.clock.setFixedTime(new Date(t)), r = await f.evaluate(() => { const l = D.act.find(l => !l.manualBlock && !l.blockObs && !l.inUse && !l.pendingBaixa && l.qtyKg > 30); l.restricted = 'N'; window.__L = l.lp; window.__snap = JSON.stringify(snapshotData()); return { versao: APP_VERSION, lp: l.lp, casos: {} }; });
  await f.evaluate(() => {
    const zz = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), set = (s, v) => { const e = q(s); e.value = v; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); };
    const clica = async s => { const r = FS.rev; q(s).click(); for (let i = 0; i < 400 && (FS.rev === r || FS.busy || FS.pending.length); i++) await zz(5); if (FS.rev === r) throw new Error('não gravou: ' + s); await zz(30); closeModal(); };
    const id = t => S.events.find(e => e.lp === __L && e.type === 'obs' && !e.deleted && e.text.startsWith(t)).id;
    window.__g = {
      zera: async () => { closeModal(); FS.conf = []; FS.pending = []; loadData(JSON.parse(__snap)); await fsWriteBase(snapshotData()); const c = await fsReadBase(null); FS.mod = c.mod; render(); },
      obs: async (t, b, nl) => { openObs(__L); set('#oT', t); set('#oR', 'Ana'); q('#oB').checked = !!b; q('#oNL').checked = !!nl; await clica('#oSave'); },
      lib: async () => { await quickRelease(__L); set('#rR', 'Leo'); await clica('#rSave'); },
      marca: async (m, c) => { openBlock(__L); q('#kM').value = m; set('#kR', 'Bia'); set('#kT', c); await clica('#kSave'); },
      vira: async t => { openObsEdit(id(t)); q('#eB').checked = true; set('#eR', 'Edu'); await clica('#eSave'); },
      acha: async () => { openAudit(__L); set('#auP', 'Aud'); await clica('#auOk'); },
      copia: async () => { window.__bk = JSON.stringify(snapshotData()); }, restaura: async () => { await restoreData(JSON.parse(__bk), await restConferir(JSON.parse(__bk))); } };
  });
  const C = {
    'nota que virou impeditiva depois da liberação, e outra impeditiva': [['marca', 'Problema de qualidade', 'laudo'], ['obs', 'NOTA'], ['lib'], ['vira', 'NOTA'], ['obs', 'SEGUNDA', 1]],
    'não localizado e impeditiva juntos, achado na auditoria, e outra impeditiva': [['obs', 'JUNTA', 1, 1], ['acha'], ['obs', 'SEGUNDA', 1]],
    'não localizado e impeditiva juntos, e outra impeditiva': [['obs', 'JUNTA', 1, 1], ['obs', 'SEGUNDA', 1]],
    'impeditiva que voltou por backup depois de liberada, e outra impeditiva': [['obs', 'LAUDO', 1], ['copia'], ['lib'], ['restaura'], ['obs', 'SEGUNDA', 1]],
    'impeditiva já liberada e uma nota comum': [['obs', 'LAUDO', 1], ['obs', 'NOTA'], ['lib']]
  };
  let m = 0; for (const [nome, P] of Object.entries(C)) { await f.evaluate(() => __g.zera()); for (const [fn, ...a] of P) { await hora(Date.parse('2026-11-15T10:00:00Z') + 6e4 * m++); await f.evaluate(([fn, a]) => __g[fn](...a), [fn, a]); }
    const d = await A.p.evaluate(() => __ler('fifo-base.json')); r.casos[nome] = { barril: d.lps.find(l => l.lp === r.lp), registros: d.events.filter(e => e.lp === r.lp) }; }
  const antes = new Set(JSON.parse(await f.evaluate(() => __snap)).events.map(e => e.id)); for (const c of Object.values(r.casos)) c.registros = c.registros.filter(e => !antes.has(e.id));
  fs.writeFileSync(process.argv[2], JSON.stringify(r, null, 1) + '\n'); console.log(r.versao, Object.entries(r.casos).map(([k, c]) => k + ': ' + c.registros.map(e => e.type).join(',') + ' ' + [c.barril.manualBlock, c.barril.blockObs]).join('\n'));
}, ['A']); })().catch(e => { console.error(e.stack.slice(0, 1500)); process.exit(1); });

// PROD-RESTAURA-INFO (23/12/2026): o Restaurar da lista de backups da Produção abre a confirmação com o resumo do backup e restaura.
// Antes o resumo lia targets, que a base 2 não guarda (as metas vêm do cadastro), e todo backup da base atual dava "Backup inválido".
// Backup de versão anterior: avisa antes de pedir o motivo (PROD-RESTAURA-ANTERIOR). Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('oee', 'Módulo Produção', async (A) => {
    const f = A.f, clica = (fim = '_teste.json') => f.waitForFunction(x => { const b = document.querySelector(`[data-brs$="${x}"]`); if (!b) return false; b.click(); return true; }, fim, { timeout: 20000 });   // a casca pode redesenhar a tela ao conectar e a lista fica vazia por um instante: espera o botão e clica no mesmo passo
    await f.waitForFunction(() => Store.S.mode === 'pasta' && Store.S.backend && Store.S.db);
    await f.evaluate(async () => {
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
      const raiz = Store.S.backend.dir.raiz || Store.S.backend.dir, base = JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text());
      base.auditLog = [...(base.auditLog || []), { id: 'marca-backup', at: '2026-11-15T12:00:00.000Z', user: 'Pessoa Fictícia', action: 'marca-backup', entity: 'base', entityId: '', before: '', after: '', reason: '' }];
      let d = raiz; for (const p of ['00. Backups', 'OEE']) d = await d.getDirectoryHandle(p, { create: true });
      const w = await (await d.getFileHandle('oee-vacutainer-base_2026-11-14_teste.json', { create: true })).createWritable(); await w.write(JSON.stringify(base)); await w.close();
      window.__raiz = raiz; App.cfgSec = 'base'; App.route = 'config'; renderNow();
    });
    await f.locator('[data-brs$="_teste.json"]').waitFor({ timeout: 20000 });
    // 25/12/2026: a tela redesenhada (releitura da base, reconexão) não troca a lista por "Carregando…" enquanto a pasta responde: o clique em Restaurar se perdia
    // a casca ainda pode redesenhar a tela inteira no meio (cadastro lido, fim da conexão; na máquina cheia isso demora): a lista tem de continuar lá, e a medida é refeita. Sem esse redesenho, o
    // botão tem de ser o mesmo. O clique que se perde quando a tela inteira é redesenhada com o botão apertado é outro defeito: PROD-CLIQUE-REDESENHO, em PENDENCIAS.md
    for (let k = 0; ; k++) { const r = await f.evaluate(async () => { const be = Store.S.backend, lb = be.listBackups; be.listBackups = async () => { await new Promise(r => setTimeout(r, 1200)); return lb.call(be); };
        const b = () => document.querySelector('[data-brs$="_teste.json"]'); renderNow(); const b0 = b(), logo = !!b0; let inteira = 0, sumiu = false;
        const ob = new MutationObserver(() => { inteira++; if (!b()) sumiu = true; }); ob.observe(document.querySelector('#main'), { childList: true });
        await new Promise(r => setTimeout(r, 1800)); be.listBackups = lb; ob.disconnect(); return { inteira, r: { logo, sumiu, mesmo: inteira ? !!b() : b() === b0 && !!b0 } }; });
      assert.deepEqual(r.r, { logo: true, sumiu: false, mesmo: true }, 'a lista de backups some no redesenho e o clique se perde: ' + JSON.stringify(r)); if (!r.inteira) break; assert.ok(k < 8, 'a tela não para de se redesenhar'); }
    await clica();
    await f.locator('#rsOk').waitFor({ timeout: 15000 }).catch(async () => { throw new Error('sem confirmação: ' + await f.evaluate(() => __av.join(' | '))); });
    assert.match(await f.evaluate(() => document.querySelector('#rsOk').closest('.overlay,.modal,[role="dialog"]')?.innerText || document.body.innerText), /_teste\.json[\s\S]*dias/);
    await f.evaluate(() => document.querySelector('#rsOk').click());
    await f.waitForFunction(() => __av.some(x => /Backup restaurado/.test(x)), null, { timeout: 20000 });
    const d = await f.evaluate(async () => JSON.parse(await (await (await (await __raiz.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text()));
    assert.ok((d.auditLog || []).some(a => a.id === 'marca-backup'), 'o backup não foi restaurado');
    // PROD-RESTAURA-ANTERIOR (juiz do #399): backup de versão anterior avisa logo, sem pedir o motivo para depois recusar
    await f.evaluate(async () => {
      const base = JSON.parse(await (await (await (await __raiz.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text()); delete base.schemaVersion;
      let d = __raiz; for (const p of ['00. Backups', 'OEE']) d = await d.getDirectoryHandle(p, { create: true });
      const w = await (await d.getFileHandle('oee-vacutainer-base_2026-11-13_antigo.json', { create: true })).createWritable(); await w.write(JSON.stringify(base)); await w.close();
      __av.length = 0; App.cfgSec = 'base'; App.route = 'config'; renderNow();
    });
    await clica('_antigo.json'); await f.waitForTimeout(1500);
    assert.equal(await f.locator('#rsOk').isVisible().catch(() => false), false, 'pediu o motivo para um backup de versão anterior');
    assert.ok(await f.evaluate(() => __av.some(x => /versão anterior/i.test(x))), 'sem aviso de versão anterior: ' + await f.evaluate(() => __av.join(' | ')));
    // juiz próprio do #399: com conflito de gravação aberto, Restaurar recusa (apagaria as alterações sem cópia e deixaria a tela incoerente)
    const antes = await f.evaluate(async () => JSON.stringify((JSON.parse(await (await (await (await __raiz.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text())).auditLog.map(a => a.id)));
    await f.evaluate(() => { Store.S.conflict = { externalVersion: 999, externalBy: 'Outra Pessoa Fictícia' }; __av.length = 0; App.cfgSec = 'base'; App.route = 'config'; renderNow(); });
    await f.locator('[data-brs$="_teste.json"]').waitFor({ timeout: 20000 }); await clica();
    await f.locator('#rsOk').waitFor({ timeout: 15000 }); await f.evaluate(() => document.querySelector('#rsOk').click());
    await f.waitForFunction(() => __av.some(x => /conflito de gravação aberto/.test(x)) || __av.some(x => /restaurado/i.test(x)), null, { timeout: 20000 });
    assert.match(await f.evaluate(() => __av.join(' | ')), /conflito de gravação aberto[\s\S]*Nada foi restaurado/);
    assert.equal(await f.evaluate(async () => JSON.stringify((JSON.parse(await (await (await (await __raiz.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text())).auditLog.map(a => a.id))), antes, 'restaurou com conflito aberto');
    await f.evaluate(() => { Store.S.conflict = null; });
    // base de versão anterior com digitação local ainda não gravada: o Restaurar é a saída e não pede para "esperar gravar" (nada grava nesse estado)
    // sem conseguir guardar a cópia do digitado, não restaura
    await f.evaluate(() => { Store.S.formato = 'Base de versão anterior. Comece uma base nova nesta pasta.'; Store.S.dirty = true; __av.length = 0; window.__ghO = FileSystemDirectoryHandle.prototype.getFileHandle; FileSystemDirectoryHandle.prototype.getFileHandle = async function (n, op) { if (/digitado/.test(n) && op && op.create) throw new Error('pasta recusou'); return __ghO.call(this, n, op); }; App.cfgSec = 'base'; App.route = 'config'; renderNow(); });
    await f.locator('[data-brs$="_teste.json"]').waitFor({ timeout: 20000 }); await clica();
    await f.locator('#rsOk').waitFor({ timeout: 15000 }); await f.evaluate(() => document.querySelector('#rsOk').click());
    await f.waitForFunction(() => __av.some(x => /Backup restaurado|Não foi possível guardar|Espere gravar/.test(x)), null, { timeout: 20000 });
    assert.match(await f.evaluate(() => __av.join(' | ')), /Não foi possível guardar a cópia do que foi digitado[\s\S]*Nada foi restaurado/, "restaurou sem guardar o digitado: " + await f.evaluate(() => __av.join(" | ")));
    await f.evaluate(() => { FileSystemDirectoryHandle.prototype.getFileHandle = __ghO; });
    await f.evaluate(() => { Store.S.formato = 'Base de versão anterior. Comece uma base nova nesta pasta.'; Store.S.dirty = true; __av.length = 0; App.cfgSec = 'base'; App.route = 'config'; renderNow(); });
    await f.locator('[data-brs$="_teste.json"]').waitFor({ timeout: 20000 }); await clica();
    await f.locator('#rsOk').waitFor({ timeout: 15000 }); await f.evaluate(() => document.querySelector('#rsOk').click());
    await f.waitForFunction(() => __av.some(x => /Backup restaurado|Espere gravar/.test(x)), null, { timeout: 20000 });
    assert.match(await f.evaluate(() => __av.join(' | ')), /Backup restaurado/, 'base de versão anterior: o Restaurar ficou recusando');
    assert.equal(await f.evaluate(() => Store.S.formato || ''), '');
    assert.ok(await f.evaluate(async () => { let d = __raiz; for (const p of ['00. Backups', 'OEE']) d = await d.getDirectoryHandle(p); for await (const [n] of d.entries()) if (/digitado-antes-restaurar/.test(n)) return true; return false; }), 'o digitado não ficou em cópia nenhuma na pasta');
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    console.log('ok producao-restaura-info');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });

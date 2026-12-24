// GEL-LIMPAR-AUSENTE: "Limpar base" do Gel relê a pasta antes. Base apagada, com 0 byte ou de versão mais nova: nada é gravado nem criado. Outra estação
// gravou depois do que a pessoa viu: avisa o que mudou e pede de novo. Fila pendente entra antes; se não entra, não limpa. Falha não vira "Base limpa".
// Tudo pela tela (Configuração › Backup). Dados fictícios.
const assert = require('assert/strict');
const ajudas = () => {
  window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
  window.__calmo = async () => { for (let i = 0; i < 200; i++) { if (!FS.busy && !FS.lendo) return; await new Promise(r => setTimeout(r, 30)); } throw new Error('não acalmou'); };
  window.__limpa = async (abre = true) => { await __calmo(); __av.length = 0; if (abre) openConfig('backup'); const x = document.querySelector('#clTxt'); x.value = 'LIMPAR'; x.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#clGo').click();
    for (let i = 0; i < 400; i++) { await new Promise(r => setTimeout(r, 30)); const m = document.querySelector('#clMsg'); if (!m || m.querySelector('.alert')) break; }
    await __calmo(); return { msg: (document.querySelector('#clMsg') || {}).innerText || '', av: __av.slice(), lps: S.lps.size, ev: S.events.length, fila: FS.pending.length, criar: !!document.querySelector('#clMsg [data-act="config"][data-sec="pasta"]') }; };
};
(async () => {
  await require('./pasta-ficticia.cjs')('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
    await f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy); await f.evaluate(ajudas);
    const ler = () => p.evaluate(async () => { try { return await (await (await fixtureDir.getFileHandle('fifo-base.json')).getFile()).text(); } catch (e) { return null; } });
    const poe = t => p.evaluate(async t => { if (t === null) return fixtureDir.removeEntry('fifo-base.json'); const w = await (await fixtureDir.getFileHandle('fifo-base.json', { create: true })).createWritable(); await w.write(t); await w.close(); }, t);
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': ' + e.message); } };
    const bom = await ler(), n = JSON.parse(bom).lps.length; assert.ok(n > 5, 'a base fictícia tem barris: ' + n);
    /* volta ao começo de cada caso: a base boa na pasta e lida na tela */
    const zera = async () => { await poe(bom); await f.evaluate(async () => { closeModal(); await __calmo(); FS.pending = []; await fsPendSave(); FS.mod = 0; FS.err = ''; await fsRefresh(); await __calmo(); }); assert.equal(await f.evaluate(() => S.lps.size), n); };
    const nada = (r, m) => { assert.ok(!r.av.some(x => /Base de dados limpa/.test(x)), m + ': não diz que limpou'); assert.equal(r.lps, n, m + ': a tela segue com os barris'); };

    for (const [nome, t, diz] of [['apagada', null, /fifo-base\.json não está/], ['com 0 byte', '', /0 byte/]]) await caso('base ' + nome + ': não recria, diz o que houve e aponta onde criar', async () => {
      await zera(); await poe(t); const r = await f.evaluate(() => __limpa()); assert.equal(await ler(), t, 'o arquivo fica como estava'); nada(r, nome); assert.match(r.msg, diz); assert.match(r.msg, /Nada foi limpo/); assert.ok(r.criar, 'leva a Pasta da rede, que já pergunta antes de criar'); });
    await caso('base de versão mais nova: nada é gravado', async () => { await zera(); const v = JSON.stringify({ ...JSON.parse(bom), schemaVersion: 2, rev: 900 }); await poe(v); const r = await f.evaluate(() => __limpa()); assert.equal(await ler(), v); nada(r, 'mais nova'); assert.match(r.msg, /versão mais nova/); });
    const outra = (id, quem) => { const d = JSON.parse(bom); d.rev = (+d.rev || 0) + 5; d.revBy = 'outra-estacao'; d.events = d.events.concat([{ id, type: 'obs', at: '2026-11-15T11:50', lp: d.lps[0].lp, resp: quem, respId: '', text: 'da outra', blocking: false }]); return JSON.stringify(d); };
    await caso('outra estação gravou: avisa o que mudou, nada é limpo; de novo, limpa', async () => { await zera(); await poe(outra('evOutra', 'Ana Teste')); let r = await f.evaluate(() => __limpa()); nada(r, 'outra estação');
      assert.ok((await ler()).includes('evOutra'), 'o registro da outra estação fica'); assert.match(r.msg, /Outra estação gravou/); assert.match(r.msg, /1 registro novo/); assert.match(r.msg, /Ana Teste/);
      r = await f.evaluate(() => __limpa(false)); const d = JSON.parse(await ler()); assert.equal(d.lps.length, 0); assert.equal(d.events.length, 0); assert.equal(d.schemaVersion, 1); assert.ok(r.av.some(x => /Base de dados limpa/.test(x))); });
    await caso('outra estação gravou e a página releu com a janela aberta: também avisa', async () => { await zera(); await f.evaluate(() => openConfig('backup')); await poe(outra('evJanela', 'Beto Teste')); await f.evaluate(async () => { await fsRefresh(); await __calmo(); }); const r = await f.evaluate(() => __limpa(false)); nada(r, 'janela'); assert.match(r.msg, /Beto Teste/); assert.ok((await ler()).includes('evJanela')); });
    await caso('fila pendente que não entra: não limpa e a fila fica; pasta de volta: grava a fila, limpa e nada volta', async () => { await zera();
      const r = await f.evaluate(async () => { window.__w = fsWriteBase; fsWriteBase = async () => { throw new Error('pasta fora'); }; const ch = newCh(); ch.events.push({ id: 'evFila', type: 'obs', at: nowDT(), lp: [...S.lps.keys()][0], resp: 'Ana Teste', text: 'na fila', blocking: false }); await backend.commit(ch); return __limpa(); });
      nada(r, 'fila'); assert.equal(r.fila, 1); assert.match(r.msg, /ainda não foi para a pasta|ainda não foram para a pasta/); assert.equal(await ler(), bom);
      const s = await f.evaluate(async () => { fsWriteBase = __w; const r = await __limpa(false); FS.mod = 0; await fsRefresh(); await __calmo(); return { ...r, depois: S.events.length, fila2: FS.pending.length }; }); assert.ok(s.av.some(x => /Base de dados limpa/.test(x)), s.msg); assert.deepEqual([s.depois, s.fila2, JSON.parse(await ler()).lps.length], [0, 0, 0]); });
    await caso('pasta trocada com a janela aberta: a base da outra pasta não é limpa', async () => { await zera(); const r = await f.evaluate(async () => { openConfig('backup'); const b = FS.base, o = await (await navigator.storage.getDirectory()).getDirectoryHandle('Outra-Ficticia', { create: true }), w = await (await o.getFileHandle(BASE_FILE, { create: true })).createWritable(); await w.write(await (await (await b.getFileHandle(BASE_FILE)).getFile()).text()); await w.close();
        await fsUse(o); const r = await __limpa(false); r.outra = JSON.parse(await (await (await o.getFileHandle(BASE_FILE)).getFile()).text()).lps.length; await fsUse(b); return r; }); nada(r, 'pasta trocada'); assert.equal(r.outra, n); assert.match(r.msg, /pasta conectada mudou/); assert.equal(await ler(), bom); });
    await caso('a gravação falha: não diz que limpou e a tela volta ao que está na pasta', async () => { await zera(); const r = await f.evaluate(async () => { const w = fsWriteBase; fsWriteBase = async () => { throw new Error('disco cheio'); }; try { return await __limpa(); } finally { fsWriteBase = w; } }); nada(r, 'falha'); assert.match(r.msg, /disco cheio/); assert.equal(await ler(), bom); });
    await caso('caminho normal: limpa, mantém a configuração e guarda o backup do dia', async () => { await zera(); await f.evaluate(() => { S.config.critDays = 47; FS.bkDay = ''; }); const r = await f.evaluate(() => __limpa()); assert.equal(r.msg, ''); const d = JSON.parse(await ler()); assert.deepEqual([d.lps.length, d.events.length, d.config.critDays], [0, 0, 47]); assert.ok(await f.evaluate(() => FS.bk && !!FS.bk.where), 'backup do dia'); });
    assert.deepEqual(erros, []); assert.deepEqual(falhas, []);
  });
  console.log('gel-limpar-base: ok');
})().catch(e => { console.error(e); process.exit(1); });

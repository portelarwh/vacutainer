// Administração › base (portal-base.json): "gravada" exige a minha gravação no arquivo relido; data do arquivo sozinha não é "outra pessoa";
// clique duplo grava uma vez. Dados fictícios. Cliques reais na Reunião diária; a outra estação é simulada trocando o arquivo.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => Store.mode === 'pasta' && Vers.dados && !Vers._p, null, { timeout: 30000 });
    await f.evaluate(async () => {
      window.confirm = () => true; Cad.podeEditar = () => true; const FN = 'portal-base.json', h = () => parent.fixtureDir.getFileHandle(FN), cp = o => JSON.parse(JSON.stringify(o)), t0 = window.toast, wf = Store.writeFile, rr = Store.readRemote;
      window.__ler = async () => JSON.parse(await (await (await h()).getFile()).text()); const poe = async o => { const w = await (await h()).createWritable(); await w.write(JSON.stringify(o)); await w.close(); };
      window.__av = []; window.toast = (...x) => { __av.push(String(x[0])); return t0(...x); }; window.__copias = []; window.downloadBlob = b => { b.text().then(t => __copias.push(t)); };
      window.__n = 0; window.__modo = ''; let antes = null;
      Store.writeFile = async function (d, n, ...x) {
        if (n !== FN) return wf.call(this, d, n, ...x); antes = await __ler(); await wf.call(this, d, n, ...x); __n++; const m = __modo; if (m !== 'sempre') __modo = '';
        if (m === 'sem' || m === 'sempre') await poe({ ...antes, rev: antes.rev + 1, zzOutra: __n });
        if (m === 'sobre') { const c = await __ler(); await poe({ ...c, rev: c.rev + 1, zzOutra: __n }); }
        if (m === 'cai') Store.readRemote = async function () { Store.readRemote = rr; throw new Error('pasta fora'); };
      };
      const a = await __ler();
      window.__prepara = async (modo, pend) => {
        Store.readRemote = rr; __modo = ''; Reu.dia = '2026-11-14'; Reu.rec = 'dia'; const b = cp(a); b.reunioes = { [reuChave(Reu.dia, Reu.rec)]: { itens: [{ id: 'pX', txt: 'Item fictício', decisao: '', por: 'teste', em: '2026-11-15T10:00:00Z' }], foto: null } };
        await poe(b); Store.B = Store.fix(cp(b)); Store.mod = null; Store.pending = !!pend; Store.pendFrom = b.rev; if (pend) { Store.B.rev++; Store.B.zzPend = 1; Store.B.audit.push({ t: '2026-11-15T10:00:00Z', u: 'teste', a: 'Pendência fictícia', d: '' }); }
        await Store.idb.set('base', Store.B); await Store.idb.set('pending', { p: Store.pending, from: b.rev });
        if (modo === 'data') { let n = 0; Store.readRemote = async function (...x) { const v = await rr.apply(this, x); if (++n === 1) { await new Promise(r => setTimeout(r, 20)); await poe(v.data); } return v; }; }   // só a data do arquivo muda (OneDrive, SMB)
        App.show('reuniao'); await new Promise(r => setTimeout(r, 1500)); __av.length = __copias.length = 0; __n = 0; __modo = modo === 'data' ? '' : modo;
      };
      window.__est = async () => { await Store._q; await new Promise(r => setTimeout(r, 300)); const c = await __ler(), it = Object.values(c.reunioes || {})[0]?.itens || []; return { n: __n, av: __av.slice(), pend: Store.pending, dec: it[0]?.decisao, acoes: (it[0]?.acoes || []).length, itens: it.length, outra: c.zzOutra || 0, zzPend: c.zzPend || 0, copias: __copias.length, aud: c.audit.filter(x => /^Reunião/.test(x.a)).length }; };
    });
    const falhas = [], ve = (c, m, r) => { if (!c) falhas.push(m + ': ' + JSON.stringify(r)); }, ok = r => r.av.filter(t => t === 'Decisão gravada.').length;
    const decide = async (modo, pend, dbl) => { await f.evaluate(([m, q]) => __prepara(m, q), [modo, pend]); await f.fill('.reu-dec', 'Decisão ' + modo); await (dbl ? f.dblclick('[data-dec]') : f.click('[data-dec]')); await p.waitForTimeout(500); return f.evaluate(() => __est()); };
    let r = await decide('', false); ve(ok(r) === 1 && r.n === 1 && r.dec === 'Decisão' && r.aud === 1, 'normal', r);
    r = await decide('', false, true); ve(ok(r) === 1 && r.n === 1 && r.aud === 1, 'clique duplo na decisão grava uma vez', r);
    await f.evaluate(() => __prepara('', false)); await f.fill('.reu-aq', 'Ação dupla'); await f.dblclick('[data-nac]'); await p.waitForTimeout(500); r = await f.evaluate(() => __est()); ve(r.acoes === 1 && r.n === 1, 'clique duplo na ação cria uma só', r);
    await f.evaluate(() => __prepara('', false)); await f.fill('#rNovo', 'Item duplo'); await f.dblclick('#rAdd'); await p.waitForTimeout(500); r = await f.evaluate(() => __est()); ve(r.itens === 2 && r.n === 1, 'clique duplo no item cria um só', r);
    r = await decide('data', true); ve(ok(r) === 1 && !r.copias && r.zzPend === 1 && r.dec === 'Decisão data' && !r.av.some(t => /outra pessoa/.test(t)), 'só a data do arquivo mudou, com pendência: não é conflito', r);
    r = await decide('sem', false); ve(ok(r) === 1 && r.n === 2 && r.outra === 1 && r.dec === 'Decisão sem' && r.aud === 1, 'gravação por cima: reaplica uma vez, mantém a dela', r);
    r = await decide('sem', true); ve(ok(r) === 1 && r.copias === 1 && r.outra === 1 && r.dec === 'Decisão sem' && !r.zzPend, 'gravação por cima com pendência: baixa a cópia e reaplica só esta', r);
    r = await decide('sobre', false); ve(ok(r) === 1 && r.n === 1 && r.outra === 1 && r.dec === 'Decisão sobre', 'outra gravou a partir da minha: confirma sem repetir', r);
    r = await decide('sempre', false); ve(!ok(r) && r.pend && r.n > 1 && r.n <= 6, 'sempre por cima: para e não diz gravada', r);
    r = await decide('cai', false); ve(!ok(r) && r.pend, 'pasta caiu na conferência: não diz gravada', r);
    r = await f.evaluate(async () => { __n = 0; __av.length = 0; await Store.sync(true); return __est(); }); ve(!r.pend && r.n === 0 && !r.copias && r.dec === 'Decisão cai' && r.aud === 1 && !r.av.some(t => /outra pessoa/.test(t)), 'pasta voltou: reconhece a gravação, sem repetir', r);
    await f.evaluate(() => __prepara('sem', true)); r = await f.evaluate(async () => { await Store.sync(true); return __est(); }); ve(!r.pend && r.copias === 1 && r.outra === 1 && !r.av.some(t => /pendentes gravadas/.test(t)), 'sincronização com gravação por cima: baixa a cópia, não diz gravadas', r);
    assert.deepEqual(erros, []); assert.deepEqual(falhas, [], falhas.length + ' falha(s):\n' + falhas.join('\n'));
    console.log('ok Administração: "gravada" só com a minha gravação provada no arquivo; data sozinha não é conflito; clique duplo grava uma vez');
  });
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });

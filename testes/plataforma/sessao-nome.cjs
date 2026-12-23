// SESSAO-NOME: a pessoa A entrou; digitar outra pessoa no Responsável do Gel não troca o nome da sessão. A auditoria do Waste e da Administração e o registro de
// backup dos três módulos saem com nome e ID de A. O Gel continua lembrando a última pessoa digitada. Sem sessão, "Quem está usando" continua valendo para todas as páginas. Telas reais, dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), quadro = require('./quadro-pronto.cjs');
const A = 'Pessoa Fictícia de Verificação', IDA = '9099', B = 'Bruno Fictício de Fora';
(async () => {
  await abrir('gel', 'Módulo Gestão de Gel', async (gel, p, erros) => {
    const falhas = [], confere = (o, r, e) => { try { assert.deepEqual(r, e); } catch { falhas.push(o + ': ' + JSON.stringify(r)); } };
    const ate = (f, fn, a) => f.waitForFunction(fn, a, { timeout: 30000 }), ls = () => gel.evaluate(() => [localStorage.getItem('vac.user'), localStorage.getItem('vac.userId')]);
    const ler = n => p.evaluate(async n => JSON.parse(await (await (await fixtureDir.getFileHandle(n)).getFile()).text()), n);
    const logs = () => p.evaluate(async () => { const o = [], anda = async d => { for await (const [n, h] of d.entries()) { if (h.kind === 'directory') await anda(h); else if (/^registro-backup-.*\.log$/.test(n)) for (const l of (await (await h.getFile()).text()).split('\n').filter(Boolean)) { const x = JSON.parse(l); o.push(x); } } }; await anda(await navigator.storage.getDirectory()); return o.flat(); });
    const ir = async (rota, titulo) => { await p.evaluate(r => { location.hash = '#/' + r; }, rota); const f = await quadro(p, titulo); await ate(f, () => window.vacPagina?.pronto()); return f; };
    const obs = async (t, q) => { const viu = await gel.evaluate(() => { openObs(D.act.find(l => !l.inUse).lp); return document.querySelector('#oR').value; }); await gel.locator('#oT').fill(t); if (q) await gel.locator('#oR').fill(q); await gel.evaluate(() => document.querySelector('#oSave').click()); await ate(gel, t => S.events.some(e => e.text === t) && !FS.busy && !FS.pending.length, t); await gel.evaluate(() => closeModal()); return viu; };

    // 1. A digita B no Gel
    await ate(gel, () => S.mode === 'file' && FS.on && !FS.busy); assert.equal(await obs('digitado', B), A);
    confere('sessão depois de digitar no Gel', await ls(), [A, IDA]); confere('quem entrou, no Gel', await gel.evaluate(() => vacNomeUsuario()), A);
    const e = (await ler('fifo-base.json')).events.find(e => e.text === 'digitado'); assert.deepEqual([e.resp, e.respId], [B, '']);
    assert.equal(await obs('segundo'), B, 'o campo do Gel lembra a última pessoa'); await gel.evaluate(() => document.querySelector('#btnBackup').click());

    // 2. A grava no Waste: comentário e backup
    const w = await ir('perdas', 'Módulo Waste'); await ate(w, () => ST.mode === 'pasta' && !ST.gravando); const ordem = await w.evaluate(() => buildExports().porOrdem[0].ordem);
    await w.evaluate(o => { openOrder(o); commentForm(o, ''); }, ordem); await w.locator('#cmTxt').fill('comentário de A'); await w.evaluate(() => document.querySelector('#cmSave').click()); await ate(w, () => B.comments.some(c => c.texto === 'comentário de A') && !ST.gravando && !ST.pending);
    let x = (await ler('perdas-base.json')).audit.at(-1); confere('auditoria do Waste', [x.u, x.uid], [A, IDA]); await w.evaluate(() => { closeModals(); document.querySelector('#btnBackup').click(); });

    // 3. A grava na Administração: item de pauta da Reunião diária
    const a = await ir('portal', 'Módulo Administração'); await ate(a, () => Store.mode === 'pasta' && Vers.dados && !Vers._p); await a.evaluate(() => App.show('reuniao')); await p.waitForTimeout(1800);   /* a casca acompanha a aba e redesenha uma vez */
    await a.locator('#rNovo').fill('pauta de A'); await a.evaluate(() => document.querySelector('#rAdd').click()); await ate(a, () => Store.B.audit.some(x => x.a.startsWith('Reunião: item de pauta')) && !Store.pending);
    x = null; for (let i = 0; i < 80 && !x; i++) { x = (await ler('portal-base.json')).audit.filter(x => x.a.startsWith('Reunião: item de pauta')).at(-1); if (!x) await p.waitForTimeout(100); } confere('auditoria da Administração', [x.u, x.uid], [A, IDA]);

    // 4. registro de backup dos três módulos
    let L = []; for (let i = 0; i < 60; i++) { L = await logs(); if (['gel', 'perdas', 'portal'].every(m => L.some(l => l.pagina === m))) break; await p.waitForTimeout(200); }
    for (const m of ['gel', 'perdas', 'portal']) confere('registro de backup: ' + m, [...new Set(L.filter(l => l.pagina === m).map(l => l.por + '|' + l.porId))], [A + '|' + IDA]);

    // 5. sem sessão, com o nome livre: "Quem está usando" do Gel continua valendo para todas as páginas; o campo Responsável não
    const r = await gel.evaluate(() => { const k = ['vac.user', 'vac.userId', 'vac.sessao']; k.forEach(x => localStorage.removeItem(x)); setUser('Nome Livre'); const um = [localStorage.getItem('vac.user'), lastResp(), user()]; LS.set('fifo.resp', 'Outra Pessoa'); return [um, [localStorage.getItem('vac.user'), lastResp(), user()]]; });
    confere('sem sessão', r, [['Nome Livre', 'Nome Livre', 'Nome Livre'], ['Nome Livre', 'Outra Pessoa', 'Nome Livre']]);
    assert.deepEqual(falhas, []); assert.deepEqual(erros, []); console.log('ok sessao-nome: o Gel não troca o nome da sessão; auditoria e registro de backup com nome e ID da mesma pessoa');
  });
})().catch(e => { console.error(e); process.exit(1); });

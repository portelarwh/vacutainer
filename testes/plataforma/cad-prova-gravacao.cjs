// Administração › Cadastro: "salvo" exige prova de que a MINHA gravação está no arquivo relido, não só que a revisão subiu. Dados fictícios.
// A outra estação é simulada trocando o arquivo logo depois da escrita, antes da conferência.
process.env.FIXTURE_ADM_EDITA = '1';   // CAD-FILA-PERM: a gravação confere o perfil de quem fez; a pessoa do teste edita de verdade os assuntos da Administração
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    p.on('dialog', d => d.accept());
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(1500);
    await f.evaluate(() => {
      const FN = 'vacutainer-cadastros.json', h = () => parent.fixtureDir.getFileHandle(FN), wf = Store.writeFile, t0 = window.toast;
      window.confirm = () => true; Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      window.__ler = async () => __lerArquivo(h);
      const poe = async c => { const w = await (await h()).createWritable(); await w.write(JSON.stringify(c)); await w.close(); };
      window.__av = []; window.toast = (...x) => { __av.push(String(x[0])); return t0(...x); };
      let antes = null; window.__n = 0; window.__modo = '';
      Store.writeFile = async function (d, n, ...x) {
        if (n !== FN) return wf.call(this, d, n, ...x);
        antes = await __ler(); await wf.call(this, d, n, ...x); __n++; const m = __modo; if (m !== 'sempre') __modo = '';
        if (m === 'sem' || m === 'sempre') { antes.rev += 5; antes.revId = 'outra' + __n; antes.revBy = 'Outra estação'; antes.zzOutra = __n; await poe(antes); }          // gravou por cima, sem a minha
        if (m === 'mesma') { antes.rev += 1; antes.revId = 'outra' + __n; antes.zzOutra = __n; await poe(antes); }                                                       // mesma revisão, sem a minha
        if (m === 'sobre' || m === 'sobreCampo') { const c = await __ler(); c.rev++; c.revId = 'outra' + __n; if (m === 'sobreCampo') c.seguranca.editores = ['Mudado depois por outra']; await poe(c); }   // gravou a partir da minha
        if (m === 'cai') { const g = Store.dir.getFileHandle; Store.dir.getFileHandle = async function (a, ...y) { if (a === FN) { Store.dir.getFileHandle = g; throw new Error('pasta fora'); } return g.call(this, a, ...y); }; }   // caiu na conferência
      };
      window.__op = async (modo, op, msg) => { __modo = modo; __n = 0; __av.length = 0; const r = await Cad.confirmar(Cad.op(op), msg); return __est(r); };
      window.__est = async r => { const c = await __ler(); return { r, n: __n, av: __av.slice(), fila: Cad.fila.length, status: Cad.status, ed: c.seguranca.editores, rev: c.rev, outra: c.zzOutra || 0, aud: c.auditoria.filter(a => JSON.stringify(a).includes(window.__marca)).length }; };
      window.__ed = (modo, nome) => { window.__marca = nome; return __op(modo, { acao: 'edição', tipo: 'seguranca', codigo: null, mudancas: { editores: { antes: Cad.D.seguranca.editores ?? null, depois: [nome] } }, motivo: null }, 'Editores salvos.'); };
    });
    const falhas = [], ve = (c, m, r) => { if (!c) falhas.push(m + ': ' + JSON.stringify(r)); }, sucesso = r => r.av.filter(t => t === 'Editores salvos.').length;
    let r = await f.evaluate(() => __ed('', 'Marca A')); ve(sucesso(r) === 1 && r.n === 1 && r.ed[0] === 'Marca A' && r.aud === 1, 'normal', r);
    for (const m of ['sem', 'mesma']) {
      r = await f.evaluate(m => __ed(m, 'Marca ' + m), m);
      ve(r.r === 'gravado' && sucesso(r) === 1 && r.ed[0] === 'Marca ' + m && r.aud === 1 && r.outra && r.fila === 0 && r.n === 2, 'outra estação gravou por cima (' + m + '): reaplica uma vez, mantém a dela e só então diz salvo', r);
    }
    r = await f.evaluate(() => __ed('sobre', 'Marca sobre')); ve(sucesso(r) === 1 && r.n === 1 && r.ed[0] === 'Marca sobre' && r.aud === 1, 'outra gravou a partir da minha: confirma sem regravar', r);
    r = await f.evaluate(() => __ed('sobreCampo', 'Marca campo')); ve(sucesso(r) === 1 && r.n === 1 && r.status === 'salvo' && /depois por outra/.test(r.ed[0]), 'outra mudou o mesmo campo depois da minha: confirma, sem conflito nem desfazer a dela', r);
    r = await f.evaluate(() => __ed('sempre', 'Marca sempre')); ve(!sucesso(r) && r.r === 'fila' && r.fila === 1 && r.n > 1 && r.n <= 6, 'sempre gravam por cima: para, fica na fila e não diz salvo', r);
    r = await f.evaluate(async () => { __modo = ''; __n = 0; await Cad.gravar(); return __est(); }); ve(r.fila === 0 && r.ed[0] === 'Marca sempre' && r.aud === 1, 'a fila é gravada depois', r);
    r = await f.evaluate(() => __ed('cai', 'Marca cai')); ve(!sucesso(r) && r.fila === 1, 'pasta caiu na conferência: não diz salvo', r);
    r = await f.evaluate(async () => { __n = 0; __av.length = 0; await Cad.gravar(); return __est(); }); ve(r.fila === 0 && r.n === 0 && r.ed[0] === 'Marca cai' && r.aud === 1 && !r.av.some(t => /outra pessoa/.test(t)), 'pasta voltou: reconhece a gravação, sem repetir e sem "outra pessoa"', r);
    r = await f.evaluate(async () => { window.__marca = 'copia ficticia'; const d = clone(Cad.D); d.parametros = { ...(d.parametros || {}), setor: 'Zz' }; return __op('cai', { acao: 'restauração', tipo: '*', codigo: null, doc: d, baseRev: Cad.base.rev, origem: 'copia ficticia', motivo: null }, 'Restaurado.'); });
    r = await f.evaluate(async () => { __n = 0; __av.length = 0; await Cad.gravar(); return __est(); }); ve(r.fila === 0 && r.status === 'salvo' && r.aud === 1, 'restauração que caiu na conferência: não vira conflito com ela mesma', r);
    assert.deepEqual(erros, []); assert.deepEqual(falhas, [], falhas.length + ' falha(s):\n' + falhas.join('\n'));
    console.log('ok "salvo" só com a minha gravação provada no arquivo; por cima: reaplica sem duplicar; sem laço; queda na conferência não repete');
  });
})().catch(e => { console.error(e.message ? e.message.slice(0, 4000) : e); process.exit(1); });

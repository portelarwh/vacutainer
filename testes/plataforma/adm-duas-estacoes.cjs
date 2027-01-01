// Administração com duas estações: o que NÃO pode voltar para a pasta (backup recolocado, cadastro recriado, outra pasta), duas abas do mesmo computador,
// leitura lenta, mesma revisão com conteúdo diferente na portal-base e pendência antiga gravada ao conectar. Dados fictícios.
process.env.FIXTURE_ADM_EDITA = '1';   // CAD-FILA-PERM: a gravação confere o perfil de quem fez; a pessoa do teste edita de verdade os assuntos da Administração
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), CF = 'vacutainer-cadastros.json', PF = 'portal-base.json';
const preparar = async (A, B) => {
  for (const x of [A, B]) {
    await x.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await x.p.waitForTimeout(1200);
    await x.f.evaluate(() => {
      Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; localStorage.setItem('vac.bkp.portal', todayISO());
      window.__av = []; const t0 = window.toast; window.toast = (...a) => { __av.push(String(a[0])); return t0(...a); }; window.__cop = []; window.downloadBlob = (b, n) => __cop.push(n);
      window.__par = (c, v) => Cad.confirmar(Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { [c]: { antes: Cad.D.parametros?.[c] ?? null, depois: v } }, motivo: null }), 'Salvo ' + v);
      window.__calmo = async () => { for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 100)); if (!Cad.gravando && !Cad.fila.length) return true; if (Cad.status === 'conflito') return false; } return false; };
      window.__sum = () => (document.querySelector('#sumiu') || {}).innerText || ''; window.__ok = async () => { const b = document.querySelector('#sumiuOk'); if (b) b.click(); await new Promise(r => setTimeout(r, 200)); };
      window.__volta = async () => { await Cad.ler(); await __calmo(); return { st: Cad.status, fila: Cad.fila.length, av: __av.splice(0), sum: __sum() }; };
      window.__com = (l, k, v) => Store.commit(l, b => { b[k] = v; }).then(() => !Store.pending);
    });
  }
  return { ler: n => A.p.evaluate(n => __ler(n), n), poe: (n, d) => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }, [n, JSON.stringify(d)]) };
};
// gravação de outra estação por cima da minha: traz a linha dela na auditoria
const deOutra = (d, mais, revId, o = {}) => ({ ...d, ...o, rev: d.rev + mais, revId, revAt: '2026-11-15T12:00:00Z', auditoria: [...d.auditoria, { em: '2026-11-15T12:00:30Z', por: 'outra', acao: 'edição', tipo: 'parametros', codigo: null, campo: 'zz' + revId, antes: null, depois: revId, motivo: null }] });
const semErro = (A, B) => assert.deepEqual([...A.erros, ...B.erros], []);
(async () => {
  await duas('portal', 'Módulo Administração', async (A, B) => {
    const { ler, poe } = await preparar(A, B); let bk = await ler(CF), d, r;
    // 1. backup recolocado na pasta: a alteração posterior a ele não volta sozinha; só avisa
    await A.f.evaluate(async () => { await __par('zzA', 'errado'); __av.length = 0; }); await poe(CF, bk); r = await A.f.evaluate(() => __volta()); d = await ler(CF);
    assert.equal(d.rev, bk.rev); assert.equal(d.parametros.zzA, undefined, 'o backup recolocado não é desfeito'); assert.match(r.sum, /1 alteração já gravada não está mais na pasta[\s\S]*parâmetros \(zzA\)/);
    r = await A.f.evaluate(async () => { Cad.mod = 0; return __volta(); }); assert.equal((r.sum.match(/zzA/g) || []).length, 1, 'não repete'); await A.f.evaluate(() => __ok()); assert.equal(await A.f.evaluate(() => __sum()), '', 'Entendi tira o aviso');
    // 2. cadastro recriado do zero: nada do antigo entra no novo
    await A.f.evaluate(() => __par('zzB', 'do cadastro antigo')); const vazio = { ...bk, rev: 1, revId: 'novo1', auditoria: [{ em: '2026-11-15T12:00:00', por: 'outra', acao: 'criação', tipo: 'seguranca', codigo: null, campo: null, antes: null, depois: 'senha inicial definida', motivo: null }] };
    await poe(CF, vazio); r = await A.f.evaluate(() => __volta()); d = await ler(CF); assert.equal(d.rev, 1); assert.equal(d.parametros.zzB, undefined, 'cadastro recriado fica como está'); assert.match(r.sum, /zzB/); await A.f.evaluate(() => __ok());
    // 2b. backup de uma versão que esta estação não viu, e outra já gravou depois dele: continua sem voltar
    const antigo = await ler(CF); await A.f.evaluate(() => __par('zzG', 'errado')); for (const x of [A, B]) await x.p.clock.setFixedTime(new Date('2026-11-15T12:20:00Z'));
    await poe(CF, antigo); await B.f.evaluate(async () => { Cad.mod = 0; await Cad.ler(); await __par('zzB1', 'b1'); await __par('zzB2', 'b2'); await __par('zzB3', 'b3'); }); r = await A.f.evaluate(() => { __av.length = 0; return __volta(); }); d = await ler(CF);
    assert.equal(d.parametros.zzG, undefined, 'backup com gravações depois dele não é desfeito'); assert.equal(d.parametros.zzB3, 'b3'); assert.match(r.sum, /zzG/); await A.f.evaluate(() => __ok()); for (const x of [A, B]) await x.p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));
    console.log('ok backup recolocado e cadastro recriado: nada volta sozinho; o aviso lista o que falta');
    // 3. a pasta é trocada: o que saiu de uma pasta não vira aviso na outra; na volta, avisa
    await poe(CF, { ...bk, rev: 50, revId: 'x50' }); await A.f.evaluate(async () => { await __volta(); await __ok(); }); const b0 = await ler(CF); await A.f.evaluate(async () => { await __par('zzT', 'um'); }); await poe(CF, deOutra(b0, 5, 'outra'));
    r = await A.f.evaluate(async () => {
      const raiz = await navigator.storage.getDirectory(), o = await raiz.getDirectoryHandle('Outra-Ficticia', { create: true }), bs = await o.getDirectoryHandle('00. Bases', { create: true });
      for (const n of ['portal-base.json', CAD_FILE]) { const w = await (await bs.getFileHandle(n, { create: true })).createWritable(); await w.write(await (await (await parent.fixtureDir.getFileHandle(n)).getFile()).text()); await w.close(); }
      await Store.connect(o); Cad.mod = 0; await Cad.ler(); await __calmo(); const la = __sum(); await Store.connect(await raiz.getDirectoryHandle('Somente-Ficticio')); Cad.mod = 0; await Cad.ler(); return { la, ca: __sum(), fila: Cad.fila.length };
    });
    assert.equal(r.la, ''); assert.match(r.ca, /zzT/); assert.equal(r.fila, 0); assert.equal((await ler(CF)).parametros.zzT, undefined); await A.f.evaluate(() => __ok());
    console.log('ok troca de pasta: cada pasta avisa só o que saiu dela');
    // 4. leitura lenta que começou antes da gravação e terminou depois: descartada
    r = await A.f.evaluate(async () => {
      __av.length = 0; const H = FileSystemFileHandle.prototype, g = H.getFile; let um = 1; H.getFile = async function () { const f = await g.call(this); if (this.name === CAD_FILE && um) { um = 0; const t = await f.text(); return { lastModified: f.lastModified, size: f.size, text: async () => { await new Promise(r => setTimeout(r, 4000)); return t; } }; } return f; };
      Cad.mod = 0; const pl = Cad.ler(); await __par('zzY', 'um'); await __par('zzY', 'dois'); const rev = Cad.base.rev; await pl; await __calmo(); H.getFile = g; return { mesma: Cad.base.rev === rev, y: Cad.D.parametros.zzY, av: __av.slice() };
    }); assert.deepEqual(r, { mesma: true, y: 'dois', av: ['Salvo um', 'Salvo dois'] }, 'leitura velha não volta a tela no tempo');
    console.log('ok leitura lenta que cruza com a própria gravação é descartada');
    // 5. janela do conflito não mostra senha
    const b5 = await ler(CF); await A.f.evaluate(async () => { const wf = Store.writeFile, u = Cad.D.usuarios[0]; Store.writeFile = async () => { throw new Error('fora'); }; await Cad.op({ acao: 'senha', tipo: 'usuarios', codigo: u.codigo, mudancas: { senha: { antes: u.senha ?? null, depois: { salt: 'SALTFICTICIO', hash: 'HASHNOVO' } } }, origem: 'x' }); Store.writeFile = wf; });
    await poe(CF, deOutra(b5, 5, 'o5', { usuarios: b5.usuarios.map((x, i) => i ? x : { ...x, senha: { salt: 'SALT2', hash: 'HASHDAOUTRA' } }) })); r = await A.f.evaluate(async () => { await Cad.gravar(); return document.querySelector('#coreModal').innerText; });
    assert.match(r, /não mostrada/); assert.doesNotMatch(r, /HASH|SALT/); await A.f.click('.modal [data-cd]'); await A.f.evaluate(() => __calmo());
    console.log('ok conflito de senha: nenhum dado da senha na janela');
    // 6. portal-base: B gravou a MESMA revisão por cima da confirmada de A
    /* RESTAURA-JANELA: B escreve sem conferir o arquivo (sem o lido), como a versão anterior da Administração; a gravação conferida está em adm-restaura-pasta */
    for (const x of [A, B]) await x.f.evaluate(async () => { await Store.sync(true); __av.length = 0; });
    await B.f.evaluate(() => { const o = Store.writeFile; Store.writeFile = async function (d, n, ...y) { if (n === 'portal-base.json') { Store.writeFile = o; parent.__pr = 1; while (!parent.__so) await new Promise(r => setTimeout(r, 5)); return o.call(this, d, n, y[0]); } return o.call(this, d, n, ...y); }; });
    const pB = B.f.evaluate(() => __com('Ajuste B', 'zzB', 1)); await B.p.waitForFunction(() => window.__pr === 1); assert.equal(await A.f.evaluate(() => __com('Ajuste A', 'zzA', 1)), true); await B.p.evaluate(() => { window.__so = 1; }); assert.equal(await pB, true);
    /* ADM-CORRIDA (entrega 3, 01/01/2027): antes a de A saía da base, com aviso; agora volta sozinha, uma vez, sem apagar a de B */
    await A.f.evaluate(async () => { await Store.sync(true); await Store.sync(true); }); for (let i = 0; i < 100 && (await ler(PF)).zzA !== 1; i++) await A.p.waitForTimeout(200);
    d = await ler(PF); assert.deepEqual([d.zzA, d.zzB], [1, 1], 'a gravação de A volta e a de B fica'); assert.equal(d.audit.filter(a => a.a === 'Ajuste A').length, 1, 'uma linha de auditoria');
    await A.f.waitForFunction(() => Store.B.zzA === 1 && Store.B.zzB === 1); assert.equal(await A.f.evaluate(() => __sum()), '', 'nada se perdeu: sem aviso');
    assert.equal(await A.f.evaluate(() => __com('Ajuste A2', 'zzA2', 1)), true); d = await ler(PF); assert.deepEqual([d.zzB, d.zzA2], [1, 1], 'a gravação seguinte de A não apaga a de B');
    console.log('ok portal-base: mesma revisão com conteúdo de outra estação é percebida, fica, e a coberta volta sozinha');
    // 7. pendência com a mesma revisão de partida, mas a base é de outra estação: não grava por cima
    r = await A.f.evaluate(async () => { const wf = Store.writeFile; Store.writeFile = async () => { throw new Error('fora'); }; const c = await __com('Ajuste P', 'zzP', 1); Store.writeFile = wf; return { c, from: Store.pendFrom }; }); assert.equal(r.c, false);
    const p0 = await ler(PF); await poe(PF, { ...p0, zzOutra: 1, audit: [...p0.audit.slice(0, -1), { t: '2026-11-15T12:00:00Z', u: 'outra', a: 'Ajuste de outra', d: '' }] });
    r = await A.f.evaluate(async () => { await Store.connect(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); return { p: Store.pending, cop: __cop.length }; }); d = await ler(PF); assert.deepEqual([d.zzOutra, d.zzP, r.p, r.cop], [1, undefined, false, 1], 'baixa a cópia e mantém a da outra estação');
    console.log('ok pendência antiga ao conectar: confere de quem é a revisão antes de gravar'); semErro(A, B);
  });
  // 8. duas abas do mesmo computador: a perdida aparece uma vez, nada é regravado; "Entendi" numa aba vale para a outra ao voltar a ela
  await duas('portal', 'Módulo Administração', async (A, B) => {
    const { ler, poe } = await preparar(A, B), b0 = await ler(CF); await A.f.evaluate(async () => { await __par('zzX', 'um'); await __par('zzX', 'dois'); }); await poe(CF, deOutra(b0, 5, 'outra'));
    await Promise.all([A, B].map(x => x.f.evaluate(() => __volta()))); await A.p.waitForTimeout(500); const d = await ler(CF); assert.equal(d.parametros.zzX, undefined); const vis = x => x.f.evaluate(async () => { document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 300)); return __sum(); });
    for (const x of [A, B]) assert.match(await vis(x), /^2 alterações/, x.nome); await A.f.evaluate(() => __ok()); assert.equal(await vis(B), ''); console.log('ok duas abas do mesmo computador: um aviso só'); semErro(A, B);
  }, ['A', 'A']);
})().catch(e => { console.error(e.message ? e.message.slice(0, 3000) : e); process.exit(1); });

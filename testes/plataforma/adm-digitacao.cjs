// Administração: configuração alterada e ainda não salva não some na leitura automática, mesmo com o foco fora do campo. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('portal', 'Módulo Administração', async A => {
    const f = A.f; await f.waitForFunction(() => Store.mode === 'pasta' && !Store.pending);
    // a leitura automática da volta à aba, com os módulos mudados por outra estação
    await f.evaluate(() => { let n = 0; window.__rm = readModules; readModules = async () => { MOD.versao = 'outra-' + (++n); }; window.__auto = async () => { window.__r = 0; const r = App.render; App.render = function () { __r++; return r.call(App); }; document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 400)); App.render = r; return __r; }; });
    await f.evaluate(() => App.show('config')); await f.waitForSelector('#mLinks'); await A.p.waitForTimeout(1500);
    assert.ok(await f.evaluate(() => __auto()) > 0, 'sem edição, a leitura automática redesenha');
    for (const [s, v] of [['#mLinks', 'Teste | https://exemplo.test/x'], ['#mDias', '41']]) {
      await f.fill(s, v); await f.evaluate(() => document.activeElement.blur()); await f.evaluate(() => __auto()); assert.equal(await f.inputValue(s), v, s + ' perdeu o que foi digitado'); console.log('ok ' + s + ': fica até salvar');
      await f.evaluate(() => App.show('geral')); await f.evaluate(() => App.show('config')); await f.waitForSelector(s); assert.notEqual(await f.inputValue(s), v);
      assert.ok(await f.evaluate(() => __auto()) > 0, 'depois de trocar de aba a leitura automática volta a redesenhar');
    }
    // Reunião diária: item de pauta digitado e não gravado não some na leitura automática; apagou, a tela volta a se atualizar
    await f.evaluate(() => App.show('reuniao')); await f.waitForSelector('#rNovo'); await f.fill('#rNovo', 'Item fictício'); await f.evaluate(() => document.activeElement.blur()); await f.evaluate(() => __auto()); assert.equal(await f.inputValue('#rNovo'), 'Item fictício', 'Reunião: perdeu o item digitado');
    await f.fill('#rNovo', ''); await f.evaluate(() => document.activeElement.blur()); assert.ok(await f.evaluate(() => __auto()) > 0, 'Reunião: sem texto, a leitura automática volta a redesenhar'); console.log('ok Reunião: item digitado fica até gravar');
    // configuração salva com a pasta lenta: até gravar, recarregar pede confirmação; depois, não
    const pede = () => f.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return [e.defaultPrevented, vacPagina.pendente()]; }); await f.waitForFunction(() => !vacPagina.pendente()); assert.deepEqual(await pede(), [false, false]);
    await f.evaluate(() => { const o = Store.readRemote; let n = 0; Store.readRemote = async function (...a) { if (!n++) await new Promise(r => setTimeout(r, 600)); Store.readRemote = o; return o.apply(this, a); }; window.__c = Store.commit('Teste lento', b => { b.zzLento = 1; }); });
    for (const t of [50, 300]) { await A.p.waitForTimeout(t); assert.deepEqual(await pede(), [true, true], 'recarregou sem avisar'); } await f.evaluate(() => __c); assert.deepEqual(await pede(), [false, false]); assert.equal((await A.p.evaluate(() => __ler('portal-base.json'))).zzLento, 1); console.log('ok gravação em andamento avisa antes de recarregar');
    // buscas que redesenham um instante depois da tecla: quem foi para outro campo continua nele; quem ficou, continua digitando
    await A.p.evaluate(async () => { const r = await navigator.storage.getDirectory(), d = await r.getDirectoryHandle('Somente-Ficticio'); let x = d; for (const n of ['00. Backups', 'Cadastros']) x = await x.getDirectoryHandle(n, { create: true }); const w = await (await x.getFileHandle('historico-auditoria_2026-10.jsonl', { create: true })).createWritable(); await w.write(JSON.stringify({ em: '2026-10-01T10:00:00Z', por: 'Pessoa Fictícia', acao: 'edição' }) + '\n'); await w.close(); });
    for (const [sec, q, outro] of [['catalogos', '#cadQ', '#topo'], ['paradas', '#cadQ', '[data-fp]'], ['matriz', '#mxQ', '#mxG'], ['vigencias', '#vgQ', '#vgT'], ['auditoria', '#aQ', '#aT'], ['auditoria', '#hQ', '#hMod']]) {
      const abre = async () => { await f.evaluate(s => { document.activeElement.blur(); Cad.ui.sec = s; Cad.ui.q = ''; App.show('cad'); App.render(); }, sec); await f.waitForSelector(q); if (q === '#hQ') await f.waitForTimeout(300); };
      await abre(); await f.focus(q); await A.p.keyboard.type('ab'); await f.waitForTimeout(500); await A.p.keyboard.type('c'); await f.waitForTimeout(500); assert.deepEqual(await f.evaluate(q => [document.querySelector(q).value, document.activeElement === document.querySelector(q)], q), ['abc', true], sec + ' ' + q + ': continuar digitando');
      if (outro !== '#topo') { await f.fill(q, ''); await f.waitForTimeout(500); await f.focus(q); await A.p.keyboard.type('x'); await f.focus(outro); const antes = await f.evaluate(() => document.activeElement.id || document.activeElement.dataset.fp); await f.waitForTimeout(500); assert.deepEqual(await f.evaluate(q => [document.querySelector(q).value, document.activeElement.id || document.activeElement.dataset.fp], q), ['x', antes], sec + ' ' + q + ': puxou o foco de volta'); }
      await f.focus(q); await A.p.keyboard.type('z'); await f.evaluate(() => { Cad.ui.sec = 'inicio'; App.render(); }); await f.waitForTimeout(400); assert.equal(await f.evaluate(q => !!document.querySelector(q), q), false, sec + ' ' + q + ': a busca antiga desenhou em outra seção'); assert.deepEqual(A.erros, [], sec + ' ' + q); console.log('ok busca ' + sec + ' ' + q);
    }
    // versões das páginas: a varredura que passa antes de readModules tirar a marca "futuro" registra todas as páginas; a seguinte não grava de novo
    const vs = await f.evaluate(async () => {
      const mv = MOD.busy; MOD.busy = true; localStorage.setItem('vac.sistemas', JSON.stringify(systems().map(s => s.id === 'projetos' ? { ...s, futuro: true } : s))); await Store.commit('teste', b => { delete b.config.versoes; });
      await Vers.scan(); const r1 = Store.B.rev, u = Object.keys(CFGP().versoes.ult).filter(k => /\|html$/.test(k)).length; MOD.busy = mv; await __rm(true); await Vers.scan(); return { u, total: systems().filter(s => window.vacCodigo.contem(s.id)).length, rev: Store.B.rev - r1 };
    });
    assert.deepEqual([vs.u, vs.rev], [vs.total, 0], 'versões das páginas: ' + JSON.stringify(vs)); console.log('ok versões das páginas registradas numa vez só');
    for (const erro of ['NotReadableError', 'NotFoundError']) { const r = await f.evaluate(async erro => { await Store.commit('teste', b => { delete b.config.versoes; }); Vers.cache = {}; const P = FileSystemFileHandle.prototype, o = P.getFile, n = {};
      P.getFile = function (...a) { if (/^(equipamentos|iniciativas)-base/.test(this.name) && (n[this.name] = (n[this.name] || 0) + 1) === 1) return Promise.reject(new DOMException('regravando', erro)); return o.apply(this, a); }; try { await Vers.scan(); } finally { P.getFile = o; }
      const tem = ['equip', 'inic'].map(x => !!CFGP().versoes.ult[x + '|base']), rev = Store.B.rev; await Vers.scan(); return [Object.keys(n).length, ...tem, Store.B.rev - rev]; }, erro); assert.deepEqual(r, [2, true, true, 0], 'versões com a base sendo regravada (' + erro + ')'); } console.log('ok versões das páginas: base regravada durante a varredura não fica de fora');
    assert.deepEqual(A.erros, [], 'erro de JavaScript'); console.log('ok adm-digitacao');
  });
})().catch(e => { console.error(e); process.exit(1); });

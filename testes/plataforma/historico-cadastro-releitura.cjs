// HIST-CAD (22/12/2026): a casca relê a pasta depois de cada gravação. Se a leitura do cadastro falha (NotReadableError: o arquivo mudou
// entre pegar e ler, porque um módulo o gravava), a casca ficava sem cadastro: a sessão sumia para todos os módulos e a gravação seguinte era
// recusada ("Sessão ou perfil não permite gravar"). Assim o histórico da auditoria (gravado em segundo plano, logo depois do "salvo") se perdia
// e o CI falhava às vezes no auditoria-historico-ordens-cadastro. Erro de leitura não é arquivo ausente (contrato 3).
// Prova, numa pasta fictícia em OPFS:
//  1. com a leitura do cadastro recusada pela casca (4 vezes, todas as tentativas), a casca mantém o cadastro e a permissão; o erro aparece na tela;
//  2. a Administração grava uma alteração e o histórico da entrada que saiu da lista ativa chega ao arquivo mensal;
//  3. sem a recusa, a releitura seguinte tira o aviso.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Store.mode === 'pasta' && Cad.base && Cad.fonte === 'pasta', null, { timeout: 60000 });
    await f.evaluate(async () => {   /* cadastro com a lista ativa cheia (20.000): a próxima alteração tira a entrada mais velha, c0 (agosto) */
      const h = await Store.dir.getFileHandle(CAD_FILE), doc = JSON.parse(await (await h.getFile()).text());
      doc.auditoria = Array.from({ length: CAD_AUD_MAX }, (_, i) => ({ em: (i < 2 ? '2026-08-0' + (i + 1) : '2026-11-10') + 'T10:00:00', por: 'Pessoa Fictícia', acao: 'edição', tipo: 'linhas', codigo: 'c' + i, campo: null, antes: null, depois: null, motivo: null }));
      const eu = (doc.usuarios || []).find(u => String(u.codigo) === '9099'); if (eu) eu.perfil = 'ADMIN';   /* quem grava no teste pode editar o cadastro */
      const w = await h.createWritable(); await w.write(JSON.stringify(doc)); await w.close(); Cad.mod = 0; await Cad.ler();
      if (!Lock.ok()) Lock.on(Cad.D.seguranca && Cad.D.seguranca.senhaHash);
    });
    const antes = await p.evaluate(() => ({ escrever: vacAppHost.canWrite('portal'), rev: vacAppHost.cadastro && vacAppHost.cadastro.rev }));
    assert.equal(antes.escrever, true, 'antes: a Administração pode gravar: ' + JSON.stringify(antes));
    /* a casca relê a pasta e a leitura do cadastro é recusada em todas as tentativas */
    await p.evaluate(() => { window.__recusas = 0; const g = FileSystemFileHandle.prototype.getFile; FileSystemFileHandle.prototype.getFile = async function () { if (window.__recusar && this.name === 'vacutainer-cadastros.json') { window.__recusas++; throw new DOMException('O arquivo mudou durante a leitura.', 'NotReadableError'); } return g.call(this); }; window.__recusar = true; vacAppHost.changed(); });
    await p.locator('.inline-alert.error', { hasText: 'Cadastro geral' }).waitFor({ timeout: 60000 });
    const depois = await p.evaluate(() => ({ recusas: window.__recusas, escrever: vacAppHost.canWrite('portal'), rev: vacAppHost.cadastro && vacAppHost.cadastro.rev }));
    assert.ok(depois.recusas >= 4, 'a leitura do cadastro foi recusada em todas as tentativas: ' + JSON.stringify(depois));
    assert.equal(depois.rev, antes.rev, 'a casca mantém o cadastro que já tinha: ' + JSON.stringify(depois));
    assert.equal(depois.escrever, true, 'com erro de leitura, a Administração continua podendo gravar: ' + JSON.stringify(depois));
    console.log('ok erro na releitura do cadastro (' + depois.recusas + ' recusas): a casca mantém o cadastro rev ' + depois.rev + ' e a permissão; o erro aparece na tela');
    const r = await f.evaluate(async () => {
      const avisos = [], cw = console.warn; console.warn = (...a) => { avisos.push(a.map(x => x && x.message || String(x)).join(' ').slice(0, 200)); cw(...a); };
      const L0 = Cad.D.linhas[0], rev0 = Cad.base.rev, st0 = Cad.status;
      const ret = await Cad.ops([{ acao: 'edição', tipo: 'linhas', codigo: L0.codigo, mudancas: { nome: { antes: L0.nome, depois: L0.nome + ' (teste)' } }, motivo: 'teste da releitura' }]);
      for (let i = 0; i < 60 && Cad.status !== 'salvo'; i++) await new Promise(r => setTimeout(r, 250));
      let L = null;
      for (let i = 0; i < 60 && !Array.isArray(L); i++) { if (i) await new Promise(r => setTimeout(r, 250)); try { const d = await Store.sub(CAD_BKP, false); L = (await (await (await d.getFileHandle('historico-auditoria_2026-08.jsonl')).getFile()).text()).trim().split('\n').map(x => JSON.parse(x).codigo); } catch (e) { L = 'ERRO ' + e.message; } }
      return { status: Cad.status, hist: L, avisos: avisos.slice(0, 3), rev0, rev: Cad.base.rev, st0, ret: JSON.stringify(ret || null).slice(0, 200), cortadas: (Cad._cortadas || []).length, aud: Cad.base.auditoria.length };
    });
    assert.equal(r.status, 'salvo', JSON.stringify(r));
    assert.deepEqual(r.hist, ['c0'], 'a entrada que saiu da lista ativa chega ao histórico: ' + JSON.stringify(r));
    console.log('ok com o erro na tela, a Administração grava e o histórico recebe a entrada que saiu (c0)');
    await p.evaluate(() => { window.__recusar = false; vacAppHost.changed(); });
    await p.locator('.inline-alert.error', { hasText: 'Cadastro geral' }).waitFor({ state: 'detached', timeout: 60000 });
    console.log('ok a releitura seguinte, sem erro, tira o aviso');
    /* 4. a gravação do histórico recusada não perde a entrada: fica pendente no navegador e vai junto na próxima vez */
    const h = await f.evaluate(async () => {
      const pasta = () => Store.sub(CAD_BKP, true), ler = async () => { try { const d = await Store.sub(CAD_BKP, false); return (await (await (await d.getFileHandle('historico-auditoria_2026-07.jsonl')).getFile()).text()).trim().split('\n').map(x => JSON.parse(x).codigo); } catch (e) { return 'ERRO ' + e.message; } };
      const cw = FileSystemFileHandle.prototype.createWritable; let recusar = true;
      FileSystemFileHandle.prototype.createWritable = function (...a) { if (recusar && this.name === 'historico-auditoria_2026-07.jsonl') return Promise.reject(new DOMException('Sessão ou perfil não permite gravar.', 'NotAllowedError')); return cw.apply(this, a); };
      const e = codigo => ({ em: '2026-07-10T10:00:00', por: 'Pessoa Fictícia', acao: 'edição', tipo: 'linhas', codigo });
      const ok1 = await vacHistoricoAuditoria.arquivar(pasta, [e('h1')]), arq1 = await ler(), pend = JSON.parse(localStorage.getItem('vac.historicoAuditoria.pendente') || '{}');
      recusar = false;
      const ok2 = await vacHistoricoAuditoria.arquivar(pasta, [e('h2')]), arq2 = await ler(), pend2 = localStorage.getItem('vac.historicoAuditoria.pendente');
      FileSystemFileHandle.prototype.createWritable = cw;
      return { ok1, arq1, pend: Object.values(pend).flat().map(x => x.codigo), ok2, arq2, pend2 };
    });
    assert.equal(h.ok1, false, JSON.stringify(h)); assert.match(String(h.arq1), /^ERRO/, 'a 1ª gravação foi recusada: ' + JSON.stringify(h));
    assert.deepEqual(h.pend, ['h1'], 'a entrada recusada fica pendente no navegador: ' + JSON.stringify(h));
    assert.equal(h.ok2, true, JSON.stringify(h)); assert.deepEqual(h.arq2, ['h1', 'h2'], 'na próxima vez, a pendente vai junto: ' + JSON.stringify(h));
    assert.equal(h.pend2, null, 'gravada, a pendência sai do navegador: ' + JSON.stringify(h));
    console.log('ok histórico recusado não se perde: fica pendente e é gravado na próxima vez (h1 e h2), sem repetir');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  });
})().catch(e => { console.error(e); process.exit(1); });

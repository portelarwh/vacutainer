// Travas da fila com prazo (juiz de 24/12/2026): abrir a página não espera a gravação de outra aba nem o navegador que não responde quais travas existem. Dados fictícios.
process.env.FIXTURE_ADM_EDITA = '1';   // CAD-FILA-PERM: a gravação confere o perfil de quem fez; a pessoa do teste edita de verdade os assuntos da Administração
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 400).replace(/\s+/g, ' ')); } };
const abre = async (X, tit, pronto, ms) => { await X.p.goto(X.url); const h = await X.p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); X.f = await h.contentFrame(); await X.f.waitForFunction(pronto, null, { timeout: 60000 }); };
(async () => {
  await duas('portal', 'Módulo Administração', async (A, B, C) => { for (const X of [A, B, C]) X.url = X.p.url();
    await caso('Administração: uma aba presa gravando e outra fecha: quem abre não espera, e a alteração da que fechou é gravada depois, uma vez', async () => {
      for (const X of [A, C]) { await X.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fq); await X.f.evaluate(() => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
        window.__par = (k, v) => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { [k]: { antes: Cad.D.parametros[k] ?? null, depois: v } }, motivo: 'teste' }); const o = Store.writeFile; window.__preso = new Promise(r => { window.__solta = r; });
        Store.writeFile = async function (d, n) { if (n === CAD_FILE) { window.__gravando = 1; await __preso; } return o.apply(this, arguments); }; }); }
      await A.f.evaluate(() => { __par('zzFicticioA', 'A'); }); await A.f.waitForFunction(() => window.__gravando);
      await C.f.evaluate(() => { __par('zzFicticioC', 'C'); }); await C.f.waitForFunction(() => window.__gravando); await C.p.waitForTimeout(500); await B.p.goto('about:blank'); await C.p.close(); await A.p.waitForTimeout(8000);   /* a aba presa percebe a que fechou em até 5 s e tenta recolher */
      await B.p.addInitScript(() => { if (parent === window) return; const t = setInterval(() => { try { const o = Cad.init; clearInterval(t); Cad.init = async function (...a) { const r = await o.apply(this, a); window.__iniciou = 1; return r; }; } catch (e) { } }, 1); });   /* Cad.init começa depois de a pasta ser lida */
      const t = Date.now(); await abre(B, 'Módulo Administração', () => typeof Cad !== 'undefined' && window.__iniciou && Cad.fonte === 'pasta'); const ms = Date.now() - t; assert.ok(ms < 9000, 'abriu em ' + ms + ' ms');
      await A.f.evaluate(() => __solta()); let d; for (let i = 0; i < 120; i++) { d = await A.f.evaluate(async () => { const x = await Cad.docPasta(); return x && [x.parametros.zzFicticioA, x.parametros.zzFicticioC, x.auditoria.filter(a => a.motivo === 'teste').length]; }); if (d && d[1] === 'C' && d[0] === 'A') break; await A.p.waitForTimeout(250); } assert.deepEqual(d, ['A', 'C', 2]); });
  }, ['A', 'A', 'A']);
  await duas('inic', 'Módulo Iniciativas / Ações', async A => { A.url = A.p.url().split('#')[0] + '?r=1#/inic';
    await caso('Iniciativas: o navegador não responde quais travas existem: a página abre e grava', async () => { await A.p.addInitScript(() => { LockManager.prototype.query = () => new Promise(() => { }); });
      const t = Date.now(); await abre(A, 'Módulo Iniciativas / Ações', () => window.vacPagina?.pronto() && vacPagina.conectado()); const ms = Date.now() - t; assert.ok(ms < 15000, 'abriu em ' + ms + ' ms');
      await A.f.evaluate(() => Store.commit({ k: 'campos', ac: Store.data.acoes[0].id, f: { titulo: 'Sem resposta' } })); await A.f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 20000 }); });
  }, ['A']);
  if (falhas.length) { console.error('FALHA fila-trava-prazo: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('ok fila-trava-prazo');
})().catch(e => { console.error('FALHA fila-trava-prazo:', e.message); process.exit(1); });

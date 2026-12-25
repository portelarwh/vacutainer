// ORD-PEND-VELHA (25/12/2026; achados do juiz do ORD-GRAVA-JANELA). A importação de Ordens que ficou pendente voltava por cima da que outra estação gravou depois
// na mesma competência, sem perguntar.
//   1 mai/2020 de A falha, B grava mai/2020, A dá F5 e importa jun/2020: jun entra, mai continua a de B e a faixa pergunta, com quem e quando.
//   2 "Gravar de novo" (reenviar) não passa por cima. 3 outro F5: a pergunta continua. 4 "Usar a minha": grava, cópia da de B em 00. Backups/Ordens, B é avisada.
//   5 "Manter a da base": a pendência sai, a base não muda e nada volta depois do F5. 6 a base não mudou: entra sozinha, sem pergunta (também quando não existia).
//   7 a base mudou de novo depois da pergunta: "Usar a minha" pergunta outra vez.
//   8 B substitui já vendo a de A, a releitura falha e B importa de novo: B não diz "outra pessoa" e A não recebe faixa.
//   9 outra aba lê as Ordens com a escrita da primeira presa na rede; a gravação dela espera a trava com prazo e fica pendente.
// Estações A e B; a aba A2 é do mesmo navegador de A. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 800)}`); if (!ok) falhas.push(nome); };
const N = 'ordens-base.json';
(async () => {
  await duas('oee', 'Módulo Produção', async (A, B, A2) => {
    for (const X of [A, B, A2]) await X.f.waitForFunction(() => Store.S.mode === 'pasta');
    const comp = (marca, h, por) => ({ planta: 'PF01', marca, mb51: { arquivo: marca + '.xlsx', em: `2026-11-15T12:${h}:00.000Z`, por } });
    const ler = () => A2.p.evaluate(n => __ler(n), N), marca = async c => ((await ler()).competencias[c] || {}).marca;
    const relê = X => X.f.evaluate(() => Ord.carregar(true));
    const prep = X => X.f.evaluate(() => { window.__av = []; if (!window.__t0) { window.__t0 = toast; toast = (...a) => { __av.push(String(a[0])); return __t0(...a); }; } });
    const avisos = X => X.f.evaluate(() => __av.splice(0).join(' | '));
    const grava = (X, c, cc, motivo = 'importação') => X.f.evaluate(async ([c, cc, motivo]) => { Ord.B.competencias[c] = cc; Ord.comp = c; Ord.aud('MB51 importado ' + cc.marca, cc.marca); try { await Ord.gravar(c, motivo); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }, [c, cc, motivo]);
    const cai = X => X.f.evaluate(N => { const P = FileSystemFileHandle.prototype, cw = window.__cw = window.__cw || P.createWritable; P.createWritable = async function (...a) { if (this.name === N) throw new DOMException('a rede caiu (teste)', 'NetworkError'); return cw.apply(this, a); }; }, N);
    const sara = X => X.f.evaluate(() => { FileSystemFileHandle.prototype.createWritable = __cw; });
    const abre = async X => { await X.p.reload(); await X.p.evaluate(() => { location.hash = '#/oee'; }); X.f = await quadro(X.p, 'Módulo Produção'); await X.f.waitForFunction(() => window.vacPagina?.pronto() && Store.S.mode === 'pasta', null, { timeout: 60000 }); await prep(X); await X.f.evaluate(async () => { App.route = 'ordens'; await Ord.carregar(true); render(); }); await X.p.waitForTimeout(800); };
    const pergunta = async X => { await X.f.waitForFunction(() => Ord.carregado && !Ord._relendo, null, { timeout: 15000 }); await X.f.evaluate(() => { render(); }); await X.p.waitForTimeout(400); /* o redesenho pode esperar o quadro seguinte */ return X.f.evaluate(() => { return [...document.querySelectorAll('[data-vac-ord-duvida]')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' || '); }); };
    const pend = X => X.f.evaluate(async () => { const p = ((await Store.IDB.get('ordens.pends')) || {})[Ord.chavePasta()]; return p ? p.comps.join() : ''; });
    /* responde pela faixa: clica no botão e confirma na janela */
    const responde = async (X, c, qual) => { const b = X.f.locator(`[data-od="${qual}"][data-c="${c}"]`); if (!(await b.count())) return 'sem botão'; await b.click(); await X.f.locator('.modal .btn.primary, .modal .btn.danger, .overlay .btn.primary, .overlay .btn.danger').last().click({ timeout: 5000 }); await X.p.waitForTimeout(2500); return 'ok'; };
    const copias = m => A2.p.evaluate(async m => { const r = await showDirectoryPicker(); const d = await (await r.getDirectoryHandle('00. Backups')).getDirectoryHandle('Ordens'); let n = 0; for await (const [, h] of d.entries()) if (h.kind === 'file' && (await (await h.getFile()).text()).includes(m)) n++; return n; }, m);
    const faixa = X => X.f.evaluate(() => { const e = document.getElementById('oPerd'); return e ? e.innerText : ''; });
    for (const X of [A, B]) { await prep(X); await relê(X); } await grava(A, '2020-01', comp('zzIniA', '00', 'x')); await relê(B); await grava(B, '2020-02', comp('zzIniB', '00', 'x')); await relê(A); await avisos(A); await avisos(B);
    /* a competência c de A falha e fica pendente; B grava a sua */
    const pendente = async (c, a, b) => { await relê(A); await cai(A); const r = await grava(A, c, comp(a, '01', 'Pessoa A')); await sara(A); if (b) { await relê(B); await grava(B, c, comp(b, '02', 'Pessoa B')); } return r; };

    { const r0 = await pendente('2020-05', 'zzA1', 'zzB1'); await abre(A); const q = await pergunta(A), r = await grava(A, '2020-06', comp('zzA1jun', '03', 'Pessoa A')), q2 = await pergunta(A);
      caso(/^erro/.test(r0) && r === 'ok' && await marca('2020-05') === 'zzB1' && await marca('2020-06') === 'zzA1jun' && await pend(A) === '2020-05' && [q, q2].every(x => /mai\/2020/.test(x) && /Pessoa B/.test(x) && /15\/11\/2026/.test(x) && /Manter a da base/.test(x) && /Usar a minha/.test(x)) && !(await ler()).auditoria.some(x => x.det === 'zzA1'), '1 F5 e importação de outro mês: o outro entra, a pendente espera e a faixa pergunta', { r0, r, mai: await marca('2020-05'), jun: await marca('2020-06'), p: await pend(A), q, q2 }); }
    { const r = await A.f.evaluate(async () => { try { await Ord.reenviar(); return 'ok'; } catch (e) { return e.message; } }); caso(/mudou na pasta/.test(r) && await marca('2020-05') === 'zzB1' && await pend(A) === '2020-05', '2 "Gravar de novo" não passa por cima da da base', { r, m: await marca('2020-05') }); }
    { await abre(A); const q = await pergunta(A); caso(/mai\/2020/.test(q), '3 outro F5: a pergunta continua', q); }
    { await A.f.evaluate(() => App.route = 'ordens'); const r = await responde(A, '2020-05', 'minha'), q = await pergunta(A); await abre(B); const fb = await faixa(B), n = await copias('zzB1');
      caso(r === 'ok' && await marca('2020-05') === 'zzA1' && !q && !(await pend(A)) && n >= 1 && /mai\/2020/.test(fb), '4 Usar a minha: grava, com cópia da de B, e B é avisada', { r, m: await marca('2020-05'), q, p: await pend(A), n, fb }); await B.f.evaluate(async () => { if (Ord.perdEntendi) await Ord.perdEntendi(); }); }
    { await pendente('2020-07', 'zzA5', 'zzB5'); await abre(A); const r = await responde(A, '2020-07', 'base'), q = await pergunta(A), p = await pend(A), tela = await A.f.evaluate(() => (Ord.B.competencias['2020-07'] || {}).marca); await abre(A); await grava(A, '2020-08', comp('zzA5ago', '04', 'Pessoa A'));
      caso(r === 'ok' && !q && !p && tela === 'zzB5' && await marca('2020-07') === 'zzB5' && await marca('2020-08') === 'zzA5ago', '5 Manter a da base: a pendência sai e nada volta', { r, q, p, tela, m: await marca('2020-07') }); }
    { await pendente('2020-09', 'zzA6', ''); await relê(B); await grava(B, '2020-10', comp('zzB6', '05', 'Pessoa B')); await abre(A); const q = await pergunta(A), r = await A.f.evaluate(async () => { try { await Ord.reenviar(); return 'ok'; } catch (e) { return e.message; } });
      caso(!q && r === 'ok' && await marca('2020-09') === 'zzA6' && await marca('2020-10') === 'zzB6' && !(await pend(A)), '6 a competência não existia e continua não existindo: entra sozinha', { q, r }); }
    { await pendente('2020-11', 'zzA7', 'zzB7'); await abre(A); await relê(B); await grava(B, '2020-11', comp('zzB7b', '06', 'Pessoa B'), 'substituição'); await responde(A, '2020-11', 'minha'); const m = await marca('2020-11'), q = await pergunta(A), av = await avisos(A);
      caso(m === 'zzB7b' && /nov\/2020/.test(q), '7 a base mudou de novo depois da pergunta: pergunta outra vez', { m, q, av }); await responde(A, '2020-11', 'base'); }
    { await relê(A); await grava(A, '2020-12', comp('zzA8', '07', 'Pessoa A')); await relê(B); await avisos(B);
      await B.f.evaluate(() => { const b = Store.S.backend, w = b.writeSiblingSeLido, l = b.readSiblingStrict; b.writeSiblingSeLido = async (...a) => { const r = await w.apply(b, a); b.writeSiblingSeLido = w; b.readSiblingStrict = async () => { b.readSiblingStrict = l; throw new DOMException('releitura falhou (teste)', 'NotReadableError'); }; return r; }; });
      const r1 = await grava(B, '2020-12', comp('zzB8', '08', 'Pessoa B'), 'substituição'), r2 = await grava(B, '2020-12', comp('zzB8b', '09', 'Pessoa B'), 'substituição'), av = await avisos(B); await abre(A); const fa = await faixa(A);
      caso(/não foi confirmada/.test(r1) && r2 === 'ok' && await marca('2020-12') === 'zzB8b' && !/outra pessoa/.test(av) && !fa, '8 a própria versão não é de outra estação, e A não recebe faixa', { r1, r2, av, fa }); }
    { await prep(A2); await relê(A2); await relê(A); await A2.f.evaluate(() => { window.__vacTravaMs = 1500; });
      await A.f.evaluate(N => { const P = FileSystemFileHandle.prototype, cw = window.__cw = window.__cw || P.createWritable; window.__presa = 0; P.createWritable = async function (...a) { if (this.name === N) { window.__presa = 1; await new Promise(r => { window.__solta = r; }); } return cw.apply(this, a); }; }, N);
      const pa = grava(A, '2021-01', comp('zzA9', '10', 'Pessoa A')); await A.f.waitForFunction(() => window.__presa === 1);
      const leu = await A2.f.evaluate(() => Promise.race([Ord.carregar(true).then(() => 'leu'), new Promise(r => setTimeout(() => r('presa'), 4000))])), r = leu === 'leu' ? await Promise.race([grava(A2, '2021-02', comp('zzC9', '11', 'Pessoa A')), new Promise(r => setTimeout(() => r('presa'), 9000))]) : '';
      await A.f.evaluate(() => { FileSystemFileHandle.prototype.createWritable = __cw; __solta(); }); const ra = await pa; const p2 = await pend(A2);
      caso(leu === 'leu' && /outra aba/.test(r) && /continua pendente/.test(r) && ra === 'ok' && p2.includes('2021-02') && await marca('2021-01') === 'zzA9', '9 escrita presa na rede: a outra aba lê, e a gravação dela tem prazo e fica pendente', { leu, r, ra, p2 }); }
    for (const X of [A, B, A2]) assert.deepEqual(X.erros, [], 'erros de página em ' + X.nome);
  }, ['A', 'B', 'A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('ORD-PEND-VELHA: ok');
})().catch(e => { console.error(e); process.exit(1); });

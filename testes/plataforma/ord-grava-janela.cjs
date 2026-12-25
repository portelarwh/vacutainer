// ORD-GRAVA-JANELA (25/12/2026): Ord.gravar lia, montava e escrevia ordens-base.json sem conferir. A competência que outra estação confirmava entre a
// leitura e a escrita saía do arquivo e as duas estações recebiam "gravada", sem aviso ao reabrir.
//   1 meses diferentes: A confirma entre a leitura e a escrita de B: os dois meses ficam, com a auditoria das duas.
//   2 mesma competência na mesma janela (ORD-MESMA-COMP): fica a de B, a de A vai para 00. Backups/Ordens, B é avisada e A também, ao reabrir.
//   3 B fecha a escrita dela logo depois da conferência de A (estação com versão antiga ou fração de segundo do close()): A é avisada sozinha; e com F5.
//   4 B cobre A entre a escrita e a releitura de A: A reaplica e as duas ficam.
//   5 substituição feita por quem já via a versão de A (COOIS ou MB51 novo): nenhum aviso.
//   6 "Entendi" some com o aviso e ele não volta. 7 estações que gravam sempre: nunca "ok" sem estar no arquivo; a alteração fica pendente.
// Duas estações na mesma pasta (OPFS). Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 700)}`); if (!ok) falhas.push(nome); };
const N = 'ordens-base.json';
(async () => {
  await duas('oee', 'Módulo Produção', async (A, B) => {
    for (const X of [A, B]) await X.f.waitForFunction(() => Store.S.mode === 'pasta');
    const comp = (marca, h) => ({ planta: 'PF01', marca, mb51: { arquivo: marca + '.xlsx', em: `2026-11-15T12:${h}:00.000Z`, por: 'x' }, linhas: [{ ordem: '1000', qtd: 1 }] });
    const ler = () => B.p.evaluate(n => __ler(n), N), marcas = async () => { const b = await ler(); return Object.fromEntries(Object.entries(b.competencias).filter(([, c]) => c && c.marca).map(([k, c]) => [k, c.marca])); };
    const relê = X => X.f.evaluate(() => Ord.carregar(true));
    const prep = X => X.f.evaluate(() => { window.__av = []; if (!window.__t0) { window.__t0 = toast; toast = (...a) => { __av.push(String(a[0])); return __t0(...a); }; } });
    const grava = (X, c, cc, motivo = 'importação') => X.f.evaluate(async ([c, cc, motivo]) => { Ord.B.competencias[c] = cc; Ord.comp = c; Ord.aud('MB51 importado ' + cc.marca, cc.marca) /* relógio fixo: a ação distingue as linhas */; try { await Ord.gravar(c, motivo); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }, [c, cc, motivo]);
    /* segura a n-ésima escrita de ordens-base.json de X (antes de abrir o arquivo) */
    const segura = X => X.f.evaluate(N => { const P = FileSystemFileHandle.prototype, cw = window.__cw = window.__cw || P.createWritable; window.__presa = 0; P.createWritable = async function (...a) { if (this.name === N && !window.__presa) { window.__presa = 1; await new Promise(r => { window.__solta = r; }); } return cw.apply(this, a); }; }, N);
    const solta = X => X.f.evaluate(() => { FileSystemFileHandle.prototype.createWritable = __cw; __solta(); });
    const presa = X => X.f.waitForFunction(() => window.__presa === 1, null, { timeout: 20000 });
    /* escrita sem conferência, como a de uma estação com a versão antiga */
    const crua = obj => B.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, [N, JSON.stringify(obj)]);
    const abre = async X => { await X.p.reload(); await X.p.evaluate(() => { location.hash = '#/oee'; }); X.f = await quadro(X.p, 'Módulo Produção'); await X.f.waitForFunction(() => window.vacPagina?.pronto() && Store.S.mode === 'pasta', null, { timeout: 60000 }); await prep(X); await X.f.evaluate(async () => { App.route = 'ordens'; await Ord.carregar(true); render(); });
      await X.p.evaluate(async () => { window.fixtureDir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); }); };
    const faixa = async (X, espera = 6000) => { await X.f.waitForFunction(() => document.getElementById('oPerd'), null, { timeout: espera }).catch(() => {}); return X.f.evaluate(() => { const e = document.getElementById('oPerd'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }); };
    const copias = m => A.p.evaluate(async m => { const r = await showDirectoryPicker(); const d = await (await r.getDirectoryHandle('00. Backups')).getDirectoryHandle('Ordens'); let n = 0; for await (const [, h] of d.entries()) if (h.kind === 'file' && (await (await h.getFile()).text()).includes(m)) n++; return n; }, m);
    for (const X of [A, B]) { await prep(X); await relê(X); }
    await grava(A, '2020-01', comp('zzIni', '00')); await relê(B); await relê(A); await grava(B, '2020-02', comp('zzIniB', '00')); await relê(A);   /* cópia do dia feita nas duas */

    { await segura(B); const pb = grava(B, '2020-04', comp('zzB1', '01')); await presa(B); const ra = await grava(A, '2020-03', comp('zzA1', '02')); await solta(B); const rb = await pb, m = await marcas(), b = await ler();
      caso(ra === 'ok' && rb === 'ok' && m['2020-03'] === 'zzA1' && m['2020-04'] === 'zzB1' && ['zzA1', 'zzB1'].every(x => b.auditoria.some(a => a.det === x)), '1 meses diferentes: os dois meses e as duas auditorias ficam', { ra, rb, m }); }
    { await relê(A); await relê(B); await segura(B); const pb = grava(B, '2020-05', comp('zzB2', '03')); await presa(B); const ra = await grava(A, '2020-05', comp('zzA2', '04')); await solta(B); const rb = await pb, m = await marcas(), avB = await B.f.evaluate(() => __av.join(' | ')), n = await copias('zzA2'); await abre(A); const fx = await faixa(A);
      caso(ra === 'ok' && rb === 'ok' && m['2020-05'] === 'zzB2' && n >= 1 && /alterado por outra pessoa/.test(avB) && /mai\/2020/.test(fx) && /00\. Backups\/Ordens/.test(fx), '2 mesma competência: a de A fica na cópia, B é avisada e A é avisada ao reabrir', { ra, rb, m, n, avB, fx }); }
    { await A.f.evaluate(() => { document.getElementById('oPerdOk') && document.getElementById('oPerdOk').click(); }); await A.p.waitForTimeout(500); const f0 = await faixa(A); await abre(A); const f1 = await faixa(A);
      caso(!f0 && !f1, '6 Entendi some com o aviso e ele não volta', { f0, f1 }); }
    { const velha = await ler(); const ra = await grava(A, '2020-06', comp('zzA3', '05')); velha.rev += 3; velha.revId = 'rVelha'; velha.competencias['2020-07'] = comp('zzB3', '06'); await crua(velha);
      const av = await A.f.waitForFunction(() => __av.find(x => /trocada por outra estação/.test(x)), null, { timeout: 20000 }).then(() => true, () => false); await A.f.evaluate(() => render()); const f0 = await faixa(A); await abre(A); const f1 = await faixa(A);
      caso(ra === 'ok' && av && [f0, f1].every(x => /jun\/2020/.test(x) && /não está mais/.test(x)), '3 coberta por escrita que não confere: A é avisada sozinha e também depois do F5', { ra, av, f0, f1 }); await A.f.evaluate(() => Ord.perdEntendi && Ord.perdEntendi()); }
    { await relê(A); const velha = await ler(); velha.rev += 1; velha.revId = 'rVelha2'; velha.competencias['2020-08'] = comp('zzB4', '07');
      await A.f.evaluate(() => { const b = Store.S.backend; window.__n4 = 0; for (const k of ['writeSiblingSeLido', 'writeSibling']) { const w = b[k]; if (!w) continue; b[k] = async (...a) => { const r = await w.apply(b, a); if (!window.__n4++) await new Promise(ok => { window.__solta4 = ok; }); return r; }; } });
      const pa = grava(A, '2020-09', comp('zzA4', '08')); await A.f.waitForFunction(() => !!window.__solta4); await crua(velha); await A.f.evaluate(() => __solta4()); const ra = await pa, m = await marcas();
      caso(ra === 'ok' && m['2020-08'] === 'zzB4' && m['2020-09'] === 'zzA4', '4 coberta entre a escrita e a conferência: A reaplica e as duas ficam', { ra, m }); }
    { await relê(B); const rb = await grava(B, '2020-09', { ...comp('zzB5', '09') }, 'substituição'); await abre(A); const fx = await faixa(A), m = await marcas();
      caso(rb === 'ok' && m['2020-09'] === 'zzB5' && !fx, '5 substituição por quem já via a versão de A não gera aviso', { rb, m, fx }); }
    { await A.f.evaluate(N => { const P = FileSystemFileHandle.prototype, cw = P.createWritable; let n = 0; P.createWritable = async function (...a) { if (this.name === N) { const t = JSON.parse(await (await this.getFile()).text()); t.rev++; t.revId = 'rOutra' + ++n; const w = await cw.call(this); await w.write(JSON.stringify(t)); await w.close(); } return cw.apply(this, a); }; }, N);
      const ra = await grava(A, '2020-10', comp('zzA7', '10')), m = await marcas(), st = await A.f.evaluate(() => ({ p: Ord.pend && Ord.pend.comps, err: Ord.err }));
      caso(ra === 'ok' ? m['2020-10'] === 'zzA7' : !!st.p && st.p.includes('2020-10') && /continua pendente/.test(ra), '7 outra estação gravando sempre: nunca "ok" sem estar no arquivo; fica pendente', { ra, m, st }); }
    for (const X of [A, B]) assert.deepEqual(X.erros, [], 'erros de página em ' + X.nome);
  });
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('ORD-GRAVA-JANELA: ok');
})().catch(e => { console.error(e); process.exit(1); });

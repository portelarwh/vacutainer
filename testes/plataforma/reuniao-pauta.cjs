// REUNIAO-PAUTA (4.0.37) · a Reunião diária sugere até 5 itens do dia: acidente ou QN, maior parada, turno abaixo da meta, ação vencida, NOK sem ação.
//  Nada entra sozinho; "+ Pauta" grava uma vez, também com duas estações; por turno vale só o turno; página ausente, antiga ou que falha é "sem dado", nunca "nenhum".
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [], DIA = '2026-11-14';
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + String(e.message).replace(/\s+/g, ' ').slice(0, 700)); } };
const sq = (turno, acidente, qn, x = {}) => ({ dia: DIA, linha: 'line_vac', turno, shiftId: 'sh', status: 'fechado', acidente: acidente == null ? null : { resposta: acidente ? 'sim' : 'nao', quantidade: acidente, numeros: [], resumo: acidente ? 'Nome da pessoa ferida' : '' }, qn: qn == null ? null : { resposta: qn ? 'sim' : 'nao', quantidade: qn, numeros: [], resumo: '' }, informadoPor: 'X', informadoEm: '', ...x });
// o total do dia que o SQDCP mostra (a Produção já publica; o mesmo número de QN em dois turnos conta uma vez)
const tot = (a, q) => ({ linha: 'line_vac', dia: DIA, esperados: 3, acidente: { respondidos: 3, quantidade: a }, qn: { respondidos: 3, quantidade: q, reportados: q } });
const tn = (turno, oee, x = {}) => ({ dia: DIA, turno, oee, oeeMeta: 0.775, boa: 1, scrap: 0, cap: 1, metaOp: 1, semProducao: null, status: 'fechado', ...x });
const ev = (id, turno, equipamento, codigo, minutos) => ({ id, dia: DIA, turno, inicio: '08:00', fim: null, minutos, ocorrencias: 1, equipamento, codigo, codigoApontado: codigo, classe: 'quebra', ordem: '', lote: '' });
const ac = (id, prazo, status = 'a fazer') => ({ id, titulo: 'Ação ' + id, status, prioridade: 'media', responsavel: 'Pessoa Fictícia A', responsavelId: '9099', apoios: [], apoiosIds: [], prazo, origem: { tipo: 'manual' }, vinculos: [] });
const CHEIO = {
  'oee-vacutainer-base.json': `const e=b.exports;e.sqdcp={versao:1,turnos:${JSON.stringify([sq('T1', 1, 0), sq('T2', 0, 2), sq('T3', 0, 0)])},porDia:${JSON.stringify([tot(1, 2)])}};e.porDiaTurno=e.porDiaTurno.filter(x=>x.dia!=='${DIA}').concat(${JSON.stringify([tn('T1', 0.62), tn('T2', 0.8), tn('T3', 0.7)])});e.porDia=e.porDia.filter(x=>x.dia!=='${DIA}');return b`,
  'paradas-base.json': `b.exports.eventos=${JSON.stringify([ev('a', 'T1', 'EQ03', 'FME', 45), ev('b', 'T2', 'EQ05', 'FEL', 60), ev('c', 'T1', 'EQ03', 'FME', 20)])};b.exports.eventosCobertura={de:'2026-08-17',ate:'2026-11-15',cortado:false};b.exports.geradoEm='2026-11-15T12:00:00.000Z';return b`,
  'iniciativas-base.json': `b.exports.acoes=${JSON.stringify([ac('AC-1', '2026-11-10'), ac('AC-2', '2026-11-01'), ac('AC-3', '2026-10-01', 'suspensa'), ac('AC-4', '2026-10-01', 'concluída'), ac('AC-5', '2026-11-20')])};return b`,
  'linha360-base.json': `b.exports=b.exports||{exportsVersion:1};b.exports.cil={...(b.exports.cil||{}),desafios:{aprovados:3,reprovados:2,semOS:[{exec:'x1',dia:'2026-11-12',item:'QUA-01',o:'Desafio da câmera',os:''},{exec:'x2',dia:'2026-11-15',item:'QUA-02',o:'Desafio do dia seguinte',os:''}]}};return b` };
const grava = (x, arq, fn) => x.p.evaluate(async ([arq, fn]) => { const dir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); if (fn === null) return dir.removeEntry(arq);
  const h = await dir.getFileHandle(arq, { create: true }), t = await (await h.getFile()).text(); let b = null; try { b = JSON.parse(t); } catch (e) { b = null; } const r = new Function('b', fn)(b || window.__bom?.[arq]); window.__bom = { ...(window.__bom || {}), [arq]: typeof r === 'string' ? window.__bom?.[arq] || b : r }; const w = await h.createWritable(); await w.write(typeof r === 'string' ? r : JSON.stringify(r)); await w.close(); }, [arq, fn]);
const rele = f => f.evaluate(async () => { await readModules(true); App.render(); });
const tela = f => f.evaluate(() => ({ s: [...document.querySelectorAll('.reu-s')].map(e => e.querySelector('span').innerText.replace(/\s+/g, ' ')), falta: (document.querySelector('.reu-sug details')?.textContent || ''), pauta: [...document.querySelectorAll('.reu-it .t')].map(e => e.innerText) }));
const pauta = async (x, rec = 'dia') => ((await x.p.evaluate(() => __ler('portal-base.json'))).reunioes || {})[DIA + '|' + rec]?.itens || [];
duas('portal', 'Módulo Administração', async (A, B) => {
  for (const x of [A, B]) x.p.setDefaultTimeout(15000);
  const a = A.f, b = B.f; for (const [q, fn] of Object.entries(CHEIO)) await grava(A, q, fn);
  for (const f of [a, b]) { await f.waitForFunction(() => Store.mode === 'pasta' && !Store.pending); await f.evaluate(d => { location.hash = '#reuniao=' + d; }, DIA); await f.waitForSelector('#rNovo'); await rele(f); }
  await caso('5 sugestões do dia, uma de cada tipo, na ordem pedida; nada entra sozinho', async () => {
    const t = await tela(a); assert.deepEqual(t.s, ['Acidente ou QN: 1 acidente(s) e 2 QN no dia', 'Maior parada: EQ03 · FME · 65 min em 2×', 'Turno abaixo da meta: T1 com OEE 62,0% (meta 77,5%); T3 com OEE 70,0% (meta 77,5%)', 'Ação vencida: 2 vencida(s) até hoje. A mais antiga: Ação AC-2 (Pessoa Fictícia A, 01/11/2026)', 'NOK sem ação: 1 desafio(s) de qualidade NOK sem anomalia nem OS. O mais recente: QUA-01 Desafio da câmera (12/11/2026)']);
    assert.equal(t.falta, ''); assert.deepEqual(t.pauta, []); assert.deepEqual(await pauta(A), []); assert.doesNotMatch(JSON.stringify(t), /pessoa ferida/, 'o resumo do acidente não aparece');
  });
  await caso('recorte de um turno: só o que é dele', async () => {
    await a.click('[data-rr="T2"]'); const t = await tela(a); assert.match(t.s[0], /^Acidente ou QN: 2 QN no turno T2$/); assert.match(t.s[1], /EQ05 · FEL · 60 min/); assert.ok(!t.s.some(x => /Turno abaixo/.test(x)), 'T2 está acima da meta'); await a.click('[data-rr="dia"]');
  });
  await caso('+ Pauta grava o item, e ele sai das sugestões', async () => {
    await a.click('[data-sug^="s:parada:"]'); await a.waitForFunction(() => document.querySelectorAll('.reu-it').length === 1 && !Store.pending); const t = await tela(a); assert.equal(t.s.length, 4); assert.match(t.pauta[0], /^Maior parada: EQ03 · FME · 65 min em 2×$/);
    const [x] = await pauta(A); assert.deepEqual(Object.keys(x).sort(), ['decisao', 'em', 'id', 'por', 'txt'], 'os mesmos campos do item digitado'); assert.equal(x.por, 'Pessoa Fictícia A');
  });
  await caso('duas estações: a outra, com a tela antiga, toca na mesma sugestão e o item não se repete; a decisão já gravada fica', async () => {
    await a.fill('.reu-dec', 'Trocar a mola'); await a.click('[data-dec]'); await a.waitForFunction(() => !Store.pending); assert.equal(await b.locator('[data-sug^="s:parada:"]').count(), 1, 'a estação B ainda não releu');
    await b.click('[data-sug^="s:parada:"]'); await b.waitForFunction(() => document.querySelectorAll('.reu-it').length === 1 && !Store.pending); const P = await pauta(A); assert.equal(P.length, 1); assert.equal(P[0].decisao, 'Trocar a mola'); assert.equal(P[0].por, 'Pessoa Fictícia A');
    await b.click('[data-sug="s:acao"]'); await b.waitForFunction(() => document.querySelectorAll('.reu-it').length === 2 && !Store.pending); assert.deepEqual((await pauta(A)).map(x => x.por), ['Pessoa Fictícia A', 'Pessoa Fictícia B']);
  });
  await caso('o item sugerido aceita ação, com a referência certa para Iniciativas', async () => {
    const i = '.reu-it[data-it^="s:parada:"] '; await a.evaluate(() => App.onSync(true)); await a.locator(i + '.reu-aq').fill('Medir a folga'); await a.click(i + '[data-nac]'); await a.waitForSelector(i + '.reu-ac'); const r = await a.evaluate(() => reuAcoesExport(Store.B).map(x => x.ref)); assert.equal(r.length, 1); assert.match(r[0], /^reuniao\|2026-11-14\|dia\|s:parada:EQ03:FME\|r/); assert.equal(r[0].split('|').length, 5);
  });
  const poePauta = itens => grava(A, 'portal-base.json', `b.reunioes=b.reunioes||{};b.reunioes['${DIA}|dia']={itens:${JSON.stringify(itens)},foto:null};b.rev++;return b`), item = id => ({ id, txt: 'Item ' + id, decisao: '', por: 'Pessoa Fictícia A', em: '2026-11-15T12:00:00.000Z' });
  await caso('a mesma QN em dois turnos conta uma vez, como no SQDCP (a conta é a da Produção)', async () => {
    const qn = (t, n) => sq(t, 0, 1, { qn: { resposta: 'sim', quantidade: 1, numeros: [n], resumo: '' } });
    const oficial = await A.p.evaluate(async T => { location.hash = '#/oee'; for (let i = 0; i < 300; i++) { const w = [...document.querySelectorAll('iframe')].map(x => x.contentWindow).find(w => { try { return w.eval('typeof SQDCPModelo') !== 'undefined'; } catch (e) { return false; } }); if (w) return w.eval('SQDCPModelo').resumo(T).qn.quantidade; await new Promise(r => setTimeout(r, 100)); } return null; }, [qn('T1', '00001234'), qn('T2', '00001234'), sq('T3', 0, 0)]);
    await A.p.evaluate(() => { location.hash = '#/portal'; }); assert.equal(oficial, 1);
    await grava(A, 'oee-vacutainer-base.json', `b.exports.sqdcp.turnos=${JSON.stringify([qn('T1', '00001234'), qn('T2', '00001234'), sq('T3', 0, 0)])};b.exports.sqdcp.porDia=${JSON.stringify([tot(0, 1)])};return b`); await a.evaluate(d => { Reu.dia = d; Reu.rec = 'dia'; App.show('reuniao', { keepHash: true }); }, DIA); await rele(a); assert.equal((await tela(a)).s[0], 'Acidente ou QN: 1 QN no dia');
    await grava(A, 'oee-vacutainer-base.json', 'b.exports.sqdcp.porDia=[];return b'); await rele(a); assert.match((await tela(a)).falta, /Acidente ou QN: sem dado \(a Produção não publicou o total do dia\)/); await grava(A, 'oee-vacutainer-base.json', CHEIO['oee-vacutainer-base.json']); await rele(a);
  });
  await caso('pessoa renomeada no cadastro: a ação vencida mostra o nome de agora', async () => {
    await poePauta([]); await a.evaluate(() => Store.sync(true)); await grava(A, 'vacutainer-cadastros.json', "b.usuarios.find(u=>u.codigo==='9099').nome='Nome Novo Fictício';b.rev++;return b"); await a.evaluate(async () => { await Cad.ler(); App.render(); });
    const s = (await tela(a)).s.find(x => /vencida/.test(x)); assert.match(s, /AC-2 \(Nome Novo Fictício, 01\/11\/2026\)/); await grava(A, 'vacutainer-cadastros.json', "b.usuarios.find(u=>u.codigo==='9099').nome='Pessoa Fictícia A';b.rev++;return b"); await a.evaluate(async () => { await Cad.ler(); App.render(); });
  });
  await caso('pauta que mudou por baixo: turno, acidente e QN que a outra já pôs não se repetem; só entra o que falta', async () => {
    await poePauta([]); for (const f of [a, b]) { await f.evaluate(() => Store.sync(true)); await rele(f); }
    await poePauta([item('s:turno:T1'), item('s:seg:a1')]);   // a outra estação pôs; a tela daqui ainda é a antiga
    await b.click('[data-sug^="s:turno:"]'); await b.waitForFunction(() => document.querySelectorAll('.reu-it').length === 3 && !Store.pending); let P = await pauta(A); assert.deepEqual(P.map(x => x.id), ['s:turno:T1', 's:seg:a1', 's:turno:T3']); assert.match(P[2].txt, /^Turno abaixo da meta: T3 com OEE 70,0%/); assert.doesNotMatch(P[2].txt, /T1/);
    await b.click('[data-sug^="s:seg:"]'); await b.waitForFunction(() => document.querySelectorAll('.reu-it').length === 4 && !Store.pending); P = await pauta(A); assert.equal(P[3].id, 's:seg:q2'); assert.equal(P[3].txt, 'Acidente ou QN: 2 QN no dia');
  });
  await caso('tudo já estava na pauta: nada é gravado e a tela diz', async () => {
    await poePauta([]); await b.evaluate(() => Store.sync(true)); await rele(b); await poePauta([item('s:turno:T1+T3')]); const r0 = (await A.p.evaluate(() => __ler('portal-base.json'))).rev; await b.evaluate(() => { window.__av = []; const t = toast; toast = (...x) => { __av.push(String(x[0])); return t(...x); }; });
    await b.click('[data-sug^="s:turno:"]'); await b.waitForFunction(() => __av.some(x => /já está na pauta/i.test(x)) && document.querySelectorAll('.reu-it').length === 1); assert.equal((await A.p.evaluate(() => __ler('portal-base.json'))).rev, r0); assert.equal(await b.locator('[data-sug^="s:turno:"]').count(), 0);
  });
  for (const [n, fn] of [['leitura das versões ao conectar', "App.onConnect()"], ['leitura da pasta', "App.onSync(true)"], ['gravação que terminou', "App.refaz()"]])
    await caso('o redesenho da ' + n + ' espera soltar o botão: o clique em Dia vale', async () => {
      await a.evaluate(() => { Reu.rec = 'T2'; App.render(); window.__n = 0; const r = App.render; App.render = function () { __n++; return r.apply(App, arguments); }; window.__volta = () => { App.render = r; }; }); await a.locator('[data-rr="dia"]').hover(); await A.p.mouse.down(); await a.evaluate(async f => { await new Function('return ' + f)(); await Vers.scan(); await new Promise(r => setTimeout(r, 50)); }, fn); const n0 = await a.evaluate(() => __n); await A.p.mouse.up();
      assert.equal(await a.evaluate(() => Reu.rec), 'dia'); await a.waitForFunction(() => __n >= 2); assert.equal(n0, 0); await a.evaluate(() => __volta());
    });
  await caso('dado que falta é "sem dado" com o motivo, nunca "nenhum" nem zero', async () => {
    await poePauta([item('s:acao')]); await a.evaluate(() => Store.sync(true));
    await grava(A, 'oee-vacutainer-base.json', `const e=b.exports;e.sqdcp.turnos=${JSON.stringify([sq('T1', 0, 0), sq('T2', null, 0), sq('T3', null, null)])};e.sqdcp.porDia=${JSON.stringify([tot(0, 0)])};e.porDiaTurno=e.porDiaTurno.filter(x=>x.dia!=='${DIA}').concat(${JSON.stringify([tn('T1', 0.8), tn('T2', null, { semLancamento: true })])});return b`);
    await grava(A, 'paradas-base.json', "b.exports.eventosCobertura={de:'2026-08-17',ate:'2026-11-13',cortado:false};return b"); await grava(A, 'linha360-base.json', 'b.exports.cil=null;return b'); await rele(a); const t = await tela(a);
    assert.deepEqual(t.s, []); assert.match(t.falta, /Acidente ou QN: sem dado \(não informado: acidente T2, T3; QN T3\)/); assert.match(t.falta, /Maior parada: sem dado \(o Paradas tem eventos só até 13\/11\/2026\)/); assert.match(t.falta, /Turno abaixo da meta: sem dado \(sem OEE ou sem meta: T2, T3\)/); assert.match(t.falta, /NOK sem ação: sem dado \(a Linha 360° não publicou a limpeza\)/);
  });
  await caso('export em versão anterior, base ausente e arquivo que não abre', async () => {
    await grava(A, 'oee-vacutainer-base.json', 'b.exports.exportsVersion=0;return b'); await grava(A, 'iniciativas-base.json', null); await rele(a); const t = await tela(a);
    assert.match(t.falta, /Acidente ou QN: sem dado \(Dados de Produção em versão anterior\)/); assert.match(t.falta, /Turno abaixo da meta: sem dado \(Dados de Produção em versão anterior\)/); assert.match(t.falta, /Ação vencida: sem dado \(Não encontrei iniciativas-base\.json/);
    await grava(A, 'linha360-base.json', "return '{\"meio'"); await a.evaluate(() => { delete MOD.data.linha; }); await rele(a); assert.match((await tela(a)).falta, /NOK sem ação: sem dado \(Erro ao ler linha360-base\.json/);
  });
  assert.deepEqual([...A.erros, ...B.erros], []); if (falhas.length) throw new Error(falhas.length + ' falha(s)'); console.log('ok reuniao-pauta');
}).catch(e => { console.error(e); process.exit(1); });

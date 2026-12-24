// Entrega 5b · Task 7, rodada 1 (24/12/2026): código de equipamento com acento em NFC e em NFD. O receptor v8 grava o nome da foto em NFC e não
// mexe em fotos[].eq; o cadastro guarda o código como foi digitado (contrato 2: código é texto, sem normalização nova). A comparação é que vale em NFC:
//  N1 dois equipamentos fictícios com acento, um guardado em NFD (MÁQ1) e outro em NFC (ÉQ2); a proposta usa a outra forma em cada um (eq em NFC para o
//     NFD e em NFD para o NFC, com o nome da foto em NFC): passa no vacCadProp.valida e as fotos entram na caixa da Importações › 07;
//  N2 passo 1: o pai do N1 (escrito em NFC) acha o MÁQ1 guardado em NFD, e o equipamento criado tem pai com os bytes do cadastro;
//  N3 passo 2: pino e fotos vão para o equipamento certo (vínculo e pasta com o código do cadastro, byte a byte);
//  N4 os códigos do cadastro ficam byte a byte iguais;
//  N5 (rodada 2) código guardado em NFD (MÁQ3) e a proposta feita pelo próprio celular (bloco celular/cadastro, com o mapa trazendo o código do cadastro):
//     o rascunho e o mapa guardam o código como veio; a proposta leva eq, pai e pino em NFC e o nome da foto do nomeFoto com o código em NFC (MÁQ3_…);
//     passa no valida, entra na caixa da Importações › 07, o passo 1 cria o filho sob o MÁQ3 e o passo 2 liga o pino e copia a foto para ele.
//     Task 8: congelar com o código em NFD não deixa rascunho novo e mostra o pino e o filho enviados sob o MÁQ3.
// Exclusivamente dados fictícios.
const assert = require('assert/strict'), http = require('http');
const abrirPasta = require('./pasta-ficticia.cjs');
const { sha, prop, foto, jpg, receber, arquivos, baseLinha, cadastro, portal, linha, passo1, cadNaLinha, propostas } = require('./cad-passo2-ajuda.cjs');
const ok = m => console.log('ok ' + m);
const NFD1 = 'MA\u0301Q1', NFC1 = 'M\u00c1Q1', NFC2 = '\u00c9Q2', NFD2 = 'E\u0301Q2', NFD3 = 'MA\u0301Q3', NFC3 = 'M\u00c1Q3';
const MOD = require('../../scripts/html.cjs').current().text('celular/cadastro');
const hex = s => Buffer.from(s, 'utf8').toString('hex');

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  assert.equal(NFD1.normalize('NFC'), NFC1); assert.equal(NFD2.normalize('NFC'), NFC2); assert.notEqual(NFD1, NFC1); assert.notEqual(NFD2, NFC2);

  // N1) os dois equipamentos no cadastro, cada um numa forma
  let f = await portal(p);
  const c0 = await cadastro(p), pai = c0.equipamentos.find(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA');
  const est = await f.evaluate(async ([L, pai]) => {
    const r = Cad.ops(L.map(([codigo, nome]) => ({ acao: 'criação', tipo: 'equipamentos', codigo, origem: 'teste fictício', motivo: 'código com acento (teste)',
      item: { codigo, nome, pai: String(pai.codigo), linha: pai.linha ?? null, posicao: null, tipo: 'equipamento', papel: 'equipamento', categoria: 'linha', fabricante: null, modelo: null, numeroSerie: null, ano: null, dados: {}, foto: null, documentos: [], ativo: true } })));
    if (r === false) return 'recusado: ' + Cad._m; return Cad.confirmar(r, 'teste: códigos com acento');
  }, [[[NFD1, 'Máquina fictícia'], [NFC2, 'Bomba fictícia'], [NFD3, 'Prensa fictícia']], pai]);
  assert.equal(est, 'gravado');
  const c1 = await cadastro(p), cod = c => c1.equipamentos.find(e => e.codigo === c);
  assert.ok(cod(NFD1) && !cod(NFC1), 'MÁQ1 guardado em NFD'); assert.ok(cod(NFC2) && !cod(NFD2), 'ÉQ2 guardado em NFC');

  const J = [await jpg(f, '#1f6fe0'), await jpg(f, '#14804a')], ID = '20261115-9099-7-nf01';
  const F1 = NFC1 + '_Maquina-ficticia_20261115_01.jpg', F2 = NFC2 + '_Bomba-ficticia_20261115_01.jpg';
  const P = prop(ID, '9099', { posicoes: [{ eq: NFC1, para: { x: 41, y: 42 } }], novos: [['N1', 'Filho fictício', NFC1]], fotos: [foto(F1, NFC1, J[0]), foto(F2, NFD2, J[1])] });
  assert.deepEqual(await f.evaluate(P => { try { vacCadProp.valida(P); return ''; } catch (e) { return e.message; } }, P), '', 'eq em NFD com o nome da foto em NFC passa no valida');
  await receber(f, P, { [F1]: J[0], [F2]: J[1] });
  assert.deepEqual(await f.evaluate(id => vacCelCaixa.lista('cd').find(i => i.p.id === id).faltam, ID), [], 'as duas fotos na caixa da Importações › 07');
  ok('N1 MÁQ1 em NFD e ÉQ2 em NFC no cadastro; a proposta com a outra forma passa no valida e as fotos entram na caixa');

  // N2) passo 1
  const an = await f.evaluate(P => CadPasso1.analisar(P, Cad.D).map(r => ({ estado: r.estado, paiCod: r.paiCod })), P);
  assert.equal(an[0].estado, 'ok', 'o pai escrito em NFC existe'); assert.equal(hex(an[0].paiCod), hex(NFD1), 'paiCod = o código do cadastro, em NFD');
  const r1 = await passo1(p, P); assert.equal(r1.estado, 'gravado'); const n1 = r1.prov.N1;
  const c2 = await cadastro(p), novo = c2.equipamentos.find(e => e.codigo === n1);
  assert.equal(hex(novo.pai), hex(NFD1), 'o equipamento criado tem o pai com os bytes do cadastro');
  ok('N2 passo 1: o pai em NFC acha o MÁQ1 em NFD; o equipamento novo fica sob ele, com o código do cadastro byte a byte');

  // N3) passo 2
  f = await linha(p); await cadNaLinha(f, ID, 1); await propostas(p, f, '#cdLinhas');
  const linhaTxt = k => f.locator(`#cdLinhas tr[data-cdl="${k}"]`).innerText();
  for (const k of ['pos:0', 'foto:0', 'foto:1']) assert.match(await linhaTxt(k), /Pode aplicar/, k);
  await f.click('#cdAprovar'); await f.waitForFunction(() => /Gravado/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
  const b = await baseLinha(p), pc = (b.pontos || []).filter(q => q.ativo !== false && (q.equipamentos || []).some(x => String(x).normalize('NFC') === NFC1));
  assert.equal(pc.length, 1, 'um ponto com o MÁQ1'); assert.deepEqual(pc[0].equipamentos.map(hex), [hex(NFD1)], 'o vínculo usa o código do cadastro (NFD)');
  const cp = b.cadPropostas.find(x => x.id === ID); assert.deepEqual(cp.n, { posicoes: 0, pinos: 1, fotos: 2 });
  const A = await arquivos(p), ks = Object.keys(A);
  assert.ok(ks.some(k => k.startsWith(NFD1.replace(/[^\p{L}\p{N}_.\-]+/gu, '-') + ' ') && A[k] === sha(J[0])), 'a foto do MÁQ1 na pasta do código do cadastro: ' + ks.join(' | '));
  assert.ok(ks.some(k => k.startsWith(NFC2 + ' ') && k.endsWith('/' + F2) && A[k] === sha(J[1])), 'a foto do ÉQ2 na pasta do ÉQ2: ' + ks.join(' | '));
  ok('N3 passo 2: o pino e as fotos vão para o equipamento certo, com o código do cadastro');

  // N4) o cadastro não muda os códigos
  const c3 = await cadastro(p);
  assert.ok(c3.equipamentos.some(e => hex(e.codigo) === hex(NFD1)) && c3.equipamentos.some(e => hex(e.codigo) === hex(NFC2)), 'códigos byte a byte iguais');
  assert.ok(!c3.equipamentos.some(e => e.codigo === NFC1 || e.codigo === NFD2), 'nenhuma cópia na outra forma');
  ok('N4 os códigos do cadastro ficam como foram digitados');

  // N5) a proposta feita pelo celular para o MÁQ3 guardado em NFD
  const srv = http.createServer((q, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(MOD); }); await new Promise(ok2 => srv.listen(0, '127.0.0.1', ok2));
  try {
    const ctxC = await p.context().browser().newContext(), cel = await ctxC.newPage(), errC = [];   /* contexto próprio: o relógio fixo do celular não vale para a plataforma */
     cel.on('pageerror', e => errC.push(e.message)); cel.on('dialog', d => d.accept());
    await cel.clock.setFixedTime(new Date('2026-11-16T12:00:00Z'));
    const MAPA = { a: 'linha-mapa', v: 1, id: 'mk-nfc', geradoEm: '2026-11-16T10:00:00.000Z', vb: [1000, 600], arv: [{ c: String(pai.codigo), n: String(pai.nome || 'Pai') }, { c: NFD3, n: 'Prensa fictícia', p: String(pai.codigo) }],
      pontos: [{ id: '9', n: '1', nome: 'Ponto fictício', x: 20, y: 30, eqs: [String(pai.codigo)], niv: 1 }] };
    await cel.addInitScript(m => {
      if (!localStorage.getItem('teste.ini')) { localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); }
      window.VAC_LINHA_PLANTA = async () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"/>';
      window.VAC_LINHA_CAD = { ehAdm: () => true, admId: () => '9099', mapa: () => JSON.parse(localStorage.getItem('linha.mapa') || 'null'),
        cap: async () => ({ cad: true }), listar: async () => ({ ok: true, arquivos: [] }), enviar: async () => ({ ok: false, erro: 'não devia enviar' }), compartilhar: async () => 'ok' };
    }, MAPA);
    await cel.goto('http://127.0.0.1:' + srv.address().port + '/'); await cel.locator('#cadCab').waitFor();
    await cel.evaluate(c => { const RV = window.VAC_CAD_RASC; RV.pino(c, 30, 40); RV.novo('Filho fictício da prensa', c); }, NFD3);
    await cel.evaluate(c => { location.hash = '#eq=' + c; }, NFD3); await cel.locator('#cadFoto').waitFor();
    await cel.locator('#cadFotoGal').setInputFiles({ name: 'IMG.jpg', mimeType: 'image/jpeg', buffer: J[1] });
    await cel.waitForFunction(() => (JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null') || { mudancas: { fotos: [] } }).mudancas.fotos.length === 1);
    const C = await cel.evaluate(async () => { const RV = window.VAC_CAD_RASC, P = RV.proposta(), b = await RV.idb.le(P.id, P.mudancas.fotos[0].nome), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x);
      return { P, r: RV.ler(), mapa: localStorage.getItem('linha.mapa'), b64: btoa(s) }; });
    assert.deepEqual(errC, [], 'sem erro no celular: ' + errC.join(' | '));
    /* o celular não reescreve o código: rascunho e mapa com os bytes do cadastro */
    assert.equal(hex(C.r.mudancas.posicoes[0].eq), hex(NFD3)); assert.equal(hex(C.r.mudancas.novos[0].pai), hex(NFD3)); assert.equal(hex(C.r.mudancas.fotos[0].eq), hex(NFD3));
    assert.equal(JSON.parse(C.mapa).arv[1].c, NFD3, 'o mapa recebido não muda');
    /* a proposta leva o código em NFC e o nome do nomeFoto com o código em NFC */
    const PC = C.P, FC = PC.mudancas.fotos[0];
    assert.deepEqual([PC.mudancas.posicoes[0].eq, PC.mudancas.novos[0].pai, FC.eq].map(hex), [hex(NFC3), hex(NFC3), hex(NFC3)], 'eq, pai e pino em NFC');
    assert.equal(FC.nome, NFC3 + '_Prensa-ficticia_20261116_01.jpg', 'o nome sai do nomeFoto com o código em NFC');
    const bC = Buffer.from(C.b64, 'base64'); assert.equal(sha(bC), FC.sha256);
    /* Task 8: congelar com o código em NFD: a proposta (NFC) bate com o rascunho (NFD), nada sobra num rascunho novo, e o pino e o filho enviados aparecem sob o MÁQ3 */
    const Z = await cel.evaluate(async () => { const RV = window.VAC_CAD_RASC, P = RV.proposta(); await RV.congelar('arquivo', P); return { P, r: RV.ler(), ls: localStorage.getItem('linha.cad.rascunho'), E: RV.enviadas() }; });
    assert.equal(Z.r, null); assert.equal(Z.ls, null, 'sem rascunho novo: a diferença NFD/NFC não conta como mudança');
    assert.equal(Z.E.length, 1); assert.deepEqual(Z.E[0].prop, Z.P, 'congela a proposta em NFC'); assert.deepEqual(Z.E[0].nomes, [FC.nome]);
    await cel.evaluate(() => { location.hash = '#inicio'; }); await cel.evaluate(c => { location.hash = '#eq=' + c; }, NFD3); await cel.locator('#cadCod').waitFor();
    const tx = await cel.locator('body').innerText();
    assert.match(tx, /pino enviado, aguardando aprovação/, 'o pino enviado aparece no código do mapa (NFD)'); assert.match(tx, /Filho fictício da prensa/, 'o filho enviado aparece sob o MÁQ3');
    assert.deepEqual(errC, [], 'sem erro no celular depois do congelar: ' + errC.join(' | '));
    await ctxC.close();
    f = await portal(p);
    assert.equal(await f.evaluate(P => { try { vacCadProp.valida(P); return ''; } catch (e) { return e.message; } }, PC), '', 'a proposta do celular passa no valida');
    await receber(f, PC, { [FC.nome]: bC }); assert.deepEqual(await f.evaluate(id => vacCelCaixa.lista('cd').find(i => i.p.id === id).faltam, PC.id), [], 'a foto entra na caixa');
    const r5 = await passo1(p, PC); assert.equal(r5.estado, 'gravado'); const c5 = await cadastro(p);
    assert.equal(hex(c5.equipamentos.find(e => e.codigo === r5.prov.N1).pai), hex(NFD3), 'o filho fica sob o MÁQ3, com os bytes do cadastro');
    f = await linha(p); await cadNaLinha(f, PC.id, 1);
    const ap = await f.evaluate(async id => { const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A0 = await CadProp.analisar(it.p, Store.data, it), r = await CadProp.aplicar(it.p, it, {});
      return { est: A0.linhas.map(l => l.estado), cod: A0.linhas.map(l => l.cod), pai: A0.linhas.filter(l => l.tipo === 'novo').map(l => l.pai), destino: A0.linhas.filter(l => l.tipo === 'foto').map(l => l.destino), estado: r.estado }; }, PC.id);
    /* juiz P1: a linha do novo (criado no passo 1) vem por último, com o código dele e o pai com os bytes do cadastro */
    assert.deepEqual(ap.est, ['ok', 'ok', 'repetida']); assert.deepEqual(ap.cod.map(hex), [hex(NFD3), hex(NFD3), hex(r5.prov.N1)], 'pino e foto no código do cadastro'); assert.deepEqual(ap.pai.map(hex), [hex(NFD3)]); assert.equal(ap.estado, 'gravado');
    const b5 = await baseLinha(p), pc5 = (b5.pontos || []).filter(q => q.ativo !== false && (q.equipamentos || []).some(x => String(x).normalize('NFC') === NFC3));
    assert.equal(pc5.length, 1); assert.deepEqual(pc5[0].equipamentos.map(hex), [hex(NFD3)]);
    const A5 = await arquivos(p); assert.equal(A5[ap.destino[0].replace('IMAGENS/Linha/', '')], sha(bC), 'a foto na pasta do MÁQ3: ' + ap.destino[0]);
    assert.ok(ap.destino[0].startsWith('IMAGENS/Linha/MA-Q3 '), 'pasta do código do cadastro');
    const c6 = await cadastro(p); assert.ok(c6.equipamentos.some(e => hex(e.codigo) === hex(NFD3)) && !c6.equipamentos.some(e => e.codigo === NFC3), 'MÁQ3 continua em NFD');
    ok('N5 código em NFD e proposta feita pelo celular: eq em NFC e nome MÁQ3_… do nomeFoto; valida, caixa, passo 1 e passo 2 no equipamento certo; o código guardado não muda');
  } finally { srv.close(); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-nfc');
}).catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });

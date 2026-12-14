// Gestão do Linha (plataforma 3.2.78, pedido do responsável, 14/12/2026): Administração › Apps de celular › "Enviar a gestão ao celular".
// O pacote linha-gestao leva os últimos 7 dias (até ontem) com os números publicados (as mesmas funções do relatório: oeePer,
// paradasPeriodo) e o retrato do momento (Waste do mês, OS, ações e plano). Ausência vai como null, nunca como zero. O QR privado
// leva também o token de leitura da Gestão. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined' && MOD.data.oee && MOD.data.oee.ex, null, { timeout: 60000 });

    // 1. 7 dias até ontem; dia publicado traz os números do relatório; dia sem lançamento vai como null
    const R = await f.evaluate(() => {
      const ex = MOD.data.oee.ex, bk = [ex.porDia, ex.porDiaTurno];
      try {
        ex.porDia = [{ dia: '2026-11-18', boa: 800000, metaOp: 900000, scrap: 1000, cap: 1000000, oeeMeta: 0.8 }];
        ex.porDiaTurno = [{ dia: '2026-11-18', turno: 'T1', oee: 0.81, oeeMeta: 0.8, boa: 400000, metaOp: 450000, scrap: 500 }];
        const P = MT_APP.pacoteGestao(), d18 = P.dias.find(d => d.dia === '2026-11-18'), ref = oeePer(ex, '2026-11-18', '2026-11-18');
        return { P, d18, ref: { oee: ref.oee, meta: ref.meta } };
      } finally { ex.porDia = bk[0]; ex.porDiaTurno = bk[1]; }
    });
    const P = R.P;
    assert.equal(P.a, 'linha-gestao'); assert.equal(P.v, 1); assert.equal(P.ate, '2026-11-19');
    assert.deepEqual(P.dias.map(d => d.dia), ['2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19']);
    assert.equal(R.d18.oee, R.ref.oee); assert.equal(R.d18.oeeMeta, R.ref.meta); assert.equal(R.d18.oee, 0.8);
    assert.equal(R.d18.boa, 800000); assert.equal(R.d18.metaOp, 900000); assert.equal(R.d18.scrap, 1000);
    assert.deepEqual(R.d18.turnos, [{ turno: 'T1', oee: 0.81, oeeMeta: 0.8, boa: 400000, metaOp: 450000, scrap: 500 }]);
    const d17 = P.dias.find(d => d.dia === '2026-11-17');
    for (const k of ['oee', 'oeeMeta', 'boa', 'metaOp', 'scrap']) assert.equal(d17[k], null, 'dia sem lançamento: ' + k + ' null');
    assert.deepEqual(d17.turnos, []);
    console.log('ok pacote linha-gestao: 7 dias até ontem; OEE do dia = o do relatório; dia sem lançamento vai como null');

    // 2. paradas do dia e retrato do momento (ações, OS, plano, Waste)
    const Q = await f.evaluate(() => {
      const ex = MOD.data.paradas && MOD.data.paradas.ex, bk = ex && ex.eventos, bc = ex && ex.eventosCobertura;
      try {
        if (ex) { ex.eventos = [{ dia: '2026-11-19', minutos: 30, descricao: 'Setup', equipamento: 'EQ01', classe: 'setup' }, { dia: '2026-11-19', minutos: 50, descricao: 'Falha', equipamento: 'EQ02', classe: 'quebra' }, { dia: '2026-11-19', minutos: 20, descricao: 'Setup', equipamento: 'EQ01' }]; ex.eventosCobertura = {}; }
        const P = MT_APP.pacoteGestao(), ini = MOD.data.inic.ex;
        const abertas = (ini.acoes || []).filter(a => a && !a.concluidaEm && !/conclu|cancel/i.test(String(a.status || '')));
        return { temPar: !!ex, par: P.dias.find(d => d.dia === '2026-11-19').paradas, estado: P.estado, abertas: abertas.length, atrasadas: abertas.filter(a => a.atrasada).length };
      } finally { if (ex) { ex.eventos = bk; ex.eventosCobertura = bc; } }
    });
    assert.ok(Q.temPar, 'cenário com o export do Paradas'); { assert.equal(Q.par.min, 100); assert.equal(Q.par.quebras, 1); assert.deepEqual(Q.par.top, [{ motivo: 'Falha', min: 50 }, { motivo: 'Setup', min: 50 }]); }
    assert.deepEqual(Q.estado.acoes, { abertas: Q.abertas, atrasadas: Q.atrasadas });
    assert.ok(Q.estado.plano === null || (Q.estado.plano.mes && 'ritmo' in Q.estado.plano), 'plano do mês ou null');
    assert.ok(Q.estado.os === null || (Number.isInteger(Q.estado.os.abertas) && Number.isInteger(Q.estado.os.urgentes)), 'OS ou null');
    assert.ok(Q.estado.waste === null || ('per' in Q.estado.waste && 'valor' in Q.estado.waste), 'Waste do mês ou null');
    console.log(`ok paradas do dia (min, quebras, principais motivos) e retrato: ${Q.estado.acoes.abertas} ações abertas, ${Q.estado.acoes.atrasadas} atrasadas`);

    // 3. botão "Enviar a gestão ao celular": QR e arquivo gestao-linha.json
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGestao');
    await f.click('#linhaGestao'); await f.waitForSelector('#cqQr svg'); assert.match(await f.locator('#coreModal h2').innerText(), /Enviar a gestão ao celular/);
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cqArq')]); assert.equal(dl.suggestedFilename(), 'gestao-linha.json');
    assert.equal(JSON.parse(fs.readFileSync(await dl.path(), 'utf8')).a, 'linha-gestao');
    await f.evaluate(() => Modal.close(true));
    console.log('ok botão Enviar a gestão ao celular: QR e gestao-linha.json');

    // 4. token de leitura salvo na Administração e levado pelo QR privado
    await f.fill('#bkAdmU', 'https://script.google.com/macros/s/FICTICIO/exec'); await f.fill('#bkAdmT', 'grava-ficticio'); await f.fill('#bkAdmL', 'le-ficticio'); await f.click('#bkAdmOk');
    const meta = await f.evaluate(() => ({ ler: MT_APP.bkLer(), meta: MT_APP.bkMeta() }));
    assert.equal(meta.ler.leitura, 'le-ficticio'); assert.deepEqual(meta.meta.bk, { url: 'https://script.google.com/macros/s/FICTICIO/exec', token: 'grava-ficticio', leitura: 'le-ficticio' });
    const dec = await f.evaluate(async () => { const fonte = vacCodigo.celular('linha').split('/* LINHA_DRIVE_PRIVADO */')[1], api = new Function(fonte + ';return drivePrivado()')();
      window.alert = () => {}; const x = await api.proteger({ a: 'linha-cadastro', op: {} }, MT_APP.bkMeta().bk); return api.abrir(x.pacote, x.codigo); });
    assert.deepEqual(dec, { url: 'https://script.google.com/macros/s/FICTICIO/exec', token: 'grava-ficticio', leitura: 'le-ficticio' }, 'o QR privado cifra e devolve o token de leitura');
    console.log('ok token de leitura salvo e incluído no QR privado');
    // 5. ADM no app: o cadastro do celular leva os IDs de quem é ADMIN ativo na plataforma (só ID, sem senha)
    const A = await f.evaluate(() => { const D = { ...Cad.D, usuarios: [{ codigo: 7001, nome: 'Adm Ativo', perfil: 'ADMIN', ativo: true }, { codigo: '7002', nome: 'Adm Inativo', perfil: 'admin', ativo: false }, { codigo: '7003', nome: 'Líder', perfil: 'LIDER', ativo: true }] };
      return { cad: MT_APP.pacoteCad(D).meta.adms, linha: JSON.parse(MT_APP.gerarLinha(Cad.D).match(/\/\*MODS\*\/([\s\S]*?)\/\*MODS\*\//)[1]).meta.adms, D: MT_APP.admIds(D) }; });
    assert.deepEqual(A.D, ['7001'], 'só ADMIN ativo, ID como texto'); assert.deepEqual(A.cad, ['7001']); assert.ok(Array.isArray(A.linha), 'Linha gerado também leva a lista');
    console.log('ok cadastro do celular leva os IDs dos ADMIN ativos');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

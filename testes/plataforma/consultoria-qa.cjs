// Consultoria de QA (20/12/2026): regressão dos defeitos confirmados e corrigidos nesta rodada (IDs no RELATORIO_CONSULTORIA.md).
// Dados fictícios (demonstração e pasta OPFS temporária), relógio fixo. Cada caso falhava na versão 3.2.125.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const espera = ms => new Promise(r => setTimeout(r, ms));

async function moduloSolto(browser, porta, pagina, pronto) {
  const p = await (await browser.newContext()).newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:' + porta + '/__modulos__/' + pagina);
  await p.waitForFunction(pronto, null, { timeout: 60000 });
  return { p, erros };
}
async function casca(browser, porta, hash, titulo, agora, tz, pronto) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, timezoneId: tz || 'America/Sao_Paulo' }), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
  await page.clock.setFixedTime(new Date(agora || '2026-11-27T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1');
  await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
  await page.evaluate(h => { location.hash = h; }, hash);
  const f = await (await page.locator('iframe[title="' + titulo + '"]').elementHandle({ timeout: 60000 })).contentFrame();
  await f.waitForFunction(pronto || (() => typeof Store !== 'undefined' && Store.data), null, { timeout: 60000 });
  await espera(1500);
  return { page, f, erros };
}

const CASOS = {
  // MOT-01: no mês corrente, MTBF/disponibilidade publicados não contam dias futuros como tempo programado
  async 'MOT-01 paradas mês corrente até hoje'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/paradas', 'Módulo Paradas');
    const r = await f.evaluate(() => {
      const ex = calcExports(Store.data), eq = ex.porEquipamentoMes.find(x => x.mes === '2026-11' && x.equipamento === 'EQ03');
      const L = eventosTodos().filter(e => e.dia.slice(0, 7) === '2026-11' && e.equipamento === 'EQ03');
      const hoje = statsEquip(L, '2026-11-01', '2026-11-27')[0], mes = statsEquip(L, '2026-11-01', '2026-11-30')[0];
      return { pub: eq && eq.mtbfH, hoje: hoje && hoje.mtbf, mes: mes && mes.mtbf };
    });
    assert.ok(r.pub != null && r.hoje != null, 'EQ03 publicado em nov/26');
    assert.equal(r.pub, r.hoje, 'MTBF publicado usa o período até hoje');
    assert.notEqual(r.hoje, r.mes, 'o cenário distingue até hoje × mês inteiro');
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-03: sem coluna ID, duas paradas iguais em horários diferentes viram dois eventos
  async 'MOT-03 paradas iguais no mesmo turno'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/paradas', 'Módulo Paradas');
    const r = await f.evaluate(() => {
      const c = Cad.codes.find(x => x.grupo === 7 && /^\d{3}$/.test(x.numero)), eq = Cad.eqs.find(e => !e.prov && e.tipo !== 'linha');
      const row = ini => ({ 'Data da parada': '2026-11-20', 'Turno': 'T1', 'Máquina': eq.codigo + ' · ' + eq.nome, 'Código da parada': c.numero + ' ' + c.codigo, 'Início da parada': ini, 'Duração (min)': '10', 'O que aconteceu': 'Travou' });
      const M = montarImport([row('13:00'), row('08:00')], 'xlsx'), M2 = montarImport([row('08:00'), row('13:00')], 'xlsx');
      const D = JSON.parse(JSON.stringify(Store.data)), n0 = D.eventos.length;
      aplicarImportacao(D, { lote: { id: 'I-T' }, itens: M.ev.map(e => ({ evento: e, esperada: null })) });
      const id = x => Object.fromEntries(x.ev.map(e => [e.inicio, e.id]));
      return { gravadas: D.eventos.length - n0, a: id(M), b: id(M2) };
    });
    assert.equal(r.gravadas, 2, 'as duas paradas gravadas');
    assert.deepEqual(r.a, r.b, 'ids estáveis: reimportar o mesmo arquivo não duplica');
    assert.ok(!/-2$/.test(r.a['08:00']) && /-2$/.test(r.a['13:00']), 'a primeira pelo início mantém o id de sempre');
    assert.deepEqual(erros, []); await page.close();
  },
  // PER-01: restaurar um backup não é desfeito pela recuperação R-01 da própria estação
  async 'PER-01 paradas restauração persiste'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'Paradas.html', () => typeof Store !== 'undefined' && Store.fila);
    const r = await p.evaluate(async () => {
      const esp = async () => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); if (!Store.saving && !Store.queue.length) return; } throw new Error('não gravou'); };
      const opfs = await navigator.storage.getDirectory(); try { await opfs.removeEntry('QA-PER01', { recursive: true }); } catch (e) {}
      const raiz = await opfs.getDirectoryHandle('QA-PER01', { create: true }); await Store.usar(raiz); await esp();
      const le = async () => JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('paradas-base.json')).getFile()).text());
      Store.commit({ k: 'cfg', key: 'marcaBoa', v: 'ok', aud: 'boa' }); await new Promise(r => setTimeout(r, 900)); await esp();
      await Store.backupAgora(); const L = await Store.listBackups();
      Store.commit({ k: 'cfg', key: 'marcaRuim', v: 'errado', aud: 'ruim' }); await new Promise(r => setTimeout(r, 900)); await esp();
      await Store.restaurar(L.find(x => /_\d{2}h\d{2}\.json$/.test(x.nome) && !/antes/.test(x.nome)));
      await Store.reload(); await new Promise(r => setTimeout(r, 400)); await esp();
      const f = await le(); return { ruim: f.config.marcaRuim || null, boa: f.config.marcaBoa || null, aud: f.auditoria.map(a => a.acao) };
    });
    assert.equal(r.ruim, null, 'a alteração desfeita não volta'); assert.equal(r.boa, 'ok');
    assert.ok(r.aud.includes('restauração') && r.aud.includes('cfg'), 'trilha de auditoria preservada');
    assert.deepEqual(erros, []); await p.context().close();
  },
  // PER-05: base ausente em 00. Bases não é lida nem gravada numa subpasta qualquer
  async 'PER-05 paradas sem subpasta'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'Paradas.html', () => typeof Store !== 'undefined' && Store.fila);
    const r = await p.evaluate(async () => {
      const esp = async () => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); if (!Store.saving && !Store.queue.length) return; } };
      const opfs = await navigator.storage.getDirectory(); try { await opfs.removeEntry('QA-PER05', { recursive: true }); } catch (e) {}
      const raiz = await opfs.getDirectoryHandle('QA-PER05', { create: true }); await Store.usar(raiz); await esp();
      Store.commit({ k: 'cfg', key: 'marca', v: 'oficial', aud: 'x' }); await new Promise(r => setTimeout(r, 900)); await esp();
      const bases = await raiz.getDirectoryHandle('00. Bases'), txt = await (await (await bases.getFileHandle('paradas-base.json')).getFile()).text();
      const copia = await raiz.getDirectoryHandle('Copia', { create: true }), o = JSON.parse(txt); o.config.marca = 'CÓPIA';
      const w = await (await copia.getFileHandle('paradas-base.json', { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close();
      await bases.removeEntry('paradas-base.json'); await Store.reload();
      Store.commit({ k: 'cfg', key: 'nova', v: 'depois', aud: 'y' }); await new Promise(r => setTimeout(r, 900)); await esp();
      const c = JSON.parse(await (await (await copia.getFileHandle('paradas-base.json')).getFile()).text());
      return { sumiu: Store.sumiu, novaNaCopia: c.config.nova || null, fila: Store.queue.length };
    });
    assert.equal(r.novaNaCopia, null, 'nada gravado na cópia'); assert.equal(r.sumiu, true, 'aviso de base sumida'); assert.equal(r.fila, 1, 'alteração fica na fila');
    assert.deepEqual(erros, []); await p.context().close();
  },
  // MOT-02: fora do Paradas, minutos de parada = perdas (sem utilização, velocidade e qualidade em peças)
  async 'MOT-02 portal soma só perdas'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/portal', 'Módulo Administração', null, null, () => typeof pendDoModulo === 'function' && typeof paradasPeriodo === 'function');
    const r = await f.evaluate(() => {
      const d = '2026-11-20', ev = [{ dia: d, turno: 'T1', classe: 'quebra', minutos: 10, ocorrencias: 1, equipamento: 'EQ03' }, { dia: d, turno: 'T1', classe: 'utilizacao', minutos: 480, equipamento: 'LINHA' }, { dia: d, turno: 'T1', classe: 'qualidade', minutos: 1500, equipamento: 'EQ03' }, { dia: d, turno: 'T1', classe: 'velocidade', minutos: 30, equipamento: 'EQ03' }];
      const p = paradasPeriodo({ eventos: ev, eventosCobertura: { de: '2026-11-01', ate: '2026-11-30' } }, d, d);
      return { min: p.eventos.reduce((s, e) => s + e.minutos, 0), quebras: p.quebras };
    });
    assert.equal(r.min, 10, 'só a quebra entra nos minutos'); assert.equal(r.quebras, 1);
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-05: pendência do módulo leva o ID do responsável até a fila "Minhas"
  async 'MOT-05 fila minhas por ID'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/portal', 'Módulo Administração', null, null, () => typeof pendDoModulo === 'function' && typeof paradasPeriodo === 'function');
    const r = await f.evaluate(() => pendDoModulo({ pendencias: [{ sev: 1, txt: 'OS atrasada', tipo: 'osAtrasada', responsavel: 'Ana', responsavelId: '1001', apoios: ['Bruno'], apoiosIds: ['1002'] }] }, 'equip')[0]);
    assert.equal(r.responsavelId, '1001'); assert.deepEqual(r.apoiosIds, ['1002']);
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-04 e MOT-10: filtro de responsável pelo ID; "concluídas no mês" pelo dia local
  async 'MOT-04 MOT-10 iniciativas'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/inic', 'Módulo Iniciativas / Ações', '2026-12-01T00:30:00Z');
    const r = await f.evaluate(() => {
      const A = Store.data.acoes, p = A.find(a => a.responsavelId), salva = { ...App.f }, out = {};
      App.f = { ...salva, fechadas: true, resp: p.responsavel }; out.filtro = filtradas().length;
      out.esperado = A.filter(visivel).filter(a => a.responsavelId === p.responsavelId || (a.apoiosIds || []).includes(p.responsavelId)).length;
      A.push({ ...p, id: 'AC-QA-SEMID', responsavel: 'Fulano Digitado', responsavelId: '', apoios: [], apoiosIds: [] });
      App.f = { ...salva, fechadas: true, resp: '(sem)' }; out.semId = filtradas().some(a => a.id === 'AC-QA-SEMID'); A.pop(); App.f = salva;
      const D = JSON.parse(JSON.stringify(Store.data)), x = D.acoes.find(a => aberta(a));
      const antes = +calcExports(JSON.parse(JSON.stringify(Store.data))).kpis[2][1];
      x.status = 'concluída'; x.concluidaEm = new Date().toISOString(); out.dia = hoje(); out.mais = +calcExports(D).kpis[2][1] - antes;
      return out;
    });
    assert.ok(r.esperado > 0); assert.equal(r.filtro, r.esperado, 'filtro por responsável acha as ações dele');
    assert.equal(r.semId, true, '"(sem)" mostra ação com nome e sem ID');
    assert.equal(r.dia, '2026-11-30'); assert.equal(r.mais, 1, 'conclusão às 21:30 de 30/11 conta em novembro');
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-08: importar ações liga o responsável pelo ID ou pelo nome único
  async 'MOT-08 importar ações com pessoa'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/inic', 'Módulo Iniciativas / Ações');
    const ids = await f.evaluate(async () => {
      ImpAcoes.abrir(ABAS[0][0]); await new Promise(r => setTimeout(r, 300));
      document.querySelector('#iaTxt').value = 'Título\tResponsável\tPrazo\nQA nome único\tAna Líder (TESTE)\t30/11/2026\nQA por código\t1001\t30/11/2026\nQA desconhecido\tFulano Sem Cadastro\t30/11/2026';
      document.querySelector('#iaPrev').click(); await new Promise(r => setTimeout(r, 200));
      const ok = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Importar'); ok.click(); await new Promise(r => setTimeout(r, 500));
      return Store.data.acoes.filter(a => /^QA /.test(a.titulo)).map(a => [a.titulo, a.responsavel, a.responsavelId]);
    });
    const m = Object.fromEntries(ids.map(([t, n, i]) => [t, [n, i]]));
    assert.deepEqual(m['QA nome único'], ['Ana Líder (TESTE)', '1001']); assert.deepEqual(m['QA por código'], ['Ana Líder (TESTE)', '1001']);
    assert.deepEqual(m['QA desconhecido'], ['Fulano Sem Cadastro', ''], 'não cadastrado fica sem ID');
    assert.deepEqual(erros, []); await page.close();
  },
};

(async () => {
  const srv = require(ROOT + '/scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), porta = srv.address().port;
  const so = process.argv.slice(2), falhas = [];
  try {
    for (const [nome, fn] of Object.entries(CASOS)) {
      if (so.length && !so.some(s => nome.startsWith(s))) continue;
      try { await fn(browser, porta); console.log('ok  ', nome); } catch (e) { falhas.push(nome); console.log('FALHA', nome, '·', e.message); }
    }
  } finally { await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' caso(s) falharam'); process.exit(1); }
  console.log('consultoria-qa: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });

// Consultoria de QA, rodada 3 (21/12/2026), frente dos motores: regressão das correções (IDs no RELATORIO_CONSULTORIA.md).
// Dados fictícios (demonstração e pastas OPFS temporárias), sem internet, relógio fixo. Cada caso falhava na versão anterior (442450c).
// Uso: node testes/plataforma/consultoria-qa-r3-mot.cjs [prefixo-do-caso ...]
const { chromium } = require('playwright'), path = require('path'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const espera = ms => new Promise(r => setTimeout(r, ms));
const TZ = 'America/Sao_Paulo';

async function casca(browser, porta, hash, titulo, { agora, tz, pronto } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, timezoneId: tz || TZ }), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date(agora || '2026-12-18T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1' + hash);
  await page.waitForSelector('.app-shell', { timeout: 60000 });
  const f = await (await page.locator('iframe[title="' + titulo + '"]').elementHandle({ timeout: 60000 })).contentFrame();
  await f.waitForFunction(pronto || (() => typeof Store !== 'undefined' && Store.data), null, { timeout: 60000 });
  await espera(1500);
  return { page, f, erros };
}
async function moduloSolto(browser, porta, pagina, pronto, agora) {
  const p = await (await browser.newContext({ timezoneId: TZ })).newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  if (agora) await p.clock.setFixedTime(new Date(agora));
  await p.goto('http://127.0.0.1:' + porta + '/__modulos__/' + pagina);
  await p.waitForFunction(pronto, null, { timeout: 60000 });
  return { p, erros };
}
const semRuido = erros => erros.filter(e => !/404|Failed to load/.test(e));

const CASOS = {
  // ANX-10: comentário, evidência e etapa marcada guardam o ID de quem gravou; a tela mostra o nome atual pelo ID; registro sem ID mostra o nome guardado
  async 'ANX-10 iniciativas guardam o ID de quem comenta e anexa'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/inic', 'Módulo Iniciativas / Ações', { pronto: () => typeof Store !== 'undefined' && Store.data && Store.data.acoes && Store.data.acoes.length });
    const r = await f.evaluate(async () => {
      const dorme = ms => new Promise(r => setTimeout(r, ms)), A = () => Store.data.acoes.find(a => a.id === 'AC-T-0147');
      App.sel = 'AC-T-0147'; render(); await dorme(500);
      document.querySelector('#coNovo').value = 'Comentário fictício'; document.querySelector('#coAdd').click(); await dorme(400);
      document.querySelector('#evUrl').value = 'https://exemplo.invalid/evidencia'; document.querySelector('#evTxt').value = 'Evidência fictícia'; document.querySelector('#evAdd').click(); await dorme(400);
      const ck = document.querySelector('#det [data-ck]'); if (ck) { ck.checked = !ck.checked; ck.dispatchEvent(new Event('change')); } await dorme(400);
      const a = A(), co = a.comentarios.slice(-1)[0], ev = a.evidencias.slice(-1)[0], it = (a.checklist || []).find(i => i.por);
      Store.commit({ k: 'campos', ac: a.id, f: { prioridade: 'alta' }, ev: { tipo: 'prioridade', de: a.prioridade, para: 'alta' } }); await dorme(300);
      const evento = (Store.data.eventos || []).filter(e => e.acao === a.id).slice(-1)[0];
      // nome atual pelo ID; sem ID, o nome guardado (não liga a ninguém)
      Store.commit({ k: 'item', ac: a.id, lista: 'comentarios', it: { id: 'mQA1', txt: 'Pelo ID', em: '2026-12-18T10:00:00.000Z', por: 'Nome Antigo', porId: '1001' } });
      Store.commit({ k: 'item', ac: a.id, lista: 'comentarios', it: { id: 'mQA2', txt: 'Sem ID', em: '2026-12-18T10:01:00.000Z', por: 'Ana Líder (TESTE) antiga' } });
      Store.commit({ k: 'item', ac: a.id, lista: 'evidencias', it: { id: 'eQA1', url: '', txt: 'Evidência antiga', em: '2026-12-18T10:02:00.000Z', por: 'Outro Nome', porId: '2002' } });
      await dorme(500);
      const det = document.querySelector('#det').innerText;
      return { co: co && { por: co.por, porId: co.porId }, ev: ev && { por: ev.por, porId: ev.porId }, ck: it && { por: it.por, porId: it.porId }, evento: evento && evento.porId,
        atualPorId: det.includes('Ana Líder (TESTE)') && !det.includes('Nome Antigo'), semIdNomeGuardado: det.includes('Ana Líder (TESTE) antiga'),
        evidenciaPorId: det.includes('Bruno Operador (TESTE)') && !det.includes('Outro Nome') };
    });
    assert.deepEqual(r.co, { por: 'Pessoa de demonstração', porId: '9001' }, 'comentário com ID · ' + JSON.stringify(r.co));
    assert.deepEqual(r.ev, { por: 'Pessoa de demonstração', porId: '9001' }, 'evidência com ID · ' + JSON.stringify(r.ev));
    assert.deepEqual(r.ck, { por: 'Pessoa de demonstração', porId: '9001' }, 'etapa marcada com ID · ' + JSON.stringify(r.ck));
    assert.equal(r.evento, '9001', 'evento do histórico com ID');
    assert.ok(r.atualPorId, 'comentário mostra o nome atual pelo ID');
    assert.ok(r.evidenciaPorId, 'evidência mostra o nome atual pelo ID');
    assert.ok(r.semIdNomeGuardado, 'registro sem ID mostra o nome guardado');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // TLV-03: navegador em Tóquio (19/12 05:00) e planta em São Paulo (18/12 17:00): Linha do tempo e Lançamento abrem no "hoje" da planta
  async 'TLV-03 linha do tempo abre no dia da planta'(b, porta) {
    for (const [tz, agora, esperado] of [['Asia/Tokyo', '2026-12-18T20:00:00Z', '2026-12-18'], ['America/Los_Angeles', '2026-12-19T03:30:00Z', '2026-12-19']]) {
      const { page, f, erros } = await casca(b, porta, '#/oee?tab=timeline', 'Módulo Produção', { tz, agora, pronto: () => typeof App !== 'undefined' && App.tl && App.tl.date });
      const r = await f.evaluate(() => ({ hoje: vacHoje(), tl: App.tl.date, sel: App.sel.date, ate: App.filters.to, de: App.filters.from, mes: App.month.key, plano: App.planMonth }));
      assert.equal(r.hoje, esperado, tz + ': hoje da planta');
      assert.equal(r.tl, esperado, tz + ': data inicial da Linha do tempo · ' + JSON.stringify(r));
      assert.equal(r.sel, esperado, tz + ': data do Lançamento');
      assert.equal(r.ate, esperado, tz + ': fim do período padrão');
      assert.equal(r.mes, esperado.slice(0, 7), tz + ': mês'); assert.equal(r.plano, esperado.slice(0, 7), tz + ': plano do mês');
      assert.deepEqual(semRuido(erros), []); await page.close();
    }
  },
  // PER-07: duas restaurações no mesmo minuto não sobrescrevem a cópia _antes-restaurar_ (o estado original continua numa cópia)
  async 'PER-07 paradas duas restaurações no mesmo minuto'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'Paradas.html', () => typeof Store !== 'undefined' && Store.fila, '2026-12-18T13:00:00Z');
    const r = await p.evaluate(async () => {
      const esp = async () => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); if (!Store.saving && !Store.queue.length) return; } throw new Error('não gravou'); };
      const opfs = await navigator.storage.getDirectory(); try { await opfs.removeEntry('QA-R3-PER07', { recursive: true }); } catch (e) { }
      const raiz = await opfs.getDirectoryHandle('QA-R3-PER07', { create: true }); await Store.usar(raiz); await esp();
      Store.commit({ k: 'cfg', key: 'marca', v: 'original', aud: 'original' }); await new Promise(r => setTimeout(r, 900)); await esp();
      const base = JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('paradas-base.json')).getFile()).text());
      const bk = await Store.sub(PAGE.backupDir, true), grava = async (nm, marca) => { const o = JSON.parse(JSON.stringify(base)); o.config.marca = marca; const w = await (await bk.getFileHandle(nm, { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close(); };
      await grava('paradas-base_2026-12-01_08h00.json', 'X'); await grava('paradas-base_2026-12-02_08h00.json', 'Y');
      const L = await Store.listBackups();
      await Store.restaurar(L.find(x => x.nome === 'paradas-base_2026-12-01_08h00.json'));
      await Store.restaurar((await Store.listBackups()).find(x => x.nome === 'paradas-base_2026-12-02_08h00.json'));
      const antes = []; for await (const [n, h] of bk.entries()) if (/_antes-restaurar_/.test(n)) antes.push(JSON.parse(await (await h.getFile()).text()).config.marca);
      return { antes: antes.sort() };
    });
    assert.deepEqual(r.antes, ['X', 'original'], 'as duas cópias de antes existem · ' + JSON.stringify(r.antes));
    assert.deepEqual(erros, []); await p.context().close();
  },
  // PER-07 (Produção): o nome da cópia _antes-restaurar_ não se repete no mesmo minuto
  async 'PER-07 produção nome da cópia antes de restaurar'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/oee', 'Módulo Produção', { pronto: () => typeof bkNome === 'function' });
    const r = await f.evaluate(() => [bkNome('antes'), bkNome('antes'), bkNome('diario')]);
    assert.notEqual(r[0], r[1], 'nomes diferentes no mesmo instante · ' + r.join(' '));
    assert.match(r[0], /_antes-restaurar_\d{4}-\d{2}-\d{2}_\d{2}h\d{2}m\d{2}s_[a-z0-9]+\.json$/);
    assert.match(r[2], /_\d{4}-\d{2}-\d{2}\.json$/, 'backup diário mantém o nome');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // PER-08: outra estação excluiu a parada; a edição desta estação, gravada depois, não a recria (uma parada nova continua entrando)
  async 'PER-08 paradas edição não recria parada excluída'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'Paradas.html', () => typeof Store !== 'undefined' && Store.fila);
    const r = await p.evaluate(async () => {
      const esp = async () => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); if (!Store.saving && !Store.queue.length) return; } throw new Error('não gravou'); };
      const opfs = await navigator.storage.getDirectory(); try { await opfs.removeEntry('QA-R3-PER08', { recursive: true }); } catch (e) { }
      const raiz = await opfs.getDirectoryHandle('QA-R3-PER08', { create: true }); await Store.usar(raiz); await esp();
      const ev = { id: 'M-QA1', origem: 'manual', dia: '2026-12-10', turno: 'T1', inicio: '08:00', fim: '08:20', minutos: 20, ocorrencias: 1, equipamento: 'EQ03', codigo: 'X1', descricao: 'Parada fictícia' };
      Store.commit({ k: 'list', c: 'eventos', items: [ev], aud: 'nova' }); await new Promise(r => setTimeout(r, 900)); await esp();
      const bases = await raiz.getDirectoryHandle('00. Bases'), le = async () => JSON.parse(await (await (await bases.getFileHandle('paradas-base.json')).getFile()).text());
      // outra estação exclui a parada (rev seguinte, auditoria preservada)
      const o = await le(); o.eventos = o.eventos.filter(e => e.id !== 'M-QA1'); o.rev = (o.rev || 0) + 1; o.revId = 'rOutra'; o.auditoria.push({ em: new Date().toISOString(), por: 'Outra estação', acao: 'del', c: 'eventos', txt: 'excluiu', id: 'qOutra' });
      const w = await (await bases.getFileHandle('paradas-base.json')).createWritable(); await w.write(JSON.stringify(o)); await w.close();
      // esta estação ainda tem a parada e a edita; e cria outra
      Store.commit({ k: 'list', c: 'eventos', items: [{ ...Store.data.eventos.find(e => e.id === 'M-QA1'), descricao: 'Editada aqui' }], aud: 'edição' });
      Store.commit({ k: 'list', c: 'eventos', items: [{ ...ev, id: 'M-QA2', descricao: 'Nova aqui' }], aud: 'nova 2' });
      await new Promise(r => setTimeout(r, 900)); await esp();
      const f = await le(); return { ids: f.eventos.map(e => e.id).filter(i => /^M-QA/.test(i)).sort(), memoria: Store.data.eventos.map(e => e.id).filter(i => /^M-QA/.test(i)).sort() };
    });
    assert.deepEqual(r.ids, ['M-QA2'], 'parada excluída não volta; a nova entra · ' + JSON.stringify(r));
    assert.deepEqual(r.memoria, ['M-QA2'], 'memória igual à base');
    assert.deepEqual(erros, []); await p.context().close();
  },
};

(async () => {
  const srv = require(ROOT + '/scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), porta = srv.address().port;
  const so = process.argv.slice(2), falhas = [];
  try {
    for (const [nome, fn] of Object.entries(CASOS)) {
      if (so.length && !so.some(s => nome.startsWith(s))) continue;
      try { await fn(browser, porta); console.log('ok  ', nome); } catch (e) { falhas.push(nome); console.log('FALHA', nome, '·', String(e.message).split('\n')[0]); }
    }
  } finally { await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' caso(s) falharam'); process.exit(1); }
  console.log('consultoria-qa-r3-mot: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });

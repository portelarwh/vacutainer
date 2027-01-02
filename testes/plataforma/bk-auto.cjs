// bk-auto — Linha 2.8.0: backup automático a cada 6 h (2.27.0: 30 min) (sem popup), PDFs e itens (2.28.0; antes ordens) na pasta do Drive por pessoa.
//  A1. automático é o padrão: abre, não mostra popup e manda o backup sozinho; abrir de novo dentro de 6 h não manda; passadas 6 h manda;
//  A2. falha: aviso, sem nova tentativa antes de 15 min, nova tentativa depois; auto desligado em Configurar volta o popup do dia;
//  A3. itens (2.28.0, no lugar das ordens): cada atendimento e turno vira item-<k>-<id>.json, uma vez só (hash); receptor antigo (sem subpasta) não recebe item; v2 = sub Técnicos/<nome> e Operação/<nome>;
//  A4. PDF: receptor v2 recebe base64 com sub; receptor antigo não recebe PDF (nunca texto como .pdf); sem sinal fica na fila e vai ao voltar.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOKEN = 'token-fictício-de-teste', HOJE = '2026-12-11';
const ok = m => console.log('ok ' + m);
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-auto-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(path.join(site, 'index.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [], pedidos = [];
    let modo = 'ok', versao = 1;
    // envios: tudo o que é POST, menos a leitura do índice dos modelos do checklist, que o Linha faz sozinho (teste próprio: modelos-sozinho)
    const posts = () => pedidos.filter(p => p.m === 'POST').map(p => ({ ...p, j: JSON.parse(p.corpo) })).filter(p => !(p.j.acao === 'ler' && p.j.sub === 'Gestao' && ['indice.json', 'atualizacao.json'].includes(p.j.nome)));
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.route(URL_RX, async r => { const q = r.request(); pedidos.push({ m: q.method(), corpo: q.postData() });
      const j = q.method() === 'GET' ? (versao === 2 ? { ok: true, msg: 'Receptor ativo', v: 2, pdf: true, sub: true } : { ok: true, msg: 'Receptor ativo' }) : modo === 'ok' ? { ok: true } : { ok: false, erro: 'token' };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
    await ctx.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const slots = [{ de: '06:00', ate: '07:00', real: 41, par: [] }];
    const tn = { id: 'a-hoje', data: HOJE, turno: 'T1', operador: 'Operador Fictício', operadorId: '', cat: '360060', lote: 'L1', op: 'O1', fechado: true, fechadoEm: HOJE + 'T17:00:00.000Z', slots, scrapModo: 'total', scrapTotal: 5, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, obs: '' };
    const am = { id: 'a-at', tec: 'Técnico Fictício', tecId: '', eq: 'EQ01', mf: 'MF01', mfTxt: '', parou: true, tipo: 'corretiva', cond: 'linha', ini: HOJE + 'T08:00', fim: HOJE + 'T08:40', sint: 'ruído', causa: 'rolamento', acao: 'troca', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: HOJE + 'T11:00:00.000Z', enviado: false };
    const semente = { 'linha.instalado': '1', 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mt.operador': 'Operador Fictício', 'mm.tec': 'Técnico Fictício', 'mt.turnos': [tn], 'mm.atend': [am],
      'linha.backup': { url: URL_RX, token: TOKEN, ap: 'linha-1' } };
    await ctx.addInitScript(s => { if (!localStorage.getItem('bk.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('bk.semente', '1'); } }, semente);
    const L = await ctx.newPage(); L.on('pageerror', e => erros.push(e.message)); L.on('dialog', d => d.accept());
    const popup = () => L.locator('#bkm');
    const ate = async (fn, rot) => { for (let i = 0; i < 80; i++) { if (fn()) return; await L.waitForTimeout(100); } assert.fail('não aconteceu: ' + rot); };

    // A1 + A3 (receptor antigo): backup automático sem popup; ordem plana com o técnico no nome
    await L.goto(base + '/linha/'); await L.waitForSelector('#dados');
    await ate(() => posts().length >= 1, 'backup enviado sozinho'); await L.waitForTimeout(1500);
    assert.equal(await popup().count(), 0, 'modo automático não abre popup');
    const P1 = posts(), bk = P1.find(p => /^backup-linha-/.test(p.j.nome));
    assert.ok(bk, 'um backup'); assert.ok(!P1.some(p => /^(ordem|item)-/.test(p.j.nome)), 'receptor antigo (sem subpasta): itens não saem');
    assert.ok(!P1.some(p => p.j.b64), 'receptor antigo nunca recebe base64');
    const est = await L.evaluate(() => JSON.parse(localStorage.getItem('linha.bk'))); assert.equal(est.ok, HOJE); assert.equal(est.auto, true);
    ok('Linha: automático por padrão, sem popup; o backup sai sozinho; receptor antigo não recebe itens');
    const n1 = posts().length; await L.reload(); await L.waitForSelector('#dados'); await L.waitForTimeout(2500);
    assert.equal(posts().length, n1, 'dentro de 30 min, nada novo sai');
    const atras = m => L.evaluate(m => { const e = JSON.parse(localStorage.getItem('linha.bk')); e.em = new Date(Date.now() - m * 60e3).toISOString(); localStorage.setItem('linha.bk', JSON.stringify(e)); localStorage.removeItem('linha.bk.auto'); }, m);
    await atras(29); await L.evaluate(() => window.VAC_LINHA_BK.tick()); await L.waitForTimeout(800); assert.equal(posts().length, n1, '29 min depois: ainda não (2.27.0: 30 min)');
    await atras(31); await L.evaluate(() => window.VAC_LINHA_BK.tick()); await ate(() => posts().length === n1 + 1, 'novo backup depois de 30 min');
    assert.ok(/^backup-linha-/.test(posts().pop().j.nome));
    ok('Linha: abrir de novo dentro de 30 min não envia (29 min também não); passados 30 min envia de novo');

    // A2: falha
    modo = 'token'; const n2 = posts().length;
    await L.evaluate(() => { const e = JSON.parse(localStorage.getItem('linha.bk')); e.em = new Date(Date.now() - 7 * 3600e3).toISOString(); localStorage.setItem('linha.bk', JSON.stringify(e)); localStorage.removeItem('linha.bk.auto'); });
    await L.evaluate(() => window.VAC_LINHA_BK.tick()); await ate(() => posts().length === n2 + 1, 'tentativa que falha');
    await ate(() => true, ''); await L.waitForFunction(() => (JSON.parse(localStorage.getItem('linha.bk.auto') || '{}')).falha);
    assert.ok(await L.locator('.bktoast').count() >= 1, 'avisa a falha sem popup'); assert.equal(await popup().count(), 0);
    await L.evaluate(() => window.VAC_LINHA_BK.tick()); await L.waitForTimeout(800); assert.equal(posts().length, n2 + 1, 'sem nova tentativa antes de 15 min');
    modo = 'ok'; await L.evaluate(() => { const a = JSON.parse(localStorage.getItem('linha.bk.auto')); a.tent = new Date(Date.now() - 16 * 60e3).toISOString(); localStorage.setItem('linha.bk.auto', JSON.stringify(a)); });
    await L.evaluate(() => window.VAC_LINHA_BK.tick()); await ate(() => posts().length === n2 + 2, 'nova tentativa depois de 15 min');
    ok('Linha: falha avisa sem popup, espera 15 min e tenta de novo até dar certo');

    // A4: PDF
    const pdf = () => L.evaluate(() => { const b = new Blob(['%PDF-1.4 teste'], { type: 'application/pdf' }); return window.VAC_LINHA_BK.pdf(b, 'OS-123_Tullip_2026-12-11.pdf', { app: 'manutencao', pessoa: 'Técnico Fictício' }); });
    const n3 = posts().length; const r1 = await pdf(); assert.equal(r1.ok, false); assert.match(r1.msg, /receptor precisa ser atualizado/); assert.equal(posts().length, n3, 'receptor antigo: PDF não sai');
    versao = 2; await L.evaluate(() => localStorage.removeItem('linha.bk.cap'));
    await L.evaluate(() => window.VAC_LINHA_BK.tick()); await ate(() => posts().some(p => p.j.b64), 'PDF da fila enviado ao receptor v2');
    const pp = posts().find(p => p.j.b64).j; assert.equal(pp.sub, 'Técnicos/Técnico Fictício'); assert.equal(pp.nome, '2026-12-11_TULLIP_OS-123.pdf'); assert.equal(pp.tipo, 'application/pdf');
    assert.ok(Buffer.from(pp.conteudo, 'base64').toString().startsWith('%PDF'), 'o conteúdo é o PDF');
    const r2 = await L.evaluate(() => window.VAC_LINHA_BK.pdf(new Blob(['%PDF-1.4 dois'], { type: 'application/pdf' }), 'turno-2026-12-11-T1.pdf', { app: 'operacao', pessoa: 'Operador Fictício' }));
    assert.equal(r2.ok, true); assert.equal(posts().filter(p => p.j.b64).pop().j.sub, 'Operação/Operador Fictício'); assert.equal(posts().filter(p => p.j.b64).pop().j.nome, '2026-12-11_TURNO-T1.pdf');
    const itm = () => posts().filter(p => /^item-mm-/.test(p.j.nome)), itt = () => posts().filter(p => /^item-mt-/.test(p.j.nome));
    await ate(() => itm().length === 1 && itt().length === 1, 'itens enviados ao receptor v2');
    assert.equal(itm()[0].j.nome, 'item-mm-a-at.json'); assert.equal(itm()[0].j.sub, 'Técnicos/Técnico Fictício'); assert.equal(itm()[0].j.item.k, 'mm');
    assert.equal(itt()[0].j.nome, 'item-mt-a-hoje.json'); assert.equal(itt()[0].j.sub, 'Operação/Operador Fictício'); assert.equal(JSON.parse(itt()[0].j.conteudo).item.completo, true);
    await L.evaluate(() => window.VAC_LINHA_BK.tick()); await L.waitForTimeout(800); assert.equal(itm().length, 1, 'item sem mudança não é reenviado');
    await L.evaluate(() => { const m = JSON.parse(localStorage.getItem('linha.bk.itens')); m['mm:a-at'].h = 'x'; localStorage.setItem('linha.bk.itens', JSON.stringify(m)); }); await L.evaluate(() => window.VAC_LINHA_BK.tick());
    await ate(() => itm().length === 2, 'item reenviado ao mudar'); assert.equal(itm().pop().j.sub, 'Técnicos/Técnico Fictício');
    ok('Linha: receptor antigo não recebe PDF; receptor v2 recebe PDF em base64 na pasta Técnicos/<nome> ou Operação/<nome>, e cada item (atendimento, turno) na pasta da pessoa');
    await ctx.setOffline(true); const n4 = posts().length; const r3 = await pdf(); assert.equal(r3.ok, false); assert.match(r3.msg, /quando houver sinal/); assert.equal(posts().length, n4);
    await ctx.setOffline(false); await L.evaluate(() => window.dispatchEvent(new Event('online'))); await ate(() => posts().length > n4, 'fila esvaziada ao voltar o sinal');
    assert.ok(posts().slice(n4).some(p => p.j.b64), 'o PDF da fila foi enviado');
    ok('Linha: sem sinal o PDF fica na fila do aparelho e vai sozinho quando o sinal volta');

    // document.open remove os eventos da janela ao entrar nos módulos.
    await L.evaluate(()=>{const c=JSON.parse(localStorage.getItem('linha.backup')); localStorage.setItem('linha.backup',JSON.stringify({...c,arq:false}));});
    for(const mod of ['op','man']){
      await L.click('[data-m="'+mod+'"]');
      await L.waitForFunction(id=>window.VAC_LINHA?.modulo===id && !document.getElementById('dados'),mod);
      await L.waitForTimeout(1600);
      for(const evento of ['online','visibilitychange']){
        const backups=()=>posts().filter(p=>/^backup-linha-/.test(p.j.nome)).length;
        const antes=backups();
        await L.evaluate(ev=>{
          localStorage.removeItem('linha.bk');localStorage.removeItem('linha.bk.auto');
          if(ev==='visibilitychange')document.dispatchEvent(new Event(ev,{bubbles:true}));
          else window.dispatchEvent(new Event(ev));
        },evento);
        await ate(()=>backups()===antes+1,mod+' › '+evento);
        await L.waitForFunction(()=>JSON.parse(localStorage.getItem('linha.bk'))?.ok);
      }
      await L.evaluate(()=>window.VAC_LINHA.trocar()); await L.waitForSelector('#dados');
    }
    ok('Operação e Manutenção retomam o backup ao recuperar o sinal e ao voltar ao app');

    // A2b: auto desligado → popup do dia
    const L2 = await ctx.newPage(); L2.on('dialog', d => d.accept());
    await L2.addInitScript(() => { localStorage.removeItem('linha.bk'); localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', token: 'token-fictício-de-teste', ap: 'l2', auto: false })); });
    await L2.goto(base + '/linha/'); await L2.locator('#bkm').waitFor();
    assert.match(await L2.locator('#bkm').innerText(), /Enviar backup para a plataforma\?/);
    ok('Linha: com o automático desligado em Configurar o popup do dia continua como antes');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('sem erro de JavaScript e sem pedido além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

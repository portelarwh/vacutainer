// Consultoria de QA, rodada 3 (21/12/2026), frente celular: regressão das correções CEL-04..CEL-15 e ANX-06..ANX-14 (achados da rodada 2) e da
// observação da Equipe (atendimento de ontem ainda em andamento aparece hoje). Linha.html gerado pela Administração (demonstração, cadastro fictício);
// a Manutenção também é servida sozinha para os casos de PDF. Receptor do Drive simulado, sem internet, relógio fixo, America/Sao_Paulo.
// PLATAFORMA_HTML=<arquivo> roda contra outra versão do Plataforma.html (para provar que o caso falhava antes).
// Uso: node testes/plataforma/consultoria-qa-r3-cel.cjs [prefixo-do-caso ...]
const { chromium, devices } = require('playwright'), path = require('path'), assert = require('assert/strict'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const H = require(path.join(ROOT, 'scripts/html.cjs'));
const ARQ = process.env.PLATAFORMA_HTML ? path.resolve(process.env.PLATAFORMA_HTML) : path.join(ROOT, 'Plataforma.html');
const PLAT = fs.readFileSync(ARQ), FONTE = H.fromHtml(PLAT.toString('utf8'));
const MAN = FONTE.text('celular/manutencao'), JSPDF = H.load().text('biblioteca/jspdf'), MARCAS = FONTE.text('comum/marcas');
const TZ = 'America/Sao_Paulo', URL_R = 'https://script.google.com/macros/s/FICTICIO/exec';
const semRuido = e => e.filter(x => !/404|Failed to load/.test(x));

let LINHA = null;
const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? LINHA : q.url.startsWith('/man') ? MAN : PLAT); });
const base = () => 'http://127.0.0.1:' + srv.address().port;

// Linha.html pela Administração › Apps de celular › Gerar Linha.html (uma vez por execução)
async function gerarLinha(browser) {
  if (LINHA) return;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-18T10:00:00'));
  await page.goto(base() + '/?demo=1#/portal');
  const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
  await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 90000 });
  await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
  const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]);
  LINHA = fs.readFileSync(await dl.path(), 'utf8'); await ctx.close();
}
async function celular(browser, o = {}) {
  await gerarLinha(browser);
  const externos = [], erros = [];
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(o.viewport ? { viewport: o.viewport } : {}), timezoneId: o.tz || TZ, locale: 'pt-BR', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])(?!script\.google\.com\/macros\/s\/FICTICIO)/, r => { externos.push(r.request().url()); r.abort(); });
  if (o.receptor) await ctx.route(URL_R + '*', o.receptor);
  await ctx.clock.install({ time: new Date(o.hora || '2026-12-18T10:20:00-03:00') });
  const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message)); m.on('dialog', d => d.accept());
  await m.addInitScript(() => { localStorage.setItem('linha.instalado', '1'); window.VAC_TUDO = true; });
  if (o.init) await m.addInitScript(o.init, o.arg);
  if (o.antes) await m.goto(base() + '/vazio');
  await m.goto(base() + '/Linha.html'); await m.locator('#vl .mods2').waitFor();
  return { m, ctx, erros, externos };
}
// Manutenção sozinha (como man-pdf-aceite): jsPDF injetado, Drive simulado registra cada PDF com a pasta da pessoa
const GERADOR = `window.__img={async jpeg(w,h,cor,nome){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);
  return new File([await new Promise(r=>c.toBlob(r,'image/jpeg',.9))],nome||'foto.jpg',{type:'image/jpeg'})},
 async txt(blob){return new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer())).replace(/\\s+/g,' ')}};
 window.__pdfs=[];window.VAC_LINHA_BK={destino:()=>'drive-ficticio',itens:()=>{},pdf:async(b,nome,o)=>{window.__pdfs.push({nome,pessoa:o&&o.pessoa,pessoaId:o&&o.pessoaId});return{ok:true}}};`;
async function manutencao(browser) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, timezoneId: TZ, locale: 'pt-BR' }), externos = [], erros = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
  await ctx.clock.install({ time: new Date('2026-12-15T10:00:00-03:00') });
  await ctx.addInitScript(GERADOR); await ctx.addInitScript(MARCAS);
  await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
  const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(() => { (window.VAC_TUDO = true); localStorage.setItem('mm.cfg', JSON.stringify({ linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Seladora Fictícia' }, { c: 'EQL', n: 'Equipamento de nome muito comprido para testar o limite do nome do arquivo do relatório em PDF da Manutenção' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], rev: 1 })); });
  await p.goto(base() + '/man'); await p.waitForFunction(() => typeof AT !== 'undefined');
  return { p, ctx, erros, externos };
}
// atendimento completo (técnico U7), com n fotos azuis
const NOVO = `async(n,mod)=>{const a=novo();a.eq='EQ01';a.tec='Técnico Teste';a.tecId='U7';a.tipo='corretiva';a.cond='linha';a.mf='MF01';a.ini='2026-12-15T08:00';a.fim='2026-12-15T09:00';a.sit='concluida';
  a.sint='Ruído';a.causa='Rolamento';a.acao='Troca do rolamento';if(mod)mod(a);AT.unshift(a);if(n)await anexarFotos(a,await Promise.all(Array.from({length:n},(_,i)=>__img.jpeg(1200,900,'#2050c0','f'+i+'.jpg'))));salvar();return a}`;

const CASOS = {
  // CEL-04: pacote de colega com turno sem horas ou atendimento com fotos em texto é recusado inteiro; o válido continua entrando
  async 'CEL-04 transmissão recusa dado malformado'(b) {
    const { m, ctx, erros } = await celular(b);
    const r = await m.evaluate(() => {
      const ler = () => [localStorage.getItem('mt.turnos'), localStorage.getItem('mm.atend')], antes = ler(), pac = x => ({ a: 'linha-dados', v: 1, id: 'tx' + Math.random(), de: '2026-12-17', ate: '2026-12-18', geradoEm: new Date().toISOString(), origem: { n: 'Colega (TESTE)', id: '2002' }, rt: [], ...x });
      let e1 = '', e2 = '', ok = null;
      try { VAC_LINHA_QR.aplicar(pac({ mt: [{ id: 'tq1', fechado: true, data: '2026-12-18', turno: 'T1' }], mm: [] })); } catch (e) { e1 = e.message; }
      try { VAC_LINHA_QR.aplicar(pac({ mt: [], mm: [{ id: 'aq1', fotos: 'x' }] })); } catch (e) { e2 = e.message; }
      const meio = ler();
      try { ok = VAC_LINHA_QR.aplicar(pac({ mt: [], mm: [{ id: 'aq2', ini: '2026-12-18T09:00', fim: '', sit: 'pendente', fotos: [] }] })); } catch (e) { ok = 'erro: ' + e.message; }
      return { e1, e2, igual: JSON.stringify(antes) === JSON.stringify(meio), ok, mm: localStorage.getItem('mm.atend') || '' };
    });
    assert.match(r.e1, /formato inválido.*1 turno.*Nada foi recebido/, 'turno sem horas recusado · ' + r.e1);
    assert.match(r.e2, /formato inválido.*1 atendimento.*Nada foi recebido/, 'atendimento com fotos em texto recusado · ' + r.e2);
    assert.ok(r.igual, 'nada gravado com o pacote recusado'); assert.ok(r.ok && r.ok.an === 1 && /aq2/.test(r.mm), 'atendimento válido continua entrando · ' + JSON.stringify(r.ok));
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-05: relógio do celular antes da data do cadastro recebido avisa no início da Operação (sem bloquear)
  async 'CEL-05 relógio atrasado avisa'(b) {
    for (const [hora, espera] of [['2026-01-01T10:00:00-03:00', true], ['2026-12-18T10:20:00-03:00', false]]) {
      const { m, ctx, erros } = await celular(b, { hora });
      await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
      const av = await m.locator('#relogioAviso').count(), txt = av ? await m.locator('#relogioAviso').innerText() : '';
      assert.equal(!!av, espera, hora + ': aviso de relógio ' + (espera ? 'presente' : 'ausente'));
      if (espera) { assert.match(txt, /data e a hora do celular/); assert.match(txt, /18\/12\/2026/); assert.ok(await m.locator('#lancar').isEnabled(), 'não bloqueia o lançamento'); }
      assert.deepEqual(semRuido(erros), []); await ctx.close();
    }
  },
  // CEL-05 (fuso, AJUSTES 01/01/2027): o cadastro leva o fuso da planta; celular noutro fuso avisa no menu e na Operação, sem bloquear
  async 'CEL-05 fuso da planta'(b) {
    for (const [tz, espera] of [['America/Manaus', /Neste celular são 09:20; na planta, 10:20 \(1 h de diferença\)/], ['America/Bahia', null], [TZ, null]]) {
      const { m, ctx, erros } = await celular(b, { tz }); const le = async () => await m.locator('#fusoAviso').count() ? m.locator('#fusoAviso').first().innerText() : '';
      const menu = await le(); await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor(); const op = await le();
      if (espera) { assert.match(menu, espera); assert.match(op, espera); assert.ok(await m.locator('#lancar').isEnabled(), 'não bloqueia'); } else assert.deepEqual([menu, op], ['', ''], tz + ': mesma hora, sem aviso');
      assert.deepEqual(await m.evaluate(() => [VAC_FUSO_DIF(''), VAC_FUSO_DIF(undefined), VAC_FUSO_DIF('Lugar/Nenhum')]), ['', '', ''], 'sem fuso ou inválido: sem aviso'); assert.deepEqual(semRuido(erros), []); await ctx.close();
    }
  },
  // CEL-06: Indicadores mostram a data do pacote (gerado), a idade em faixa âmbar e a data da situação de OS, ações, Waste e plano
  async 'CEL-06 indicadores com data do pacote'(b) {
    const { m, ctx, erros } = await celular(b);
    await m.evaluate(async () => {
      await VAC_GESTAO._gravar({ dia: '2026-11-19', plataformaEm: '2026-11-20T11:00:00Z', estadoEm: '2026-11-20T11:00:00Z', plataforma: { oee: 0.8, oeeMeta: 0.75, boa: 100000, metaOp: 90000, scrap: 100, turnos: [], paradas: { min: 10, quebras: 1, top: [] } },
        estado: { waste: null, os: { abertas: 3, urgentes: 1 }, acoes: { abertas: 4, atrasadas: 1 }, plano: null } });
      localStorage.setItem('linha.gestao.at', JSON.stringify({ em: '2026-12-18T13:20:00.000Z', origem: 'qr' }));
    });
    await m.click('[data-m="ges"]'); await m.locator('[data-card="oee"]').waitFor();
    const cab = (await m.locator('header.cab').innerText()).replace(/\s+/g, ' ');
    assert.match(cab, /dados até 19\/11/); assert.match(cab, /gerado 20\/11 08:00/, 'gerado = geradoEm do pacote · ' + cab); assert.match(cab, /Atualizado 18\/12 10:20 · QR/);
    assert.match(await m.locator('#gesVelho').innerText(), /29 dias atrás/, 'faixa de dados antigos');
    assert.match(await m.locator('#gesEstadoEm').innerText(), /situação em 20\/11 08:00/, 'data no bloco de OS e ações');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-07: com o teclado aberto (janela de 340 px), o campo em foco da Manutenção fica entre a barra do Linha e a barra fixa de baixo
  async 'CEL-07 teclado não cobre campo da Manutenção'(b) {
    const { m, ctx, erros } = await celular(b, { viewport: { width: 360, height: 640 } });
    await m.click('[data-m="man"]'); await m.locator('#novo').waitFor(); await m.click('#novo'); await m.waitForFunction(() => /^#at\//.test(location.hash));
    const vt = m.locator('text=Ver tudo numa tela'); if (await vt.count()) await vt.first().click(); await m.waitForTimeout(300);
    await m.setViewportSize({ width: 360, height: 340 });
    const campos = await m.$$('#app textarea, #app input[type=text], #app input:not([type]), #app input[inputmode]'); const cob = []; let n = 0;
    for (const c of campos) {
      if (!(await c.isVisible())) continue; n++; await c.focus(); await m.waitForTimeout(200);
      const r = await m.evaluate(el => { const q = el.getBoundingClientRect(), topo = document.getElementById('vacBar').getBoundingClientRect().bottom, bar = [...document.querySelectorAll('.bar,nav.tabs')].filter(e => e.getClientRects().length && getComputedStyle(e).position === 'fixed').map(e => e.getBoundingClientRect().top), fim = Math.min(innerHeight, ...bar);
        return { id: el.id || el.placeholder || el.tagName, top: Math.round(q.top), bottom: Math.round(q.bottom), topo: Math.round(topo), fim: Math.round(fim), coberto: q.top < topo - 1 || q.top > fim - 20 || (q.height < fim - topo && q.bottom > fim + 1) }; }, c);
      if (r.coberto) cob.push(r);
    }
    assert.ok(n >= 4, 'campos visíveis: ' + n); assert.deepEqual(cob, [], 'nenhum campo em foco coberto pelas barras');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-08: no menu, o Voltar fecha a folha "Dados e envio" e a tela da câmera (desligando-a), sem sair do Linha
  async 'CEL-08 voltar no menu fecha a folha'(b) {
    const init = () => { window.__trk = []; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').fillRect(0, 0, 64, 64); const s = c.captureStream(5); window.__trk.push(...s.getTracks()); return s; }; };
    const { m, ctx, erros } = await celular(b, { antes: true, init });
    await m.click('#dados'); await m.locator('#bkm').waitFor();
    await m.evaluate(() => history.back()); await m.waitForTimeout(800);
    let r = await m.evaluate(() => ({ url: location.pathname, bkm: !!document.getElementById('bkm'), menu: !!document.querySelector('#vl .mods2') }));
    assert.deepEqual(r, { url: '/Linha.html', bkm: false, menu: true }, 'Voltar fecha Dados e envio e fica no menu');
    await m.click('#dados'); await m.click('#atu'); await m.waitForFunction(() => window.__trk.length > 0 && window.__trk.every(t => t.readyState === 'live'), null, { timeout: 10000 });
    await m.evaluate(() => history.back()); await m.waitForTimeout(800);
    r = await m.evaluate(() => ({ url: location.pathname, menu: !!document.querySelector('#vl .mods2'), cam: !!document.getElementById('cam'), vivas: window.__trk.filter(t => t.readyState === 'live').length }));
    assert.deepEqual(r, { url: '/Linha.html', menu: true, cam: false, vivas: 0 }, 'Voltar fecha o leitor, desliga a câmera e volta ao menu');
    await m.click('#dados'); await m.click('#dFecha'); await m.waitForTimeout(500);
    assert.equal(await m.evaluate(() => !!(history.state && history.state.vacCam)), false, 'fechar pelo botão não deixa entrada sobrando');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-09: um símbolo por significado: ⌂ só para o menu do Linha, ⚙ só para ajustes, sem emoji na barra de baixo da Manutenção
  async 'CEL-09 ícones com um significado só'(b) {
    const { m, ctx, erros } = await celular(b);
    assert.equal(await m.evaluate(() => /⚙/.test(document.querySelector('[data-m="man"] i').textContent) || !document.querySelector('[data-m="man"] i svg')), false, 'Manutenção no menu sem ⚙ (desenho)');
    await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
    const op = await m.evaluate(() => ({ inicio: document.querySelector('#tabs a[href="#inicio"]').textContent, troca: document.querySelector('#trocaMod i').textContent }));
    assert.ok(!/⌂/.test(op.inicio), 'Início do Operação sem ⌂ · ' + op.inicio); assert.equal(op.troca, '⌂', 'Trocar de módulo = ⌂ (vai ao menu do Linha)');
    await m.click('#vacHome'); await m.click('[data-m="man"]'); await m.locator('#novo').waitFor();
    const man = await m.evaluate(() => [...document.querySelectorAll('#tabs a, #tabs button')].map(e => e.textContent.trim()));
    assert.ok(man.every(t => !/[⌂\u{1F300}-\u{1FAFF}]/u.test(t)), 'barra da Manutenção sem ⌂ e sem emoji · ' + man.join(' | '));
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-13: a 320 e 360 px o texto dos módulos no menu não é cortado e "Abrir direto" tem alvo de 44 px
  async 'CEL-13 menu sem texto cortado a 320 px'(b) {
    for (const w of [320, 360]) {
      const { m, ctx, erros } = await celular(b, { viewport: { width: w, height: 640 } });
      const r = await m.evaluate(() => ({ cortados: [...document.querySelectorAll('#vl .mods2 span, #vl .mods2 b')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.textContent.trim()), lembra: Math.round(document.querySelector('.lembra').getBoundingClientRect().height) }));
      assert.deepEqual(r.cortados, [], w + ' px: texto cortado'); assert.ok(r.lembra >= 44, w + ' px: "Abrir direto" com ' + r.lembra + ' px');
      assert.deepEqual(semRuido(erros), []); await ctx.close();
    }
  },
  // CEL-10: o primeiro turno gravado pede armazenamento persistente
  async 'CEL-10 operação pede armazenamento persistente'(b) {
    const { m, ctx, erros } = await celular(b, { init: () => { window.__persist = 0; try { navigator.storage.persist = async () => { window.__persist++; return true; }; } catch (e) { } } });
    await m.click('[data-m="op"]'); await m.click('#lancar'); await m.waitForSelector('[data-real]');
    await m.fill('[data-real="0"]', '50'); await m.locator('[data-real="0"]').dispatchEvent('change'); await m.waitForTimeout(500);
    assert.ok(await m.evaluate(() => window.__persist) >= 1, 'navigator.storage.persist() chamado ao gravar o turno');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-11: carimbo UTC depois das 21h não vira o dia seguinte na tela
  async 'CEL-11 datas no fuso local'(b) {
    const { m, ctx, erros } = await celular(b, { hora: '2026-12-18T22:40:00-03:00', init: () => localStorage.setItem('linha.gestao.at', JSON.stringify({ em: '2026-12-19T01:30:00.000Z', origem: 'qr' })) });
    const t = await m.locator('[data-m="ges"]').innerText();
    assert.match(t, /Atualizado 18\/12/, 'recebido às 22:30 de 18/12 · ' + t.replace(/\s+/g, ' '));
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-14: o tema escolhido na Manutenção vale para o Operação (uma chave só, linha.tema)
  async 'CEL-14 tema único no Linha'(b) {
    const { m, ctx, erros } = await celular(b);
    await m.click('[data-m="man"]'); await m.locator('#novo').waitFor(); await m.evaluate(() => { location.hash = '#ajustes'; });
    await m.locator('[data-tm="escuro"]').click();
    assert.equal(await m.evaluate(() => localStorage.getItem('linha.tema')), '"escuro"', 'gravado em linha.tema');
    await m.click('#vacHome'); await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
    assert.deepEqual(await m.evaluate(() => ({ modo: temaModo(), tema: document.documentElement.dataset.tema })), { modo: 'escuro', tema: '' }, 'Operação abre no Escuro');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // CEL-15: recusa por "token" também lembra o receptor sem pasta configurada (PASTA_ID)
  async 'CEL-15 receptor sem pasta não parece só token'(b) {
    const receptor = r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(r.request().method() === 'GET' ? { ok: true, v: 5, pdf: true, sub: true, ler: true, equipe: true, pdfLer: true } : { ok: false, erro: 'token' }) });
    const { m, ctx, erros } = await celular(b, { receptor, init: u => localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u, leitura: 'leitura-ficticia' })), arg: URL_R });
    await m.click('[data-m="ges"]'); await m.locator('#gesMsg').waitFor();
    if (await m.locator('#gesAtu').count()) await m.click('#gesAtu');
    await m.waitForFunction(() => /token/.test(document.getElementById('gesMsg')?.textContent || ''), null, { timeout: 15000 });
    assert.match(await m.locator('#gesMsg').innerText(), /PASTA_ID/, 'mensagem cita a pasta do receptor');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // pasta do receptor na lixeira do Drive ("config"): a tela manda restaurar antes de criar outra, inteira em 390 px
  async 'CEL-15 pasta na lixeira: restaurar antes de criar outra'(b) {
    const receptor = r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(r.request().method() === 'GET' ? { ok: true, v: 7, pdf: true, sub: true, ler: true, equipe: true, pdfLer: true, chk: true } : { ok: false, erro: 'config' }) });
    const { m, ctx, erros } = await celular(b, { receptor, init: u => localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u, leitura: 'leitura-ficticia' })), arg: URL_R }); await m.setViewportSize({ width: 390, height: 844 });
    await m.click('[data-m="ges"]'); await m.locator('#gesMsg').waitFor(); if (await m.locator('#gesAtu').count()) await m.click('#gesAtu');
    await m.waitForFunction(() => /lixeira/.test(document.getElementById('gesMsg')?.textContent || ''), null, { timeout: 15000 });
    const x = await m.locator('#gesMsg').evaluate(e => ({ t: e.innerText, corta: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1, fora: document.documentElement.scrollWidth > innerWidth }));
    assert.match(x.t, /ou a pasta está na lixeira do Drive: restaure antes de criar outra/); assert.deepEqual([x.corta, x.fora], [false, false]); if (process.env.FOTO) await m.screenshot({ path: process.env.FOTO });
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // Observação da Equipe: atendimento aberto ontem às 23:31 e ainda em andamento à 01:31 aparece também hoje, sem mudar a contagem de abertos
  async 'EQ-01 em andamento de ontem aparece hoje'(b) {
    const { m, ctx, erros } = await celular(b, { hora: '2026-12-18T01:31:00-03:00' });
    await m.evaluate(async () => {
      await VAC_GESTAO._gravar({ dia: '2026-12-17', equipeEm: '2026-12-18T04:00:00Z', equipe: { mt: [], mm: [{ id: 'a-ont', eq: 'EQ1', eqn: 'Seladora Fictícia', ini: '2026-12-17T23:31', tec: 'Técnico Teste', tecId: 'U7', tipo: 'corretiva', _andamento: true }], rt: [] } });
      await VAC_GESTAO._gravar({ dia: '2026-12-18', equipeEm: '2026-12-18T04:00:00Z', equipe: { mt: [], mm: [{ id: 'a-hoje', eq: 'EQ2', eqn: 'Envasadora Fictícia', ini: '2026-12-18T00:10', fim: '2026-12-18T00:40', dur: 30, sit: 'concluida', tec: 'Técnico Teste', tecId: 'U7', tipo: 'corretiva' }], rt: [] } });
    });
    await m.click('[data-m="ges"]'); await m.locator('[data-card="abertas"]').waitFor();
    const abertas = (await m.locator('[data-card="abertas"] strong').innerText()).trim();
    await m.click('#gesTabEquipe'); await m.locator('#gesEquipe').waitFor();
    assert.match(await m.locator('#gesDia').innerText(), /18\/12/);
    const eq = (await m.locator('#gesEquipe').innerText()).replace(/\s+/g, ' ');
    assert.match(eq, /Em andamento desde ontem/i); assert.match(eq, /Seladora Fictícia.*em andamento desde 17\/12 23:31/, eq); assert.match(eq, /Envasadora Fictícia/);
    await m.click('[data-ficha="mm:a-ont"]'); await m.waitForTimeout(300); assert.ok(await m.locator('.ov').count(), 'a ficha abre');
    await m.locator('.ov').first().click({ position: { x: 5, y: 5 } }); await m.click('#gesTabResumo');
    assert.equal((await m.locator('[data-card="abertas"] strong').innerText()).trim(), abertas, 'contagem de abertos não muda'); assert.equal(abertas, '1');
    await m.click('#gesAnt'); await m.click('#gesTabEquipe');
    assert.match((await m.locator('#gesEquipe').innerText()).replace(/\s+/g, ' '), /Seladora Fictícia/, 'continua no dia em que começou');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // ANX-06: PDF de vários atendimentos do mesmo técnico vai para a pasta com o ID (contrato 8)
  async 'ANX-06 PDF de vários atendimentos com ID do técnico'(b) {
    const C = await manutencao(b);
    const r = await C.p.evaluate(async src => {
      const mk = (0, eval)(src), a1 = await mk(0), a2 = await mk(0, a => { a.ini = '2026-12-15T10:00'; a.fim = '2026-12-15T10:30'; });
      await arquivoPdfLista([a1, a2]); const mesmo = window.__pdfs.slice(-1)[0];
      localStorage.setItem('mm.tec', JSON.stringify('Dono do Celular')); localStorage.setItem('mm.tecId', JSON.stringify('U9'));
      const a3 = await mk(0, a => { a.tec = 'Outro Técnico'; a.tecId = 'U8'; }); await arquivoPdfLista([a1, a3]);
      return { mesmo, mistos: window.__pdfs.slice(-1)[0] };
    }, NOVO);
    assert.deepEqual([r.mesmo.pessoa, r.mesmo.pessoaId], ['Técnico Teste', 'U7'], 'mesmo técnico: pasta com o ID');
    assert.deepEqual([r.mistos.pessoa, r.mistos.pessoaId], ['Dono do Celular', 'U9'], 'técnicos diferentes: pasta de quem gerou, com o ID');
    assert.deepEqual(semRuido(C.erros), []); assert.deepEqual(C.externos, []); await C.ctx.close();
  },
  // ANX-06: na ficha da Equipe, o PDF aberto é o mais recente do chamado (o antigo fica no Drive com o nome velho)
  async 'ANX-06 Equipe abre o PDF mais recente'(b) {
    const { receptor } = require('../receptor-sim.cjs'), R = receptor({ TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }), HOJE = '2026-12-18', sub = 'Técnicos/9002 João';
    const at = { a: 'manutencao', v: 1, id: 'ch1', editadoEm: HOJE + 'T09:10:00Z', eq: 'EQ2', eqn: 'Outra Máquina', mf: 'M1', ini: HOJE + 'T06:10', fim: HOJE + 'T06:55', dur: 45, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva' };
    assert.equal(R.post({ token: 'grava', nome: 'item-mm-ch1.json', sub, tipo: 'application/json', conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-mm-ch1', mt: [], mm: [at], rt: [], alteracoes: [], item: { k: 'mm', id: 'ch1', dia: HOJE, editadoEm: at.editadoEm, completo: true } }), item: { k: 'mm', id: 'ch1', dia: HOJE, editadoEm: at.editadoEm } }).ok, true);
    for (const [nome, c] of [[HOJE + '_ENVASADORA-SUL_CHAMADO-CH1.pdf', '%PDF-1.4 antigo'], [HOJE + '_OUTRA-MAQUINA_CHAMADO-CH1.pdf', '%PDF-1.4 novo']]) assert.equal(R.post({ token: 'grava', nome, conteudo: Buffer.from(c).toString('base64'), b64: true, tipo: 'application/pdf', sub }).ok, true);
    const lidos = [], receptorRota = r => { const q = r.request(); let j; if (q.method() === 'GET') j = R.get(); else { const o = JSON.parse(q.postData()); if (o.acao === 'ler' && o.b64) lidos.push(o.nome); j = R.post(o); } return r.fulfill({ contentType: 'application/json', body: JSON.stringify(j) }); };
    const { m, ctx, erros } = await celular(b, { hora: '2026-12-18T10:20:00-03:00', receptor: receptorRota, init: u => localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u, leitura: 'le' })), arg: URL_R });
    await m.click('[data-m="ges"]');
    for (let k = 0; k < 4 && !(await m.locator('#gesTabEquipe').count()); k++) { await m.waitForTimeout(1500); if (!(await m.locator('#gesTabEquipe').count()) && await m.locator('#gesAtu').count()) await m.click('#gesAtu'); await m.locator('#gesTabEquipe').waitFor({ timeout: 6000 }).catch(() => { }); }
    await m.click('#gesTabEquipe');
    await m.locator('#gesEquipe', { hasText: 'Outra Máquina' }).waitFor({ timeout: 15000 }).catch(async e => { throw new Error('equipe: ' + (await m.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400)); });
    await m.click('[data-ficha="mm:ch1"]'); await m.locator('#gesPdf').waitFor(); await m.click('#gesPdf'); await m.waitForFunction(() => true); await m.waitForTimeout(1500);
    assert.deepEqual(lidos, [HOJE + '_OUTRA-MAQUINA_CHAMADO-CH1.pdf'], 'abre o PDF mais recente do chamado');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // ANX-07: palavra longa não alarga a prévia nem corta fotos; foto inteira (contain); quebras de linha do texto ficam; na impressão, 3 fotos por linha
  async 'ANX-07 prévia e impressão com palavra longa'(b) {
    const C = await manutencao(b);
    await C.p.evaluate(async src => { const a = await (0, eval)(src)(12, a => { a.sint = 'Linha 1\nLinha 2\n' + 'X'.repeat(300); a.causa = 'C'.repeat(80); }); window.__a = a; }, NOVO);
    const r = await C.p.evaluate(async () => {
      const box = document.createElement('div'); box.style.cssText = 'width:360px;position:absolute;left:0;top:0'; document.body.appendChild(box);
      box.innerHTML = relHtml(relModelo(__a), [], false, __a.id); const rl = box.querySelector('.rl'), img = rl.querySelector('.ph3 img'), pre = [...rl.querySelectorAll('div')].find(d => /^Sintoma:/.test(d.textContent));
      return { larg: Math.round(rl.getBoundingClientRect().width), sw: rl.scrollWidth, cw: rl.clientWidth, fit: getComputedStyle(img).objectFit, ws: pre ? getComputedStyle(pre).whiteSpace : 'sem bloco', linhas: pre ? Math.round(pre.getBoundingClientRect().height / parseFloat(getComputedStyle(pre).lineHeight)) : 0,
        fotosFora: [...rl.querySelectorAll('.ph3 img')].filter(i => i.getBoundingClientRect().right > rl.getBoundingClientRect().right + 1).length };
    });
    assert.ok(r.larg <= 360 && r.sw <= r.cw + 1, 'prévia não passa da largura · ' + JSON.stringify(r)); assert.equal(r.fotosFora, 0, 'nenhuma foto cortada à direita');
    assert.equal(r.fit, 'contain', 'foto inteira'); assert.equal(r.ws, 'pre-line', 'quebras de linha preservadas'); assert.ok(r.linhas >= 3, 'Sintoma em várias linhas');
    await C.p.evaluate(() => { window.print = () => { }; }); await C.p.evaluate(() => imprimirLista([__a])); await C.p.emulateMedia({ media: 'print' }); await C.p.setViewportSize({ width: 794, height: 1123 });
    const p = await C.p.evaluate(() => { const rl = document.querySelector('#print .rl'), imgs = [...rl.querySelectorAll('.ph3 img')], tops = new Set(imgs.map(i => Math.round(i.getBoundingClientRect().top)));
      return { sw: rl.scrollWidth, cw: rl.clientWidth, porLinha: imgs.length / tops.size, alt: Math.round(imgs[0].getBoundingClientRect().height) }; });
    assert.ok(p.sw <= p.cw + 1, 'impressão sem texto cortado · ' + JSON.stringify(p)); assert.equal(p.porLinha, 3, '3 fotos por linha na impressão'); assert.ok(p.alt >= 160, 'foto com 45 mm na impressão · ' + p.alt);
    assert.deepEqual(semRuido(C.erros), []); await C.ctx.close();
  },
  // ANX-08: PNG transparente vira JPEG com fundo branco (texto escuro continua legível)
  async 'ANX-08 PNG transparente com fundo branco'(b) {
    const C = await manutencao(b);
    const px = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(0), c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#000'; g.font = '40px sans-serif'; g.fillText('Peça X', 60, 150);
      const f = new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'print.png', { type: 'image/png' }); await anexarFotos(a, [f]);
      const bm = await createImageBitmap(await FotoDB.ler(a.fotos[0].id)), k = document.createElement('canvas'); k.width = bm.width; k.height = bm.height; const h = k.getContext('2d'); h.drawImage(bm, 0, 0); return [...h.getImageData(1, 1, 1, 1).data];
    }, NOVO);
    assert.ok(px[0] > 240 && px[1] > 240 && px[2] > 240, 'canto branco · ' + px.join(','));
    assert.deepEqual(semRuido(C.erros), []); await C.ctx.close();
  },
  // ANX-11: o título "Fotos (n)" nunca fica sozinho no fim da página (texto de tamanhos variados empurra as fotos)
  async 'ANX-11 título das fotos junto das fotos'(b) {
    const C = await manutencao(b);
    const r = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(3), ruins = [];
      for (let n = 4; n <= 70; n += 2) {
        a.sint = Array.from({ length: n }, (_, i) => 'Linha de sintoma ' + i).join('\n'); const t = await __img.txt(await gerarPdfLista([a]));
        const pags = t.split(/\/Type \/Page\b(?!s)/).slice(1), p = pags.find(x => x.includes('(Fotos \\(3\\))')); if (!p || !/\/I\d+ Do/.test(p)) ruins.push(n);
      }
      return ruins;
    }, NOVO);
    assert.deepEqual(r, [], 'página com o título "Fotos" sem nenhuma foto, para linhas de sintoma: ' + r.join(','));
    assert.deepEqual(semRuido(C.erros), []); await C.ctx.close();
  },
  // ANX-13: OS da plataforma ("OS-…") sem "OS-OS-" no nome nem "OS OS-" no relatório; equipamento longo não corta o nº da OS
  async 'ANX-13 OS sem prefixo duplicado e sem corte'(b) {
    const C = await manutencao(b);
    const r = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(0, a => { a.osId = 'OS-20261215-AB12'; }), n1 = nomeRelatorio(a), txt = await __img.txt(await gerarPdfLista([a])), h = relHtml(relModelo(a), [], false, a.id);
      a.eq = 'EQL'; const n2 = nomeRelatorio(a); a.osId = '1234'; const n3 = nomeRelatorio(a); a.osId = ''; const n4 = nomeRelatorio(a);
      return { n1, n2, n3, n4, pdfOsOs: /OS OS-/.test(txt), pdfOs: txt.includes('OS-20261215-AB12'), htmlOsOs: /OS OS-/.test(h) };
    }, NOVO);
    assert.match(r.n1, /^2026-12-15_SELADORA-FICTICIA_OS-20261215-AB12_AT-[A-F0-9]+\.pdf$/, r.n1);
    assert.ok(r.n2.includes('_OS-20261215-AB12_AT-') && r.n2.length <= 114, 'equipamento longo: OS inteira · ' + r.n2);
    assert.match(r.n3, /_OS-1234_AT-/, 'OS só com número continua igual'); assert.match(r.n4, /_CHAMADO-[A-Z0-9]{6}\.pdf$/);
    assert.equal(r.pdfOsOs, false, 'PDF sem "OS OS-"'); assert.ok(r.pdfOs, 'PDF com o número da OS'); assert.equal(r.htmlOsOs, false, 'prévia sem "OS OS-"');
    assert.deepEqual(semRuido(C.erros), []); await C.ctx.close();
  },
  // ANX-14: HEIC ou arquivo ilegível: o aviso diz o nome do arquivo e o motivo
  async 'ANX-14 aviso de foto ilegível com o nome'(b) {
    const C = await manutencao(b);
    const r = await C.p.evaluate(async src => {
      const a = await (0, eval)(src)(0), msgs = []; window.toast = t => msgs.push(String(t));
      const res = await anexarFotos(a, [new File([new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 104, 101, 105, 99])], 'IMG_0001.HEIC', { type: 'image/heic' }), new File(['não é imagem'], 'quebrada.jpg', { type: 'image/jpeg' })]);
      return { msgs, falhas: res.falhas };
    }, NOVO);
    assert.equal(r.falhas, 2); assert.match(r.msgs[0], /IMG_0001\.HEIC.*HEIC/, r.msgs[0]); assert.match(r.msgs[1], /quebrada\.jpg/, r.msgs[1]);
    assert.deepEqual(semRuido(C.erros), []); await C.ctx.close();
  },
};

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), so = process.argv.slice(2), falhas = [];
  try {
    for (const [nome, fn] of Object.entries(CASOS)) {
      if (so.length && !so.some(s => nome.startsWith(s))) continue;
      try { await fn(browser); console.log('ok  ', nome); } catch (e) { falhas.push(nome); console.log('FALHA', nome, '·', String(e.message).split('\n')[0]); }
    }
  } finally { await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' caso(s) falharam'); process.exit(1); }
  console.log('consultoria-qa-r3-cel: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });

// Módulos do Linha por perfil + LINHA-INICIO (23/12/2026): a primeira página continua sem rolagem com quem usa o celular identificado.
// Prova, em 360×640, 390×664, 390×844 e 412×915, com a letra do sistema e com a DejaVu do CI, claro e escuro:
//  1. com 4, 2 e 1 módulos de trabalho visíveis (mais o Cadastro, que o perfil sem o campo mostra) e nome comprido no cabeçalho, sem aviso e com UM aviso (Drive desligado, fila de PDFs, outro nome no módulo
//     módulo escondido com dado ou rascunho do Checklist escondido), a tela não rola, nada é cortado, alvos ≥ 48 px e texto ≥ 12 px (dois avisos ou mais podem rolar);
//  2. com um módulo só, a pílula da versão e Dados e envio continuam no menu e abrem.
// Dados fictícios. CAPTURAS=<pasta> grava as telas do menu em 360×640 e 390×844.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), DIA = '2026-11-20', CAP = process.env.CAPTURAS || '';
const TAM = [[360, 640], [390, 664], [390, 844], [412, 915]], DEJAVU = ':root{--f:"DejaVu Sans",sans-serif!important}';
const cel = (op, man, ges, chk, cad) => ({ op, man, ges, chk, ...(cad === undefined ? {} : { cad }), enviar: false });   // sem cad, o Cadastro aparece (Entrega 5a)
const PERFIS = [{ codigo: 'P3', nome: 'Técnico de manutenção', celular: cel(true, true, true, false), ativo: true }, { codigo: 'P4', nome: 'Técnico de manutenção', celular: cel(true, true, true, true), ativo: true }, { codigo: 'P2', nome: 'Especialista de automação', celular: cel(true, false, false, true), ativo: true }, { codigo: 'P1', nome: 'Especialista de automação', celular: cel(false, false, false, true), ativo: true }];
const NOME = 'Maria Aparecida do Nascimento Albuquerque Fictícia', u = (codigo, nome, perfil) => ({ codigo, nome, perfil, turno: 'T1', email: codigo + '@ficticio.teste', ativo: true });
const PESSOAS = [u('0805', NOME, 'P3'), u('0804', NOME, 'P4'), u('0802', NOME, 'P2'), u('0801', NOME, 'P1'), u('0803', 'João Sebastião de Albuquerque Cavalcanti Fictício', 'P4')];
const turno = (id, x = {}) => ({ id, data: DIA, turno: 'T1', operador: NOME, operadorId: '0804', cat: 'C1', lote: 'L1', fechado: false, slots: Array.from({ length: 8 }, (_, i) => ({ de: String(6 + i).padStart(2, '0') + ':00', ate: String(7 + i).padStart(2, '0') + ':00', real: i < 3 ? 40 : null, par: [] })), scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, gel: { itens: {} }, obs: '', ...x });
const atend = (id, x = {}) => ({ id, tec: NOME, tecId: '0804', eq: 'EQ1', mf: '_', mfTxt: 'x', parou: false, tipo: 'corretiva', cond: 'linha', ini: DIA + 'T08:00', fim: DIA + 'T08:30', sint: 's', causa: 'c', acao: 'a', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: DIA + 'T11:00:00.000Z', enviado: false, ...x });
const rotina = id => ({ id, data: DIA, tec: NOME, tecId: '0804', linhas: [{ id: 'l1', cat: 'limpeza', min: 10, ini: '08:00' }], fechada: true, enviado: false });
const varios = (n, f) => Array.from({ length: n }, (_, i) => f('x' + i));
const pend = atend('at9', { sit: 'pendente', fim: '', ini: '2026-11-19T08:00', criadoEm: '2026-11-19T11:00:00.000Z' });
const SEMDRIVE = { 'linha.backup': '{"url":"","token":"","ap":""}' }, DRIVE = { 'linha.backup': { url: 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', token: 'token-ficticio', ap: 'cel1' }, 'linha.bk.auto': { em: DIA } };
const OUTRO = { 'mt.operador': '"João Sebastião de Albuquerque Cavalcanti Fictício"', 'mt.operadorId': '"0803"' };
// o que há nos módulos visíveis (turno aberto, atendimento atrasado); o que está em módulo escondido é um aviso à parte
const MODS = { 4: ['0804', ['op', 'man', 'ges', 'chk', 'cad'], { 'mt.turnos': [turno('t1')], 'mm.atend': [pend] }], 2: ['0802', ['op', 'chk', 'cad'], { 'mt.turnos': [turno('t1')] }], 1: ['0801', ['chk', 'cad'], {}],
  3: ['0805', ['op', 'man', 'ges', 'cad'], { 'mt.turnos': [turno('t1')], 'mm.atend': [pend] }] };
const AVISOS = {
  rascunho: n => n === 3 ? { 'linha.modelos.rascunho': { base: 1, baseEm: '', mudancas: varios(12, i => ({ alvo: 'cil.item', ref: i, tipo: 'campo' })) } } : null,
  nenhum: () => ({}), drive: () => ({ 'linha.bk': { ok: '2026-11-19' } }), fila: () => ({}), outro: n => n === 1 ? null : OUTRO,
  'escondido-enviar': n => n === 4 ? null : n === 2 ? { ...SEMDRIVE, 'mm.atend': varios(12, atend), 'mm.rotinas': varios(3, rotina) } : { ...SEMDRIVE, 'mt.turnos': varios(12, i => turno(i, { fechado: true, fechadoEm: DIA + 'T12:00:00.000Z' })) },
  'escondido-aberto': n => n === 4 ? null : n === 2 ? { ...SEMDRIVE, 'mm.atend': [pend] } : { ...SEMDRIVE, 'mt.turnos': [turno('t1')] },
  'escondido-concluir': n => n === 4 ? null : n === 2 ? { ...SEMDRIVE, 'mm.atend': [{ ...pend, tecId: '0802' }] } : { ...SEMDRIVE, 'mt.turnos': [turno('t1', { operadorId: '0801' })] },
  'escondido-vai': n => n === 4 ? null : n === 2 ? { ...DRIVE, 'mm.atend': varios(12, atend), 'mm.rotinas': varios(3, rotina) } : { ...DRIVE, 'mt.turnos': varios(12, i => turno(i, { fechado: true, fechadoEm: DIA + 'T12:00:00.000Z' })) },
  'escondido-misto': n => n === 4 ? null : n === 2 ? { ...SEMDRIVE, 'mm.atend': [...varios(12, atend), pend], 'mm.rotinas': varios(3, rotina) } : { ...SEMDRIVE, 'mt.turnos': [turno('t1'), turno('t2', { fechado: true, fechadoEm: DIA + 'T12:00:00.000Z' })] }
};
const medir = () => {
  const vl = document.getElementById('vl'), vis = e => !!e.offsetParent, letra = [], tw = document.createTreeWalker(vl, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const n = tw.currentNode, p = n.parentElement; if (n.textContent.trim() && vis(p) && parseFloat(getComputedStyle(p).fontSize) < 12) letra.push(n.textContent.trim().slice(0, 20)); }
  const corte = [...vl.querySelectorAll('*')].filter(e => { if (!vis(e)) return false; const c = getComputedStyle(e);
    return (c.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) || (c.overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1) || (c.webkitLineClamp && c.webkitLineClamp !== 'none'); }).map(e => e.id || e.className || e.tagName);
  const sobre = (() => { const a = document.getElementById('ver').getBoundingClientRect(); return [...document.querySelectorAll('.cab h1,.cab .sub')].some(e => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].some(b => b.right > a.left && b.left < a.right && b.bottom > a.top && b.top < a.bottom); }); })();
  return { rola: document.documentElement.scrollHeight - innerHeight, lat: document.documentElement.scrollWidth - innerWidth, corte, letra, sobre, sub: document.querySelector('.cab .sub').innerText,
    alvos: [...vl.querySelectorAll('button,.lembra')].filter(e => vis(e) && e.id !== 'ver' && e.getBoundingClientRect().height < 48).map(e => e.id || e.dataset.m), mods: [...vl.querySelectorAll('[data-m]')].map(b => b.dataset.m), avisos: [...vl.querySelectorAll('.aviso')].filter(vis).map(e => e.innerText),
    tem: ['ver', 'dia', 'dados', 'lem'].filter(i => !document.getElementById(i)), rolavel: ![document.documentElement, document.body, vl].some(e => getComputedStyle(e).overflowY === 'hidden') };
};
(async () => {
  let app = ''; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser; const falhas = [], erros = [], externos = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 1500)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')()); const base = 'http://127.0.0.1:' + srv.address().port;
    { const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); page.on('pageerror', e => erros.push('plataforma: ' + e.message)); await page.clock.setFixedTime(new Date(DIA + 'T09:00:00Z')); await page.goto(base + '/?demo=1#/portal');
      const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração'); await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
      app = await f.evaluate(([U, P]) => { const D = JSON.parse(JSON.stringify(Cad.D)); D.usuarios = U; D.perfis = P; D.rev = 50; return MT_APP.gerarLinha(D); }, [PESSOAS, PERFIS]); await page.context().close(); }
    const celular = async (n, qual) => { const [id, , dados] = MODS[n], ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (!r.request().url().includes('TESTE-FICTICIO')) externos.push(r.request().url()); return r.abort(); });
      await ctx.clock.install({ time: new Date(DIA + 'T10:20:00-03:00') });
      const ls = { 'linha.instalado': '1', 'linha.eu': id, 'linha.dia': { dia: DIA }, ...dados, ...AVISOS[qual](n) };
      await ctx.addInitScript(s => { sessionStorage.setItem('linha.aberto', '1'); if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); await p.goto(base + '/Linha.html'); await p.locator('.mods2').waitFor(); await p.waitForTimeout(200);
      if (await p.locator('#bkDepois').count()) await p.click('#bkDepois');
      if (qual === 'fila') await p.evaluate(() => { const fa = document.getElementById('filaAlerta'); fa.textContent = '51 PDFs esperando envio ao Drive, 51 há mais de 30 dias. Veja em Dados e envio.'; fa.hidden = false; });
      return { ctx, p }; };

    for (const n of [4, 3, 2, 1]) for (const qual of n === 3 ? ['rascunho'] : Object.keys(AVISOS)) { if (!AVISOS[qual](n)) continue;
      await caso(`${n} módulo(s), nome comprido, aviso: ${qual}`, async () => { const { ctx, p } = await celular(n, qual), ruim = [];
        await p.evaluate(css => { const s = document.createElement('style'); s.id = 'tst'; s.textContent = css; s.media = 'not all'; document.head.appendChild(s); }, DEJAVU);
        for (const tema of ['light', 'dark']) { await p.emulateMedia({ colorScheme: tema }); for (const dv of [false, true]) { await p.evaluate(v => { document.getElementById('tst').media = v ? 'all' : 'not all'; }, dv);
          for (const [w, h] of TAM) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(60); const m = await p.evaluate(medir), t = `${w}×${h} ${tema}${dv ? ' DejaVu' : ''}`;
            if (tema === 'light' && !dv && w === 360) { assert.deepEqual(m.mods, MODS[n][1]); assert.ok(m.sub.startsWith(NOME), 'nome no cabeçalho: ' + m.sub); assert.deepEqual(m.tem, [], 'pílula, Dia, Dados e envio e Abrir direto'); assert.equal(m.avisos.length, qual === 'nenhum' ? 0 : 1, 'um aviso: ' + m.avisos.join(' | ')); }
            if (m.rola > 0) ruim.push(t + ' rola ' + m.rola + ' px'); if (m.lat > 0) ruim.push(t + ' lateral'); if (m.corte.length) ruim.push(t + ' corta ' + m.corte); if (m.alvos.length) ruim.push(t + ' alvo ' + m.alvos); if (m.letra.length) ruim.push(t + ' letra ' + m.letra); if (m.sobre) ruim.push(t + ' texto sob a pílula'); if (!m.rolavel) ruim.push(t + ' overflow hidden');
            if (CAP && !dv && (w === 360 || h === 844) && ['nenhum', 'escondido-enviar', 'outro', 'drive', 'rascunho', 'escondido-concluir', 'escondido-aberto'].includes(qual)) { fs.mkdirSync(CAP, { recursive: true }); await p.screenshot({ path: path.join(CAP, `menu-${n}-${qual}-${w}x${h}-${tema}.png`) }); } } } }
        await ctx.close(); assert.deepEqual(ruim, []); }); }

    await caso('com um módulo só, a pílula abre Sobre a versão e Dados e envio abre', async () => { const { ctx, p } = await celular(1, 'nenhum');
      await p.click('#ver'); await p.locator('#bkm #verT').waitFor(); assert.match(await p.locator('#bkm .vinfo').innerText(), /Linha no celular\s+\d+\.\d+\.\d+/); await p.click('#verFecha');
      await p.click('#dados'); await p.locator('#bkm #pfTroca').waitFor(); assert.match(await p.locator('.pfq').innerText(), new RegExp('Quem usa: ' + NOME)); await p.click('#dFecha'); await ctx.close(); });

    assert.deepEqual(erros, [], 'erro de JavaScript'); assert.deepEqual(externos, [], 'pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
  if (falhas.length) { console.error(falhas.length + ' falha(s):\n' + falhas.join('\n')); process.exit(1); } else console.log('ok linha-inicio-perfil');
})().catch(e => { console.error(e); process.exit(1); });

// CELULAR/index.html · app "Meu Turno" (independente da plataforma). Celular simulado (Pixel 7), relógio fixo no 2º turno de
// 20/11/2026, dados fictícios. Confere: turno da hora, intervalos e plano (hora cheia; sobra de até 30 min junta), parada, scrap em
// tubos sobre produção em mil, gel teórico e "gel na ordem", fechamento sem transformar hora vazia em zero, texto do WhatsApp,
// histórico por período e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../CELULAR/index.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('../plataforma/chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), externos = [], erros = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.clock.install({ time: new Date('2026-11-20T17:20:00-03:00') });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#inicio');

    // 1) início: turno pela hora; lançar abre o turno do dia
    assert.match(await p.textContent('#lancar'), /Lançar (\d\d:\d\d|meu turno)/);
    assert.match(await p.textContent('.tcard'), /2º Turno · 14:30–22:45[\s\S]*20\/11\/2026[\s\S]*Turno ainda sem lançamento/);
    await p.click('#lancar'); await p.waitForSelector('[data-real]');
    await p.focus('#lote'); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), 'lote', 'o foco automático da hora não rouba o campo que a pessoa já tocou');
    const sl = await p.evaluate(() => atual().slots.map(s => `${s.de}-${s.ate}:${planoSlot(atual(), s)}`));
    assert.deepEqual(sl, ['14:30-15:00:28', '15:00-16:00:56', '16:00-17:00:56', '17:00-18:00:56', '18:00-19:00:56', '19:00-20:00:56', '20:00-21:00:56', '21:00-22:45:98'], 'hora cheia; os 45 min finais juntam-se à hora anterior, como no quadro (21:00–22:45 = 98)');
    console.log('ok turno da hora (2º) e intervalos com plano = meta/h × minutos');

    // 2) lançamento: operador, lote, horas, parada, scrap por máquina e gel
    await p.fill('#op', 'Operador (TESTE)'); await p.fill('#lote', '6275188');
    for (const [i, v] of [[0, '14'], [1, '61'], [2, '61'], [3, '28']]) { await p.fill(`[data-real="${i}"]`, v); await p.locator(`[data-real="${i}"]`).dispatchEvent('change'); }
    await p.click('[data-addp="3"]'); await p.fill('#pmin', '25'); await p.click('[data-mot="Falta de material"]'); await p.fill('#pobs', 'rack vazio'); await p.click('#pok');
    await p.click('[data-sm="maq"]'); await p.fill('[data-scm="Tullip B"]', '1150'); await p.locator('[data-scm="Tullip B"]').dispatchEvent('change');
    await p.fill('#gA', '137'); await p.locator('#gA').dispatchEvent('change');
    const r1 = await p.evaluate(() => { const r = resumo(atual()); return { re: r.re, pl: r.pl, pm: r.pm, scrap: r.scrap, pct: +(r.scrapPct * 100).toFixed(3), gT: +r.gT.toFixed(3), falta: r.falta }; });
    assert.deepEqual(r1, { re: 164, pl: 462, pm: 25, scrap: 1150, pct: 0.696, gT: 136.776, falta: 4 }, 'scrap (tubos) sobre produção em mil; gel teórico = 164 mil × 0,834 g');
    console.log('ok lançamento: horas, parada, scrap por máquina (0,70%) e gel teórico 136,8 kg');

    // 3) fechar: horas vazias ficam "não informado" (não zero); texto do WhatsApp
    await p.click('#fechar'); assert.match(await p.textContent('.sheet'), /4 hora\(s\) sem produção informada[\s\S]*não como zero/); await p.click('#fok'); await p.waitForSelector('#waTxt');
    const wa = await p.evaluate(() => txtWA(TURNOS[0]));
    /* 1.1 · WhatsApp no padrão do responsável (07/12/2026): tabela isolada por linha vazia, até 25 colunas, colunas com " | ", só ASCII de
       largura fixa dentro das crases (OK na meta, !! abaixo, - sem dado, hífen na divisória), texto à esquerda e números à direita */
    for (const re of [/^📊 \*LINHA VACUTAINER \| 2º TURNO\*\n📅 20\/11\/2026/, /🔴 \*Plano x meta: 35%\* \(164 de 462 mil\)/, /\*OEE do turno: —\* \(meta —\)\n[^\n]*\*Plano x meta: [^\n]*\nCapacidade: — mil em 8h\d*\nParadas: 25 min\nScrap: 1\.150 tubos \(0,70%\)/,
      /⏱️ \*PARADAS \(min\)\*\n\n```\nMOTIVO +\| MIN\nFalta de material \|  25\n-+\nTOTAL +\|  25\n```\n\n• 17h Falta de material: rack vazio/, /\nTullip B \| 1\.150\n/, /\nReal +\| 137,0 kg\nTeórico +\| 136,8 kg\n/,
      /\n18h +\| +- \| +56 \| -\n/, /\n17h +\| +28 \| +56 \| 🔴\n/, /\n15h +\| +61 \| +56 \| 🟢\n/, /\nTOTAL \| +164 \| +462 \| 🔴\n```\n\nValores em milhares de tubos\./]) assert.match(wa, re);
    const tabelas = [...wa.matchAll(/```\n([\s\S]*?)\n```/g)].flatMap(m => m[1].split('\n'));   /* linhas dentro das três crases */
    assert.ok(tabelas.length > 10 && tabelas.every(l => [...l].length <= 25), 'linhas das tabelas com até 25 caracteres: ' + tabelas.filter(l => [...l].length > 25).join(' | '));
    const fixo = l => /^[\x20-\x7EÀ-ÿ🟢🔴]*$/u.test(l);   /* 3.2.41: só as bolinhas 🟢/🔴 entram na última coluna (pedido do responsável); !! e OK saíram */
    assert.ok(tabelas.every(fixo), 'dentro das tabelas só caracteres de largura fixa (sem "─", sem "—", só as bolinhas): ' + tabelas.filter(l => !fixo(l)).join(' | '));
    assert.ok(tabelas.every(l => !/\| (!!|OK)$/.test(l)), 'o !! e o OK saíram das tabelas');
    assert.ok(tabelas.every(l => !/\d +\d/.test(l)), 'números lado a lado separados por " | ", nunca só por espaço (vira link de telefone)');
    assert.ok([...wa.matchAll(/```/g)].every(m => { const a = wa.slice(Math.max(0, m.index - 2), m.index), b = wa.slice(m.index + 3, m.index + 5); return a === '\n\n' || b === '\n\n'; }), 'linha vazia antes da abertura e depois do fechamento de cada tabela');
    assert.ok([...wa.matchAll(/\n\n```\n[\s\S]*?\n```(\n\n|$)/g)].length === [...wa.matchAll(/```/g)].length / 2, 'cada tabela isolada por linha vazia');
    assert.doesNotMatch(wa, /\t/, 'sem tabulação');
    const vazio = await p.evaluate(() => { const T = novoTurno(TURNOS[0].turno, TURNOS[0].data); return txtWA(T); });   /* nenhuma hora lançada: — no total, nunca 0 */
    assert.match(vazio, /\*Plano x meta: —\* \(— de [\d.,]+ mil\)/); assert.match(vazio, /\nTOTAL \| +- \| +[\d.,]+ \| -\n/, 'total sem hora lançada é -: ' + vazio.split('TOTAL')[1]);
    assert.ok(await p.evaluate(() => document.querySelector('#cv').getContext('2d').getImageData(80, 120, 1, 1).data[3] > 0), 'imagem do WhatsApp desenhada');
    console.log('ok fechamento e texto do WhatsApp (hora vazia como "-", não zero; tabelas no padrão de 25 colunas); imagem desenhada');

    // 3b) mudar a meta e o gel do catálogo na configuração não altera o turno já lançado (catSnap)
    const snap = await p.evaluate(() => { const c = CFG.cats.find(x => x.c === '360060'); c.meta = 100; c.gel = 1; LS.set('cfg', CFG); const r = resumo(TURNOS[0]); const t = txtWA(TURNOS[0]); c.meta = 56; c.gel = 0.834; LS.set('cfg', CFG); return { pl: r.pl, gT: +r.gT.toFixed(3), t: /\*Plano x meta: 35%\* \(164 de 462 mil\)/.test(t) }; });
    assert.deepEqual(snap, { pl: 462, gT: 136.776, t: true }, 'turno lançado mantém a meta e o gel do momento');
    console.log('ok mudar a meta (56 → 100) e o gel depois do fechamento não altera o turno lançado nem o texto do WhatsApp');

    // 4) gel na ordem: 800 tubos × 0,834 g = 667,2 g
    await p.goto(p.url().split('#')[0] + '#gel'); await p.fill('#gq', '800');
    assert.equal(await p.textContent('#gres'), '667,2 g'); await p.fill('#gj', '0,5'); assert.match(await p.textContent('main'), /Falta apontar: 167,2 g/);
    console.log('ok gel na ordem: 667,2 g; falta apontar 167,2 g');

    // 5) histórico por período e sem internet nem erro
    await p.goto(p.url().split('#')[0] + '#historico'); await p.click('[data-hm="periodo"]');
    assert.match(await p.textContent('main'), /Resumo do período · 1 turno\(s\)[\s\S]*164 mil[\s\S]*Falta de material/);
    const per = await p.evaluate(() => txtPeriodo());   /* 1.1 · as tabelas do período no mesmo padrão */
    assert.match(per, /\*Por turno\*\n\n```\nTURNO +\| REAL \| PLANO\n20\/11 T2 \|  164 \|   35%\n```$/, per); assert.match(per, /\nFalta de material \|  25\n/);
    assert.ok([...per.matchAll(/```\n([\s\S]*?)\n```/g)].flatMap(m => m[1].split('\n')).every(l => [...l].length <= 25), 'período: até 25 colunas');
    // 6) "Gerar app com esta configuração": o HTML gerado abre já configurado (aparelho novo e aparelho com configuração antiga)
    await p.goto(p.url().split('#')[0] + '#config'); await p.fill('#cl', 'Linha Exemplo (TESTE)'); await p.fill('[data-cm="0"]', '61'); await p.click('#csv');
    const gerado = await p.evaluate(() => gerarApp());
    assert.ok(gerado.startsWith('<!doctype html>') && gerado.includes('"linha":"Linha Exemplo (TESTE)"') && !gerado.includes('6275188') && !gerado.includes('Operador (TESTE)'), 'HTML gerado com a configuração e sem o histórico');
    const srv2 = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(gerado); }); await new Promise(r => srv2.listen(0, '127.0.0.1', r)); srv2.unref();
    const abrir = async antigo => { const c2 = await browser.newContext({ ...devices['Pixel 7'] }); if (antigo) await c2.addInitScript(() => { if (!localStorage.getItem('mt.cfg')) localStorage.setItem('mt.cfg', JSON.stringify({ linha: 'Antiga', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º', i: '06:00', f: '14:30' }], cats: [{ c: '1', n: 'x', meta: 1, gel: 0 }], maqs: [], motivos: [], scrapGel: [], rev: 1 })); });
      const p2 = await c2.newPage(); await p2.goto('http://127.0.0.1:' + srv2.address().port + '/#inicio'); const r = await p2.evaluate(() => ({ linha: CFG.linha, meta: CFG.cats[0].meta, guardada: JSON.parse(localStorage.getItem('mt.cfg')).linha, versao: /versão \d+\.\d+/.test(document.body.textContent), denovo: gerarApp().includes('Linha Exemplo') })); await c2.close(); return r; };
    const esperado = { linha: 'Linha Exemplo (TESTE)', meta: 61, guardada: 'Linha Exemplo (TESTE)', versao: true, denovo: true };
    assert.deepEqual(await abrir(false), esperado, 'celular novo'); assert.deepEqual(await abrir(true), esperado, 'celular com configuração antiga');
    srv2.close(); console.log('ok "Gerar app com esta configuração": o HTML gerado abre configurado (celular novo ou com configuração antiga), sem levar o histórico');

    assert.deepEqual(externos, [], 'nenhum pedido à internet'); assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok histórico por período; sem internet e sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

// IND-BLOCOS (entrega 15) · Indicadores › Resumo em 4 blocos, todo cartão abre o detalhe e o Gel aparece. Do export à tela do celular, com gabarito escrito à mão.
// Casos: Waste por ordem (moeda sem cotação, mês errado, ganho), Gel (total × disponível, vencidos à parte, prazo de aviso curto, mais de 8 locais, sem dado), plano passado,
// pacote antigo, dia sem dados, claro e escuro, 320 e 360 de largura, sem rede e com a memória do aparelho cheia. Só dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), celular = require('./celular-indicadores-aux.cjs');
const FOTOS = process.env.CAPTURAS || path.resolve(__dirname, '../saida'); fs.mkdirSync(FOTOS, { recursive: true });
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), page = await ctx.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00-03:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && ['oee', 'gel', 'perdas', 'inic', 'equip'].every(k => MOD.data[k] && MOD.data[k].ex), null, { timeout: 60000 });
    const R = await f.evaluate(() => {
      const D0 = MOD.data, com = (k, x) => ({ ...D0[k], erro: null, aviso: null, ex: { ...D0[k].ex, ...x } }), monta = x => { try { MOD.data = { ...D0, ...x }; return MT_APP.pacoteGestao(); } finally { MOD.data = D0; } };
      const t = (dia, oee) => ({ dia, turno: 'T1', oee, oeeMeta: 0.8, boa: 400000, metaOp: 450000, scrap: 500 }), d = (dia, oee) => ({ dia, boa: 800000, metaOp: 900000, scrap: 1000, cap: 800000 / oee, oeeMeta: 0.8 });
      const oee = com('oee', { porDia: [d('2026-11-16', 0.8), d('2026-11-19', 0.5)], porDiaTurno: [t('2026-11-19', 0.5)], planoMes: { mes: '2026-11', atual: 20000000, realizado: 12500000, ritmo: 0.96 } });
      const o = (ordem, muv, x) => ({ ordem, per: '2026-11', catalogo: 'C' + ordem, muv, desvio: -muv, ...x });
      const mes = { per: '2026-11', muv: 5699.5, liquido: 10, meta: 5000 }, perdas = com('perdas', { oficial: 'muv', geradoEm: '2026-11-19T21:30:00.000Z', porMes: [{ per: '2026-10', muv: 1, liquido: 1, meta: 1 }, mes],
        porOrdem: [o('0101', 900), o('102', 2500.25), o('103', -50), o('104', null, { semCambio: true }), o('105', 1200), o('106', 9999, { per: '2026-10' }), o('107', 300)] });
      /* dias = o que o Gel gravou em 18/11; hoje é 20/11: conta a validade. Vence hoje e em 7 dias entram; 8 dias, não; venceu depois da gravação, é vencido */ const b = (lp, validade, dias, kg) => ({ lp, validade, dias, kg }), gel = com('gel', { geradoEm: '2026-11-18T16:05:00', importacoes: [{ tipo: 'ESTOQUE_LP', em: '2026-11-18' }], vencendoAte: 60, vencendo: [b('1', '2026-11-18', 0, 38), b('2', '2026-11-20', 2, 38), b('3', '2026-11-27', 9, 20.5), b('4', '2026-11-28', 10, 38), b('5', '2026-12-28', 40, 38)],
        estoque: { kg: 380, barris: 10, disponivelKg: 247.5, coberturaDias: 12, porLocal: Array.from({ length: 10 }, (_, i) => ({ local: i ? 'LOC' + i : '', kg: i === 9 ? 83 : 33, barris: 1 })) } });
      const P = monta({ oee, perdas, gel }), g = x => monta({ gel: com('gel', x) }).estado.gel;
      return { P, ateReal: D0.gel.ex.vencendoAte, liquido: monta({ perdas: com('perdas', { ...perdas.ex, oficial: 'liquido' }) }).estado.waste, curto: g({ ...gel.ex, vencendoAte: 5 }), velho: g({ ...gel.ex, vencendoAte: undefined }), beira: g({ ...gel.ex, geradoEm: '2026-11-09T08:00:00', vencendoAte: 10 }), fora: g({ ...gel.ex, geradoEm: '2026-11-08T08:00:00', vencendoAte: 10 }), meiaNoite: g({ ...gel.ex, geradoEm: '2026-11-19T23:59:00', vencendoAte: 5 }),
        vazio: g({ importacoes: [], vencendo: [], estoque: { kg: 0, barris: 0, disponivelKg: 0, coberturaDias: null, porLocal: [] } }), semGel: monta({ gel: { erro: 'x' } }).estado.gel, zerado: g({ importacoes: [{}], vencendo: [], estoque: { kg: 0, barris: 0, disponivelKg: 0, coberturaDias: null, porLocal: [] } }),
        semCot: monta({ perdas: com('perdas', { ...perdas.ex, porMes: [{ ...mes, muv: null, meta: null, semCambio: true }] }) }).estado.waste, semMeta: monta({ perdas: com('perdas', { ...perdas.ex, porMes: [{ ...mes, meta: null }] }) }).estado.waste,
        passou: monta({ oee: com('oee', { planoMes: { mes: '2026-11', atual: 100, realizado: 130, ritmo: 1.3 } }) }).estado.plano, semPlano: monta({ oee: com('oee', { planoMes: { mes: '2026-11', atual: null, realizado: 130, ritmo: null } }) }).estado.plano };
    });
    const ok = (nome, v, e) => { assert.deepEqual(v, e, nome); console.log('ok ' + nome); }, E = R.P.estado;
    ok('plano: falta sai da plataforma', E.plano, { mes: '2026-11', atual: 20000000, realizado: 12500000, ritmo: 0.96, falta: 7500000 });
    ok('plano passado e plano sem número', [R.passou.falta, R.semPlano.falta], [-30, null]);
    ok('Waste: diferença, 3 piores só do mês, sem ganho e sem a ordem sem cotação', E.waste, { per: '2026-11', valor: 5699.5, meta: 5000, tipo: 'muv', dif: 699.5, em: '2026-11-19T21:30:00.000Z', semCot: 1, piores: [{ ordem: '102', catalogo: 'C102', valor: 2500.25 }, { ordem: '105', catalogo: 'C105', valor: 1200 }, { ordem: '0101', catalogo: 'C0101', valor: 900 }] });
    ok('Waste líquido ordena pelo desvio; sem meta não há diferença; sem cotação não vira zero', [R.liquido.piores.map(x => [x.ordem, x.valor]), R.semMeta.dif, [R.semCot.valor, R.semCot.dif, R.semCot.semCambio]], [[['103', 50]], null, [null, null, true]]);
    ok('Gel: disponível separado do total, vencimento pela validade na data de hoje, hora do Gel', { ...E.gel, locais: E.gel.locais.length }, { kg: 380, disponivelKg: 247.5, cobertura: 12, em: '2026-11-18T19:05:00.000Z', ate: 60, lim: 7, vencendo: { n: 2, kg: 58.5 }, vencidos: { n: 1, kg: 38 }, locais: 8, outros: { n: 2, kg: 66, barris: 2 } });
    ok('Gel: os locais fecham com o total', E.gel.locais.reduce((s, x) => s + x.kg, 0) + E.gel.outros.kg, 380);
    ok('Gel: prazo curto, export anterior, nunca importado, sem leitura e estoque zerado de verdade', [[R.curto.lim, R.curto.vencendo.n], [R.velho.ate, R.velho.lim], R.vazio, R.semGel, R.zerado.disponivelKg], [[3, 1], [null, 7], null, null, 0]);
    ok('Gel gravado há dias com aviso curto: o que a lista não alcança é ausência, não zero', [R.beira, R.fora, R.meiaNoite].map(x => [x.lim, x.vencendo, x.vencidos && x.vencidos.n]), [[null, null, 1], [null, null, null], [4, { n: 1, kg: 38 }, 1]]);
    ok('a base do Gel publica o prazo do aviso', R.ateReal, 60);

    await celular(browser, '2026-11-20T10:05:00-03:00', async (m, casa, errosCel) => {
      await m.setViewportSize({ width: 320, height: 568 }); let seg = 0;
      const abre = async P => { await m.evaluate(x => VAC_LINHA_QR.aplicar(x), { ...P, geradoEm: new Date(Date.parse('2026-11-20T13:00:00Z') + 1000 * ++seg).toISOString() }); await casa(); await m.click('[data-m="ges"]'); await m.locator('[data-card="gel"]').waitFor(); };
      const tx = async q => (await m.locator(q).innerText()).replace(/\s+/g, ' ').trim(), det = async k => { await m.click(`[data-card="${k}"]`); const t = await tx('#gesDet'); assert.doesNotMatch(t, /NaN|undefined|null|Infinity/); await m.click('#gesDetFecha'); return t; };
      const com = x => { const P = structuredClone(R.P); Object.assign(P.estado, x); return P; };
      await abre(R.P);
      ok('4 blocos, na ordem, com Lotes e trocas dentro', await m.$$eval('.bloco', L => L.map(b => [b.querySelector('h2').textContent, [...b.querySelectorAll('[data-card]')].map(c => c.dataset.card + (c.classList.contains('l') ? '*' : '')).join(' ')])),
        [['Produção', 'oee prod plano* lotes*'], ['Perdas', 'par scrap waste*'], ['Gel', 'gel*'], ['Pendências', 'os acoes abertas*']]);
      const medidas = () => m.evaluate(() => ({ larg: document.documentElement.scrollWidth - innerWidth, toque: [...document.querySelectorAll('[data-card],#gesDet button')].every(b => b.getBoundingClientRect().height >= 44), corta: [...document.querySelectorAll('.card,.card *,#gesDet *')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.className + e.textContent.slice(0, 30)) }));
      for (const [w, h] of [[320, 568], [360, 640]]) for (const tema of ['claro', 'escuro']) { await m.setViewportSize({ width: w, height: h }); await m.evaluate(t => { document.documentElement.dataset.tema = t; }, tema);
        ok(`${w} × ${h} ${tema}: cabe e o toque tem 44 px`, await medidas(), { larg: 0, toque: true, corta: [] });
        for (const k of ['oee', 'plano', 'waste', 'gel', 'acoes']) { await m.click(`[data-card="${k}"]`); const x = await medidas(); assert.deepEqual(x, { larg: 0, toque: true, corta: [] }, `${w} ${tema} ${k}`);
          const c = await m.$$eval('#gesDet h2,#gesDet h3,#gesDet dt,#gesDet dd,#gesDet .msg,#gesDet b,#gesDet em', L => { const lum = s => { const [r, g, b] = s.match(/[\d.]+/g).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, f = lum(getComputedStyle(document.getElementById('gesDet')).backgroundColor); return Math.min(...L.map(e => { const a = lum(getComputedStyle(e).color); return (Math.max(a, f) + 0.05) / (Math.min(a, f) + 0.05); })); });
          assert.ok(c >= 4.5, `contraste ${c} em ${k} ${tema}`); await m.click('#gesDetFecha'); } }
      ok('cartão do Gel: disponível, cobertura e vencimento, sem cor', [await tx('[data-card="gel"]'), /bom|aten|ruim/.test(await m.getAttribute('[data-card="gel"]', 'class'))], ['ESTOQUE DE GEL 247,5 kg disponível em 18/11 16:05 · cobre 12 dias · vencimentos em 20/11: 2 barris vencendo, 1 barril vencido', false]);
      await m.context().setOffline(true);   /* sem rede: tudo o que segue vem do aparelho */
      const g = await det('gel'); for (const q of ['Gel gravado em 18/11 16:05', 'Vencimentos contados em 20/11 10:00', 'Disponível 247,5 kg', 'Cobertura 12 dias', 'Vencendo em até 7 dias 2 barris · 58,5 kg', 'Vencidos 1 barril · 38 kg', 'LOC9 83 kg', 'Sem local 33 kg', 'Outros 2 locais 66 kg']) assert.ok(g.includes(q), q + ' · ' + g); assert.match(g, /SALDO TOTAL POR LOCAL · 380 KG/i);
      const w = await det('waste'); for (const q of ['Waste · 11/2026', 'Waste gravado em 19/11 18:30', 'Diferença R$ 699,50 acima', 'Ordem 102 R$ 2.500,25', 'Ordem 0101 R$ 900,00', '1 ordem sem cotação ficou de fora']) assert.ok(w.includes(q), q + ' · ' + w); assert.doesNotMatch(w, /9\.999|Ordem 107|Ordem 104/);
      const p = await det('plano'); for (const q of ['Plano 20.000.000', 'Feito 12.500.000', 'Falta 7.500.000', 'Ritmo 96%']) assert.ok(p.includes(q), q + ' · ' + p);
      assert.match(await det('acoes'), /Abertas \d+ Atrasadas \d+/); ok('sem rede: Gel, Waste, Plano e Ações abrem com os números do gabarito', true, true);
      await m.click('[data-card="scrap"]'); ok('OEE de 7 dias do calendário; dia sem dado é traço', await m.$$eval('#gesOee7 div', L => L.map(d => [d.children[0].textContent, d.children[2].textContent, d.children[2].className])),
        [['qui 19/11', '50%', 'ruim'], ['qua 18/11', '—', ''], ['ter 17/11', '—', ''], ['seg 16/11', '80%', 'bom'], ['dom 15/11', '—', ''], ['sáb 14/11', '—', ''], ['sex 13/11', '—', '']]); await m.click('#gesDetFecha');
      await m.click('#gesAnt'); for (const k of ['gel', 'waste', 'plano', 'acoes']) { assert.match(await tx(`[data-card="${k}"]`), /—/); assert.match(await det(k), /Só no último dia recebido/); }
      for (const k of ['oee', 'prod', 'scrap', 'par', 'lotes', 'os', 'abertas']) await det(k); ok('dia sem dado: traço, e todo cartão abre e explica', true, true);
      await m.context().setOffline(false);

      const estado = { waste: { per: '2026-11', valor: 4000, meta: 5000, tipo: 'muv' }, plano: { mes: '2026-11', atual: 100, realizado: 60, ritmo: 0.9 } }, V = com(estado); delete V.estado.gel; await abre(V);
      assert.match(await tx('[data-card="gel"]'), /— sem dado/); assert.match(await det('gel'), /Sem dado da plataforma/); assert.match(await det('waste'), /Diferença —.*não trazem este detalhe/); assert.match(await det('plano'), /Falta —.*não trazem este detalhe/); ok('pacote antigo: cartões como antes, Gel "sem dado" e o detalhe diz por quê', true, true);
      await abre(com({ gel: R.curto, plano: R.passou, waste: R.semCot })); assert.match(await det('gel'), /Vencendo em até 3 dias 1 barril.*O Gel avisa com até 5 dias, contados da gravação: o que vence depois não aparece aqui/); assert.match(await det('plano'), /Acima do plano 30/); assert.match(await tx('[data-card="waste"]'), /—/); assert.match(await det('waste'), /Falta a cotação/); ok('prazo curto do Gel, plano passado e mês sem cotação', true, true);
      await abre(com({ gel: { ...R.P.estado.gel, vencendo: { n: 0, kg: 0 }, vencidos: { n: 0, kg: 0 } } })); assert.match(await tx('[data-card="gel"]'), /vencimentos em 20\/11: nenhum$/); await abre(com({ gel: R.beira })); assert.match(await tx('[data-card="gel"]'), /vencimentos em 20\/11: vencendo —, 1 barril vencido$/); await abre(com({ gel: R.fora })); assert.match(await tx('[data-card="gel"]'), /vencimentos em 20\/11: vencendo —, vencidos —$/); { const t = await det('gel'); assert.match(t, /Vencendo — Vencidos —/); assert.match(t, /avisa com até 10 dias, contados da gravação/); } ok('o que o Gel não alcança aparece como traço', true, true);
      { await abre(R.P); await m.clock.setFixedTime(new Date('2026-11-25T10:00:00-03:00')); await casa(); await m.click('[data-m="ges"]'); await m.locator('[data-card="gel"]').waitFor(); assert.match(await tx('[data-card="gel"]'), /disponível em 18\/11 16:05 .*vencimentos em 20\/11: 2 barris vencendo, 1 barril vencido/); ok('aberto 5 dias depois, o cartão diz de quando são o estoque e a contagem', true, true); }
      { const L = structuredClone(R.P.estado.gel), v0 = m.viewportSize(); L.locais[0].local = 'L'.repeat(60); await abre(com({ gel: L })); await m.setViewportSize({ width: 320, height: 568 }); await m.click('[data-card="gel"]');
        const r = await m.evaluate(() => { const s = document.querySelector('.sh'), n = [...s.querySelectorAll('.lista > *, .it')].map(x => x.getBoundingClientRect().right); return [s.scrollWidth <= s.clientWidth, Math.max(...n) <= innerWidth]; }); assert.deepEqual(r, [true, true]); ok('nome de local comprido quebra a linha em 320 px', true, true); await m.goBack(); await m.setViewportSize(v0); }
      await m.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('cheia', 'QuotaExceededError'); }; IDBObjectStore.prototype.put = () => { throw new DOMException('cheia', 'QuotaExceededError'); }; });
      assert.match(await det('gel'), /247,5 kg/); await m.click('#gesTabEquipe'); await m.click('#gesTabResumo'); assert.match(await det('waste'), /3 PIORES/i); ok('memória cheia: a tela continua abrindo os detalhes', true, true);
      if (process.env.CAPTURAS) { await abre(R.P); await m.setViewportSize({ width: 360, height: 640 }); await m.evaluate(() => { document.documentElement.dataset.tema = 'claro'; }); await m.screenshot({ path: path.join(FOTOS, '1x-resumo.png'), fullPage: true }); }
      if (process.env.PACOTE) fs.writeFileSync(process.env.PACOTE, JSON.stringify(R.P));
      assert.deepEqual(errosCel, []);
    });
    assert.deepEqual(erros, []);
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

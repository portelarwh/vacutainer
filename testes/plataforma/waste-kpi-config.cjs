// Plataforma 3.2.22 (Waste 3.1.1) · KPI-CFG: cards em destaque configuráveis por pessoa (03/12/2026).
// Padrão: Custo teórico, Custo real, Desv. estrutura, Efeito quantidade (Desv. empregado), MUV, Desvio Real vs Teórico, nesta ordem.
// Só disposição: os valores dos cards não mudam. Dados fictícios (demonstração); nada é gravado na pasta.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length);
    await f.evaluate(() => { localStorage.removeItem('vac.waste.kpis'); localStorage.setItem('perdas.cor', 'meta'); renderPainel(); });
    const dest = () => f.evaluate(() => [...document.querySelectorAll('#kpis .kpis-d .kpi .l')].map(x => x.textContent.trim()));
    const mais = () => f.evaluate(() => [...document.querySelectorAll('#kpis details .kpi .l')].map(x => x.textContent.trim()));

    // 1) padrão sem nada salvo, na ordem pedida, e maiores que os demais
    assert.deepEqual(await dest(), ['Custo teórico', 'Custo real', 'Desv. estrutura', 'Efeito quantidade', 'MUV', 'Desvio Real vs Teórico']);
    assert.ok((await mais()).includes('Efeito preço') && !(await mais()).includes('MUV'), 'os outros ficam em Mais indicadores');
    const tam = await f.evaluate(() => ({ d: parseFloat(getComputedStyle(document.querySelector('.kpi-d .v')).fontSize), m: parseFloat(getComputedStyle(document.querySelector('details .kpi .v')).fontSize) }));
    assert.ok(tam.d > tam.m, 'destaque maior que os demais ' + JSON.stringify(tam));
    console.log('ok padrão: seis destaques na ordem pedida, maiores que os demais');

    // 2) o valor do card não muda de lugar para lugar
    const v0 = await f.evaluate(() => { const { ords } = filtered(); return { muv: sum(ords, o => o.muv), rvt: sum(ords, o => o.rvt) }; });
    const txt = await f.evaluate(() => Object.fromEntries([...document.querySelectorAll('#kpis .kpi')].map(k => [k.querySelector('.l').textContent.trim(), k.querySelector('.v').textContent.trim()])));
    assert.ok(txt['MUV'] && txt['Desvio Real vs Teórico'] && Number.isFinite(v0.muv));

    // 2b) sentido por escrito onde a cor indica resultado
    const sin = await f.evaluate(() => [...document.querySelectorAll('#kpis .kpi')].filter(k => /^(MUV|Desv\. estrutura|Efeito quantidade)$/.test(k.querySelector('.l').textContent.trim())).map(k => [k.querySelector('.v').className, k.textContent]));
    for (const [c, t] of sin) if (/bad|good/.test(c)) assert.match(t, /▲ Desfavorável|▼ Favorável/);
    assert.ok(!/Desfavorável|Favorável/.test(txt['Custo real'] + ''), 'sem sentido em card neutro');

    // 3) configurar: abrir, subir, tirar e incluir; fica salvo por pessoa (chave vac.waste.kpis)
    await f.click('[data-kpi-cfg]');
    await f.click('[data-kpi-m="5:-1"]');
    assert.deepEqual((await dest()).slice(4), ['Desvio Real vs Teórico', 'MUV'], 'subir troca a ordem');
    await f.click('input[data-kpi-t="Custo real"]');
    await f.click('input[data-kpi-t="Efeito preço"]');
    const d = await dest();
    assert.ok(!d.includes('Custo real') && d[d.length - 1] === 'Efeito preço', 'tirar e incluir: ' + d);
    assert.ok((await mais()).includes('Custo real'));
    const salvo = await f.evaluate(() => JSON.parse(localStorage.getItem('vac.waste.kpis')));
    assert.deepEqual(salvo, d, 'a escolha fica salva');
    console.log('ok configuração: ordem, retirar, incluir e gravar');

    // 4) sobrevive a novo desenho e os valores continuam os mesmos
    await f.evaluate(() => renderPainel());
    assert.deepEqual(await dest(), d);
    const txt2 = await f.evaluate(() => Object.fromEntries([...document.querySelectorAll('#kpis .kpi')].map(k => [k.querySelector('.l').textContent.trim(), k.querySelector('.v').textContent.trim()])));
    assert.deepEqual(txt2, txt, 'valores iguais; só mudou o lugar');

    // 5) restaurar padrão; escolha vazia e escolha inválida
    await f.click('[data-kpi-padrao]');
    assert.equal(await f.evaluate(() => localStorage.getItem('vac.waste.kpis')), null);
    assert.equal((await dest()).length, 6);
    await f.evaluate(() => { localStorage.setItem('vac.waste.kpis', JSON.stringify(['Card que não existe'])); renderPainel(); });
    assert.equal((await dest()).length, 6, 'nomes que não existem mais voltam ao padrão');
    await f.evaluate(() => { localStorage.setItem('vac.waste.kpis', '{lixo'); renderPainel(); });
    assert.equal((await dest()).length, 6, 'valor corrompido volta ao padrão');
    await f.evaluate(() => { localStorage.setItem('vac.waste.kpis', '[]'); renderPainel(); });
    assert.equal((await dest()).length, 0, 'escolha vazia: nenhum destaque');
    assert.equal((await mais()).length >= 15, true, 'tudo em Mais indicadores');
    await f.evaluate(() => { localStorage.removeItem('vac.waste.kpis'); renderPainel(); });
    console.log('ok padrão, escolha vazia e valor inválido');
    // 6) resumo do acumulado no FY (3.2.22): coerente com a última barra do gráfico quando há meta
    const ac = await f.evaluate(() => { const r = document.querySelector('#chAcum'); return { t: r.textContent.replace(/\s+/g, ' '), tem: !!r.querySelector('svg, .bars, *') }; });
    assert.ok(!/NaN|undefined/.test(ac.t), 'sem NaN no resumo: ' + ac.t);
    console.log('ok acumulado FY: ' + ac.t.slice(0, 120));
    const ac2 = await f.evaluate(() => { const c = B.config.meta; B.config.meta = 50; try { _metaMes.clear(); renderPainel(); return document.querySelector('#chAcum').textContent.replace(/\s+/g, ' '); } finally { B.config.meta = c; _metaMes.clear(); renderPainel(); } });
    assert.match(ac2, /FY\d+ até .*MUV .*target .*(acima|dentro) do target.*/, 'resumo com meta: ' + ac2);
    assert.ok(!/NaN|undefined/.test(ac2));
    console.log('ok resumo com target: ' + ac2.slice(0, 160));
    // 7) MUV × target por linha (3.2.23): total = soma do MUV das linhas; sem target cadastrado, sem comparação
    const lm = await f.evaluate(() => { const { ords } = filtered(); return { t: document.querySelector('#chLinhaMeta').textContent.replace(/\s+/g, ' '), muv: sum(ords, o => o.muv) }; });
    assert.ok(!/NaN|undefined/.test(lm.t), 'sem NaN: ' + lm.t);
    assert.ok(/Sem target por linha|Linha MUV Target/.test(lm.t), 'tabela ou aviso: ' + lm.t);
    const lm2 = await f.evaluate(() => { const m0 = window.metasMuv, v0 = window.vacMetaAreaMes, ln = (linhasOpc()[0] || ['-'])[0]; window.metasMuv = () => [{ codigo: 'WASTE-MUV-X', ativo: true, linha: ln, periodo: 'mês', unidade: 'R$' }]; window.vacMetaAreaMes = () => ({ valor: 100 });
      try { _metaMes.clear(); renderPainel(); return document.querySelector('#chLinhaMeta').textContent.replace(/\s+/g, ' '); } finally { window.metasMuv = m0; window.vacMetaAreaMes = v0; _metaMes.clear(); renderPainel(); } });
    assert.match(lm2, /LinhaMUVTargetDiferença% do target/, 'tabela com target: ' + lm2);
    assert.match(lm2, /R\$ 100,00▼ R\$ 164,00/, 'target de R$ 100 por mês no período');
    console.log('ok linha × target: ' + lm2.slice(0, 200));
    assert.ok(!/NaN|undefined/.test(lm2));
    // 8) Sustaining (3.2.24): WASTE-SUS soma ao target MUV da linha
    const su = await f.evaluate(() => { const m0 = window.metasMuv, v0 = window.vacMetaAreaMes, ln = (linhasOpc()[0] || ['-'])[0]; window.metasMuv = () => [{ codigo: 'WASTE-MUV-X', ativo: true, linha: ln, periodo: 'mês', unidade: 'R$' }, { codigo: 'WASTE-SUS-X', ativo: true, linha: ln, periodo: 'mês', unidade: 'R$' }]; window.vacMetaAreaMes = c => ({ valor: /SUS/.test(c) ? 40 : 100 });
      try { _metaMes.clear(); return { m: metaPer(B.rows[0].per), t: (renderPainel(), document.querySelector('#chLinhaMeta').textContent.replace(/\s+/g, ' ')) }; } finally { window.metasMuv = m0; window.vacMetaAreaMes = v0; _metaMes.clear(); renderPainel(); } });
    assert.equal(su.m, 140, 'target do mês = MUV 100 + Sustaining 40'); assert.match(su.t, /R\$ 140,00/); assert.match(su.t, /MUV \+ Sustaining/);
    console.log('ok Sustaining: target = MUV + Sustaining');
    // 9) WASTE-FIX (3.2.29): o Total compara só as linhas com target; Sustaining sem MUV na linha não troca a meta; ausência não vira zero; semáforo só no MUV
    const fx = await f.evaluate(() => {
      const g = { mt: window.metasMuvTodas, ld: window.linhaDe, v: window.vacMetaAreaMes, meta: B.config.meta }, ret = {};
      try {
        window.linhaDe = o => ({ cod: o.cat, nome: o.cat });
        window.metasMuvTodas = () => [{ codigo: 'WASTE-MUV-A', ativo: true, linha: 'A', periodo: 'mês', unidade: 'R$' }];
        window.vacMetaAreaMes = () => ({ valor: 80 });
        ret.orf = susSemMuv().map(m => m.codigo); ret.tab = linhaMetaHtml([{ per: '2026-11', cat: 'A', muv: 100 }, { per: '2026-11', cat: 'B', muv: 50 }]).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
        window.metasMuvTodas = () => [{ codigo: 'WASTE-SUS-A', ativo: true, linha: 'A', periodo: 'mês', unidade: 'R$' }];
        window.vacMetaAreaMes = c => c === 'WASTE-MES' ? null : ({ valor: 40 });
        B.config.meta = 50; _metaMes.clear();
        ret.susMeta = metaPer('2026-11'); ret.susNota = metaNota('2026-11'); ret.susValidas = metasMuv().length;
        ret.rv = [rvtOf({ cT: 10 }), rvtOf({ dSap: 5 }), rvtOf({}), rvtOf({ cR: 12, cT: 10 }), precoDoc({ dEmp: 1 }), precoDoc({ cR: 1, cT: 1 })];
        B.config.meta = 1e12; _metaMes.clear(); renderPainel();
        const cls = n => { const k = [...document.querySelectorAll('#kpis .kpi')].find(x => x.querySelector('.l').textContent.trim() === n); return k ? k.querySelector('.v').className.replace('v', '').trim() : 'ausente' };
        ret.cor = { muv: cls('MUV'), muvPct: cls('MUV %'), efQ: cls('Efeito quantidade'), efP: cls('Efeito preço'), estr: cls('Desv. estrutura') };
        ret.dec = [...document.querySelectorAll('#vkDec .vk-dc .v')].map(x => x.className.replace(/^v\s*/, '').trim());
        B.config.meta = null; _metaMes.clear(); renderPainel();
        ret.semMeta = { muv: cls('MUV'), fy: cls('Acumulado no FY (MUV)') };
      } finally { window.metasMuvTodas = g.mt; window.linhaDe = g.ld; window.vacMetaAreaMes = g.v; B.config.meta = g.meta; _metaMes.clear(); renderPainel(); }
      return ret;
    });
    assert.match(fx.tab, /Total das linhas com target\|R\$\s100,00\|R\$\s80,00\|▲ R\$\s20,00\|125%/, 'total só da linha com target: ' + fx.tab);
    assert.match(fx.tab, /MUV de todas as linhas: R\$\s150,00/, 'o MUV de todas as linhas fica na nota');
    assert.deepEqual(fx.orf, [], 'sem Sustaining órfão quando só há MUV: ' + fx.orf);
    assert.equal(fx.susValidas, 0, 'Sustaining sem MUV na linha não é usado');
    assert.equal(fx.susMeta, 50, 'meta volta à de antes (Configuração), não vira só o Sustaining');
    assert.match(fx.susNota, /Sustaining sem target MUV, não usado: WASTE-SUS-A/);
    assert.deepEqual(fx.rv, [-10, 5, null, 2, null, 0], 'Real vs Teórico: com um custo o outro vale zero (como sempre); sem custo usa o SAP; sem nada é ausência; formato antigo mantém efeito preço 0');
    assert.deepEqual(fx.cor, { muv: 'good', muvPct: 'good', efQ: '', efP: '', estr: '' }, 'semáforo só no MUV, contra a meta: ' + JSON.stringify(fx.cor));
    assert.ok(fx.dec.filter(Boolean).length <= 1 && (fx.dec.filter(Boolean)[0] || 'good') === 'good', 'quadro De onde vem: cor só no MUV ' + JSON.stringify(fx.dec));
    assert.deepEqual(fx.semMeta, { muv: '', fy: '' }, 'sem meta, sem cor');
    console.log('ok WASTE-FIX: total por linha, Sustaining, ausência e semáforo');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    console.log('ok waste-kpi-config');
  } catch (e) { console.log('FALHA ' + (e.stack || e)); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();

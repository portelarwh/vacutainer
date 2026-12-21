// Linha 2.37.0/2.37.1 · Manutenção em 3 passos (proposta aprovada em 18/12/2026). Celular simulado (Pixel 7), app Manutenção, dados fictícios. Prova:
//  1. Novo atendimento abre no passo 1 (Quem e onde) com os 3 passos no topo; só os campos do passo aparecem; o resto fica escondido, não apagado;
//  2. "Falta: …" fica à vista na barra e some quando o passo está completo; Continuar e Voltar não perdem nada; os passos do topo também levam ao passo;
//  3. o passo 3 mostra Salvar e Enviar (o atendimento só sai completo); Salvar volta à lista com "Completo";
//  4. "Ver tudo numa tela" (link no fim da página) mostra tudo como antes; vale só para a tela aberta: não é lembrado ao abrir outro (2.42.0); "Ver passo a passo" volta;
//  5. Recentes: equipamentos e modos de falha usados antes viram botões; um toque preenche o campo;
//  5b. passo 3 como na proposta: modos de falha em botões (lista escondida), peças em botões, Resumo escuro ao vivo, Voltar com texto, Salvar e "Salvar e enviar";
//  6. galeria com nome (não só ícone), botões da barra com altura de toque, nada passa da largura em 360×640; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const html = require('../../scripts/html.cjs').current().text('celular/manutencao');
const CFG = { rev: 1, linha: 'Linha (TESTE)', maqs: [{ c: 'EQ01', n: 'Máquina A (TESTE)' }, { c: 'EQ02', n: 'Máquina B (TESTE)' }, { c: 'EQ03', n: 'Máquina C (TESTE)' }], modos: [{ c: 'MF01', n: 'Desgaste' }, { c: 'MF02', n: 'Ruptura' }, { c: 'MF03', n: 'Folga' }], pessoas: [{ id: '101', n: 'Ana (TESTE)' }, { id: '102', n: 'Beto (TESTE)' }] };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
    await ctx.clock.install({ time: new Date('2026-11-20T10:00:00-03:00') });
    await ctx.addInitScript(c => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('mm.cfg', JSON.stringify(c)); } }, CFG);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    const url = 'http://127.0.0.1:' + srv.address().port + '/#inicio';
    const vis = async s => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible();
    const falta = async () => (await vis('#falta')) ? (await p.textContent('#falta')) : '';
    const passoAtual = () => p.getAttribute('#steps [aria-current="step"]', 'data-passoir');
    await p.goto(url); await p.click('#novo'); await p.waitForSelector('#steps');

    // 1) passo 1
    assert.equal(await p.locator('#steps [data-passoir]').count(), 3, 'três passos no topo');
    assert.equal(await passoAtual(), '1', 'abre no passo 1');
    assert.match(await p.textContent('#steps'), /Quem e onde[\s\S]*Tipo e tempo[\s\S]*O que houve/);
    for (const s of ['#tec', '#eq', '#mfChips', '#bFoto', '#bProx']) assert.ok(await vis(s), s + ' visível no passo 1');
    assert.ok(!(await vis('#mf')) && (await p.locator('#mf').count()) === 1, 'a lista de modos fica na página, escondida (guarda o valor)');
    assert.equal(await p.locator('#mfChips [data-mfrec]').count(), 4, 'todos os 3 modos + Outro viram botões');
    for (const s of ['#tipo', '#cond', '#ini', '#sint', '#acao', '#sit3', '#del', '#bSalvar', '#bEnviar']) assert.ok(!(await vis(s)), s + ' escondido no passo 1');
    assert.ok(await p.evaluate(() => !!document.querySelector('#sint') && !!document.querySelector('#tipo')), 'campos de outros passos continuam na página (escondidos, não apagados)');
    const f1 = await falta(); assert.match(f1, /^Falta:/); assert.match(f1, /técnico/); assert.match(f1, /equipamento/); assert.ok(!/ação feita|durante o serviço/.test(f1), 'no passo 1 só falta o do passo 1: ' + f1);
    console.log('ok passo 1: só Quem e onde à vista, o resto escondido; ' + f1);

    // 2) completar o passo 1 tira o "Falta"; Continuar leva ao passo 2
    await p.selectOption('#tec', '101'); await p.selectOption('#eq', 'EQ01'); await p.click('#mfChips [data-mfrec="MF01"]'); assert.equal(await p.inputValue('#mf'), 'MF01', 'o botão grava na lista escondida'); assert.equal(await p.getAttribute('#mfChips [data-mfrec="MF01"]', 'aria-pressed'), 'true');
    assert.ok(!(await vis('#falta')), 'passo 1 completo: sem "Falta"');
    await p.click('#bProx'); await p.waitForSelector('#tipo');
    assert.equal(await passoAtual(), '2');
    assert.ok(await vis('#tipo') && await vis('#cond') && await vis('#ini') && await vis('#bVolta'), 'passo 2: tipo, durante o serviço, tempo e Voltar');
    assert.ok(!(await vis('#eq')) && !(await vis('#sint')), 'passo 2 esconde equipamento e o que houve');
    assert.match(await falta(), /tipo do atendimento/); assert.match(await falta(), /durante o serviço/);
    await p.click('#bVolta'); await p.waitForSelector('#eq');
    assert.equal(await p.inputValue('#eq'), 'EQ01', 'Voltar não perde o equipamento'); assert.equal(await p.inputValue('#tec'), '101');
    await p.click('#bProx'); await p.waitForSelector('#tipo');
    await p.click('[data-tipo="emergencia"]'); await p.click('[data-cond="linha"]'); await p.click('[data-dur="30"]');
    assert.ok(!(await vis('#falta')), 'passo 2 completo: sem "Falta"');
    console.log('ok passo 2: Continuar/Voltar sem perder nada; "Falta" some quando o passo fecha');

    // 3) passo 3: Salvar e Enviar
    await p.click('#bProx'); await p.waitForSelector('#sint');
    assert.equal(await passoAtual(), '3');
    assert.ok(await vis('#bSalvar') && await vis('#bEnviar') && await vis('#sit3') && await vis('#acao'), 'passo 3: situação, ação, Salvar e Enviar');
    assert.ok(!(await vis('#bProx')), 'sem Continuar no último passo');
    assert.match(await falta(), /ação feita/, 'no passo 3 mostra o que ainda falta: ' + await falta());
    await p.click('[data-passoir="1"]'); await p.waitForSelector('#eq'); assert.equal(await passoAtual(), '1', 'o passo do topo leva ao passo');
    await p.click('[data-passoir="3"]'); await p.waitForSelector('#acao');
    await p.fill('#acao', 'Troca do rolamento'); await p.locator('#acao').dispatchEvent('input');
    assert.ok(!(await vis('#falta')), 'tudo preenchido: sem "Falta"');
    // 3b) como na proposta: Resumo escuro, peças em botões, Voltar com texto, Salvar e "Salvar e enviar"
    assert.ok(await vis('#resumo'), 'Resumo à vista no passo 3');
    const rs = await p.textContent('#resumo'); assert.match(rs, /Máquina A/); assert.match(rs, /Emergência/); assert.match(rs, /Linha parada/); assert.match(rs, /30 min/, 'duração vem do atendimento: ' + rs); assert.ok(!/peça/.test(rs), 'sem troca, sem peça no resumo');
    assert.ok(await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#resumo')).backgroundColor.match(/\d+/g).map(Number); return c[0] < 40 && c[1] < 70 && c[2] < 90; }), 'Resumo escuro');
    assert.match(await p.textContent('#bVolta3'), /Voltar/, 'Voltar com texto'); assert.ok(await vis('#bVolta3'));
    assert.equal((await p.textContent('#bSalvar')).trim(), 'Só salvar'); assert.equal((await p.textContent('#bEnviar')).trim(), 'Salvar e enviar');
    assert.ok(!(await vis('#troca')) && await vis('#pchips [data-troca="1"]'), 'peças: botão "Houve troca" no lugar de Não houve/Houve troca');
    await p.click('#pchips [data-troca="1"]'); await p.waitForSelector('[data-pf=desc]');
    assert.match(await falta(), /peça trocada/, 'troca sem peça: falta a peça');
    await p.fill('[data-pi="0"] [data-pf=cod]', '6204'); await p.fill('[data-pi="0"] [data-pf=desc]', 'Rolamento 6204');
    assert.ok(!(await vis('#falta')), 'peça preenchida: sem "Falta"'); assert.match(await p.textContent('#resumo'), /1 peça/, 'Resumo atualiza ao vivo');
    await p.click('#pAdd'); await p.waitForSelector('[data-pi="1"] [data-pf=desc]');
    assert.ok(await vis('#pchips [data-pedit="0"]'), 'peça pronta vira botão'); assert.match(await p.textContent('#pchips [data-pedit="0"]'), /Rolamento 6204 · 1/);
    assert.ok(!(await vis('[data-pi="0"] [data-pf=desc]')) && await vis('[data-pi="1"] [data-pf=desc]'), 'só a peça em edição mostra os campos');
    assert.ok(!(await vis('#falta')), 'peça vazia extra não gera falta'); assert.match(await p.textContent('#resumo'), /1 peça\b/);
    await p.click('#pchips [data-pedit="0"]'); await p.waitForSelector('[data-pi="0"] [data-pf=desc]'); assert.equal(await p.inputValue('[data-pi="0"] [data-pf=desc]'), 'Rolamento 6204', 'tocar no botão reabre a peça');
    await p.click('#bVolta3'); await p.waitForSelector('#tipo'); assert.equal(await passoAtual(), '2', 'Voltar com texto leva ao passo 2'); await p.click('#bProx'); await p.waitForSelector('#acao');
    await p.click('#bSalvar'); await p.waitForSelector('#novo');
    assert.match(await p.textContent('#toast, .toast'), /Completo/); assert.equal(await p.evaluate(() => AT.length), 1);
    console.log('ok passo 3: Salvar e Enviar só no fim; Salvar volta à lista com "Completo"');

    // 5) recentes
    await p.click('#novo'); await p.waitForSelector('#steps');
    assert.ok(await vis('#eqRec [data-eqrec="EQ01"]'), 'equipamento usado antes vira botão'); assert.equal(await p.locator('#mfChips [data-mfrec]').first().getAttribute('data-mfrec'), 'MF01', 'o modo mais usado vem primeiro');
    assert.equal(await p.locator('#eqRec [data-eqrec]').count(), 1, 'só o que já foi usado');
    await p.click('#eqRec [data-eqrec="EQ01"]'); await p.click('#mfChips [data-mfrec="MF01"]');
    assert.deepEqual(await p.evaluate(() => [AT[0].eq, AT[0].mf]), ['EQ01', 'MF01']); assert.equal(await p.inputValue('#eq'), 'EQ01');
    console.log('ok recentes: um toque preenche equipamento e modo de falha');

    // 6) galeria com nome, alturas de toque e largura em 360×640
    assert.match(await p.textContent('#bGal'), /galeria/i, 'galeria com nome'); assert.match(await p.textContent('#bFoto'), /Foto/);
    await p.setViewportSize({ width: 360, height: 640 });
    for (const passo of ['1', '2', '3']) {
      await p.click(`[data-passoir="${passo}"]`); await p.waitForTimeout(150);
      const m = await p.evaluate(() => ({ chips: [...document.querySelectorAll('.chip')].filter(c => c.offsetParent).map(c => Math.round(c.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth, iw: innerWidth, bar: [...document.querySelectorAll('#barra .btn')].map(b => { const r = b.getBoundingClientRect(); return { h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right) }; }) }));
      assert.ok(m.sw <= m.iw, 'sem rolagem lateral no passo ' + passo); assert.ok(m.chips.every(h => h >= 44), 'botões redondos com altura de toque no passo ' + passo + ': ' + m.chips); assert.ok(m.bar.length >= 2 && m.bar.every(b => b.h >= 48 && b.l >= 0 && b.r <= m.iw), 'barra do passo ' + passo + ': ' + JSON.stringify(m.bar));
      const ps = m.bar.slice().sort((a, b) => a.l - b.l); for (let i = 1; i < ps.length; i++) assert.ok(ps[i].l >= ps[i - 1].r, 'botões da barra não se sobrepõem no passo ' + passo);
    }
    console.log('ok 360×640: barra sem sobreposição, botões ≥ 48 px, sem rolagem lateral');

    // 4) Ver tudo numa tela
    await p.click('[data-passoir="1"]'); await p.click('#passosTog'); await p.waitForSelector('#sint');
    for (const s of ['#tec', '#eq', '#tipo', '#cond', '#ini', '#sint', '#acao', '#sit3', '#bSalvar', '#bEnviar', '#bFoto']) assert.ok(await vis(s), s + ' à vista em "Ver tudo"');
    assert.ok(!(await vis('#steps')), 'sem os passos no modo "Ver tudo"');
    await p.click('#passosTog'); await p.waitForSelector('#steps'); assert.equal(await passoAtual(), '1', 'voltar ao passo a passo recomeça no passo 1');
    await p.click('#passosTog'); await p.waitForSelector('#sint'); assert.ok(!(await vis('#steps')));
    await p.goto(url); await p.click('[data-at]'); await p.waitForSelector('#steps');
    assert.equal(await passoAtual(), '1', 'não é lembrado ao abrir outro: o atendimento volta a abrir passo a passo');
    await p.reload(); await p.waitForSelector('#steps'); assert.ok(!(await vis('#sint')), 'nem ao recarregar');
    assert.equal(await p.evaluate(() => localStorage.getItem('mm.passos')), null, 'nada guardado no celular');
    console.log('ok "Ver tudo numa tela" só nesta tela (não é lembrado ao abrir outro); "Ver passo a passo" volta');

    assert.deepEqual(erros, [], 'nenhum erro de JavaScript');
    console.log('ok nenhum erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

// Entrega 5b · juiz 2 (P1): as janelas .l3-mapamod da Linha 360° dentro da casca. O quadro tem a altura do conteúdo, e 90vh passava da tela: com
// muitas linhas, o Aprovar ficava fora de alcance. Pasta fictícia, letra DejaVu Sans (a do CI, mais larga; onde ela não existir, o sistema usa a que
// tiver). Prova, em 1440×900 e 1366×768:
//  JA1 Propostas de cadastro com 15 e com 50 equipamentos novos: a janela cabe na parte visível, abaixo das barras da casca, rola por dentro, e o
//      Aprovar recebe o clique normal do Playwright (sem force e sem clique por script);
//  JA2 Propostas de modelos com 40 mudanças: o mesmo.
// Só visual: nenhum número muda.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
if (!process.env.CAD_JANELA_FONTE) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'cadjan-')), c = path.join(t, 'fonte.conf');
  try {
    fs.writeFileSync(c, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>/usr/share/fonts</dir><cachedir>${t}/cache</cachedir><match target="pattern"><edit name="family" mode="assign" binding="strong"><string>DejaVu Sans</string></edit></match></fontconfig>`);
    execFileSync(process.execPath, [__filename], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: c, CAD_JANELA_FONTE: '1' } });
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { fs.rmSync(t, { recursive: true, force: true }); }
  return;
}
const assert = require('assert/strict');
const abrirPasta = require('./pasta-ficticia.cjs');
const { K, prop, receber, cadastro, linha } = require('./cad-passo2-ajuda.cjs');
const ok = m => console.log('ok ' + m);
const DEJAVU = "*{font-family:'DejaVu Sans',sans-serif!important}";

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  await p.addStyleTag({ content: DEJAVU });
  let f = await linha(p); await f.addStyleTag({ content: DEJAVU });
  const E = (await cadastro(p)).equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA'), pai = E[0].codigo;
  // a janela e o botão na tela de quem usa: dentro da janela do navegador, abaixo das barras fixas da casca
  const mede = async (caixa, botao) => {
    const fr = await (await f.frameElement()).boundingBox();
    const m = await f.evaluate(([caixa, botao]) => { const d = document.querySelector(caixa + ' .l3-mapamod'), b = document.querySelector(botao), rd = d.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return { dTop: rd.top, dBot: rd.bottom, bTop: rb.top, bBot: rb.bottom, rola: d.scrollHeight > d.clientHeight + 1, fonte: getComputedStyle(b).fontFamily }; }, [caixa, botao]);
    const topo = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vac-topo-fixo')) || (document.querySelector('.topbar') || { offsetHeight: 0 }).offsetHeight);
    const vh = p.viewportSize().height;
    return { ...m, topo, vh, dTop: fr.y + m.dTop, dBot: fr.y + m.dBot, bTop: fr.y + m.bTop, bBot: fr.y + m.bBot };
  };
  for (const [w, h] of [[1440, 900], [1366, 768]]) {
    await p.setViewportSize({ width: w, height: h });
    // JA1) Propostas de cadastro
    for (const n of [15, 50]) {
      const id = '20261115-9099-' + (w === 1440 ? 30 : 40) + n + '-ja' + String(n).padStart(2, '0');
      const P = prop(id, '9099', { novos: Array.from({ length: n }, (_, k) => ['N' + (k + 1), 'Equipamento fictício número ' + (k + 1) + ' da janela', pai]) });
      await receber(f, P);
      await f.evaluate(k => CadProp.abrir(k), K(id)); await f.waitForSelector('#cdLinhas tr[data-cdl="novo:' + (n - 1) + '"]');
      await p.evaluate(() => scrollTo(0, 0)); await f.waitForTimeout(150);
      const m0 = await mede('#cdCaixa', '#cdAprovar'), rot = `${w}×${h}, ${n} novos`;
      assert.match(m0.fonte, /DejaVu/, rot + ': letra DejaVu');
      assert.ok(m0.dTop >= m0.topo - 1 && m0.dBot <= m0.vh + 1, rot + ': a janela cabe na parte visível ' + JSON.stringify(m0));
      assert.ok(m0.rola, rot + ': rola por dentro');
      await f.click('#cdAprovar');   // clique normal: o Playwright rola a janela até o botão e confere que nada o cobre
      await f.waitForFunction(() => /Nada entrou ainda/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
      const m1 = await mede('#cdCaixa', '#cdAprovar');
      assert.ok(m1.bTop >= m1.topo - 1 && m1.bBot <= m1.vh + 1, rot + ': o Aprovar fica na tela ' + JSON.stringify(m1));
      await f.click('#cdCaixa [data-cdfecha]'); await f.locator('#cdCaixa').waitFor({ state: 'detached' });
      ok(`JA1 Propostas de cadastro, ${rot}: a janela cabe (${Math.round(m0.dTop)}–${Math.round(m0.dBot)} de ${m0.vh} px, barras ${Math.round(m0.topo)} px), rola por dentro e o Aprovar recebe o clique normal`);
    }
    // JA2) Propostas de modelos
    const mid = 'PJAN' + w, mud = Array.from({ length: 40 }, (_, k) => ({ alvo: 'cil.item', tipo: 'novo', ref: 'kj' + w + 'x' + k, chave: 'kj' + w + 'x' + k,
      campos: { cat: [null, 'LIM'], o: [null, 'Pergunta fictícia número ' + (k + 1) + ' da janela de modelos'], como: [null, 'Como'], crit: [null, 'Critério'], resp: [null, 'Operador'], min: [null, 4], nivel: [null, 1], gmp: [null, false] } }));
    await f.evaluate(P => vacCelCaixa.receber(P), { a: 'linha-modelos-proposta', v: 1, id: mid, base: await f.evaluate(() => Math.round(+cilBloco(Store.data).rev) || 0), baseEm: '2026-11-15T01:00:00.000Z', geradoEm: '2026-11-15T09:30:00.000Z', porId: '9099', mudancas: mud });
    await f.evaluate(() => ModProp.abrir()); await f.waitForSelector('#mdCaixa');
    if (!(await f.locator('#mdLinhas').count())) await f.click(`#mdCaixa [data-mdrev]`);
    await f.waitForSelector('#mdLinhas tr[data-mdl]'); assert.equal(await f.locator('#mdLinhas tr[data-mdl]').count(), 40);
    await p.evaluate(() => scrollTo(0, 0)); await f.waitForTimeout(150);
    const q0 = await mede('#mdCaixa', '#mdAprovar'), rot = `${w}×${h}, 40 mudanças`;
    assert.ok(q0.dTop >= q0.topo - 1 && q0.dBot <= q0.vh + 1, rot + ': a janela de modelos cabe ' + JSON.stringify(q0)); assert.ok(q0.rola, rot + ': rola por dentro');
    await f.click('#mdAprovar'); await f.waitForSelector('#mdOk', { timeout: 30000 });
    assert.match(await f.locator('#mdOk').innerText(), /40 mudança\(s\) aplicada\(s\)/);
    await f.evaluate(() => { const b = document.getElementById('mdCaixa'); if (b) b.remove(); });
    ok(`JA2 Propostas de modelos, ${rot}: a janela cabe, rola por dentro e o Aprovar recebe o clique normal`);
  }
  assert.deepEqual(erros, [], 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exitCode = 1; });

// Manutenção 0.9 (plataforma 3.2.47): situação em 3 opções, pendências, pontos a corrigir e troca de peça com leitura de código pela câmera.
// Serve o próprio CELULAR/manutencao.html (sem plataforma). Demonstração, dados fictícios. O que prova:
//  P1. situação em 3 botões (Pendente / Concluída sem pendência / Concluída com pendência); padrão = concluída sem pendência;
//  P2. Pendente: motivo (chips); pacote leva motivoPend; texto do WhatsApp e do relatório mostram a situação;
//  P3. Concluída com pendência: abre a folha "Novo ponto a corrigir"; o ponto vai no pacote; sem ponto, o envio é recusado;
//  P4. Início: cartão Pendências (retomar pendente; abrir ponto cria novo atendimento e baixa o ponto);
//  P5. troca de peça: linhas (código, descrição, quantidade); texto `pecas` e pacote `pecasT`; sem peça preenchida, o envio é recusado;
//  P6. ler o código pela câmera (leitor com BarcodeDetector simulado) e sem leitor/câmera (aviso e digitação);
//  P7. atendimento antigo (só texto em `pecas`) abre com a peça migrada; nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = require('../../scripts/html.cjs').current().text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const JSPDF = require('../../scripts/html.cjs').load().text('biblioteca/jspdf');
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [] };
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ1', mf: '', mfTxt: '', parou: false, ini: '2026-12-08T06:10', fim: '2026-12-08T06:50', sint: 'Falha', causa: 'x', acao: 'y', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'equip', criadoEm: '2026-12-08T09:10:00Z', enviado: false, ...o });
// atendimento "antigo": sem comPend/pontos/pecasT, peças só em texto
const ATS = [
  at('p1', { sit: 'pendente', ini: '2026-12-06T08:00', fim: '', sint: 'Vazamento na vedação', criadoEm: '2026-12-06T11:00:00Z', motivoPend: 'peca', osId: '4501234' }),
  at('p2', { eq: 'EQ2', pecas: 'Correia dentada\nRolamento 6204', acao: 'Troca' }),
];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCel = async (op = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
      await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
      if (op.camera) await ctx.addInitScript(() => {
        // leitor simulado: câmera = canvas animado; BarcodeDetector devolve um código fixo
        const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const g = cv.getContext('2d'); g.fillStyle = '#444'; g.fillRect(0, 0, 320, 240); setInterval(() => g.fillRect(0, 0, 1, 1), 50);
        Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => cv.captureStream(10) }, configurable: true });
        window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code', 'code_128']; } async detect() { return [{ rawValue: ' SKF-6204-2RS ' }]; } };
      });
      if (op.semCamera) await ctx.addInitScript(() => { delete window.BarcodeDetector; Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); });
      await ctx.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); } }, [CFG, op.vazio ? [] : ATS]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
      await p.goto(base + '/');
      return { ctx, p };
    };

    // ---------- P1 · três botões ----------
    const { p } = await novoCel({ vazio: true });
    await p.click('#novo'); await p.waitForSelector('#sit3');
    assert.equal(await p.locator('#sit3 button').count(), 3);
    assert.equal(await p.locator('#sit3 button.on').count(), 1); assert.match(await p.textContent('#sit3 button.on'), /sem pendência/);
    assert.equal(await p.evaluate(() => { const a = AT[0]; return a.sit + '|' + a.comPend; }), 'concluida|false');
    ok('situação em 3 botões; padrão = concluída sem pendência');

    // ---------- P2 · pendente + motivo ----------
    await p.click('[data-s3=pend]'); await p.waitForSelector('#motivo');
    assert.equal(await p.locator('#motivo button').count(), 4);
    await p.click('[data-mot=terceiro]'); assert.match(await p.textContent('#motivo .on'), /Aguardando terceiro/);
    let r = await p.evaluate(() => { const a = AT[0], P = pacote(a); return { sit: P.sit, mot: P.motivoPend, comPend: P.comPend, rel: relModelo ? 1 : 0, st: sitTxt(a) }; });
    assert.deepEqual([r.sit, r.mot, r.comPend], ['pendente', 'terceiro', false]); assert.match(r.st, /Pendente · aguardando terceiro/);
    await p.click('[data-mot=terceiro]'); assert.equal(await p.evaluate(() => AT[0].motivoPend), '', 'tocar de novo desmarca o motivo');
    assert.ok(await p.evaluate(() => faltaEnvio(AT[0]).includes('motivo da pendência')));
    ok('pendente: motivo em chips (4), vai no pacote e no texto da situação; toque repetido desmarca');

    // ---------- P3 · concluída com pendência ----------
    await p.click('[data-s3=cpend]'); await p.waitForSelector('#folhaPonto');
    assert.equal(await p.getByRole('dialog').count(), 1);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'pDesc');
    assert.equal(await p.locator('#folhaPonto [data-pt]').count(), 3, 'tipos do ponto: emergência, corretiva, melhoria (sem preventiva)');
    await p.click('#pOk'); assert.equal(await p.locator('#folhaPonto').count(), 1, 'sem descrição não fecha');
    await p.click('#folhaPonto [data-pe=outro]'); await p.selectOption('#pEq', 'EQ2'); await p.click('#folhaPonto [data-pt=melhoria]');
    await p.fill('#pDesc', 'Folga na guia lateral'); await p.click('#pOk'); await p.waitForSelector('#folhaPonto', { state: 'detached' });
    assert.equal(await p.locator('.ptl').count(), 1); assert.match(await p.textContent('.ptl'), /Encaixadora[\s\S]*Folga na guia lateral/);
    r = await p.evaluate(() => { const a = AT[0], P = pacote(a); a.eq = 'EQ1'; return { sit: P.sit, comPend: P.comPend, pontos: P.pontos, mot: P.motivoPend, st: sitTxt(a) }; });
    assert.equal(r.comPend, true); assert.equal(r.mot, ''); assert.equal(r.pontos.length, 1); assert.deepEqual([r.pontos[0].eq, r.pontos[0].tipo, r.pontos[0].desc], ['EQ2', 'melhoria', 'Folga na guia lateral']); assert.ok(r.pontos[0].id);
    assert.equal(r.st, 'Concluído · com pendência');
    await p.click('[data-ptdel="0"]'); assert.equal(await p.evaluate(() => AT[0].pontos.length + '|' + AT[0].comPend), '0|false', 'apagar o último ponto desfaz o "com pendência"');
    await p.click('[data-s3=cpend]'); await p.waitForSelector('#folhaPonto'); await p.click('#pVolta');
    assert.equal(await p.evaluate(() => AT[0].comPend + '|' + AT[0].sit), 'false|concluida', 'Voltar sem criar ponto não deixa "com pendência" vazio');
    await p.evaluate(() => { const a = AT[0]; a.comPend = true; a.pontos = []; });
    assert.ok(await p.evaluate(() => faltaEnvio(AT[0]).includes('ponto a corrigir')), 'com pendência sem ponto: envio recusado');
    ok('concluída com pendência: folha do ponto (3 tipos), validação, equipamento "outro", editar/apagar, Voltar; sem ponto, envio recusado');

    // ---------- P4 · cartão Pendências no Início ----------
    const { p: i } = await novoCel();
    await i.evaluate(() => { const a = AT.find(x => x.id === 'p2'); a.comPend = true; a.pontos = [{ id: 'pt1', eq: 'EQ1', tipo: 'corretiva', desc: 'Apertar grampo do cabeçote', feito: false }]; salvar(); render(); });
    await i.waitForSelector('#pendsTg'); assert.match(await i.textContent('#pendsTg'), /2 pendências/, 'a tela inicial mostra só uma linha'); await i.click('#pendsTg'); await i.waitForSelector('#pends');
    assert.match(await i.textContent('#pends h2'), /Pendências \(2\)/);
    assert.match(await i.textContent('#pends'), /há 2 dias/); assert.match(await i.textContent('#pends'), /Aguardando peça/); assert.match(await i.textContent('#pends'), /Apertar grampo/);
    const total = await i.evaluate(() => AT.length);
    await i.click('[data-abp="p2:pt1"]'); await i.waitForSelector('#sint');
    r = await i.evaluate(() => ({ n: AT.length, novo: AT[AT.length - 1], pt: AT.find(x => x.id === 'p2').pontos[0] }));
    assert.equal(r.n, total + 1); assert.equal(r.novo.sint, 'Apertar grampo do cabeçote'); assert.equal(r.novo.eq, 'EQ1'); assert.equal(r.novo.tipo, 'corretiva'); assert.equal(r.pt.feito, false); assert.equal(r.novo.sit, 'pendente'); assert.deepEqual(r.novo.pontoOrigem, { atendimento: 'p2', ponto: 'pt1' });
    assert.equal(await i.inputValue('#sint'), 'Apertar grampo do cabeçote');
    await i.evaluate(() => { location.hash = 'inicio'; }); await i.waitForSelector('#pends');
    assert.equal(await i.locator('[data-abp="p2:pt1"]').innerText(), 'Retomar');
    await i.click('[data-abp="p2:pt1"]'); await i.waitForSelector('#sint');
    assert.equal(await i.evaluate(() => AT.length), total + 1, 'retomar reutiliza o atendimento');
    await i.click('#del'); await i.waitForSelector('[data-abp="p2:pt1"]');
    assert.equal(await i.locator('[data-abp="p2:pt1"]').innerText(), 'Abrir');
    await i.click('[data-at="p2"]'); await i.click('[data-s3="conc"]');
    await i.evaluate(() => { location.hash = 'inicio'; }); await i.waitForSelector('#pends');
    assert.equal(await i.locator('[data-abp="p2:pt1"]').count(), 0, 'ponto de conclusão sem pendência fica inativo');
    await i.click('[data-ret="p1"]'); await i.waitForSelector('#sit3'); assert.match(await i.textContent('#sit3 button.on'), /Pendente/);
    ok('Início: pendências ativas podem ser retomadas até a conclusão e reaparecem após apagar o atendimento derivado');

    // ---------- P5 · troca de peça ----------
    const { p: t } = await novoCel({ vazio: true });
    await t.click('#novo'); await t.waitForSelector('#troca');
    assert.equal(await t.locator('.peca').count(), 0);
    await t.click('[data-troca="1"]'); await t.waitForSelector('.peca'); assert.equal(await t.locator('.peca').count(), 1);
    assert.ok(await t.evaluate(() => faltaEnvio(AT[0]).includes('peça trocada')), 'houve troca sem peça preenchida: envio recusado');
    await t.fill('[data-pf=cod]', 'ABC-1'); await t.fill('[data-pf=desc]', 'Correia'); await t.fill('[data-pf=qtd]', '2');
    await t.click('#pAdd'); await t.waitForFunction(() => document.querySelectorAll('.peca').length === 2);
    await t.locator('[data-pf=desc]').nth(1).fill('Rolamento');
    r = await t.evaluate(() => { const a = AT[0], P = pacote(a); return { pecas: a.pecas, pecasT: P.pecasT, plist: P.pecas, falta: faltaEnvio(a) }; });
    assert.equal(r.pecas, 'ABC-1 · Correia · x2\nRolamento'); assert.deepEqual(r.pecasT, [{ cod: 'ABC-1', desc: 'Correia', qtd: 2 }, { cod: '', desc: 'Rolamento', qtd: 1 }]); assert.deepEqual(r.plist, ['ABC-1 · Correia · x2', 'Rolamento']);
    assert.ok(!r.falta.includes('peça trocada'));
    await t.click('[data-pdel="0"]'); assert.equal(await t.evaluate(() => AT[0].pecas), 'Rolamento');
    await t.click('[data-troca="0"]'); assert.equal(await t.evaluate(() => AT[0].pecas + '|' + pacote(AT[0]).pecasT.length), '|0', '"Não houve" zera o texto e o pacote');
    ok('troca de peça: linhas código/descrição/quantidade; `pecas` em texto e `pecasT` no pacote; sem peça, envio recusado; "Não houve" limpa');

    // ---------- P6 · ler código pela câmera ----------
    const { p: c, ctx: cc } = await novoCel({ vazio: true, camera: true });
    await c.click('#novo'); await c.waitForSelector('#troca'); await c.click('[data-troca="1"]'); await c.waitForSelector('[data-pler="0"]');
    // o leitor lê e fecha sozinho: com a máquina cheia, já pode ter fechado com o código no campo
    await c.click('[data-pler="0"]'); await c.waitForFunction(() => document.querySelector('#leitor') || document.querySelector('[data-pf=cod]').value);
    if (await c.locator('#leitor').count()) await c.waitForFunction(() => !document.querySelector('#leitor') || document.querySelector('#lV') && document.querySelector('#lV').videoWidth > 0, null, { timeout: 5000 }).catch(() => cc.clock.runFor(500));
    for (let k = 0; k < 10 && await c.locator('#leitor').count(); k++) await cc.clock.runFor(300);
    await c.waitForSelector('#leitor', { state: 'detached' });
    assert.equal(await c.inputValue('[data-pf=cod]'), 'SKF-6204-2RS', 'código lido preenche o campo, sem espaços das pontas'); assert.equal(await c.evaluate(() => AT[0].pecasT[0].cod), 'SKF-6204-2RS');
    await c.evaluate(() => {
      BarcodeDetector.prototype.detect = () => new Promise(resolve => { window.resolverLeitura = resolve });
    });
    await c.click('[data-pler="0"]'); await c.waitForSelector('#leitor');
    for (let k = 0; k < 10 && !(await c.evaluate(() => !!window.resolverLeitura)); k++) await cc.clock.runFor(300);
    assert.ok(await c.evaluate(() => !!window.resolverLeitura));
    await c.click('#lX');
    await c.evaluate(async () => { window.resolverLeitura([{ rawValue: 'DESCARTAR' }]); await Promise.resolve(); });
    assert.equal(await c.inputValue('[data-pf=cod]'), 'SKF-6204-2RS');
    const { p: n } = await novoCel({ vazio: true, semCamera: true });
    await n.click('#novo'); await n.waitForSelector('#troca'); await n.click('[data-troca="1"]'); await n.click('[data-pler="0"]');
    await n.waitForFunction(() => /Digite o código/.test(document.body.innerText)); assert.equal(await n.locator('#leitor').count(), 0, 'sem leitor/câmera: avisa e fecha');
    await n.fill('[data-pf=cod]', 'X-9'); assert.equal(await n.evaluate(() => AT[0].pecasT[0].cod), 'X-9');
    ok('leitor de código: lê pela câmera (simulada) e preenche; sem leitor/câmera avisa e deixa digitar');

    // ---------- P7 · antigo, erros ----------
    const { p: o } = await novoCel();
    await o.click('[data-at="p2"]'); await o.waitForSelector('#troca');
    assert.equal(await o.locator('.peca').count(), 2, 'texto antigo de peças vira duas linhas'); assert.equal(await o.inputValue('[data-pi="0"] [data-pf=desc]'), 'Correia dentada');
    assert.equal(await o.evaluate(() => AT.find(x => x.id === 'p2').pecas), 'Correia dentada\nRolamento 6204', 'texto antigo preservado até editar');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('atendimento antigo abre com as peças migradas; sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

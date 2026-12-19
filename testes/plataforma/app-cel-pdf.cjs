// Linha no celular, Operação 1.3 (plataforma 3.2.41) · PDF do turno e do período sem imprimir (pedido do responsável, 07/12/2026). Celular
// simulado (Pixel 7), app CELULAR/index.html, dados fictícios. Prova:
//  1. "PDF do turno" não abre a impressão (print() não é chamado): monta um PDF válido, salva no celular (download) e abre o compartilhar
//     (navigator.share com o arquivo .pdf);
//  2. o PDF tem o conteúdo do relatório (cabeçalho, KPIs, OEE do turno, hora a hora com paradas, scrap, observações, foto do quadro);
//  3. "WhatsApp · PDF + texto" compartilha o PDF com a mensagem, sem baixar; sem compartilhar (computador) só salva;
//  4. "PDF do período" faz o mesmo para o histórico; acentos saem certos; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const mt = require('../../scripts/html.cjs').current().text('celular/meu-turno');
const saida = path.resolve(__dirname, '../saida'); fs.mkdirSync(saida, { recursive: true });
/* texto do PDF: poppler quando existe; sem ele (CI), lê direto os "(texto) Tj" do próprio PDF, agrupando por linha (y) e ordenando por x */
const pdftext = f => { try { return execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {}
  const raw = fs.readFileSync(f).toString('latin1'), out = [];
  for (const st of raw.split('stream\n').slice(1)) { const L = new Map();
    for (const m of st.matchAll(/ rg ([\d.-]+) ([\d.-]+) Td \(((?:\\.|[^\\)])*)\) Tj ET/g)) { const t = m[3].replace(/\\(\d{3}|.)/g, (_, c) => c.length === 3 ? String.fromCharCode(parseInt(c, 8)) : c), y = Math.round(+m[2]); if (!L.has(y)) L.set(y, []); L.get(y).push([+m[1], t]); }
    for (const y of [...L.keys()].sort((a, b) => b - a)) out.push(L.get(y).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('  ')); }
  return out.join('\n'); };
const temImagem = f => { try { return /jpeg|image/.test(execFileSync('pdfimages', ['-list', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (e) { const r = fs.readFileSync(f).toString('latin1'); return /\/Subtype \/Image/.test(r) && /DCTDecode/.test(r); } };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(mt); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true }), erros = [];
    await ctx.clock.install({ time: new Date('2026-11-20T17:20:00-03:00') });
    await ctx.addInitScript(() => { window.__share = null; window.__print = 0; window.print = () => { window.__print++; };
      navigator.canShare = d => !!(d && d.files && d.files.length); navigator.share = async d => { window.__share = { nomes: d.files.map(f => f.name + ':' + f.type), text: d.text || '' }; }; });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#inicio'); await p.click('#lancar'); await p.waitForSelector('[data-real]');
    const id = await p.evaluate(async () => { const T = atual(); T.operador = 'Ana Líder'; T.lote = '6264985'; T.op = '19457510'; T.obs = 'Atenção: sensor do cap 02 trocado (ação concluída).';
      T.slots.forEach((s, i) => { s.real = i === 1 ? null : 50 + i; });
      T.slots[0].par.push({ min: 12, mot: CFG.motivos[0], motc: codMot(CFG.motivos[0]), maq: CFG.maqs[0], maqc: codMaq(CFG.maqs[0]), obs: 'correia solta' });
      T.scrapTotal = 230;
      const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, 320, 200); g.fillStyle = '#fff'; g.fillRect(20, 20, 120, 80);
      await FotoDB.por('f' + T.id, await new Promise(ok => c.toBlob(ok, 'image/png'))); T.foto = 'f' + T.id; T.fechado = true; T.fechadoEm = new Date().toISOString(); salvarT(); location.hash = 'rel/' + T.id; return T.id; });
    await p.waitForSelector('#pdf');
    assert.match(await p.textContent('#pdf'), /salvar e compartilhar/); assert.equal(await p.locator('#waPdf').count(), 1);

    // 1) PDF do turno: baixa e abre o compartilhar, sem imprimir
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pdf')]); const f1 = path.join(saida, 'app-cel-pdf-turno.pdf'); await dl.saveAs(f1);
    assert.match(dl.suggestedFilename(), /^2026-11-20_TURNO-T\d\.pdf$/);
    await p.waitForFunction(() => window.__share);
    assert.deepEqual(await p.evaluate(() => ({ n: window.__share.nomes.length, tipo: window.__share.nomes[0].split(':')[1], print: window.__print, t: window.__share.text })), { n: 1, tipo: 'application/pdf', print: 0, t: '' }, 'abre o compartilhar com o PDF e não imprime');
    const b = fs.readFileSync(f1); assert.equal(b.slice(0, 5).toString(), '%PDF-'); assert.match(b.slice(-8).toString(), /%%EOF/);
    const tx = pdftext(f1);
    for (const re of [/RELATÓRIO DO TURNO/, /Operador: Ana Líder/, /Lote 6264985 · OP 19457510/, /PRODUZIDO/, /OEE do turno:/, /Hora a hora/, /Perda \(min\)/, /12' Setup[^\n]*correia\s+solta/, /Scrap de tubos\s+230 tubos/, /Observações/, /sensor do cap 02 trocado \(ação concluída\)/, /Foto do quadro/, /Gerado no celular/])
      assert.match(tx, re, 'PDF do turno: ' + re);
    assert.ok(temImagem(f1), 'a foto do quadro está no PDF');
    console.log('ok PDF do turno: baixa, abre o compartilhar com o arquivo .pdf, não imprime; conteúdo e foto conferem (' + b.length + ' bytes)');
    try { execFileSync('pdftoppm', ['-png', '-r', '70', '-f', '1', '-l', '1', f1, path.join(saida, 'app-cel-pdf-turno')]); } catch (e) {}

    // 2) WhatsApp · PDF + texto: compartilha com a mensagem, sem baixar
    await p.evaluate(() => { window.__share = null; let n = 0; document.addEventListener('click', () => {}); window.__dl = 0; const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl++; return o.call(this); }; });
    await p.click('#waPdf'); await p.waitForFunction(() => window.__share);
    const w = await p.evaluate(() => ({ n: window.__share.nomes[0], t: window.__share.text, dl: window.__dl }));
    assert.match(w.n, /^\d{4}-\d{2}-\d{2}_TURNO-.*\.pdf:application\/pdf$/); assert.match(w.t, /DESEMPENHO DO TURNO/); assert.equal(w.dl, 0, 'compartilhar com o texto não baixa o arquivo');
    console.log('ok WhatsApp · PDF + texto: compartilha o PDF com a mensagem, sem baixar');

    // 3) sem compartilhar (computador): só salva
    await p.evaluate(() => { navigator.canShare = undefined; window.__share = null; });
    const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#pdf')]); assert.match(dl2.suggestedFilename(), /\.pdf$/); assert.equal(await p.evaluate(() => window.__share), null);
    await p.waitForFunction(() => [...document.querySelectorAll('.toast')].some(t => /PDF salvo em Downloads/.test(t.textContent)));
    console.log('ok sem compartilhar: o PDF só é salvo (Downloads) e o app avisa');

    // 4) PDF do período
    await p.evaluate(() => { navigator.canShare = d => !!(d && d.files && d.files.length); location.hash = 'historico'; }); await p.waitForSelector('#pPdf');
    const [dl3] = await Promise.all([p.waitForEvent('download'), p.click('#pPdf')]); const f3 = path.join(saida, 'app-cel-pdf-periodo.pdf'); await dl3.saveAs(f3);
    assert.match(dl3.suggestedFilename(), /^\d{4}-\d{2}-\d{2}_PERIODO-.*\.pdf$/); const t3 = pdftext(f3);
    for (const re of [/RELATÓRIO DO PERÍODO/, /1 turno\(s\)/, /Por turno/, /Ana Líder/, /Paradas por motivo/, /% do tempo parado/]) assert.match(t3, re, 'PDF do período: ' + re);
    assert.equal(await p.evaluate(() => window.__print), 0);
    console.log('ok PDF do período: baixa e compartilha, com o por turno e as paradas por motivo');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

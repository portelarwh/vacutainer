// Impressão pela casca (menu Imprimir do navegador, ou Ctrl+P que não chega ao módulo): o quadro do módulo sai inteiro no A4, em todas as páginas do papel.
// Gera o PDF de verdade e procura o último texto do módulo. Precisa de pdftotext e pdfinfo (poppler), como trelatorios. Dados fictícios.
const abrir = require('./pasta-ficticia.cjs'), assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const TELAS = [['oee', 'Módulo Produção', 3], ['equip', 'Módulo Equipamentos', 2], ['portal', 'Módulo Administração', 2], ['perdas', 'Módulo Waste', 1], ['paradas', 'Módulo Paradas', 1], ['inic', 'Módulo Iniciativas / Ações', 1], ['linha', 'Módulo Linha 360°', 1]];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-casca-')), falhas = [], roda = (c, ...a) => execFileSync(c, a, { maxBuffer: 1 << 28 }).toString(); let telas = 0, longas = 0;
/* página comprida: 60 linhas a mais e a última com um texto só dela */
const comprida = f => f.evaluate(() => { document.querySelector('#impTeste')?.remove(); const d = document.createElement('div'); d.id = 'impTeste'; d.innerHTML = Array.from({ length: 60 }, (_, i) => `<p style="margin:0;font:14px/24px Arial">Linha ${i + 1} de texto que quebra em mais linhas quando o papel é mais estreito do que a tela do computador, e por isso cresce. Texto comum repetido para encher a linha inteira do quadro.</p>`).join('') + '<p style="margin:0;font:14px/24px Arial">FIMDOMODULO</p>'; (document.querySelector('main') || document.body).append(d); });
const tem = f => f.evaluate(() => !!document.querySelector('#impTeste')), medida = p => p.evaluate(() => { const q = [...document.querySelectorAll('.module-frame iframe')].find(x => x.getClientRects().length); return [q.clientWidth, q.clientHeight, q.style.cssText]; });
const comeco = P => '1ª folha começa com "' + (P[0] || '').replace(/\s+/g, ' ').trim().slice(0, 160) + '"';
/* o módulo que termina de abrir (cópia do dia, leitura das versões) redesenha a tela e leva embora as linhas do teste: recoloca e refaz, só quando elas saíram mesmo */
async function imprime(f, p, arq, op) {
  for (let k = 0; ; k++) {
    if (!await tem(f)) { await comprida(f); await p.waitForTimeout(900); }
    const antes = await medida(p); await p.pdf({ path: arq, printBackground: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' }, ...op });
    if (!await tem(f) && k < 5) { console.log('   o módulo redesenhou a tela: imprime de novo'); continue; }
    const n = +/Pages:\s+(\d+)/.exec(roda('pdfinfo', arq))[1]; return { antes, n, P: roda('pdftotext', '-layout', arq, '-').split('\f').slice(0, n) }; } }
(async () => {
  for (const [rota, titulo, abas] of TELAS) { if (process.env.SO && !process.env.SO.split(',').includes(rota)) continue; await abrir(rota, titulo, async (f, p, erros) => {
    const L = await f.evaluate(() => vacPagina.abas().map(a => a.id)), usa = [...new Set([L[0], ...L.slice(1).filter((x, i, a) => i % Math.max(1, Math.floor(a.length / 2)) === 0)])].slice(0, abas);
    for (const aba of usa) { const nome = rota + '/' + aba; try {
      await f.evaluate(a => vacPagina.ir(a), aba).catch(() => p.evaluate(h => { location.hash = h; }, '#/' + rota + '?tab=' + aba)); await p.waitForTimeout(1500);
      await comprida(f); await p.waitForTimeout(900); let antes;
      for (const [modo, op] of [['retrato', { format: 'A4' }], ['paisagem', { format: 'A4', landscape: true }], ['do navegador', { preferCSSPageSize: true }]]) { const arq = path.join(process.env.CAPTURAS || dir, nome.replace('/', '-') + '-' + modo.slice(0, 3) + '.pdf'); const r = await imprime(f, p, arq, op), { n, P } = r, T = P.join('\n'), onde = P.findIndex(x => x.includes('FIMDOMODULO')); antes = r.antes;
        assert.ok(onde >= 0, `${modo}: o fim da página não saiu (${n} página(s)); ${comeco(P)}`); for (const i of [1, 20, 40, 60]) assert.ok(new RegExp('Linha ' + i + ' de texto').test(T), `${modo}: falta a linha ${i}`); assert.match(P[0], /SISTEMAS DA LINHA VACUTAINER/, `${modo}: a primeira folha já tem o módulo; ${comeco(P)}`); assert.ok(n - 1 - onde <= 1, `${modo}: ${n - 1 - onde} página(s) em branco no fim`); if (n > 1) longas++; console.log(`   ${nome} ${modo}: ${n} página(s)`); }
      await p.waitForTimeout(900); for (let k = 0; k < 5 && !await tem(f); k++) { antes = (await imprime(f, p, path.join(dir, 'de-novo.pdf'), { format: 'A4' })).antes; await p.waitForTimeout(900); }
      assert.deepEqual(await medida(p), antes, 'a tela volta como estava'); assert.equal(await f.locator('.vds-imp').count(), 0, 'cabeçalho do papel sai da tela');
      await f.evaluate(() => document.querySelector('#impTeste')?.remove()); telas++; console.log('ok ' + nome);
      /* IMP-AVISO: aviso da casca acima do quadro não ocupa a 1ª folha sozinho. O de fila é o de verdade (há reserva neste navegador); os outros dois lugares da casca levam um aviso igual */
      if (rota === 'portal' && aba === usa[0]) { const fila = p.getByText('Há fila pendente nesta pasta'), chave = await p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.reserva.impteste|1'; localStorage.setItem(k, '{}'); return k; });
        try { await p.getByRole('button', { name: 'Atualizar', exact: true }).click(); await fila.waitFor({ timeout: 20000 });
        const folha = async onde => { const { P } = await imprime(f, p, path.join(process.env.CAPTURAS || dir, 'aviso-' + onde + '.pdf'), { format: 'A4' });
          assert.match(P[0], /SISTEMAS DA LINHA VACUTAINER/, `aviso ${onde}: a primeira folha já tem o módulo; ${comeco(P)}`); assert.ok(P.some(x => x.includes('FIMDOMODULO')), `aviso ${onde}: o fim da página não saiu`); assert.ok(!/Há fila pendente|AVISOTESTE/.test(P.join('')), `aviso ${onde}: o aviso da tela não vai para o papel`); };
        await folha('fila'); assert.ok(await fila.isVisible(), 'o aviso continua na tela depois de imprimir');
        for (const [onde, classe] of [['modulo', 'inline-alert error'], ['quadro', 'inline-alert']]) { await p.evaluate(([onde, classe]) => { const e = document.createElement('div'); e.className = classe; e.id = 'avisoTeste'; e.textContent = 'AVISOTESTE'; const q = [...document.querySelectorAll('.module-frame iframe')].find(x => x.getClientRects().length);
            if (onde === 'modulo') document.querySelector('.frames-area').before(e); else q.before(e); }, [onde, classe]); try { await folha(onde); } finally { await p.evaluate(() => document.querySelector('#avisoTeste')?.remove()); } }
        } finally { await p.evaluate(k => localStorage.removeItem(k), chave); }
        await f.evaluate(() => document.querySelector('#impTeste')?.remove()); console.log('ok ' + nome + ' com aviso da casca'); }
    } catch (e) { falhas.push(nome); console.log('FALHA ' + nome + ': ' + e.message.slice(0, 500)); } }
    if (erros.length) { falhas.push(rota + ' erros'); console.log('FALHA erros ' + erros.join(' | ').slice(0, 400)); } }); }
  if (!process.env.SO) { assert.ok(telas + falhas.length >= 6); assert.ok(falhas.length || longas > telas); }
  fs.rmSync(dir, { recursive: true, force: true }); if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exit(1); } console.log('ok impressao-casca');
})().catch(e => { console.error(e); process.exit(1); });

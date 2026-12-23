// Pacote A · A3 (WCAG 2.5.8, tamanho mínimo do alvo): no Equipamentos, todo botão, link, aba e campo clicável tem pelo menos 24 px de área de clique,
// medida como no Gel (gel-toque-tabelas): nos quatro lados, a 11,5 px do centro, o clique ainda cai no próprio alvo. Varre todas as abas, as quatro
// visualizações do Quadro, as seções da ficha, a OS aberta, a gaveta, a parada marcada na Linha do tempo e a janela "Abrir OS", em 1366x768 e 390x844.
// Só o que a WCAG dispensa fica de fora, cada um com o motivo (EXCECOES). Pasta fictícia; sem internet.
const assert = require('assert/strict');
/* exceções da própria WCAG 2.5.8, nada além delas */
const EXCECOES = [
  // "inline": link dentro de uma frase; o tamanho vem da linha do texto
  ['a[href*="cadastros/equipamentos"]', 'em linha: "… cadastro da Administração · Editar na Administração ↗", no meio do texto do cabeçalho da ficha'],
  ['.sec2 > .small > a', 'em linha: "Evento do Paradas … · abrir na origem ↗", no meio da descrição da origem da OS'],
  ['p a[data-ir="am"]', 'em linha: "Padrões AM/TPM (ver os padrões)", dentro da frase das seções vazias'],
];
const ALVOS = 'a[href],button,[role=button],[role=tab],select,input:not([type=hidden]),textarea,summary';
require('./pasta-ficticia.cjs')('equip', 'Módulo Equipamentos', async (f, p, erros) => {
  await f.waitForFunction(() => typeof Store !== 'undefined' && Store.data && eqs().length);
  const telas = await f.evaluate(() => [...ABAS.flatMap(([a]) => a === 'saude' ? VIZ.map(([v]) => ({ tab: a, viz: v })) : [{ tab: a }])]);
  const falhas = [], vistos = new Set(); let medidos = 0;
  for (const [w, h] of [[1366, 768], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h });
    const subs = await f.evaluate(() => { App.tab = 'equip'; App.eq = eqs()[0].codigo; render(); return [...new Set([...document.querySelectorAll('[data-fsub]')].map(x => x.dataset.fsub))]; });
    assert.ok(subs.length >= 5, 'seções da ficha: ' + subs);
    const lista = [...telas, ...subs.map(s => ({ tab: 'equip', fsub: s })), { tab: 'os', osSel: true }, { tab: 'saude', viz: 'quadro', gav: true }, { tab: 'saude', viz: 'tempo', tls: true }, { tab: 'os', janela: true }];
    for (const t of lista) {
      const r = await f.evaluate(async ({ t, ALVOS, EXC }) => {
        document.querySelectorAll('.mod-bg').forEach(x => x.remove());
        App.tab = t.tab; App.gav = null; App.osSel = null; App.tlSel = ''; if (t.viz) App.viz = t.viz; App.eq = t.fsub ? eqs()[0].codigo : null; if (t.fsub) App.fsub = t.fsub;
        if (t.osSel) App.osSel = Store.data.os[0] && Store.data.os[0].id; render();
        if (t.gav) { App.gav = document.querySelector('[data-eqgav]').dataset.eqgav; render(); }
        if (t.tls) document.querySelector('[data-tls]').click();
        if (t.janela) formOS(null, {});
        await new Promise(r => setTimeout(r, 120));
        /* com a gaveta ou a janela aberta, só o que está nela pode ser clicado */
        const raiz = document.querySelector('.mod-bg') || (t.gav && document.querySelector('.gav')) || document.body, W = document.documentElement.clientWidth, o = { n: 0, mau: [], gav: !!document.querySelector('.gav'), tls: !!document.querySelector('.tl-pn') };
        for (const b of raiz.querySelectorAll(ALVOS)) {
          const cs = getComputedStyle(b); if (b.closest('.vac-dup') || b.disabled || cs.pointerEvents === 'none' || cs.visibility === 'hidden' || EXC.some(s => b.matches(s))) continue;
          b.scrollIntoView({ block: 'center', inline: 'center' }); const q = b.getBoundingClientRect(); if (!q.width || !q.height) continue; o.n++;
          const cx = q.x + q.width / 2, cy = q.y + q.height / 2;
          for (const [dx, dy] of [[-11.5, 0], [11.5, 0], [0, -11.5], [0, 11.5]]) {
            const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= innerHeight) continue;
            const e = document.elementFromPoint(x, y); if (e === b || b.contains(e)) continue;
            if (e && b.dataset.tls && e.classList.contains("tl-hit") && e.dataset.tls === b.dataset.tls) continue;   /* área extra de clique da mesma parada (elemento à parte, por baixo das barras: equip-tl-vizinhas) */
            o.mau.push((b.tagName.toLowerCase() + '.' + String(b.className).trim().replace(/\s+/g, '.')).replace(/\.$/, '') + (Object.keys(b.dataset)[0] ? '[' + Object.keys(b.dataset)[0] + ']' : '') + ' "' + (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 24) + '" ' + Math.round(q.width) + 'x' + Math.round(q.height) + ' → ' + (e ? e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\s+/)[0] : 'nada')); break;
          }
        }
        return o;
      }, { t, ALVOS, EXC: EXCECOES.map(x => x[0]) });
      if (t.gav) assert.ok(r.gav, 'a gaveta abriu'); if (t.tls) assert.ok(r.tls, 'a parada ficou marcada');
      medidos += r.n; const nome = w + ' ' + t.tab + (t.viz ? '/' + t.viz : '') + (t.fsub ? '/' + t.fsub : '') + (t.osSel ? '/OS' : '') + (t.gav ? '/gaveta' : '') + (t.tls ? '/parada' : '') + (t.janela ? '/Abrir OS' : '');
      for (const m of r.mau) { const k = w + ' ' + m.replace(/ \d+x\d+ .*/, ''); if (!vistos.has(k)) { vistos.add(k); falhas.push(nome + ': ' + m); } }
    }
  }
  assert.ok(medidos > 600, 'alvos medidos: ' + medidos);
  assert.deepEqual(falhas, [], 'alvos com menos de 24 px:\n' + falhas.join('\n'));
  assert.deepEqual(erros, []);
  console.log('ok Equipamentos: ' + medidos + ' alvos medidos em 1366x768 e 390x844, todos com 24 px de área de clique (exceções em linha: ' + EXCECOES.length + ')');
}).catch(e => { console.error(e.message || e); process.exit(1); });

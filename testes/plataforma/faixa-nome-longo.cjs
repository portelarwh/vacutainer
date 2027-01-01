// SESSAO-SEM-FIM: a pergunta "Você ainda é Fulano?" com nome comprido. Em tela larga o nome encurta com reticências dentro da barra do topo, e o nome completo fica na dica; em tela estreita a
// tira abaixo da barra mostra o nome inteiro, em mais de uma linha. Os botões ficam sempre à mostra e a pergunta não cobre nada. Pessoas fictícias, relógio adiantado, sem internet.
const assert = require('assert/strict'), comLogin = require('./login-util.cjs'), { senha } = comLogin, falhas = [];
/* cada tela é conferida mesmo depois de outra falhar */
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + String(e.message).slice(0, 900)); } };
const turno = (codigo, inicio, f) => ({ codigo, nome: codigo, ativo: true, vigencias: [{ de: '2020-01-01', ate: null, inicio, fim: f, dias: [0, 1, 2, 3, 4, 5, 6] }] });
const TELAS = [[1440, 900], [1366, 768], [1251, 768], [1024, 768], [768, 1024], [360, 640], [320, 568]];
(async () => {
  for (const [i, nome] of ['Maximiliana Fictícia Vasconcellos-Albuquerque', 'Bartolomeu Fictício Sobrenomemuitocompridosemespacoalgum'].entries()) await comLogin(async X => {
    const { p, ctx, id, pin, entrou } = X, P = nome.split(' '), curto = P[0] + ' ' + P.at(-1), f = await X.adm();
    await id(f, '7101'); await pin(f, '#vlP1', '4829'); await entrou('7101'); await p.evaluate(() => { location.hash = '#/relatorios'; }); await ctx.clock.fastForward(5 * 3600e3); await p.locator('.turno-faixa:visible').waitFor({ timeout: 8000 });
    for (const [w, h] of TELAS) await caso(`${P[0]}, ${w}x${h}`, async () => {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/faixa-${i + 1}-${w}x${h}.png` });
      const s = await p.evaluate(() => {
        const t = [...document.querySelectorAll('.turno-faixa')].find(e => e.offsetParent), q = e => e.getBoundingClientRect(), a = q(t), b = q(document.querySelector('.topbar')), m = q(document.querySelector('main')), n = t.querySelector('strong'), barra = t.classList.contains('turno-barra');
        const cruza = c => c.width && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1, corta = e => e.scrollWidth > e.clientWidth + 1;
        const fala = t.querySelector('span'), texto = [...fala.childNodes].at(-1), r = document.createRange(); r.selectNodeContents(texto); const fimDaFala = r.getBoundingClientRect();   /* o "?" */
        return { barra, texto: fala.innerText.replace(/\s+/g, ' ').trim(), dica: n.title, longeDoMenu: q(fala).left - q(document.querySelector('.sidebar-collapse')).right >= 8, encurta: corta(n), reticencias: getComputedStyle(n).textOverflow === 'ellipsis', perguntaInteira: !corta(fala) && fimDaFala.right <= q(t.querySelector('button')).left + 1, nomeLargo: !barra || q(n).width >= 168,
          lugar: barra ? a.top >= b.top && a.bottom <= b.bottom : a.top >= b.bottom - 1 && a.bottom <= m.top + 1, cobre: [...document.querySelectorAll('.breadcrumb,.search-trigger,.top-actions,.mobile-menu,main')].filter(e => cruza(q(e))).map(e => e.className || e.tagName),
          botoes: [...t.querySelectorAll('button')].map(x => { const c = q(x); return !corta(x) && c.width >= 44 && c.height >= 42 && c.left >= 0 && c.right <= innerWidth && x.contains(document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2)); }), rola: document.documentElement.scrollWidth > innerWidth };
      });
      const barra = w > 1250; assert.deepEqual(s, { barra, texto: `Você ainda é ${curto}?`, dica: nome, longeDoMenu: true, encurta: barra, reticencias: barra, perguntaInteira: true, nomeLargo: true, lugar: true, cobre: [], botoes: [true, true], rola: false });
    });
  }, { muda: B => { const c = B.cad; c.usuarios.push({ codigo: '7101', nome, perfil: 'ADMIN_TESTE', ativo: true, senha: senha('4829') }); c.turnos = [turno('T1', '06:00', '14:30'), turno('T2', '14:30', '23:00'), turno('T3', '23:00', '06:00')]; }, hora: '2026-11-17T10:00:00Z' });
  if (falhas.length) process.exitCode = 1; else console.log('ok faixa-nome-longo');
})().catch(e => { console.error(e); process.exit(1); });

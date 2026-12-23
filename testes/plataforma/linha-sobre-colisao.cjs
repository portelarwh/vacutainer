// Entrega 4 · Task 4 (22/12/2026) · a marca das operações do modo sobre (viaSobre:1) não se confunde com a da limpeza (op.sobre={por,dia}, CIL-08).
// Pasta fictícia (OPFS), sessão real e relógio fixo; dados fictícios; sem internet. Prova:
//  a) o Líder (sem "configurar") muda o dia de uma limpeza que outra pessoa já tinha mudado; a 1ª gravação falha (arquivo em uso) e a
//     operação fica na fila com op.sobre da limpeza; a nova tentativa grava a mudança (não é recusada como "modo sobre"), com a Linha 360°
//     na página normal e com ela aberta por cima do Equipamentos (modo sobre);
//  b) fila guardada antes da troca de nome (operação do modo sobre com sobre:1, número): vale como viaSobre. Sem "configurar", espera na
//     fila quem pode (rodada final, E3), com um aviso, e o resto da fila grava; com "configurar", grava; o "Colocar no mapa" antigo não cria
//     um segundo ponto quando o equipamento já tem um. A fila não trava.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const conectar = require('./conectar-pasta.cjs'), quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
const ok = m => console.log('ok ' + m);
const ARQUIVOS = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">', i0 = html.indexOf(INICIO) + INICIO.length, { bases } = JSON.parse(html.slice(i0, html.indexOf('</textarea>', i0)).replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
const quem = { LIDER: ['9201', 'Líder Fictício'], PROC: ['9202', 'Processo Fictício'], TEC: ['9203', 'Técnico Fictício'] };
for (const [perfil, [codigo, nome]] of Object.entries(quem)) bases.cad.usuarios.push({ codigo, nome, perfil, turno: 'T1', ativo: true, paginaInicial: '(do perfil)' });
bases.linha.cil = { feitos: [] };
const LINHA = 'Módulo Linha 360°', EQUIP = 'Módulo Equipamentos';
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/`, browser = await chromium.launch(require('./chromium.cjs')()), erros = [], externos = [];
  const entrar = (pg, p) => pg.evaluate(([id, nome]) => { const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', nome); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); }, quem[p]);
  const quieto = f => f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
  async function linha(pg, url) { await pg.goto(url); const f = await quadro(pg, LINHA); await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.dir && Store.baseFound, null, { timeout: 60000 }); return f; }
  async function abrir(p) {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), pg = await c.newPage();
    await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await pg.clock.setFixedTime(new Date('2026-12-09T14:00:00-03:00')); pg.on('pageerror', e => erros.push(e.message)); pg.on('dialog', d => d.accept());
    await pg.addInitScript(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }); }); await pg.goto(base);
    await pg.evaluate(async B => { const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await raiz.getDirectoryHandle('00. Bases', { create: true }); for (const [n, t] of B) { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } }, Object.entries(ARQUIVOS).filter(([id]) => bases[id]).map(([id, n]) => [n, JSON.stringify(bases[id])]));
    await pg.goto(base + '#/oee'); await conectar(pg, 'Somente-Ficticio'); await entrar(pg, p); return { c, pg };
  }
  const ler = pg => pg.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle('linha360-base.json')).getFile()).text()); });
  /* "outra estação": muda o arquivo por fora, com revisão nova */
  const outra = (pg, fn, a) => pg.evaluate(async ([fn, a]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), h = await d.getFileHandle('linha360-base.json'), b = JSON.parse(await (await h.getFile()).text()); (0, eval)('(' + fn + ')')(b, a); b.rev++; b.revId = 'outra-' + b.rev; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, [fn.toString(), a]);
  const avisos = f => f.evaluate(() => { const t = [...document.querySelectorAll('#toasts .toast')].map(x => x.textContent); document.querySelectorAll('#toasts .toast').forEach(x => x.remove()); return t; });
  try {
    // a) Líder: 1ª gravação falha com op.sobre da limpeza na fila; a nova tentativa grava (página normal e modo sobre)
    {
      const { c, pg } = await abrir('LIDER'); let f = await linha(pg, base + '#/linha');
      assert.deepEqual(await f.evaluate(() => [fmPode('configurar'), cilSoMover()]), [false, true], 'Líder: sem configurar, só muda o dia');
      await f.evaluate(() => { ir('cil'); App.cil.sub = 'agenda'; render(); }); await f.waitForSelector('#cilCal');
      const K = await f.evaluate(() => cilCalAgora().dias.filter(x => x.dia > '2026-12-09').flatMap(x => x.L).filter(c => c.tipo === 'semana' && !c.porque && c.i.diaSemana == null && c.i.vezes === 1 && c.dia !== '2026-12-11').map(c => c.key));
      assert.ok(K.length >= 2, 'duas limpezas semanais para mudar');
      const mov = (b, [k, dia, em]) => { b.cil.movidas = b.cil.movidas || []; const [item, periodo, de, n] = k.split('|'); b.cil.movidas.push({ id: k, item, periodo, de, n: +n, dia, sig: 'semana:1::', ativo: true, porId: '9202', por: 'Processo Fictício', em }); };
      for (const [i, modo] of [[0, 'página normal'], [1, 'modo sobre']]) {
        /* Processo Fictício já tinha escolhido 12/12 (antes): a mudança do Líder passa por cima, com aviso (op.sobre da limpeza) */
        await outra(pg, mov, [K[i], '2026-12-12', '2026-12-09T16:59:00.000Z']);
        /* a base fica "em uso" até o teste soltar: no modo sobre, só depois de a sobreposição abrir (uma nova tentativa automática no meio, ao trocar
           de página, gravaria antes e a fila chegaria vazia ao modo sobre) */
        await f.evaluate(() => { window.__esc = Store.escrever; window.__emUso = true; Store.escrever = async function (obj, dir, nome) { if (!dir && !nome && window.__emUso) throw new Error('arquivo em uso'); return window.__esc.apply(this, arguments); }; });
        assert.equal(await f.evaluate(k => cilMover(k, '2026-12-11'), K[i]), true);
        await f.waitForFunction(() => !Store.saving && /arquivo em uso/.test(Store.lastErr || ''), null, { timeout: 20000 });
        const op = await f.evaluate(() => { const o = Store.queue.find(cilOpMover); return o && { sobre: o.sobre, viaSobre: o.viaSobre }; });
        assert.ok(op && op.sobre && op.sobre.por === 'Processo Fictício' && !op.viaSobre, 'a operação ficou na fila com op.sobre da limpeza: ' + JSON.stringify(op));
        if (modo === 'página normal') await f.evaluate(() => { window.__emUso = false; }); await avisos(f);
        let fl = f;
        if (modo === 'modo sobre') {
          await pg.evaluate(() => { location.hash = '#/equip'; }); const fe = await quadro(pg, EQUIP); await fe.waitForFunction(() => typeof App !== 'undefined' && typeof render === 'function', null, { timeout: 60000 });
          await pg.evaluate(() => window.vacAppHost.sobrepor('linha', 'foco=EQ03&sobre=1', 'equip'));
          fl = await (await pg.locator('.module-sobre iframe[title="' + LINHA + '"]').elementHandle({ timeout: 30000 })).contentFrame();
          await fl.waitForFunction(() => App.sobre === 'EQ03' && !!document.querySelector('#l3Sobre'), null, { timeout: 20000 });
          assert.equal(await fl.evaluate(() => Store.queue.filter(cilOpMover).length), 1, 'mesmo quadro, mesma fila');
          await fl.evaluate(() => { window.__emUso = false; });
        }
        await f.evaluate(() => { Store.escrever = window.__esc; });
        await fl.evaluate(() => Store.save()); await quieto(fl);
        const b = await ler(pg), m = b.cil.movidas.filter(x => x.id === K[i]);
        assert.deepEqual(m.map(x => [x.dia, x.porId]), [['2026-12-11', '9201']], modo + ': a mudança do Líder foi gravada');
        const av = (await avisos(fl)).join(' | ');
        assert.match(av, /Processo Fictício tinha escolhido 12\/12/, modo + ': aviso de que passou por cima');
        assert.doesNotMatch(av, /não mudou de dia|Seu perfil não permite/, modo + ': não foi recusada');
        if (modo === 'modo sobre') {
          await pg.locator('.module-sobre .sobre-fechar').click(); await pg.waitForFunction(() => !document.querySelector('.module-sobre') && !window.vacAppHost.sobre(), null, { timeout: 10000 });
          await fl.waitForFunction(() => !App.sobre && !document.body.classList.contains('l3-sobre'), null, { timeout: 10000 });
        }
        ok('a ' + modo + ': o Líder grava a mudança de dia depois de uma falha, com op.sobre da limpeza na fila (sem recusa de modo sobre)');
      }
      await c.close();
    }
    // b) fila guardada antes da troca de nome: operação do modo sobre com sobre:1 (número)
    const injeta = (f, ops) => f.evaluate(async ops => { clearTimeout(Store.t); for (const o of ops) { o._pasta = Store.origem || ''; o.id = o.qid = uid('op'); o.em = new Date().toISOString(); o.por = user() || ''; Store.queue.push(o); } Store.cache();
      for (let i = 0; i < 50; i++) { const m = await Store.fila.minhas(); if (ops.every(o => (m || []).some(x => x.qid === o.qid && x.sobre === o.sobre))) return true; await new Promise(r => setTimeout(r, 100)); } return false; }, ops);
    {
      const { c, pg } = await abrir('TEC'); let f = await linha(pg, base + '#/linha');
      assert.deepEqual(await f.evaluate(() => [fmPode('configurar'), cilGrava()]), [false, true], 'Técnico: grava, sem configurar');
      const b0 = await ler(pg), p2 = b0.pontos.find(p => p.id === '2'), p1 = b0.pontos.find(p => p.id === '1');
      assert.ok(await injeta(f, [{ k: 'ponto', it: { id: '2', x: 11, y: 22 }, sobre: 1 }, { k: 'ponto', it: { id: '1', nome: 'Nome do Técnico' } }]), 'fila durável com sobre:1');
      const aud0 = b0.auditoria.length;
      const espera = async () => { await f.waitForFunction(() => !Store.saving && Store.queue.length === 1 && /esperam/.test(Store.lastErr || ''), null, { timeout: 20000 }); };
      await pg.reload(); f = await linha(pg, base + '#/linha'); await espera();
      const b = await ler(pg);
      assert.deepEqual([b.pontos.find(p => p.id === '2').x, b.pontos.find(p => p.id === '2').y], [p2.x, p2.y], 'sem configurar, o mover antigo do modo sobre não entra');
      assert.equal(b.pontos.find(p => p.id === '1').nome, 'Nome do Técnico', 'o resto da fila grava'); assert.notEqual(p1.nome, 'Nome do Técnico');
      { const A = b.auditoria.slice(aud0); assert.ok(A.some(a => a.k === 'ponto' && String(a.ref) === '1') && !A.some(a => a.k === 'ponto' && String(a.ref) === '2'), 'a auditoria registra só o que valeu: ' + JSON.stringify(A)); }
      assert.deepEqual(await f.evaluate(() => Store.queue.map(o => [o.k, o.it.id, o.viaSobre, o.sobre])), [['ponto', '2', 1, undefined]], 'o mover espera na fila (marca antiga vira viaSobre)');
      await f.waitForFunction(() => /aguardando/.test(document.querySelector('#toasts').textContent), null, { timeout: 8000 });
      const av = await avisos(f); assert.equal(av.filter(t => /aguardando/.test(t)).length, 1, 'um aviso só: ' + av.join(' | ')); assert.ok(!av.some(t => /Seu perfil não permite/.test(t)), 'não é recusa');
      await pg.reload(); f = await linha(pg, base + '#/linha'); await espera();
      assert.equal(await f.evaluate(() => Store.queue.length), 1, 'continua esperando depois de recarregar');
      // quem pode configurar entra no mesmo navegador: o que esperava grava
      await entrar(pg, 'PROC'); await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      const b2 = await ler(pg), q2 = b2.pontos.find(p => p.id === '2');
      assert.deepEqual([q2.x, q2.y], [11, 22], 'com configurar, o mover que esperava grava');
      ok('b sem configurar: a operação antiga do modo sobre (sobre:1) espera na fila, com um aviso; o resto da fila grava e a auditoria só registra o que valeu; quem pode configurar grava depois');
      await c.close();
    }
    {
      const { c, pg } = await abrir('PROC'); let f = await linha(pg, base + '#/linha');
      assert.equal(await f.evaluate(() => fmPode('configurar')), true, 'Processo configura');
      const n0 = (await ler(pg)).pontos.length;
      assert.ok(await injeta(f, [{ k: 'ponto', it: { id: '2', x: 12, y: 23 }, sobre: 1 },
        { k: 'local', it: { id: 'pt-legado' }, ponto: { id: 'pt-legado', x: 30, y: 30, fluxo: 'comum', tipo: 'equipamento', equipamentos: [] }, rotulo: 'Equipamento', area: null, registro: null, sobre: 1, soSemLocal: 'EQ03' },
        { k: 'vinculo', cod: 'EQ03', ponto: 'pt-legado', seLivre: true, sobre: 1 },
        { k: 'ponto', it: { id: '1', nome: 'Nome do Processo' } }]), 'fila durável com sobre:1');
      await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      const b = await ler(pg), p2 = b.pontos.find(p => p.id === '2');
      assert.deepEqual([p2.x, p2.y], [12, 23], 'com configurar, o mover antigo grava');
      assert.equal(b.pontos.find(p => p.id === '1').nome, 'Nome do Processo');
      assert.equal(b.pontos.length, n0, 'o "Colocar no mapa" antigo não cria um segundo ponto: EQ03 já tem o Ponto 2');
      assert.deepEqual(b.pontos.filter(p => (p.equipamentos || []).map(String).includes('EQ03')).map(p => p.id), ['2'], 'EQ03 continua só no Ponto 2');
      assert.equal(await f.evaluate(() => Store.queue.length), 0);
      ok('b com configurar: o mover antigo grava; o "Colocar no mapa" antigo não duplica o ponto; a fila não trava');
      await c.close();
    }
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
    console.log('linha-sobre-colisao: ok');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA linha-sobre-colisao:', e); process.exitCode = 1; });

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
const SO = process.env.COLISAO_SO, faz = k => !SO || SO.split(',').includes(k);   /* só umas partes (depuração): a,b,c,d,e,f,g,h */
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
    /* lida no instante em que a página troca o arquivo, a base responde NotReadableError ou NotFoundError. A leitura do teste pega o arquivo de novo e tenta outra vez só
       nesses dois: até 5 s no primeiro e 0,5 s no segundo (por contagem de 50 ms: o relógio da página é fixo). Arquivo que some de verdade, ou outro erro, reprova */
    await pg.addInitScript(() => { window.__lerFirme = async ler => { const resta = { NotReadableError: 100, NotFoundError: 10 }; for (;;) try { return await ler(); } catch (e) { if (!(resta[e.name]-- > 0)) throw e; await new Promise(r => setTimeout(r, 50)); } }; });
    await pg.addInitScript(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }); }); await pg.goto(base);
    await pg.evaluate(async B => { const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await raiz.getDirectoryHandle('00. Bases', { create: true }); for (const [n, t] of B) { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } }, Object.entries(ARQUIVOS).filter(([id]) => bases[id]).map(([id, n]) => [n, JSON.stringify(bases[id])]));
    await pg.goto(base + '#/oee'); await conectar(pg, 'Somente-Ficticio'); await entrar(pg, p); return { c, pg };
  }
  const ler = pg => pg.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return JSON.parse(await __lerFirme(async () => (await (await d.getFileHandle('linha360-base.json')).getFile()).text())); });
  /* "outra estação": muda o arquivo por fora, com revisão nova */
  const outra = (pg, fn, a) => pg.evaluate(async ([fn, a]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), h = await d.getFileHandle('linha360-base.json'), b = JSON.parse(await __lerFirme(async () => (await (await d.getFileHandle('linha360-base.json')).getFile()).text())); (0, eval)('(' + fn + ')')(b, a); b.rev++; b.revId = 'outra-' + b.rev; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, [fn.toString(), a]);
  const avisos = f => f.evaluate(() => { const t = [...document.querySelectorAll('#toasts .toast')].map(x => x.textContent); document.querySelectorAll('#toasts .toast').forEach(x => x.remove()); return t; });
  try {
    // a) Líder: 1ª gravação falha com op.sobre da limpeza na fila; a nova tentativa grava (página normal e modo sobre)
    if (faz('a')) {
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
    const injeta = (f, ops) => f.evaluate(async ops => { clearTimeout(Store.t); for (const o of ops) { o._pasta = Store.origem || ''; o._base = (Store._lida || {}).baseId || ''; o.id = o.qid = uid('op'); o.em = new Date().toISOString(); o.por = user() || ''; Store.queue.push(o); } Store.cache();
      for (let i = 0; i < 50; i++) { const m = await Store.fila.minhas(); if (ops.every(o => (m || []).some(x => x.qid === o.qid && x.sobre === o.sobre))) return true; await new Promise(r => setTimeout(r, 100)); } return false; }, ops);
    if (faz('b')) {
      const { c, pg } = await abrir('TEC'); let f = await linha(pg, base + '#/linha'); await quieto(f);   /* a gravação da abertura acabou: a fila injetada fica inteira na fila */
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
      // 5 · a espera não é recusa: fica na fila durável, não está entre as confirmadas e não tem aviso de "não gravado"; o selo do topo não é o vermelho
      assert.deepEqual(await f.evaluate(async () => [(await Store.fila.minhas()).filter(o => o.viaSobre).length, (await Store.fila.confirmadas()).filter(o => o.viaSobre).length]), [1, 0], 'espera: na fila durável, fora das confirmadas');
      assert.ok(!(await avisos(f)).some(t => /não gravad/.test(t)), 'espera não é avisada como recusa');
      assert.deepEqual(await f.evaluate(() => { const t = document.querySelector('#stBase'); return [/gravação pendente/.test(t.textContent), /aguardando/.test(t.textContent)]; }), [false, true], 'topo: espera prevista, sem o selo vermelho');
      // quem pode configurar entra no mesmo navegador: o que esperava grava
      await entrar(pg, 'PROC'); await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      const b2 = await ler(pg), q2 = b2.pontos.find(p => p.id === '2');
      assert.deepEqual([q2.x, q2.y], [11, 22], 'com configurar, o mover que esperava grava');
      ok('b sem configurar: a operação antiga do modo sobre (sobre:1) espera na fila, com um aviso; o resto da fila grava e a auditoria só registra o que valeu; quem pode configurar grava depois');
      await c.close();
    }
    if (faz('b')) {
      const { c, pg } = await abrir('PROC'); let f = await linha(pg, base + '#/linha'); await quieto(f);   /* como no caso acima: com a gravação da abertura em curso, a fila injetada já saía gravada antes de o teste olhar */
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
      // rodada final (Important 1): a recusada não volta pelo R-01 numa gravação a mais
      const fixo = JSON.stringify((await ler(pg)).pontos);
      await f.evaluate(() => Store.save()); await quieto(f);
      assert.equal(await f.evaluate(async () => Store.perdidas(await Store.ler())), 0, 'a recusada não volta como perdida');
      assert.equal(await f.evaluate(() => Store.queue.length), 0); assert.equal(JSON.stringify((await ler(pg)).pontos), fixo, 'a base não muda');
      ok('b com configurar: uma gravação a mais não traz de volta o "Colocar no mapa" recusado');
      await c.close();
    }
    // c) rodada final (Important 1): recusada no modo sobre, com "configurar", sai da fila durável e das confirmadas (R-01 não a devolve); aviso de qual
    //    operação não valeu; a perdida de verdade continua voltando; espera (sem configurar) não é recusa (ver b)
    if (faz('c')) {
      const { c, pg } = await abrir('PROC'); let f = await linha(pg, base + '#/linha'); await quieto(f);
      const perd = () => f.evaluate(async () => Store.perdidas(await Store.ler())), conf = () => f.evaluate(async () => (await Store.fila.confirmadas()).filter(o => o.viaSobre && (o.k === 'local' || o.cod === 'EQ92')).length);   /* as recusadas (o vínculo seLivre do Colocar valeu sem mudar nada: fica, está na auditoria) */
      const colocar = (cod, pt) => [{ k: 'local', it: { id: pt }, ponto: { id: pt, x: 40, y: 40, fluxo: 'comum', tipo: 'equipamento', equipamentos: [] }, rotulo: 'Equipamento', area: null, registro: null, viaSobre: 1, soSemLocal: cod },
        { k: 'vinculo', cod, ponto: pt, seLivre: true, viaSobre: 1 }];
      const grava = async () => { await f.evaluate(() => Store.save()); await quieto(f); };
      // 1 · duas estações: a outra já pôs EQ91 no Ponto 1; o Colocar no mapa desta é recusado
      await outra(pg, b => { const p = b.pontos.find(p => p.id === '1'); p.equipamentos = [...(p.equipamentos || []), 'EQ91']; });
      await avisos(f); assert.ok(await injeta(f, colocar('EQ91', 'pt-c1'))); await grava();
      const b1 = JSON.stringify((await ler(pg)).pontos);
      assert.ok(!JSON.parse(b1).some(p => p.id === 'pt-c1'), 'nenhum ponto novo');
      const av1 = await avisos(f); await grava();
      assert.deepEqual([await perd(), await conf(), await f.evaluate(() => Store.queue.length)], [0, 0, 0], '1 · duas estações: a recusada não volta');
      assert.ok(av1.some(t => /EQ91/.test(t) && /não gravad/.test(t) && /outra estação/i.test(t)), 'aviso: qual operação não valeu e por quê: ' + av1.join(' | '));
      assert.equal(JSON.stringify((await ler(pg)).pontos), b1, 'a base não muda');
      ok('c1 duas estações: o Colocar no mapa recusado (soSemLocal) avisa, sai da fila e das confirmadas; uma gravação a mais não o traz de volta');
      // 2 · vínculo a um ponto que não está mais na planta (desativado por outra estação)
      const pid = (await ler(pg)).pontos.map(p => p.id).find(id => !['1', '2'].includes(id) && !/^pt-/.test(id));
      await outra(pg, (b, id) => { b.pontos.find(p => p.id === id).ativo = false; }, pid);
      await avisos(f); assert.ok(await injeta(f, [{ k: 'vinculo', cod: 'EQ92', ponto: pid, viaSobre: 1 }])); await grava();
      const av2 = await avisos(f); await grava();
      assert.deepEqual([await perd(), await conf(), await f.evaluate(() => Store.queue.length)], [0, 0, 0], '2 · vínculo recusado não volta');
      assert.ok(av2.some(t => /EQ92/.test(t) && /desativado/.test(t)), 'aviso do vínculo recusado: ' + av2.join(' | '));
      assert.ok(!(await ler(pg)).pontos.some(p => (p.equipamentos || []).includes('EQ92')), 'EQ92 fica sem local');
      ok('c2 vínculo a ponto fora da planta: recusado com aviso; uma gravação a mais não o traz de volta');
      // 3 · F5 entre a recusa e a gravação seguinte
      await outra(pg, b => { const p = b.pontos.find(p => p.id === '1'); p.equipamentos = [...(p.equipamentos || []), 'EQ93']; });
      assert.ok(await injeta(f, colocar('EQ93', 'pt-c3'))); await grava();
      await pg.reload(); f = await linha(pg, base + '#/linha'); await pg.waitForTimeout(1500); await quieto(f);
      assert.ok(!(await avisos(f)).some(t => /voltaram para a fila/.test(t)), 'depois do F5 a recusada não volta para a fila');
      await grava();
      assert.deepEqual([await perd(), await conf(), await f.evaluate(() => Store.queue.length)], [0, 0, 0], '3 · F5 no meio: a recusada não volta');
      assert.ok(!(await ler(pg)).pontos.some(p => p.id === 'pt-c3'));
      ok('c3 F5 entre a recusa e a gravação seguinte: a recusada não volta');
      // 4 · R-01 intacto: a alteração confirmada que outra estação apagou por cima volta e grava de novo
      const id = await f.evaluate(() => { Store.commit({ k: 'ponto', it: { id: '1', nome: 'Nome que some' } }, { silencio: true }); clearTimeout(Store.t); return Store.queue[Store.queue.length - 1].id; });
      await grava(); assert.equal((await ler(pg)).pontos.find(p => p.id === '1').nome, 'Nome que some');
      await outra(pg, (b, id) => { b.pontos.find(p => p.id === '1').nome = 'Por cima'; b.auditoria = b.auditoria.filter(a => a.id !== id); }, id);
      assert.equal(await perd(), 1, '4 · a perdida de verdade volta para a fila');
      await grava();
      assert.equal((await ler(pg)).pontos.find(p => p.id === '1').nome, 'Nome que some', 'e grava de novo');
      assert.equal(await perd(), 0);
      ok('c4 R-01 intacto: a alteração apagada por outra estação volta e grava de novo');
      await c.close();
    }
    // d) rodada final (fix-ordem): o que espera não é passado para trás. Depois de uma operação que espera (modo sobre, sem "configurar"), as
    //    seguintes do mesmo ponto ou do mesmo equipamento esperam junto, em ordem (também as que dependem do ponto novo); as independentes gravam
    const colocar = (cod, pt, x = 40, y = 40) => [{ k: 'local', it: { id: pt }, ponto: { id: pt, x, y, fluxo: 'comum', tipo: 'equipamento', equipamentos: [] }, rotulo: 'Equipamento', area: null, registro: null, viaSobre: 1, soSemLocal: cod },
      { k: 'vinculo', cod, ponto: pt, seLivre: true, viaSobre: 1 }];
    const semXY = b => b.pontos.filter(p => /^pt/.test(p.id) && !(Number.isFinite(p.x) && Number.isFinite(p.y))).map(p => p.id);   /* os pontos de fábrica guardam só o que mudou; o criado na planta precisa da posição */
    const pinoRuim = async f => { await f.evaluate(() => { App.camada = 'equip'; ir('mapa'); }); await f.waitForSelector('#cv [data-pin]'); return f.evaluate(() => [...document.querySelectorAll('#cv [data-pin]')].some(b => /undefined|NaN/.test(b.getAttribute('style') || ''))); };
    if (faz('d')) {
      const { c, pg } = await abrir('TEC'); let f = await linha(pg, base + '#/linha'); await quieto(f);
      const b0 = await ler(pg), [P3, P4] = ['4', '5'];
      const o3 = b0.pontos.find(p => p.id === P3), o4 = b0.pontos.find(p => p.id === P4);
      const ops = [
        ...colocar('EQ11', 'pt-a'), { k: 'ponto', it: { id: 'pt-a', nome: 'Bandejas' } },                              // a) colocar pelo Mapa; renomear em Configuração
        { k: 'ponto', it: { id: P3, x: 10, y: 10 }, viaSobre: 1 }, { k: 'ponto', it: { id: P3, x: 20, y: 20 } },        // b) mover pelo Mapa; depois em Configuração
        { k: 'ponto', it: { id: P4, x: 31, y: 31 }, viaSobre: 1 }, { k: 'ponto', it: { id: P4, nome: 'Três' } }, { k: 'ponto', it: { id: P4, x: 33, y: 33 } },   // três do mesmo ponto
        { k: 'vinculo', cod: 'EQ14', ponto: 'pt-a' }, { k: 'fotoDono', it: { id: 'Linha/fic-eq11.jpg', arq: 'Linha/fic-eq11.jpg', eq: 'EQ11' } },          // dependem do ponto novo / do equipamento
        { k: 'ponto', it: { id: '1', nome: 'Independente' } }];                                                           // independente
      const chave = o => o.k + ':' + (o.it && o.it.id || o.ponto || '') + ':' + JSON.stringify(o.it || o.cod);
      assert.ok(await injeta(f, ops), 'fila durável');
      await outra(pg, (b, id) => { const p = b.pontos.find(p => p.id === id); p.nome = 'Da outra'; p.obs = 'da outra estação'; }, P3);   // outra estação muda o mesmo ponto durante a espera
      const espera = async () => { await f.waitForFunction(() => !Store.saving && /esperam/.test(Store.lastErr || ''), null, { timeout: 20000 }); };
      await pg.reload(); f = await linha(pg, base + '#/linha'); await espera();
      const confere = async rotulo => {
        const b = await ler(pg), p3 = b.pontos.find(p => p.id === P3), p4 = b.pontos.find(p => p.id === P4);
        assert.deepEqual(semXY(b), [], rotulo + ': nenhum ponto sem posição na base');
        assert.ok(!b.pontos.some(p => p.id === 'pt-a'), rotulo + ': o ponto do Colocar no mapa não nasce sem a operação que o cria');
        assert.deepEqual([p3.x, p3.y, p3.nome, p3.obs], [o3.x, o3.y, 'Da outra', 'da outra estação'], rotulo + ': b) o mover em Configuração não passa na frente');
        assert.deepEqual([p4.x, p4.y, p4.nome], [o4.x, o4.y, o4.nome], rotulo + ': as três do mesmo ponto esperam juntas');
        assert.ok(!b.pontos.some(p => (p.equipamentos || []).map(String).includes('EQ14')) && !(b.fotosDono || []).some(x => x.eq === 'EQ11'), rotulo + ': o que depende do ponto novo ou do equipamento espera');
        assert.equal(b.pontos.find(p => p.id === '1').nome, 'Independente', rotulo + ': a independente grava');
        assert.deepEqual(await f.evaluate(() => Store.queue.map(o => o.k + ':' + (o.it && o.it.id || o.ponto || '') + ':' + JSON.stringify(o.it || o.cod))), ops.slice(0, -1).map(chave), rotulo + ': a fila fica na ordem');
        assert.equal(await pinoRuim(f), false, rotulo + ': nenhum pino sem posição');
      };
      await confere('Técnico');
      await pg.reload(); f = await linha(pg, base + '#/linha'); await espera(); await confere('Técnico depois do F5');
      ok('d sem configurar: a operação que espera segura as seguintes do mesmo ponto e do mesmo equipamento, em ordem, também depois do F5; a independente grava; outra estação muda o ponto no meio');
      await entrar(pg, 'PROC'); await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      const b = await ler(pg), pa = b.pontos.find(p => p.id === 'pt-a'), p3 = b.pontos.find(p => p.id === P3), p4 = b.pontos.find(p => p.id === P4);
      assert.deepEqual([pa.x, pa.y, pa.nome], [40, 40, 'Bandejas'], 'a) o ponto nasce com a posição e o nome novo');
      assert.deepEqual((pa.equipamentos || []).map(String).sort(), ['EQ11', 'EQ14'], 'vínculos no ponto novo');
      assert.deepEqual([p3.x, p3.y, p3.nome, p3.obs], [20, 20, 'Da outra', 'da outra estação'], 'b) vale a última posição; o que a outra estação mudou fica');
      assert.deepEqual([p4.x, p4.y, p4.nome], [33, 33, 'Três'], 'três em ordem');
      assert.ok((b.fotosDono || []).some(x => x.eq === 'EQ11'), 'a foto do EQ11 grava');
      assert.deepEqual(semXY(b), []);
      assert.deepEqual([await f.evaluate(() => Store.queue.length), await f.evaluate(async () => Store.perdidas(await Store.ler()))], [0, 0]);
      ok('d com configurar: grava tudo na ordem; o ponto novo tem posição e nome; vale a última posição');
      await c.close();
    }
    // e) ponto sem posição na base (gravado por uma versão anterior): não vira pino; o Colocar no mapa completa a posição. E o Colocar que já chegou
    //    à base e continua na fila (releitura falhou) não é recusado pelo próprio ponto (rodada final, Minor 1 da re-revisão do zumbi)
    if (faz('e')) {
      const { c, pg } = await abrir('PROC'); let f = await linha(pg, base + '#/linha'); await quieto(f);
      await outra(pg, b => { b.pontos.push({ id: 'pt-z', nome: 'Nu', equipamentos: [] }); });
      await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      assert.equal(await pinoRuim(f), false, 'ponto sem posição não vira pino');
      assert.ok(await injeta(f, colocar('EQ15', 'pt-z', 44, 45))); await f.evaluate(() => Store.save()); await quieto(f);
      const z = (await ler(pg)).pontos.find(p => p.id === 'pt-z');
      assert.deepEqual([z.x, z.y, z.nome, (z.equipamentos || []).map(String)], [44, 45, 'Nu', ['EQ15']], 'aplicarLocal completa a posição do ponto que já existe');
      ok('e ponto sem posição: não vira pino; o Colocar no mapa completa a posição');
      const n0 = (await ler(pg)).pontos.length; await avisos(f);
      assert.ok(await injeta(f, colocar('EQ16', 'pt-m')));
      await f.evaluate(() => { const L = Store.ler, E = Store.escrever; window.__ler = L; window.__esc2 = E; let depois = false;
        Store.escrever = async function (obj, dir, nome) { const r = await E.apply(this, arguments); if (!dir && !nome) depois = true; return r; };
        let uma = true; Store.ler = async function () { if (depois && uma) { uma = false; throw new Error('releitura falhou'); } depois = false; return L.apply(this, arguments); }; });   /* só a 1ª releitura depois de gravar falha */
      await f.evaluate(() => Store.save()); await quieto(f);
      await f.evaluate(() => { Store.ler = window.__ler; Store.escrever = window.__esc2; });
      const b = await ler(pg), av = await avisos(f);
      assert.ok(!av.some(t => /não gravad/.test(t)), 'sem aviso falso de recusa: ' + av.join(' | '));
      assert.equal(b.pontos.length, n0 + 1, 'um ponto só');
      assert.deepEqual(b.pontos.filter(p => (p.equipamentos || []).map(String).includes('EQ16')).map(p => p.id), ['pt-m']);
      assert.ok(await f.evaluate(async () => (await Store.fila.confirmadas()).some(o => o.k === 'local' && o.soSemLocal === 'EQ16')), 'o Colocar fica entre as confirmadas (R-01)');
      assert.equal(await f.evaluate(() => Store.queue.length), 0);
      ok('e Colocar que já chegou à base e é aplicado de novo: não é recusado pelo próprio ponto; fica confirmado');
      await c.close();
    }
    // f) re-revisão de 7d0d507 (Minor 1; caso (a) do juiz, regressão de 7d0d507): a correção do dono da foto espera junto pela chave da foto, não só
    //    pelo equipamento. Base ilegível para o ADM: Colocar EQ11 (espera), foto F ligada ao EQ11 (espera pelo EQ11), depois corrigida para o EQ12, e a
    //    foto G ligada ao EQ11 e de volta ao dono da pasta (null). Entra o Técnico, a base volta: esperam junto. O ADM volta: grava na ordem e cada
    //    foto fica com o ÚLTIMO dono
    if (faz('f')) {
      const { c, pg } = await abrir('TEC'); let f = await linha(pg, base + '#/linha'); await quieto(f);
      const F = 'Linha/fic-f.jpg', G = 'Linha/fic-g.jpg', dono = (id, eq) => ({ k: 'fotoDono', it: { id, arq: id, eq } });
      const ops = [...colocar('EQ11', 'pt-f'), dono(F, 'EQ11'), dono(G, 'EQ11'), dono(F, 'EQ12'), dono(G, null), { k: 'ponto', it: { id: '1', nome: 'Independente f' } }];
      const chave = o => o.k + ':' + (o.it && o.it.id || o.ponto || '') + ':' + JSON.stringify(o.it || o.cod);
      assert.ok(await injeta(f, ops), 'fila durável');
      await pg.reload(); f = await linha(pg, base + '#/linha'); await f.waitForFunction(() => !Store.saving && /esperam/.test(Store.lastErr || ''), null, { timeout: 20000 });
      const b0 = await ler(pg);
      assert.deepEqual((b0.fotosDono || []).filter(x => x.id === F || x.id === G), [], 'Técnico: as correções das fotos F e G esperam junto (nenhuma passa na frente)');
      assert.equal(b0.pontos.find(p => p.id === '1').nome, 'Independente f', 'a independente grava');
      assert.deepEqual(await f.evaluate(() => Store.queue.map(o => o.k + ':' + (o.it && o.it.id || o.ponto || '') + ':' + JSON.stringify(o.it || o.cod))), ops.slice(0, -1).map(chave), 'a fila fica na ordem');
      await entrar(pg, 'PROC'); await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      const b = await ler(pg), d = id => (b.fotosDono || []).find(x => x.id === id);
      assert.deepEqual([d(F) && d(F).eq, d(G) && d(G).eq], ['EQ12', null], 'com configurar, grava na ordem: F fica com o EQ12 e G com o dono da pasta (o último dono)');
      assert.deepEqual([await f.evaluate(() => Store.queue.length), await f.evaluate(async () => Store.perdidas(await Store.ler()))], [0, 0]);
      ok('f a correção do dono da foto espera junto pela chave da foto; com configurar, cada foto fica com o último dono');
      await c.close();
    }
    // g) re-revisão de 7d0d507 (Minor 2): o id da área é chave. Caso (b) do juiz: com o ponto 11 movido pelo Mapa (espera), a área Rotulagem salva
    //    como "Primeiro nome" com 9, 10 e 11 (espera pelo ponto 11) e depois como "Segundo nome" sem ponto: espera junto; vale o segundo. E o ponto novo
    //    do Colocar na área Montagem, desmarcado dela depois, espera junto; quem pode configurar grava na ordem e ele fica fora da Montagem
    if (faz('g')) {
      const { c, pg } = await abrir('TEC'); let f = await linha(pg, base + '#/linha'); await quieto(f);
      const [loc, vin] = colocar('EQ15', 'pt-g'); loc.area = 'montagem';
      const ops = [{ k: 'ponto', it: { id: '11', x: 27, y: 27 }, viaSobre: 1 }, { k: 'area', it: { id: 'rotulagem', nome: 'Primeiro nome', pts: ['9', '10', '11'] } }, { k: 'area', it: { id: 'rotulagem', nome: 'Segundo nome', pts: [] } },
        loc, vin, { k: 'area', it: { id: 'montagem', nome: 'Montagem e fechamento', pts: ['6', '7', '8'] } },
        { k: 'ponto', it: { id: '1', nome: 'Independente g' } }];
      const chave = o => o.k + ':' + (o.it && o.it.id || o.ponto || '') + ':' + JSON.stringify(o.it || o.cod);
      assert.ok(await injeta(f, ops), 'fila durável');
      await pg.reload(); f = await linha(pg, base + '#/linha'); await f.waitForFunction(() => !Store.saving && /esperam/.test(Store.lastErr || ''), null, { timeout: 20000 });
      const b0 = await ler(pg), a0 = id => (b0.areas || []).find(a => a.id === id);
      assert.ok(!a0('rotulagem'), 'Técnico: a Rotulagem salva sem ponto espera junto com a que esperava: ' + JSON.stringify(a0('rotulagem')));
      assert.ok(!a0('montagem'), 'Técnico: o ponto novo desmarcado da Montagem espera junto: ' + JSON.stringify(a0('montagem')));
      assert.equal(b0.pontos.find(p => p.id === '1').nome, 'Independente g', 'a independente grava');
      assert.deepEqual(await f.evaluate(() => Store.queue.map(o => o.k + ':' + (o.it && o.it.id || o.ponto || '') + ':' + JSON.stringify(o.it || o.cod))), ops.slice(0, -1).map(chave), 'a fila fica na ordem');
      await entrar(pg, 'PROC'); await pg.reload(); f = await linha(pg, base + '#/linha'); await quieto(f);
      const b = await ler(pg), a = id => (b.areas || []).find(x => x.id === id), pg1 = b.pontos.find(p => p.id === 'pt-g'), p11 = b.pontos.find(p => p.id === '11');
      assert.deepEqual([p11.x, p11.y], [27, 27], 'o ponto 11 movido grava');
      assert.deepEqual([a('rotulagem').nome, a('rotulagem').pts], ['Segundo nome', []], 'caso (b): fica a segunda (Segundo nome, sem ponto)');
      assert.ok(pg1 && Number.isFinite(pg1.x) && (pg1.equipamentos || []).map(String).includes('EQ15'), 'o ponto novo nasce com posição e o EQ15');
      assert.deepEqual(a('montagem').pts, ['6', '7', '8'], 'ordem final: o ponto novo fica fora da Montagem (vale o desmarcar, que veio depois)');
      assert.deepEqual([await f.evaluate(() => Store.queue.length), await f.evaluate(async () => Store.perdidas(await Store.ler()))], [0, 0]);
      ok('g o id da área é chave: a área salva sem ponto e o desmarcar do ponto novo esperam junto; com configurar, vale a ordem');
      await c.close();
    }
    // h) nota da re-revisão de 7d0d507: duas estações, o Colocar no mapa desta é recusado (a outra já pôs o EQ94 no Ponto 1). As operações que vinham
    //    atrás dele no mesmo ponto (renomear, vínculo do EQ14) saem junto, com aviso: nada de ponto ativo sem posição na base nem no export, e o EQ14 não
    //    vai para um ponto invisível. A correção do dono da foto do EQ94 não é do ponto e grava. perdidas() fica em 0; a perda de verdade ainda volta
    if (faz('h')) {
      const { c, pg } = await abrir('PROC'); let f = await linha(pg, base + '#/linha'); await quieto(f);
      const grava = async () => { await f.evaluate(() => Store.save()); await quieto(f); };
      const perd = () => f.evaluate(async () => Store.perdidas(await Store.ler()));
      const F = 'Linha/fic-h.jpg', b0 = await ler(pg), [EQV, onde14] = await f.evaluate(() => { const p = pontos().find(p => p.id !== '1' && eqDoPonto(p).lista.length); return [eqDoPonto(p).lista[0], pontos().filter(q => eqDoPonto(q).lista.includes(eqDoPonto(p).lista[0])).map(q => q.id)]; });
      assert.equal(onde14.length, 1, 'o equipamento do vínculo está num ponto: ' + EQV + ' ' + onde14);
      await outra(pg, b => { const p = b.pontos.find(p => p.id === '1'); p.equipamentos = [...(p.equipamentos || []), 'EQ94']; });
      await avisos(f);
      assert.ok(await injeta(f, [...colocar('EQ94', 'pt-r'), { k: 'ponto', it: { id: 'pt-r', nome: 'Renomeado' } }, { k: 'vinculo', cod: EQV, ponto: 'pt-r' },
        { k: 'fotoDono', it: { id: F, arq: F, eq: 'EQ94' } }, { k: 'ponto', it: { id: '1', nome: 'Independente h' } }]));
      await grava();
      const b = await ler(pg), av = await avisos(f);
      assert.deepEqual(semXY(b), [], 'nenhum ponto ativo sem posição na base: ' + JSON.stringify(b.pontos.filter(p => /^pt/.test(p.id))));
      assert.ok(!b.pontos.some(p => p.id === 'pt-r'), 'o ponto recusado não nasce (nem sem posição)');
      assert.deepEqual((b.exports.pontos || []).filter(p => !(Number.isFinite(p.x) && Number.isFinite(p.y))).map(p => p.id), [], 'nenhum ponto sem posição no export');
      assert.deepEqual(b.exports.pontos.filter(p => (p.equipamentos || []).map(String).includes(EQV)).map(p => p.id), onde14, EQV + ' continua onde estava (não vai para um ponto invisível)');
      assert.equal(((b.fotosDono || []).find(x => x.id === F) || {}).eq, 'EQ94', 'a correção do dono da foto (não é do ponto) grava');
      assert.equal(b.pontos.find(p => p.id === '1').nome, 'Independente h', 'a independente grava');
      assert.ok(!b.auditoria.slice(b0.auditoria.length).some(a => a.k === 'ponto' && a.ref === 'pt-r'), 'a auditoria não registra o que saiu junto');
      assert.ok(av.some(t => /EQ94/.test(t) && /não gravad/.test(t) && /outra estação/i.test(t) && /2 alterações desse ponto/.test(t)), 'aviso: o Colocar recusado e as 2 alterações que saíram junto: ' + av.join(' | '));
      assert.deepEqual([await perd(), await f.evaluate(() => Store.queue.length)], [0, 0], 'perdidas() fica em 0; fila vazia');
      const fixo = JSON.stringify((await ler(pg)).pontos); await grava();
      assert.deepEqual([await perd(), await f.evaluate(() => Store.queue.length)], [0, 0], 'uma gravação a mais não traz nada de volta');
      assert.equal(JSON.stringify((await ler(pg)).pontos), fixo, 'a base não muda');
      await pg.reload(); f = await linha(pg, base + '#/linha'); await pg.waitForTimeout(1500); await quieto(f);
      assert.deepEqual([await perd(), await f.evaluate(() => Store.queue.length)], [0, 0], 'depois do F5 nada volta');
      assert.equal(JSON.stringify((await ler(pg)).pontos), fixo, 'a base não muda depois do F5');
      // R-01 intacto
      const id = await f.evaluate(() => { Store.commit({ k: 'ponto', it: { id: '1', nome: 'Nome que some h' } }, { silencio: true }); clearTimeout(Store.t); return Store.queue[Store.queue.length - 1].id; });
      await grava(); await outra(pg, (b, id) => { b.pontos.find(p => p.id === '1').nome = 'Por cima'; b.auditoria = b.auditoria.filter(a => a.id !== id); }, id);
      assert.equal(await perd(), 1, 'a perdida de verdade volta para a fila'); await grava();
      assert.equal((await ler(pg)).pontos.find(p => p.id === '1').nome, 'Nome que some h', 'e grava de novo'); assert.equal(await perd(), 0);
      ok('h Colocar recusado (outra estação): renomear e vínculo do mesmo ponto saem junto, com aviso; sem ponto sem posição na base nem no export; R-01 intacto');
      await c.close();
    }
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
    console.log('linha-sobre-colisao: ok');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA linha-sobre-colisao:', e); process.exitCode = 1; });

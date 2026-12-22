// RESGATE (22/12/2026): alterações que ficaram no escopo provisório "real-inicial" (F5 numa página de módulo com a casca antiga, gravação com a pasta fora).
// Para cada módulo a alteração é criada pelo caminho real do defeito: a 1ª fase serve a casca com a ordem antiga dos efeitos; a 2ª, o arquivo atual.
// Confere: o módulo recarregado abre no escopo da pasta; a casca avisa e nada é gravado sozinho; sem sessão não recupera; recuperar grava uma vez só,
// com backup, e a cópia só sai depois; duas abas: uma recupera; interrupção no meio não duplica; pasta errada e base mudada não são sobrescritas.
// PLAT=<html> confere outro arquivo na 2ª fase (o teste falha sem o resgate); SO=oee,linha,... limita os módulos. Dados fictícios em OPFS.
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright'), generate = require('./generate-fixtures.cjs'), conectar = require('./conectar-pasta.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const TIT = { portal: 'Administração', oee: 'Produção', perdas: 'Waste', gel: 'Gestão de Gel', paradas: 'Paradas', equip: 'Equipamentos', inic: 'Iniciativas / Ações', linha: 'Linha 360°' };
const CASOS = { oee: 'oee', ordens: 'oee', perdas: 'perdas', gel: 'gel', paradas: 'paradas', equip: 'equip', inic: 'inic', linha: 'linha', portal: 'portal', cad: 'portal' };   // caso → módulo
const ITEM = { cad: 'portal-cad' }, so = (process.env.SO || Object.keys(CASOS).join()).split(',');
const atual = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'), 'utf8'), novo = process.env.PLAT ? fs.readFileSync(process.env.PLAT, 'utf8') : atual;
const antigo = atual.replace(/useLayoutEffect(\(\(\) =(?:>|&gt;) configureRuntime)/, 'useEffect$1');
(async () => {
  assert.notEqual(antigo, atual, 'a 1ª fase reproduz a casca antiga');
  const bases = (await generate()).bases; let html = novo, b;
  bases.ordens = { schema: 'vac-ordens', schemaVersion: 1, rev: 3, revBy: 'Fictícia', revAt: '2026-01-02T00:00:00.000Z', revId: 'r-ficticio', appVersion: '', competencias: {}, auditoria: [{ em: '2026-01-02T00:00:00.000Z', por: 'Fictícia', acao: 'carga', comp: '2025-12', det: 'carga fictícia' }], exports: {} };
  const perfil9099 = bases.cad.perfis.find(x => x.codigo === bases.cad.usuarios.find(y => String(y.codigo) === '9099').perfil), assuntosAntes = perfil9099.assuntos, podeCadastro = { ...assuntosAntes, equipamentos: 'editar' };
  if (process.env.PLAT) for (const [k, x] of Object.entries(bases)) if (k !== 'cad') { if (x.appVersion) x.appVersion = k === 'portal' ? 'Portal 0.0.1' : '0.0.1'; if (x.applicationVersion) x.applicationVersion = '0.0.1'; }
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const u = 'http://127.0.0.1:' + srv.address().port + '/';
  const quadro = async (p, m) => { const l = p.locator('iframe[title="Módulo ' + TIT[m] + '"]'); await l.waitFor({ state: 'attached', timeout: 60000 }); await p.waitForFunction(t => { const f = document.querySelector('iframe[title="Módulo ' + t + '"]'); return f && f.contentWindow.vacPagina?.pronto() && f.contentWindow.vacPagina.conectado(); }, TIT[m], { timeout: 60000 }); return (await l.elementHandle()).contentFrame(); };
  const escopo = (p, m) => p.evaluate(t => document.querySelector('iframe[title="Módulo ' + t + '"]').srcdoc.match(/"scope":"([^"]*)"/)[1], TIT[m]);
  const sessao = p => p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', '9099'); localStorage.setItem(x + 'vac.user', 'Pessoa Fictícia'); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', nome: 'Pessoa Fictícia', ate: Date.now() + 36e5 })); });
  const ler = (p, arq, pasta = 'Somente-Ficticio') => p.evaluate(async ({ arq, pasta }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(pasta)).getDirectoryHandle('00. Bases'), D = window.__g || FileSystemDirectoryHandle.prototype.getFileHandle, F = window.__r || FileSystemFileHandle.prototype.getFile; return (await F.call(await D.call(d, arq))).text(); }, { arq, pasta });
  const destravar = async p => (await quadro(p, 'portal')).evaluate(() => Lock.on(Cad.D.seguranca.senhaHash));
  const abrir = async (p, h) => { await p.goto('about:blank'); await p.goto(u + h); await p.locator('.folder-info strong').filter({ hasText: /Ficticio|Ficticia/ }).waitFor({ timeout: 60000 }); };
  // cria a alteração órfã; volta o texto que marca a alteração
  async function orfa(ctx, caso, { mudaBase, cad = true } = {}) {
    perfil9099.assuntos = cad ? podeCadastro : assuntosAntes;
    const m = CASOS[caso], txt = 'RESGATE-' + caso, p = await ctx.newPage(); p.on('dialog', d => d.accept().catch(() => { })); html = novo;
    await p.goto(u); await p.evaluate(async ({ bases, files }) => { for (const nome of ['Somente-Ficticio', 'Outra-Ficticia']) { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(nome, { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true }); for (const [id, f] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } if (nome[0] === 'S') window.showDirectoryPicker = async () => root; } }, { bases, files });
    await p.goto(u + '#/inicio'); await conectar(p, 'Somente-Ficticio'); await sessao(p);
    html = antigo; await abrir(p, '#/' + m); const f = await quadro(p, m); assert.equal(await escopo(p, m), 'real-inicial', caso + ': a casca antiga abre o módulo no escopo provisório');
    if (caso === 'portal') await f.evaluate(() => Vers.scan()); await p.waitForTimeout(1500);
    await f.evaluate(async ({ caso, txt }) => {
      const erro = () => Promise.reject(new DOMException('pasta fora (simulação)', 'InvalidStateError')); parent.__g = parent.FileSystemDirectoryHandle.prototype.getFileHandle; parent.__r = parent.FileSystemFileHandle.prototype.getFile;
      for (const W of [window, parent]) { W.FileSystemDirectoryHandle.prototype.getFileHandle = erro; W.FileSystemFileHandle.prototype.createWritable = erro; W.FileSystemFileHandle.prototype.getFile = erro; }
      if (caso === 'oee') { Actions.setDayField(db().productionDays.find(d => !d.deleted).id, 'note', txt); await Store.flush().catch(() => { }); }
      else if (caso === 'ordens') { await Ord.carregar(true); Ord.comp = '2026-01'; Ord.B.competencias['2026-01'] = { planta: txt }; Ord.aud('importação', txt); await Ord.gravar('2026-01', 'importação').catch(() => { }); }
      else if (caso === 'portal') await Store.commit(txt, x => { x.config.notas = { x: txt }; });
      else if (caso === 'cad') { const e = Cad.D.equipamentos[0]; Cad.ops([{ acao: 'edição', tipo: 'equipamentos', codigo: e.codigo, mudancas: { fabricante: { antes: e.fabricante ?? null, depois: txt } }, motivo: txt }]); }
      else if (caso === 'perdas') await commit(txt, x => { x.zzResgate = txt; });
      else if (caso === 'gel') { const c = newCh(); c.events = [{ id: 'ev-resgate', type: 'nota', at: '2026-11-15T10:00', text: txt }]; await backend.commit(c); }
      else { const op = caso === 'paradas' ? { k: 'cfg', key: 'notaN4', v: txt } : caso === 'equip' ? { k: 'osc', ac: Store.data.os[0].id, f: { titulo: txt } } : caso === 'inic' ? { k: 'campos', ac: Store.data.acoes[0].id, f: { titulo: txt } } : { k: 'ponto', it: { ...Store.data.pontos[0], nome: txt } }; Store.commit(op, { silencio: true }); clearTimeout(Store.t); await Store.save(); }
      await new Promise(r => setTimeout(r, 1500));
    }, { caso, txt });
    assert.ok(!(await ler(p, files[caso])).includes(txt), caso + ': com a pasta fora nada chega à base');
    html = novo; await p.goto('about:blank'); await p.waitForTimeout(300);
    if (mudaBase) { await p.goto(u); await p.evaluate(mudaBase, files[caso]); }
    return { p, m, txt, item: '[data-resgate="' + (ITEM[caso] || caso) + '"]' };
  }
  const vezes = (t, x) => t.split(x).length - 1;
  try {
    b = await chromium.launch(require('./chromium.cjs')());
    for (const caso of so.filter(c => CASOS[c])) {
      const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo', viewport: { width: 1280, height: 900 } }), { p, m, txt, item } = await orfa(ctx, caso), erros = []; p.on('pageerror', e => erros.push(e.message));
      // F5 no módulo: escopo da pasta; aviso; nada gravado sozinho, nem ao entrar no módulo
      await abrir(p, '#/' + m); await quadro(p, m); assert.notEqual(await escopo(p, m), 'real-inicial', caso + ': F5 abre no escopo da pasta');
      const linha = p.locator(item); await linha.waitFor({ timeout: 30000 }); const texto = await linha.innerText();
      assert.match(texto, /1 alteração ·/, caso + ': quantidade: ' + texto); assert.match(texto, /\d\d\/\d\d\/\d\d/, caso + ': data: ' + texto); assert.match(texto, /por |autor não registrado/, caso + ': autor: ' + texto);
      await p.waitForTimeout(3000); assert.ok(!(await ler(p, files[caso])).includes(txt), caso + ': nada é aplicado sozinho');
      // sem sessão: não recupera
      if (caso === 'linha' || caso === 'cad') {
        await p.evaluate(() => localStorage.removeItem('vac.app.' + vacAppHost.scope + '.vac.sessao')); await linha.locator('[data-act=recuperar]').click(); await linha.getByText('Entre com o seu ID').waitFor({ timeout: 10000 }); assert.ok(!(await ler(p, files[caso])).includes(txt)); await sessao(p);
      }
      // cadastro: a trava de edição (senha) da Administração continua valendo
      if (caso === 'cad') { await linha.locator('[data-act=recuperar]').click(); await linha.getByText('Desbloqueie a edição').waitFor({ timeout: 60000 }); assert.ok(!(await ler(p, files[caso])).includes(txt)); await destravar(p); }
      // duas abas ao mesmo tempo: a outra não aplica de novo
      const p2 = await ctx.newPage(); p2.on('dialog', d => d.accept().catch(() => { })); await p2.goto(u + '#/inicio'); await p2.locator(item).waitFor({ timeout: 60000 });
      await Promise.all([linha.locator('[data-act=recuperar]').click(), p2.locator(item + ' [data-act=recuperar]').click()]);
      await p.locator(item).waitFor({ state: 'detached', timeout: 60000 }).catch(async () => assert.fail(caso + ': não recuperou: ' + await linha.innerText()));
      const t1 = await ler(p, files[caso]); assert.ok(t1.includes(txt), caso + ': está na base');
      await p2.waitForTimeout(1500); if (await p2.locator(item).count()) { await p2.locator(item + ' [data-act=recuperar]').click(); await p2.locator(item).waitFor({ state: 'detached', timeout: 60000 }); }
      const t2 = await ler(p, files[caso]), o = JSON.parse(t2), trilha = o.auditLog || o.audit || o.auditoria || o.events || [];
      if (caso === 'gel') assert.equal(o.events.filter(e => e.id === 'ev-resgate').length, 1, 'gel: uma vez só'); else assert.equal(trilha.filter(a => JSON.stringify(a).includes(txt) || (o.schema || '').match(/linha360|equipamentos|iniciativas|sistemas|paradas/)).length - (caso in { linha: 1, equip: 1, inic: 1, paradas: 1 } ? (bases[caso].auditoria || []).length : 0), 1, caso + ': uma operação na auditoria: ' + JSON.stringify(trilha.slice(-3)));
      const bk = await p.evaluate(async () => { const L = [], anda = async d => { for await (const [n, h] of d.entries()) h.kind === 'file' ? L.push(n) : await anda(h); }; await anda(await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Backups')); return L; }).catch(() => []);
      assert.ok(bk.some(n => n.startsWith(files[caso].replace('.json', '')) || (caso === 'gel' && /^fifo-base/.test(n))), caso + ': backup antes de gravar: ' + bk);
      await p2.close(); await abrir(p, '#/inicio'); await p.waitForTimeout(2500); assert.equal(await p.locator('.resgate').count(), 0, caso + ': depois da prova o aviso não volta'); assert.deepEqual(erros, []);
      console.log('ok ' + caso + ': F5 no escopo da pasta; aviso; nada sozinho; recuperada uma vez com duas abas; backup; cópia solta após a prova'); await ctx.close();
    }
    if (!process.env.SO) {
      // interrupção depois de gravar e antes de soltar a cópia: repetir não grava de novo
      for (const caso of ['linha', 'gel', 'cad', 'portal', 'perdas', 'oee']) {
        const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), { p, m, txt, item } = await orfa(ctx, caso); await abrir(p, '#/' + m); await quadro(p, m); await p.locator(item).waitFor({ timeout: 30000 });
        const db = { oee: 'oee-vacutainer-app', perdas: 'perdas-ordem', portal: 'vac-portal' }[caso] || 'vac-fila', st = db === 'vac-fila' ? 'ops' : 'kv';
        const copiar = () => p.evaluate(async ({ db, st }) => { const d = await new Promise(r => { const q = indexedDB.open('vac.app.real-inicial.' + db); q.onsuccess = () => r(q.result); }), s = d.transaction(st).objectStore(st), g = f => new Promise(r => { f.onsuccess = () => r(f.result); }); const o = [await g(s.getAllKeys()), await g(d.transaction(st).objectStore(st).getAll())]; d.close(); window.__copia = o; return o[0].length; }, { db, st });
        const repor = () => p.evaluate(async ({ db, st }) => { const d = await new Promise(r => { const q = indexedDB.open('vac.app.real-inicial.' + db); q.onsuccess = () => r(q.result); }), t = d.transaction(st, 'readwrite'), s = t.objectStore(st); window.__copia[0].forEach((k, i) => st === 'ops' ? s.put(window.__copia[1][i]) : s.put(window.__copia[1][i], k)); await new Promise(r => { t.oncomplete = r; }); d.close(); }, { db, st });
        assert.ok(await copiar()); if (caso === 'cad') await destravar(p); await p.locator(item + ' [data-act=recuperar]').click(); await p.locator(item).waitFor({ state: 'detached', timeout: 60000 }); const t1 = await ler(p, files[caso]); assert.ok(t1.includes(txt));
        await repor(); await p.evaluate(() => { location.hash = '#/inicio'; }); await abrir(p, '#/' + m); await quadro(p, m); await p.locator(item).waitFor({ timeout: 30000 }); if (caso === 'cad') await destravar(p); await p.locator(item + ' [data-act=recuperar]').click(); await p.locator(item).waitFor({ state: 'detached', timeout: 60000 });
        assert.equal(vezes(await ler(p, files[caso]), txt), vezes(t1, txt), caso + ': repetir depois da interrupção não grava de novo'); console.log('ok ' + caso + ': interrupção antes de soltar a cópia não duplica'); await ctx.close();
      }
      // pasta fora durante a recuperação: a cópia continua guardada; depois grava pela fila do módulo e só então sai, uma vez só
      for (const caso of ['linha', 'gel', 'perdas']) { const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), { p, m, txt, item } = await orfa(ctx, caso); await abrir(p, '#/' + m); const f = await quadro(p, m), l = p.locator(item); await l.waitFor({ timeout: 30000 });
        await f.evaluate(() => { FileSystemFileHandle.prototype.createWritable = () => Promise.reject(new DOMException('pasta fora (simulação)', 'InvalidStateError')); }); await l.locator('[data-act=recuperar]').click(); await l.getByText('Ainda não foi confirmado na pasta').waitFor({ timeout: 90000 }); assert.ok(!(await ler(p, files[caso])).includes(txt));
        await abrir(p, '#/' + m); await quadro(p, m); await l.waitFor({ timeout: 30000 }); for (let i = 0; i < 60 && !(await ler(p, files[caso])).includes(txt); i++) await p.waitForTimeout(500); const t1 = await ler(p, files[caso]); assert.ok(t1.includes(txt), caso + ': a fila do módulo gravou');
        await l.locator('[data-act=recuperar]').click(); await l.waitFor({ state: 'detached', timeout: 60000 }); assert.equal(vezes(await ler(p, files[caso]), txt), vezes(t1, txt)); console.log('ok ' + caso + ': pasta fora durante a recuperação não perde nem duplica'); await ctx.close(); }
      // permissão: o perfil que só consulta o assunto não recupera a alteração do cadastro
      { const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), { p, txt, item } = await orfa(ctx, 'cad', { cad: false }); await abrir(p, '#/portal'); await destravar(p); const l = p.locator(item); await l.waitFor({ timeout: 30000 }); await l.locator('[data-act=recuperar]').click();
        await l.getByText('Seu perfil só consulta o assunto').waitFor({ timeout: 60000 }); assert.ok(!(await ler(p, files.cad)).includes(txt)); console.log('ok cadastro: perfil sem o assunto não recupera'); await ctx.close(); }
      // outra pasta: a operação traz a pasta de origem e não é oferecida; a cópia continua guardada
      { const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), { p, txt, item } = await orfa(ctx, 'paradas'); await p.goto(u + '#/inicio');
        await p.evaluate(async () => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Outra-Ficticia'); }); await conectar(p, 'Outra-Ficticia'); await sessao(p);
        const l = p.locator('[data-resgate="paradas|outra"]'); await l.waitFor({ timeout: 30000 }); assert.match(await l.innerText(), /Vieram de outra pasta/); assert.equal(await l.locator('[data-act=recuperar]').count(), 0); assert.ok(!(await ler(p, files.paradas, 'Outra-Ficticia')).includes(txt));
        // manter guardado: o aviso some nesta visita, a cópia fica e o aviso volta na próxima
        await p.locator('[data-act=manter]').click(); await p.locator('.resgate').waitFor({ state: 'detached' }); await p.close(); const q = await ctx.newPage(); await q.goto(u + '#/inicio'); await q.locator('[data-resgate="paradas|outra"]').waitFor({ timeout: 60000 });
        console.log('ok outra pasta: não oferece recuperar; "Manter guardado" não apaga'); await ctx.close(); }
      // base da pasta mudou (cópia inteira): não sobrescreve
      for (const caso of ['portal', 'perdas', 'oee']) { const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' });
        const { p, m, txt, item } = await orfa(ctx, caso, { mudaBase: async arq => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), h = await d.getFileHandle(arq), o = JSON.parse(await (await h.getFile()).text()); if (o.databaseVersion != null) o.databaseVersion += 1; else o.rev = (o.rev || 0) + 1; o.zzOutra = 'OUTRA-ESTACAO'; (o.audit || o.auditLog).push({ id: 'zz', t: '2026-12-22T00:00:00', ts: '2026-12-22T00:00:00', u: 'Outra', user: 'Outra', a: 'outra' }); const w = await h.createWritable(); await w.write(JSON.stringify(o)); await w.close(); } });
        await abrir(p, '#/' + m); await quadro(p, m); const l = p.locator(item); await l.waitFor({ timeout: 30000 }); await l.locator('[data-act=recuperar]').click(); await l.getByText(/mudou depois|outra pasta/).last().waitFor({ timeout: 60000 }); const t = await ler(p, files[caso]);
        assert.ok(t.includes('OUTRA-ESTACAO') && !t.includes(txt), caso + ': não sobrescreve'); await abrir(p, '#/inicio'); await p.locator(item).waitFor({ timeout: 30000 }); console.log('ok ' + caso + ': base mudada não é sobrescrita e a cópia continua'); await ctx.close(); }
      // demonstração e consulta sem pasta: sem aviso
      { const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), { p } = await orfa(ctx, 'inic'); for (const h of ['?demo=1#/inic']) { await p.goto(u + h); await p.locator('iframe').first().waitFor({ state: 'attached', timeout: 60000 }); await p.waitForTimeout(4000); assert.equal(await p.locator('.resgate').count(), 0, h); }
        const c2 = await b.newContext(), q = await c2.newPage(); await q.goto(u + '#/linha'); await q.locator('iframe').first().waitFor({ state: 'attached', timeout: 60000 }); await q.waitForTimeout(3000); assert.equal(await q.locator('.resgate').count(), 0); assert.equal(await escopo(q, 'linha'), 'real-inicial', 'sem pasta o escopo é o mesmo de antes');
        console.log('ok demonstração e consulta sem pasta: sem aviso'); await c2.close(); await ctx.close(); }
    }
  } finally { await b?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

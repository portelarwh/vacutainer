// Linha 360° · BASE-PERGUNTA (23/12/2026): numa pasta sem linha360-base.json, a base nunca é criada sem a pessoa aceitar, venha a pasta da casca ou guardada no navegador.
// O "Não" vale até pedir "Criar a base"; a tela diz o que está valendo; erro de leitura não é base ausente; base criada por outra estação durante a pergunta não é apagada.
// Pasta e pessoas fictícias (OPFS), sem internet. LINHA_BASE_SO=caso roda só um.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), T = 'Módulo Linha 360°', ARQ = 'linha360-base.json', SO = process.env.LINHA_BASE_SO;
const ate = async (f, m) => { for (let i = 0; i < 240; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } assert.fail('não aconteceu: ' + m); };
const CASOS = {
  async 'casca'(x) {   // a casca liga a pasta, a pessoa diz Não
    await x.abre(); await x.liga(); assert.equal(x.P.length, 1, 'pergunta ao ligar'); await x.naoValeu(); await x.aceita();
  },
  // a casca liga antes de o módulo ler a pasta guardada: pergunta na abertura, uma vez só, e a leitura que chega depois não muda a resposta
  async 'tarde'(x) {
    await x.abre('casca'); await ate(() => x.P.length === 1, 'a casca liga e pergunta'); await x.leuGuardada(); await x.naoValeu(); assert.equal(x.P.length, 1, 'uma pergunta só'); await x.aceita();
  },
  async 'tarde-sim'(x) {
    x.sim = true; await x.abre('casca'); await ate(async () => !!await x.base(), 'criada na abertura'); await x.leuGuardada(); await x.muda('um'); await ate(async () => (await x.base()).checklists.some(c => c.id === 'um'), 'gravada'); assert.equal(x.P.length, 1, 'uma pergunta só');
  },
  // quem não pode gravar não recebe a pergunta nem o botão: a tela diz o motivo e o que fazer; ao entrar, a pergunta volta a valer
  async 'semsessao'(x) {
    x.sim = true; await x.pessoa(null); await x.abre(); await x.impedido(/Entre com o seu ID/); await x.pessoa('9099'); await x.muda('um'); await ate(() => x.P.length === 1, 'com sessão, pergunta'); await ate(async () => (await x.base())?.checklists.some(c => c.id === 'um'), 'criada'); assert.equal(x.P.length, 1);
  },
  async 'semsessao-casca'(x) { x.sim = true; await x.pessoa(null); await x.abre('casca'); await x.leuGuardada(); await x.impedido(/Entre com o seu ID/); },
  async 'semperfil'(x) { x.sim = true; await x.pessoa('9077'); await x.abre(); await x.impedido(/Seu perfil não permite criar a base/); },
  // o Sim é de quem respondeu: gravação que falhou depois do Sim não deixa outra pessoa criar sem ser perguntada
  async 'troca'(x) {
    x.sim = true; await x.abre(); await x.f.evaluate(() => { const e = Store.escrever; Store.escrever = async () => { throw new Error('disco cheio'); }; window.__volta = () => { Store.escrever = e; }; }); await x.muda('um'); await ate(() => x.f.evaluate(() => /disco cheio/.test(Store.lastErr)), 'a gravação falhou'); assert.equal(x.P.length, 1);
    await x.f.evaluate(() => Store.save()); assert.equal(x.P.length, 1, 'a mesma pessoa não é perguntada de novo'); x.sim = false; await x.pessoa('9098'); await x.f.evaluate(() => { window.__volta(); return Store.save(); }); await ate(() => x.P.length === 2, 'a outra pessoa é perguntada'); assert.equal(await x.base(), null);
  },
  async 'guardada'(x) {   // pasta guardada lida rápido: a primeira gravação pergunta antes de criar
    await x.abre(); await x.muda('um'); await ate(() => x.P.length === 1, 'pergunta antes da primeira gravação'); await x.p.waitForTimeout(800); await x.naoValeu(1); await x.aceita(2);
  },
  async 'sim'(x) {   // Sim na primeira gravação: cria com a alteração
    x.sim = true; await x.abre(); await x.muda('um'); await ate(async () => (await x.base())?.checklists.some(c => c.id === 'um'), 'criada com a alteração'); assert.equal(x.P.length, 1); assert.equal(await x.f.locator('[data-sembase]').count(), 0); await x.muda('dois'); await ate(async () => (await x.base()).checklists.some(c => c.id === 'dois'), 'segunda gravação'); assert.equal(x.P.length, 1, 'não pergunta de novo');
  },
  async 'erro'(x) {   // leitura recusada nunca vira ausência
    x.sim = true; await x.abre(); await x.f.evaluate(() => { const l = Store.ler; Store.ler = async () => { throw new DOMException('recusado', 'NotReadableError'); }; window.__volta = () => { Store.ler = l; }; }); await x.muda('um'); await x.f.evaluate(() => Store.save()); await x.liga(); await x.p.waitForTimeout(500);
    assert.equal(x.P.length, 0, 'não pergunta com erro de leitura'); assert.equal(await x.base(), null); assert.equal(await x.f.evaluate(() => Store.queue.length), 1); assert.equal(await x.f.locator('[data-sembase]').count(), 0);
  },
  // a base existe, mas o arquivo fica com 0 byte por um instante (outra estação gravando, pasta sincronizada): nunca uma base vazia por cima, responda a pessoa Sim quando responder
  async 'volta-curta'(x) { x.sim = true; await x.abre(); await x.zera(300); await x.liga(); assert.equal(x.P.length, 0, 'a base voltou em 0,3 s: não pergunta'); await x.muda('um'); await x.segue(false); },
  async 'volta-liga'(x) { x.sim = true; x.quando = 'depois'; await x.abre(); await x.zera(1500); await x.liga(); await x.muda('um'); await x.segue(true); },
  async 'volta-liga-logo'(x) { x.sim = true; await x.abre(); await x.zera(1500); await x.liga(); await x.muda('um'); await x.segue(true); },
  async 'volta-grava'(x) { x.sim = true; x.quando = 'depois'; await x.abre(); await x.zera(1500); await x.muda('um'); await x.segue(true); },
  async 'volta-grava-logo'(x) { x.sim = true; await x.abre(); await x.zera(2500); await x.muda('um'); await x.segue(true); },
  // a pergunta fica na tela o tempo que for: a trava de gravação entre abas (LINHA-SAVE-ABAS) está solta, e a outra aba grava
  async 'trava'(x) {
    await x.abre(); await x.f.evaluate(() => { window.__held = 0; window.__naPergunta = []; const req = navigator.locks.request.bind(navigator.locks);
      navigator.locks.request = (n, ...r) => { const cb = r.pop(), nossa = /^vac-gravar\|/.test(n); return req(n, ...r, async l => { if (l && nossa) window.__held++; try { return await cb(l); } finally { if (l && nossa) window.__held--; } }); };
      window.confirm = () => { window.__naPergunta.push(window.__held); return true; }; });
    await x.muda('um'); await ate(async () => (await x.base())?.checklists.some(c => c.id === 'um'), 'criada'); assert.deepEqual(await x.f.evaluate(() => window.__naPergunta), [0], 'uma pergunta, com a trava solta');
  },
  async 'outra'(x) {   // outra estação cria a base com a pergunta na tela
    await x.abre(); await x.f.evaluate(([n, b]) => { let respondeu = false; const l = Store.ler; window.confirm = () => { respondeu = true; return true; };   // a base chega antes da leitura seguinte à resposta
      Store.ler = async function () { if (respondeu) { respondeu = false; const w = await (await parent.fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(b); await w.close(); } return l.call(this); }; }, [ARQ, x.original]);
    const rev = JSON.parse(x.original).rev || 0; await x.muda('um'); await ate(async () => (await x.base())?.checklists.some(c => c.id === 'um'), 'gravada'); const b = await x.base(); assert.equal(b.rev, rev + 1, 'continua da base da outra estação'); assert.deepEqual(b.pontos.map(p => p.id), JSON.parse(x.original).pontos.map(p => p.id));
  },
};
(async () => {
  const falhas = []; for (const [nome, caso] of Object.entries(CASOS)) { if (SO && SO !== nome) continue; try { await duas('linha', T, async ({ p, erros }) => {
    const x = { p, P: [], sim: false, avisos: [] }; await p.exposeFunction('__aviso', t => { x.avisos.push(t); }); p.removeAllListeners('dialog'); p.on('dialog', async d => { if (!/Criar a base/.test(d.message())) return d.accept(); x.P.push(d.message()); if (x.quando === 'depois') await x.voltou(); return x.sim ? d.accept() : d.dismiss(); });
    await p.evaluate(async () => { const n = 'vacutainer-cadastros.json', h = await window.fixtureDir.getFileHandle(n), c = JSON.parse(await (await h.getFile()).text()), adm = c.perfis.find(f => f.codigo === 'ADMIN_TESTE');   // outra pessoa que grava e uma que só vê
      c.perfis.push({ ...adm, codigo: 'SO_VE', nome: 'Só consulta', permissoes: Object.fromEntries(Object.keys(adm.permissoes).map(m => [m, Object.fromEntries(Object.keys(adm.permissoes[m]).map(a => [a, a === 'ver']))])) });
      for (const [codigo, perfil] of [['9098', 'ADMIN_TESTE'], ['9077', 'SO_VE']]) c.usuarios.push({ codigo, nome: 'Pessoa Fictícia ' + codigo, perfil, ativo: true }); const w = await h.createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    x.original = await p.evaluate(async n => (await (await window.fixtureDir.getFileHandle(n)).getFile()).text(), ARQ);
    x.base = () => p.evaluate(async n => { for (let i = 0; ; i++) try {   // o arquivo trocado durante a leitura do teste dá NotReadableError: lê de novo
      const t = await (await (await window.fixtureDir.getFileHandle(n)).getFile()).text(); return t ? JSON.parse(t) : null; } catch (e) { if (e.name === 'NotFoundError') return null; if (e.name !== 'NotReadableError' || i > 20) throw e; await new Promise(r => setTimeout(r, 25)); } }, ARQ);
    x.abre = async (ordem = 'guardada') => {   // a pasta fica guardada e a base não existe
      await p.evaluate(async n => { await window.fixtureDir.removeEntry(n); Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(k => /linha\.base.*conhecida/.test(k)).forEach(k => localStorage.removeItem(k)); }, ARQ);
      // ordem fixa entre os dois jeitos de ligar a pasta, sem depender da velocidade da máquina: 'guardada' = o módulo lê a guardada e a casca, ao chegar, já o vê ligado; 'casca' = a guardada só é lida depois que a casca ligou e a pessoa respondeu
      await p.addInitScript(ordem => { if (window === top) return; window.addEventListener('DOMContentLoaded', () => { if (typeof sobreConferir === 'undefined') return; const ate = async f => { while (!f()) await new Promise(r => setTimeout(r, 20)); };
        if (ordem === 'casca') { const u = Store.usar, g = IDB.get; let ligou = false; Store.usar = async function () { try { return await u.apply(this, arguments); } finally { ligou = true; } }; IDB.get = async function (k) { if (k === 'pasta') await ate(() => ligou); const v = await g.apply(this, arguments); if (k === 'pasta') setTimeout(() => { window.__leuGuardada = true; }, 0); return v; }; }
        else { const c = vacPagina.conectar; window.__conectar = c; vacPagina.conectar = async function () { await ate(() => Store.dir && Store.perm && Store.lidoDir === Store.dir && !Store.saving); }; } }, { capture: true, once: true }); }, ordem);
      await p.reload(); await p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); window.fixtureDir = d; });
      x.f = await quadro(p, T); if (ordem === 'guardada') { await x.f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado() && Store.lidoDir === Store.dir && !Store.saving, null, { timeout: 90000 }); await x.f.evaluate(() => { vacPagina.conectar = window.__conectar; }); await p.waitForTimeout(700); await x.f.evaluate(() => { const o = toast; toast = (m, ...r) => { top.__aviso(String(m)); return o(m, ...r); }; }); assert.equal(x.P.length, 0, 'ler a pasta guardada não pergunta'); assert.equal(await x.base(), null); } };
    // outra aba da mesma pasta (a pergunta trava a página, não a outra aba): deixa o arquivo com 0 byte por ms e depois devolve a base
    x.zera = async (ms) => { x.q = x.q || await p.context().newPage(); if (x.q.url() === 'about:blank') { await x.q.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '' })); await x.q.goto(p.url()); }
      await x.q.evaluate(async ([n, b, ms]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), grava = async t => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
        await grava(''); window.__voltou = new Promise(r => setTimeout(r, ms)).then(() => grava(b)); }, [ARQ, x.original, ms]); };
    x.voltou = () => x.q.evaluate(() => window.__voltou);
    x.segue = async avisa => { await x.voltou(); const o = JSON.parse(x.original); await ate(async () => { const b = await x.base(); assert.ok(b, 'a base existe'); assert.deepEqual(b.pontos.map(k => k.id), o.pontos.map(k => k.id), 'os pontos da base ficam'); return b.checklists.some(c => c.id === 'um') && !await x.f.evaluate(() => Store.queue.length || Store.saving); }, 'a fila entra na base que voltou');
      const b = await x.base(); assert.equal(b.rev, (o.rev || 0) + 1, 'continua da base que existia'); assert.ok(o.pontos.length > 0); if (avisa) await ate(async () => x.avisos.some(t => /A base apareceu na pasta: nada foi criado/.test(t)), 'diz o que aconteceu'); };
    x.leuGuardada = async () => { await x.f.waitForFunction(() => window.__leuGuardada && Store.lidoDir === Store.dir && !Store.saving, null, { timeout: 90000 }); await p.waitForTimeout(500); };
    x.pessoa = id => p.evaluate(id => { const k = 'vac.app.' + vacAppHost.scope + '.'; for (const c of ['vac.userId', 'vac.user', 'vac.sessao']) localStorage.removeItem(k + c); if (id) { localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', 'Pessoa Fictícia ' + id); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); } const w = document.querySelector('iframe[title="Módulo Linha 360°"]').contentWindow; w.vacAoTrocarUsuario?.(); }, id);
    x.impedido = async re => { await x.f.evaluate(() => ir('mapa')); await x.liga(); await x.f.evaluate(() => Store.save()); await p.waitForTimeout(500); assert.equal(x.P.length, 0, 'não oferece criar'); assert.equal(await x.base(), null); const a = x.f.locator('[data-sembase]'); await a.waitFor({ timeout: 5000 }); assert.match(await a.innerText(), re); assert.equal(await x.f.locator('[data-criabase]').count(), 0, 'sem o botão'); };
    x.liga = () => x.f.evaluate(async () => { await vacPagina.conectar(await parent.vacAppHost.safeFolder('linha')); });
    x.muda = id => x.f.evaluate(id => Store.commit({ k: 'chk', it: { id, titulo: 'Fictício ' + id, frequencia: 'turno', ativo: true } }), id);
    x.naoValeu = async (fila = 0) => { const n = x.P.length; if (!fila) await x.muda('um'); await p.waitForTimeout(1500); await x.f.evaluate(() => Store.save()); await x.f.evaluate(() => vacAoVoltar()); await p.waitForTimeout(500);
      assert.equal(await x.base(), null, 'o Não vale: nada é criado'); assert.equal(x.P.length, n, 'não pergunta de novo sozinha'); assert.equal(await x.f.evaluate(() => Store.queue.length), 1, 'a alteração fica na fila');
      await x.f.evaluate(() => ir('mapa')); await x.f.locator('[data-sembase]', { hasText: 'ainda não tem a base da Linha 360°' }).waitFor({ timeout: 5000 }); assert.equal(await x.f.locator('.toast', { hasText: 'Pasta não conectada' }).count(), 0, 'não diz que a pasta está desligada'); };
    x.aceita = async () => { x.sim = true; const n = x.P.length; await x.f.locator('[data-sembase] [data-criabase]').click(); await ate(async () => (await x.base())?.checklists.some(c => c.id === 'um'), 'Criar a base grava a alteração'); assert.equal(x.P.length, n + 1); await ate(async () => await x.f.locator('[data-sembase]').count() === 0, 'o aviso sai'); assert.equal(await x.f.evaluate(() => Store.queue.length), 0); };
    await caso(x); assert.deepEqual(erros, []); console.log('ok ' + nome);
  }, ['A']); } catch (e) { falhas.push(nome); console.error('FALHOU ' + nome + ': ' + String(e.stack || e).slice(0, 900)); } }
  if (falhas.length) process.exit(1); console.log('linha-base-pergunta ok');
})();

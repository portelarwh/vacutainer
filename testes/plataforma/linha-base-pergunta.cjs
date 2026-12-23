// Linha 360° · BASE-PERGUNTA (23/12/2026): numa pasta sem linha360-base.json, a base nunca é criada sem a pessoa aceitar, venha a pasta da casca ou guardada no navegador.
// O "Não" vale até pedir "Criar a base"; a tela diz o que está valendo; erro de leitura não é base ausente; base criada por outra estação durante a pergunta não é apagada.
// Pasta e pessoas fictícias (OPFS), sem internet. LINHA_BASE_SO=caso roda só um.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), T = 'Módulo Linha 360°', ARQ = 'linha360-base.json', SO = process.env.LINHA_BASE_SO;
const ate = async (f, m) => { for (let i = 0; i < 240; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } assert.fail('não aconteceu: ' + m); };
const CASOS = {
  async 'casca'(x) {   // a casca liga a pasta, a pessoa diz Não
    await x.abre(); await x.liga(); assert.equal(x.P.length, 1, 'pergunta ao ligar'); await x.naoValeu(); await x.aceita();
  },
  async 'tarde'(x) {   // a pasta guardada só é lida depois da resposta
    await x.abre(3000); await ate(() => x.P.length === 1, 'a casca liga e pergunta'); await x.p.waitForTimeout(4000); await x.naoValeu(); await x.aceita();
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
  async 'outra'(x) {   // outra estação cria a base com a pergunta na tela
    await x.abre(); await x.f.evaluate(([n, b]) => { let respondeu = false; const l = Store.ler; window.confirm = () => { respondeu = true; return true; };   // a base chega antes da leitura seguinte à resposta
      Store.ler = async function () { if (respondeu) { respondeu = false; const w = await (await parent.fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(b); await w.close(); } return l.call(this); }; }, [ARQ, x.original]);
    const rev = JSON.parse(x.original).rev || 0; await x.muda('um'); await ate(async () => (await x.base())?.checklists.some(c => c.id === 'um'), 'gravada'); const b = await x.base(); assert.equal(b.rev, rev + 1, 'continua da base da outra estação'); assert.deepEqual(b.pontos.map(p => p.id), JSON.parse(x.original).pontos.map(p => p.id));
  },
};
(async () => {
  const falhas = []; for (const [nome, caso] of Object.entries(CASOS)) { if (SO && SO !== nome) continue; try { await duas('linha', T, async ({ p, erros }) => {
    const x = { p, P: [], sim: false }; p.removeAllListeners('dialog'); p.on('dialog', async d => { if (!/Criar a base/.test(d.message())) return d.accept(); x.P.push(d.message()); return x.sim ? d.accept() : d.dismiss(); });
    x.original = await p.evaluate(async n => (await (await window.fixtureDir.getFileHandle(n)).getFile()).text(), ARQ);
    x.base = () => p.evaluate(async n => { try { const t = await (await (await window.fixtureDir.getFileHandle(n)).getFile()).text(); return t ? JSON.parse(t) : null; } catch (e) { if (e.name === 'NotFoundError') return null; throw e; } }, ARQ);
    x.abre = async atraso => {   // a pasta fica guardada e a base não existe
      await p.evaluate(async n => { await window.fixtureDir.removeEntry(n); Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(k => /linha\.base.*conhecida/.test(k)).forEach(k => localStorage.removeItem(k)); }, ARQ);
      if (atraso) await p.addInitScript(ms => { if (window === top) return; window.addEventListener('DOMContentLoaded', () => { if (typeof sobreConferir === 'undefined') return; const g = IDB.get; IDB.get = async function (k) { if (k === 'pasta') await new Promise(r => setTimeout(r, ms)); return g.apply(this, arguments); }; }, { capture: true, once: true }); }, atraso);
      await p.reload(); await p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); window.fixtureDir = d; });
      x.f = await quadro(p, T); if (!atraso) { await x.f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado() && Store.lidoDir === Store.dir && !Store.saving); await p.waitForTimeout(700); assert.equal(x.P.length, 0); assert.equal(await x.base(), null); } };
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

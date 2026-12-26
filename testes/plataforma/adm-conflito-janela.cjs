// Janela de conflito do cadastro (25/12/2026), duas estações, dados fictícios. (1) ENDERECO: com o conflito aberto por cima de uma ficha, o endereço da página
// vai para outra ficha: o conflito continua na tela, com os botões, e a ficha de baixo volta com o que foi digitado. (2) SEGUIDAS (CEL-CONFLITO-BLOCO):
// duas alterações próprias do mesmo campo guardadas sem pasta são decididas numa janela só, na ordem em que foram feitas. Uso: … [endereco|seguidas]
process.env.FIXTURE_ADM_EDITA = '1';
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), CF = 'vacutainer-cadastros.json', so = process.argv[2];
(async () => {
  await duas('portal', 'Módulo Administração', async (A, B) => {
    for (const x of [A, B]) { await x.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await x.p.waitForTimeout(1200);
      await x.f.evaluate(() => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; localStorage.setItem('vac.bkp.portal', todayISO());
        window.__calmo = async () => { for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 100)); if (!Cad.gravando && !Cad.fila.length) return true; if (Cad.status === 'conflito') return false; } return false; };
        window.__ed = (tipo, codigo, k, v) => { const o = codigo ? Cad.D[tipo].find(y => y.codigo === codigo) : Cad.D[tipo]; return Cad.op({ acao: 'edição', tipo, codigo, mudancas: { [k]: { antes: clone(o[k] ?? null), depois: v } }, motivo: 'teste' }); };
        window.__fora = async f => { const wf = Store.writeFile; Store.writeFile = async () => { throw new Error('fora'); }; try { await f(); } finally { Store.writeFile = wf; } }; }); }
    const ler = () => A.p.evaluate(n => __ler(n), CF), B1 = (...a) => B.f.evaluate(async a => { Cad.mod = 0; await Cad.ler(); await __ed(...a); return __calmo(); }, a);
    await A.f.evaluate(async () => { await Cad.confirmar(Cad.ops(['F1', 'F2', 'F3', 'F4'].map(codigo => ({ acao: 'criação', tipo: 'familias', codigo, item: { codigo, nome: 'Família ' + codigo, cor: '#112233', ativo: true } }))), 'ok'); await __calmo(); });

    if (so !== 'seguidas') {
      assert.equal(await B1('familias', 'F1', 'nome', 'Nome de B'), true);
      await A.f.evaluate(() => { location.hash = '#cadastros/familias/F1'; }); await A.f.waitForSelector('#fBox [data-p="nome"]'); await A.f.fill('#fBox [data-p="nome"]', 'Nome de A');
      await A.f.evaluate(() => { window.__p = Ficha.salvar(); }); await A.f.waitForSelector('#coreModal [data-cd]');
      await A.f.evaluate(() => { location.hash = '#cadastros/familias/F2'; }); await A.p.waitForTimeout(500);
      const v = await A.f.evaluate(() => ({ t: document.querySelector('#coreModal').innerText, dono: Modal.owner, b: document.querySelectorAll('#coreModal [data-cd]').length }));
      assert.match(v.t, /Conflito ao gravar o cadastro/, 'a janela do conflito continua: ' + v.t.slice(0, 200)); assert.deepEqual([v.dono, v.b], ['conflito', 1]);
      await A.f.click('#coreModal [data-cd]'); assert.equal(await A.f.evaluate(() => __calmo()), true); assert.equal((await ler()).familias.find(x => x.codigo === 'F1').nome, 'Nome de B');
      // com o conflito decidido, o endereço volta a abrir fichas, com conteúdo
      await A.f.evaluate(() => { Ficha.dirty = false; Modal.close(true); location.hash = '#cadastros/familias/F2'; }); await A.f.waitForSelector('#fBox [data-p="nome"]'); assert.match(await A.f.locator('#coreModal').innerText(), /F2/); await A.f.evaluate(() => Modal.close(true));
      console.log('ok endereço para outra ficha não esvazia o conflito');
    }
    if (so !== 'endereco') {
      const abertas = () => A.f.evaluate(() => { window.__n = 0; const g = Cad.gravar; if (!Cad.__c) { Cad.__c = 1; Cad.gravar = function (...a) { __n++; return g.apply(this, a); }; } });
      const janelas = async () => A.f.evaluate(async () => { await __calmo(); return { conf: Cad.status, aberta: !!document.querySelector('.modal.on [data-cd],.modal.on [data-cx]') }; });
      // campo simples: A muda duas vezes sem pasta; B no meio. Aplicar a 1ª leva a 2ª junto, sem outra janela
      await A.f.evaluate(() => __fora(async () => { await __ed('familias', 'F3', 'nome', 'A um'); await __ed('familias', 'F3', 'nome', 'A dois'); })); await B1('familias', 'F3', 'nome', 'De B'); await abertas();
      await A.f.evaluate(() => Cad.gravar()); await A.f.waitForSelector('#coreModal [data-cd]'); assert.equal(await A.f.locator('#coreModal [data-ca]').count(), 1, 'uma decisão de cada vez, na ordem'); await A.f.click('#coreModal [data-ca]');
      assert.deepEqual(await janelas(), { conf: 'salvo', aberta: false }, 'uma janela só'); assert.equal((await ler()).familias.find(x => x.codigo === 'F3').nome, 'A dois');
      // três ou mais: a resolvida sozinha leva o valor dela adiante; um clique grava a última
      await A.f.evaluate(() => __fora(async () => { for (const v of ['A um', 'A dois', 'A três', 'A quatro']) await __ed('familias', 'F2', 'nome', v); })); await B1('familias', 'F2', 'nome', 'De B');
      await A.f.evaluate(() => Cad.gravar()); await A.f.waitForSelector('#coreModal [data-ca]'); await A.f.click('#coreModal [data-ca]');
      assert.deepEqual(await janelas(), { conf: 'salvo', aberta: false }, 'um clique resolve as quatro'); assert.equal((await ler()).familias.find(x => x.codigo === 'F2').nome, 'A quatro');
      // a do meio ainda depende de outro campo: a de baixo espera por ela, e nada diz que o próprio valor é de outra pessoa
      await A.f.evaluate(() => __fora(async () => { await __ed('familias', 'F2', 'nome', 'N um'); await Cad.op({ acao: 'edição', tipo: 'familias', codigo: 'F2', mudancas: { nome: { antes: 'N um', depois: 'N dois' }, cor: { antes: '#112233', depois: '#aa0000' } }, motivo: 'teste' }); await __ed('familias', 'F2', 'nome', 'N três'); }));
      await B1('familias', 'F2', 'nome', 'Outro de B'); await B1('familias', 'F2', 'cor', '#00bb00'); await A.f.evaluate(() => Cad.gravar()); await A.f.waitForSelector('#coreModal [data-ca]'); await A.f.click('#coreModal [data-ca]');
      const meio = await A.f.evaluate(() => ({ n: document.querySelectorAll('#coreModal [data-ca]').length, espera: document.querySelectorAll('#coreModal [data-espera]').length, t: document.querySelector('#coreModal .card').innerText })); assert.deepEqual([meio.n, meio.espera], [1, 1]); assert.match(meio.t, /"cor" foi mudado/); assert.doesNotMatch(meio.t, /"nome" foi mudado/);
      await A.f.click('#coreModal [data-ca]'); assert.deepEqual(await janelas(), { conf: 'salvo', aberta: false }); assert.deepEqual((({ nome, cor }) => [nome, cor])((await ler()).familias.find(x => x.codigo === 'F2')), ['N três', '#aa0000']);
      // descartar a 1ª: a 2ª ainda é uma escolha, na mesma janela
      await A.f.evaluate(() => __fora(async () => { await __ed('familias', 'F4', 'nome', 'A um'); await __ed('familias', 'F4', 'nome', 'A dois'); })); await B1('familias', 'F4', 'nome', 'De B');
      await A.f.evaluate(() => Cad.gravar()); await A.f.waitForSelector('#coreModal [data-cd]'); await A.f.click('#coreModal [data-cd]'); assert.match(await A.f.locator('#coreModal').innerText(), /A dois/); await A.f.click('#coreModal [data-ca]');
      assert.deepEqual(await janelas(), { conf: 'salvo', aberta: false }); assert.equal((await ler()).familias.find(x => x.codigo === 'F4').nome, 'A dois');
      // Apps de celular: a mensagem numa alteração, os limites na outra. Escolher as minhas nas duas grava as duas e mantém o que B mudou
      const base = { mensagemWhats: 'Antes', alertas: { horaPct: 140 }, avisos: { versao: { on: true } } }; assert.equal(await B1('parametros', null, 'celular', base), true); await A.f.evaluate(async () => { Cad.mod = 0; await Cad.ler(); });
      await A.f.evaluate(b => __fora(async () => { await __ed('parametros', null, 'celular', { ...b, mensagemWhats: 'De A' }); await __ed('parametros', null, 'celular', { ...b, mensagemWhats: 'De A', alertas: { horaPct: 150 } }); }), base);
      assert.equal(await B1('parametros', null, 'celular', { ...base, avisos: { versao: { on: false } } }), true);
      await A.f.evaluate(() => Cad.gravar()); await A.f.waitForSelector('#coreModal [data-cx]'); await A.f.click('#coreModal [data-cx="mensagemWhats"][data-q="minha"]'); await A.f.click('#coreModal [data-cx="alertas.horaPct"][data-q="minha"]');
      assert.deepEqual(await janelas(), { conf: 'salvo', aberta: false }, 'uma janela só'); assert.deepEqual((await ler()).parametros.celular, { mensagemWhats: 'De A', alertas: { horaPct: 150 }, avisos: { versao: { on: false } } });
      console.log('ok duas alterações seguidas do mesmo campo: uma janela só');
    }
    assert.deepEqual([...A.erros, ...B.erros], []);
  });
})().catch(e => { console.error(e.message ? e.message.slice(0, 2500) : e); process.exit(1); });

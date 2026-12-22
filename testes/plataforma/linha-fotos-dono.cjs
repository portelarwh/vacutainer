// Árvore de equipamentos · Entrega 3 (22/12/2026): dono da foto na base e no export da Linha 360°. Dados fictícios.
//  1. demonstração: a pasta define o dono (EQ10 Tray Loader); foto na raiz fica sem dono;
//  2. o mapa corrige e vence a pasta; eq:'' é "sem equipamento"; eq:null volta à pasta;
//  3. o export leva as fotos só com o caminho; pasta não lida sai com fotosPasta:false, sem dono de pasta;
//  4. sem "configurar" nada é gravado; duas estações não apagam a correção uma da outra;
//  5. equipamento desativado continua dono; falha de gravação avisa "aguardando gravação".
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m), R = 'IMAGENS/Linha/';
const RAIZ = R + 'raiz.svg', EQ10 = R + 'EQ10 Tray Loader/tray.svg', OUTRA = R + 'Inspecao/outra.svg';
const dono = (f, a) => f.evaluate(a => { const d = donoFoto(a); return { eq: d.eq, origem: d.origem }; }, a);

async function demonstracao() {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(decodeURIComponent(q.url))) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), erros = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); page.on('pageerror', e => erros.push(e.message));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await quadro(page, 'Módulo Linha 360°');
    await f.waitForSelector('#cv');
    await f.evaluate(() => { App.tab = 'config'; render(); }); await f.click('#cfFotos'); await f.waitForSelector('#fGrid [data-fimg]');
    const d = await f.evaluate(() => {
      const de = p => Fotos.r.itens.find(i => i.pasta === p)?.caminho, q = a => donoFoto(a);
      return { cods: ['EQ10', 'EQ03'].filter(c => codigosCadastro().includes(c)), tray: q(de('EQ10 Tray Loader')), gel: q(de('EQ03 Gel dispensor')), raiz: q(de('')) };
    });
    assert.deepEqual(d, { cods: ['EQ10', 'EQ03'], tray: { eq: 'EQ10', origem: 'pasta' }, gel: { eq: 'EQ03', origem: 'pasta' }, raiz: { eq: '', origem: '' } });
    assert.deepEqual(erros, [], 'sem erro de JavaScript (demonstração)');
    ok('demonstração: a pasta define o dono; foto na raiz fica sem dono');
  } finally { await browser.close(); srv.close(); }
}

async function estacoes() {
  await duas('linha', 'Módulo Linha 360°', async (A, B) => {
    const arquivo = () => A.p.evaluate(() => __ler('linha360-base.json'));
    const quieto = x => x.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
    await A.p.evaluate(async nomes => {
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      for (const cam of nomes) {
        const p = cam.split('/'), arq = p.pop(); let d = raiz;
        for (const n of p) d = await d.getDirectoryHandle(n, { create: true });
        const w = await (await d.getFileHandle(arq, { create: true })).createWritable(); await w.write('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>'); await w.close();
      }
    }, [RAIZ, EQ10, OUTRA]);
    for (const x of [A, B]) {
      await x.f.waitForFunction(() => Store.perm && Store.dir && !Store.saving && Store.baseFound && fmPode('configurar'), null, { timeout: 60000 });
      await x.f.evaluate(async () => {
        await lerFotos(true);
        window.__av = []; const t = window.toast; window.toast = (m, e) => { __av.push(String(m)); return t(m, e); };
      });
      await x.f.evaluate(() => { App.tab = 'config'; render(); });
    }
    const gravar = async (x, arq, eq) => { await x.f.evaluate(([a, e]) => { __av.length = 0; fotoDonoGravar(a, e); }, [arq, eq]); await quieto(x); await x.f.waitForFunction(() => __av.length > 1, null, { timeout: 20000 }); return x.f.evaluate(() => __av.slice()); };
    assert.ok(await A.f.evaluate(() => ['EQ10', 'EQ01', 'EQ03'].every(c => codigosCadastro().includes(c))), 'códigos no cadastro');
    assert.deepEqual(await dono(A.f, EQ10), { eq: 'EQ10', origem: 'pasta' });
    assert.deepEqual(await dono(A.f, RAIZ), { eq: '', origem: '' });

    // 2 · o mapa corrige
    assert.deepEqual(await gravar(A, RAIZ, 'EQ01'), ['Foto ligada a EQ01, aguardando gravação.', 'Foto ligada a EQ01.']);
    assert.deepEqual(await dono(A.f, RAIZ), { eq: 'EQ01', origem: 'mapa' });
    let b = await arquivo();
    assert.equal(b.fotosDono.length, 1); assert.equal(b.fotosDono[0].porId, '9099'); assert.ok(b.fotosDono[0].em && b.fotosDono[0].por);
    assert.equal((await gravar(A, EQ10, '')).at(-1), 'Foto marcada sem equipamento.');
    assert.deepEqual(await dono(A.f, EQ10), { eq: '', origem: 'mapa' });
    assert.equal((await gravar(A, EQ10, null)).at(-1), 'Foto volta ao equipamento da pasta.');
    assert.deepEqual(await dono(A.f, EQ10), { eq: 'EQ10', origem: 'pasta' });
    ok('o mapa corrige e vence a pasta; vazio é "sem equipamento"; nulo volta à pasta');

    // 4 · export
    await A.f.evaluate(([a, c]) => { colocarFoto(a, [40, 50]); colocarFoto(c, [10, 20]); }, [EQ10, RAIZ]); await quieto(A);
    let x = (await arquivo()).exports; const item = a => x.fotos.find(i => i.arq === a);
    assert.equal(x.fotosPasta, true);
    assert.deepEqual(item(RAIZ), { arq: RAIZ, eq: 'EQ01', origem: 'mapa', x: 10, y: 20 });
    assert.deepEqual(item(EQ10), { arq: EQ10, eq: 'EQ10', origem: 'pasta', x: 40, y: 50 });
    assert.deepEqual(item(OUTRA), { arq: OUTRA, eq: '', origem: '' });
    assert.equal(x.fotos.length, 3); assert.doesNotMatch(JSON.stringify(x.fotos), /data:|<svg/);
    ok('export: fotosPasta, dono, origem, x/y só das colocadas e nenhum conteúdo de imagem');

    // a gravação que chega antes do fim da primeira leitura da pasta espera por ela
    await A.f.evaluate(() => { const l = vacImagens.listar; vacImagens.listar = async (...a) => { await new Promise(r => setTimeout(r, 1500)); vacImagens.listar = l; return l(...a); }; Fotos.r = null; lerFotos(true); });
    await gravar(A, OUTRA, 'EQ03');
    assert.equal((await arquivo()).exports.fotosPasta, true, 'o export não sai como "pasta não lida" só porque a leitura estava em andamento');
    ok('gravação durante a primeira leitura espera a pasta');

    // 5 · pasta não lida
    x = await A.f.evaluate(() => { const r = Fotos.r; Fotos.r = { ok: false, itens: [], motivo: 'x' }; const e = calcExports(Store.data); Fotos.r = r; return e; });
    assert.equal(x.fotosPasta, false);
    assert.ok(x.fotos.every(i => i.origem === 'mapa' || i.origem === ''), 'sem dono de pasta inventado');
    assert.deepEqual(x.fotos.map(i => i.arq).sort(), [EQ10, OUTRA, RAIZ].sort(), 'só as conhecidas pela base');
    assert.deepEqual(item(EQ10), { arq: EQ10, eq: '', origem: '', x: 40, y: 50 });
    ok('pasta não lida: fotosPasta:false e nada de dono pela pasta');

    // 7 · duas estações
    await B.f.evaluate(() => Store.reload());
    await gravar(A, EQ10, 'EQ03'); await gravar(B, RAIZ, 'EQ10');
    b = await arquivo(); const reg = a => b.fotosDono.find(r => r.id === a);
    assert.equal(reg(EQ10).eq, 'EQ03', 'a correção de A não some'); assert.equal(reg(RAIZ).eq, 'EQ10', 'a de B entra');
    assert.equal(reg(RAIZ).por, 'Pessoa Fictícia B');
    await A.f.evaluate(() => Store.reload()); await gravar(A, RAIZ, 'EQ01'); b = await arquivo();
    assert.equal(reg(RAIZ).eq, 'EQ01'); assert.equal(reg(RAIZ).por, 'Pessoa Fictícia A'); assert.equal(reg(EQ10).eq, 'EQ03');
    assert.equal(b.fotosDono.length, 3, 'um registro por foto');
    ok('duas estações: as duas correções ficam; na mesma foto vale a última, com quem');

    // 8 · equipamento desativado
    await gravar(A, EQ10, null);
    await A.f.evaluate(() => { const c = vacCad(); c.equipamentos.find(e => e.codigo === 'EQ10').ativo = false; });
    assert.equal(await A.f.evaluate(() => eqsTodos().find(e => e.codigo === 'EQ10').ativo), false);
    assert.deepEqual(await dono(A.f, EQ10), { eq: 'EQ10', origem: 'pasta' });
    ok('equipamento desativado continua dono da foto');

    // 10 · tirar do mapa não perde a correção
    await A.f.evaluate(a => tirarFoto(a), RAIZ); await quieto(A);
    assert.deepEqual(await dono(A.f, RAIZ), { eq: 'EQ01', origem: 'mapa' });
    ok('tirar do mapa não perde a correção');

    // 9 · falha de gravação
    await A.f.evaluate(() => { window.__esc = Store.escrever; Store.escrever = async () => { throw new Error('disco fictício'); }; __av.length = 0; fotoDonoGravar(Fotos.r.itens[0].caminho, 'EQ03'); });
    await A.f.waitForFunction(() => Store.lastErr && !Store.saving, null, { timeout: 20000 });
    await A.f.waitForTimeout(800);
    const avisos = await A.f.evaluate(() => __av.filter(m => m.startsWith('Foto ')));
    assert.deepEqual(avisos, ['Foto ligada a EQ03, aguardando gravação.']);
    await A.f.locator('#l3Fila [data-fila]').first().waitFor({ state: 'visible' });
    const primeira = await A.f.evaluate(() => Fotos.r.itens[0].caminho);
    await A.f.evaluate(async () => { Store.escrever = window.__esc; await Store.save(); }); await quieto(A);
    assert.equal((await arquivo()).fotosDono.find(r => r.id === primeira).eq, 'EQ03');
    ok('falha de gravação: "aguardando gravação", aviso da fila e nada se perde');

    // 6 · sem "configurar"
    await A.f.evaluate(() => {
      const c = JSON.parse(localStorage.getItem('vac.cadastros')); c.usuarios.push({ codigo: '9102', nome: 'Líder Fictício', perfil: 'LIDER', turno: 'T1', ativo: true });
      localStorage.setItem('vac.cadastros', JSON.stringify(c)); localStorage.setItem('vac.userId', '9102'); localStorage.setItem('vac.user', 'Líder Fictício');
      localStorage.setItem('vac.sessao', JSON.stringify({ id: '9102', ate: Date.now() + 36e5 })); vacAoTrocarUsuario();
    });
    await A.f.waitForFunction(() => !fmPode('configurar'));
    const antes = await A.f.evaluate(() => { __av.length = 0; return Store.queue.length; });
    await A.f.evaluate(a => fotoDonoGravar(a, 'EQ03'), EQ10);
    assert.equal(await A.f.evaluate(() => Store.queue.length), antes);
    assert.ok((await A.f.evaluate(() => __av.slice())).some(m => /não permite/.test(m)), 'aviso de recusa');
    ok('sem "configurar": recusado, sem nada na fila');

    assert.deepEqual([...A.erros, ...B.erros], [], 'sem erro de JavaScript');
    ok('sem erro de JavaScript');
  });
}

(async () => { await demonstracao(); await estacoes(); })().catch(e => { console.error(e); process.exit(1); });

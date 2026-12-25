// Árvore de equipamentos · Entrega 3 (22/12/2026): dono da foto na base e no export da Linha 360°. Dados fictícios.
//  1. demonstração: a pasta define o dono (EQ10 Tray Loader); foto na raiz fica sem dono;
//  2. o mapa corrige e vence a pasta; eq:'' é "sem equipamento"; eq:null volta à pasta;
//  3. o export leva as fotos só com o caminho; pasta não lida sai com fotosPasta:false, sem dono de pasta;
//  4. sem "configurar" nada é gravado; duas estações não apagam a correção uma da outra;
//  5. equipamento desativado continua dono; falha de gravação avisa "aguardando gravação";
//  6. a janela da foto mostra e troca o equipamento; ao colocar foto sem dono, a tela sugere (só grava no clique);
//  7. o banco filtra por equipamento, o painel Equipamentos conta as fotos e as correções órfãs saem só com clique.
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
    const toastDemo = await f.evaluate(() => { const L = [], t = window.toast; window.toast = m => L.push(String(m)); fotoDonoGravar(Fotos.r.itens[0].caminho, 'EQ03'); window.toast = t; return L; });
    assert.deepEqual(toastDemo, ['Foto ligada a EQ03. Só nesta demonstração.']);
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

    // correção órfã removida na pasta de verdade: o aviso fala da correção, não da pasta
    await gravar(A, R + 'Antiga/sumiu.jpg', 'EQ10');
    await A.f.evaluate(() => { App.tab = 'config'; App.cfFotos = true; App.edit = false; render(); __av.length = 0; });
    await A.f.locator('[data-forfas] li', { hasText: 'sumiu.jpg' }).getByRole('button', { name: 'Remover' }).click();
    await quieto(A); await A.f.waitForFunction(() => __av.length > 1, null, { timeout: 20000 });
    assert.deepEqual(await A.f.evaluate(() => __av.slice()), ['Correção removida, aguardando gravação.', 'Correção removida.']);
    assert.equal((await arquivo()).fotosDono.find(r => r.id === R + 'Antiga/sumiu.jpg').eq, null);
    ok('correção órfã: confirmação e "Correção removida"');

    // 6 · sem "configurar"
    await A.f.evaluate(() => {
      const c = JSON.parse(localStorage.getItem('vac.cadastros')); c.usuarios.push({ codigo: '9102', nome: 'Líder Fictício', perfil: 'LIDER', turno: 'T1', ativo: true });
      /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
      localStorage.setItem('vac.cadastros', JSON.stringify(c)); for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = '9102'; localStorage.setItem('vac.userId', '9102'); localStorage.setItem('vac.user', 'Líder Fictício');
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

/* Task 3 · a janela da foto mostra e troca o dono; sugestão ao colocar; e a leitura da pasta que chega tarde */
async function janela() {
  await duas('linha', 'Módulo Linha 360°', async (A, B) => {
    const quieto = x => x.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
    const reg = a => A.p.evaluate(() => __ler('linha360-base.json')).then(b => (b.fotosDono || []).find(r => r.id === a));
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
      await x.f.evaluate(async () => { await lerFotos(true); App.tab = 'config'; render(); });
    }
    const M = A.f.locator('#l3FotoModal'), linha = () => M.locator('[data-fdono]').innerText(), trocar = M.locator('[data-fotoeq]');
    const abrir = (a, x = A) => x.f.evaluate(a => { document.querySelector('#l3FotoModal [data-fx]')?.click(); verFoto(a); }, a);
    const focoNoTrocar = () => A.f.evaluate(() => !!document.activeElement?.dataset?.fotoeq);

    // 1 · a linha da janela
    await abrir(EQ10);
    assert.equal(await linha(), 'Equipamento: EQ10 · Tray Loader (pela pasta)');
    assert.equal(await M.locator('[data-fdono] b').innerText(), 'EQ10 · Tray Loader');
    assert.equal(await trocar.innerText(), 'Trocar');
    ok('janela da foto: equipamento pela pasta, com Trocar');

    // 2 · Trocar, buscar e escolher; Esc fecha só a escolha
    await trocar.click();
    const E = A.f.locator('#fotoEq');
    assert.equal(await E.getAttribute('role'), 'dialog');
    const lista = await A.f.evaluate(() => [...document.querySelectorAll('#fotoEq [data-fesc]')].map(b => [b.dataset.fesc, b.innerText.replace(/\s+/g, ' ').trim(), parseInt(b.style.paddingLeft, 10)]));
    const cad = await A.f.evaluate(() => eqsTodos().filter(e => e.ativo && e.tipo !== 'linha').map(e => [e.codigo, e.codigo + ' · ' + e.nome, 8 + 14 * (arvEq().nivel(e.codigo) - 1)]));
    assert.deepEqual([...lista].sort(), [...cad].sort(), 'equipamentos ativos, código · nome, recuo pelo nível');
    assert.equal(await E.locator('[data-fsem]').innerText(), 'Sem equipamento');
    assert.equal(await E.locator('[data-fvolta]').count(), 0, 'sem correção não há o que desfazer');
    await E.locator('input').press('Escape');
    assert.equal(await E.count(), 0); assert.equal(await M.count(), 1, 'o primeiro Esc fecha só a escolha'); assert.ok(await focoNoTrocar(), 'o foco volta ao Trocar');
    await A.f.locator('#l3FotoModal [data-fotoeq]').press('Escape');
    assert.equal(await M.count(), 0, 'o segundo Esc fecha a janela');
    await abrir(EQ10); await trocar.click(); await E.locator('input').fill('EQ01');
    assert.deepEqual(await A.f.evaluate(() => [...document.querySelectorAll('#fotoEq [data-fesc]')].map(b => b.dataset.fesc)), ['EQ01']);
    await E.locator('[data-fesc="EQ01"]').click();
    assert.equal(await E.count(), 0); assert.ok(await focoNoTrocar(), 'o foco volta ao Trocar');
    const nomeEq01 = await A.f.evaluate(() => eqsTodos().find(e => e.codigo === 'EQ01').nome);
    assert.equal(await linha(), `Equipamento: EQ01 · ${nomeEq01} (corrigido no mapa por Pessoa Fictícia de Verificação em 15/11 12:00)`);
    await quieto(A); assert.equal((await reg(EQ10)).eq, 'EQ01');
    ok('Trocar: busca, escolha e Esc; a janela mostra quem corrigiu e quando, e a base recebe');

    // voltar à aba, Sincronizar e Atualizar releem a pasta: a escolha aberta, o texto digitado e o foco ficam
    await trocar.click(); await E.locator('input').fill('EQ0');
    await A.f.evaluate(async () => { await Store.reload(); await lerFotos(true); });
    await A.f.waitForTimeout(700);
    assert.equal(await E.count(), 1, 'a releitura não fecha a escolha');
    assert.equal(await E.locator('input').inputValue(), 'EQ0', 'o texto digitado fica');
    assert.ok(await A.f.evaluate(() => document.activeElement === document.querySelector('#fotoEq input')), 'o foco continua no campo');
    await E.locator('input').press('Escape'); assert.equal(await E.count(), 0); assert.ok(await focoNoTrocar(), 'o foco volta ao Trocar');
    ok('releitura da pasta não apaga a escolha Trocar aberta');

    // 3 · Voltar ao da pasta e Sem equipamento
    await trocar.click(); assert.equal(await E.locator('[data-fvolta]').innerText(), 'Voltar ao da pasta (EQ10)');
    await E.locator('[data-fvolta]').click();
    assert.equal(await linha(), 'Equipamento: EQ10 · Tray Loader (pela pasta)'); await quieto(A); assert.equal((await reg(EQ10)).eq, null);
    await trocar.click(); await E.locator('[data-fsem]').click();
    assert.equal(await linha(), 'Sem equipamento (corrigido no mapa por Pessoa Fictícia de Verificação em 15/11 12:00)');
    await abrir(OUTRA); assert.equal(await linha(), 'Sem equipamento');
    await trocar.click(); await E.locator('[data-fsem]').click(); await trocar.click();
    assert.equal(await E.locator('[data-fvolta]').innerText(), 'Voltar ao da pasta (sem equipamento)');
    await E.locator('[data-fvolta]').click(); assert.equal(await linha(), 'Sem equipamento');
    ok('voltar ao da pasta e "Sem equipamento"');

    // código fora do cadastro
    await A.f.evaluate(a => fotoDonoGravar(a, 'EQ99'), OUTRA); await abrir(OUTRA);
    assert.match(await linha(), /^Equipamento: EQ99 \(fora do cadastro\) \(corrigido no mapa por /);
    await A.f.evaluate(a => fotoDonoGravar(a, null), OUTRA); await quieto(A);
    ok('código fora do cadastro aparece como tal');

    // 7 · pasta não lida
    await A.f.evaluate(() => { window.__r = Fotos.r; Fotos.r = { ok: false, itens: [], motivo: 'x' }; });
    await abrir(OUTRA); assert.equal(await linha(), 'Equipamento: pasta não lida');
    await A.f.evaluate(a => fotoDonoGravar(a, 'EQ01'), EQ10); await abrir(EQ10);
    assert.match(await linha(), /^Equipamento: EQ01 · .+ \(corrigido no mapa por /, 'a correção vale mesmo sem a pasta');
    await trocar.click(); assert.equal(await E.locator('[data-fvolta]').innerText(), 'Voltar ao da pasta', 'sem afirmar o dono pela pasta');
    await E.locator('input').press('Escape');
    await A.f.evaluate(a => fotoDonoGravar(a, null), EQ10);
    await A.f.evaluate(a => colocarFoto(a, [90, 90]), OUTRA);
    assert.equal(await A.f.locator('#fotoSug').count(), 0, 'pasta não lida: não sei se tem dono, não sugere');
    await A.f.evaluate(() => { Fotos.r = window.__r; }); await quieto(A);
    ok('pasta não lida: a janela diz "pasta não lida" e não há sugestão');

    // 8 · equipamento desativado
    await A.f.evaluate(() => { fotoDonoGravar('IMAGENS/Linha/EQ10 Tray Loader/tray.svg', null); vacCad().equipamentos.find(e => e.codigo === 'EQ10').ativo = false; });
    await abrir(EQ10); assert.equal(await linha(), 'Equipamento: EQ10 · Tray Loader (desativado) (pela pasta)');
    await trocar.click(); assert.equal(await E.locator('[data-fesc="EQ10"]').count(), 0, 'desativado não é oferecido');
    await E.locator('input').press('Escape');
    await A.f.evaluate(() => { vacCad().equipamentos.find(e => e.codigo === 'EQ10').ativo = true; }); await quieto(A);
    ok('equipamento desativado continua dono, marcado');

    // 9 · outra estação
    await B.f.evaluate(a => fotoDonoGravar(a, 'EQ03'), EQ10); await quieto(B);
    await A.f.evaluate(() => Store.reload()); await abrir(EQ10);
    assert.match(await linha(), /^Equipamento: EQ03 · .+ \(corrigido no mapa por Pessoa Fictícia B em 15\/11 12:00\)$/);
    await A.f.locator('#l3FotoModal [data-fx]').first().click();
    ok('outra estação: a janela diz quem corrigiu e quando');

    // 5 · sugestão ao colocar
    // um ponto da planta com quatro equipamentos vinculados: a sugestão mostra só três, na ordem do ponto
    const alvo = await A.f.evaluate(async () => {
      const p = pontos().find(p => pontoPerto({ x: p.x, y: p.y })?.id === p.id), outros = eqs().filter(e => e.tipo === 'equipamento' && !['EQ01', 'EQ03', 'EQ10'].includes(e.codigo)).map(e => e.codigo);
      for (const c of ['EQ01', 'EQ03', 'EQ10', outros[0]]) await vincularEq(c, p.id);
      const L = eqDoPonto(P(p.id)).lista;
      return { xy: [p.x, p.y], n: L.length, lista: L.slice(0, 3) };
    });
    assert.ok(alvo.n >= 4 && alvo.lista.includes('EQ01'), 'ponto com quatro equipamentos: ' + JSON.stringify(alvo));
    await quieto(A);
    const S = A.f.locator('#fotoSug'), botoes = () => A.f.evaluate(() => [...document.querySelectorAll('#fotoSug [data-sugeq]')].map(b => b.dataset.sugeq));
    await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [RAIZ, alvo.xy]);
    assert.equal(await S.getAttribute('role'), 'status');
    assert.match(await S.innerText(), /Foto sem equipamento\. Ligar a:/);
    assert.deepEqual(await botoes(), alvo.lista);
    await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [EQ10, alvo.xy]);
    assert.equal(await S.count(), 0, 'foto com dono não recebe sugestão');
    await quieto(A); const n = async () => (await A.p.evaluate(() => __ler('linha360-base.json'))).fotosDono.length;
    // 6 · Agora não
    const antes = await n();
    await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [RAIZ, alvo.xy]); await S.getByRole('button', { name: 'Agora não' }).click();
    assert.equal(await S.count(), 0); await quieto(A); assert.equal(await n(), antes); assert.equal(await reg(RAIZ), undefined);
    await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [RAIZ, alvo.xy]); await S.locator('[data-sugeq="EQ01"]').click();
    assert.equal(await S.count(), 0);
    assert.deepEqual(await dono(A.f, RAIZ), { eq: 'EQ01', origem: 'mapa' }); await quieto(A); assert.equal((await reg(RAIZ)).eq, 'EQ01');
    ok('sugestão ao colocar foto sem dono: um clique grava; "Agora não" não grava nada');
    await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [OUTRA, alvo.xy]); assert.equal(await S.count(), 1);
    await S.waitFor({ state: 'detached', timeout: 20000 });
    ok('a sugestão fecha sozinha');
    await quieto(A);

    // a escolha explícita no mapa ("sem equipamento") vence a sugestão
    await A.f.evaluate(a => fotoDonoGravar(a, ''), EQ10);
    await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [EQ10, alvo.xy]);
    assert.equal(await S.count(), 0, '"sem equipamento" de propósito não recebe sugestão');
    await A.f.evaluate(a => fotoDonoGravar(a, null), EQ10);
    ok('correção do mapa: sem sugestão');

    // os botões da sugestão não ficam na tela depois de redesenhar ou trocar de aba
    for (const troca of ['render()', "ir('cil')"]) {
      await A.f.evaluate(([a, xy]) => colocarFoto(a, xy), [OUTRA, alvo.xy]); assert.equal(await S.count(), 1);
      await A.f.evaluate(troca); assert.equal(await S.count(), 0, 'sugestão fora depois de ' + troca);
    }
    await A.f.evaluate(() => ir('config'));
    ok('redesenhar ou trocar de aba tira a sugestão');
    await quieto(A);

    // Visão da linha é consulta: sem Trocar
    await A.f.evaluate(() => ir('mapa')); await abrir(EQ10);
    assert.match(await linha(), /^Equipamento: /); assert.equal(await trocar.count(), 0, 'Visão da linha: sem Trocar');
    await A.f.evaluate(a => fotoTrocarEq(a), EQ10); assert.equal(await A.f.locator('#fotoEq').count(), 0, 'chamada forçada na consulta');
    await A.f.locator('#l3FotoModal [data-fx]').first().click(); await A.f.evaluate(() => ir('config'));
    ok('Visão da linha: a janela mostra o equipamento, sem Trocar');

    // leitura em andamento não é "pasta não lida"
    await A.f.evaluate(() => { window.__r = Fotos.r; window.__l = Fotos.lendo; Fotos.r = null; Fotos.lendo = new Promise(() => {}); });
    await A.f.evaluate(() => { document.querySelector('#l3FotoModal [data-fx]')?.click(); verFoto(fotosMapa()[0].id); });
    assert.equal(await linha(), 'Equipamento: lendo a pasta…');
    await A.f.evaluate(() => { Fotos.r = window.__r; Fotos.lendo = window.__l; document.querySelector('#l3FotoModal [data-fx]').click(); });
    ok('leitura em andamento: "lendo a pasta…"');

    // a janela aberta durante a leitura é redesenhada quando a listagem termina
    await A.f.evaluate(() => { const l = vacImagens.listar; vacImagens.listar = async (...a) => { await new Promise(r => { window.__solta = r; }); vacImagens.listar = l; return l(...a); }; Fotos.r = null; window.__lendo = lerFotos(true); });
    await abrir(EQ10); assert.equal(await linha(), 'Equipamento: lendo a pasta…');
    await A.f.evaluate(async () => { window.__solta(); await window.__lendo; });
    assert.equal(await linha(), 'Equipamento: EQ10 · Tray Loader (pela pasta)', 'o dono aparece sem fechar a janela');
    await A.f.locator('#l3FotoModal [data-fx]').first().click();
    ok('janela aberta durante a leitura mostra o dono quando a pasta termina');

    // o item LINHA não é oferecido, seja qual for a caixa ou o tipo
    await A.f.evaluate(() => {
      vacCad().equipamentos.push({ codigo: 'linha', nome: 'Linha fictícia', tipo: 'equipamento', ativo: true }); arvCache = nomeCache = null;
    });
    await abrir(EQ10); await trocar.click();
    assert.ok(await E.locator('[data-fesc]').count() > 0);
    assert.ok(await A.f.evaluate(() => eqs().some(e => e.codigo === 'linha')), 'o item está no cadastro que a tela lê');
    assert.equal(await E.locator('[data-fesc="linha"]').count(), 0, 'LINHA fora da escolha');
    await E.locator('input').press('Escape'); await A.f.evaluate(() => { const L = vacCad().equipamentos; L.splice(L.findIndex(e => e.codigo === 'linha'), 1); arvCache = nomeCache = null; document.querySelector('#l3FotoModal [data-fx]').click(); });
    ok('a escolha não oferece o item LINHA');

    // Task 2 · uma leitura que falhou não atrasa as gravações seguintes
    const ms = await A.f.evaluate(async () => { const r = Fotos.r, l = Fotos.lendo; Fotos.r = { ok: false, itens: [] }; Fotos.lendo = new Promise(() => {}); const t = performance.now(); await Store.save(); const d = performance.now() - t; Fotos.r = r; Fotos.lendo = l; return d; });
    assert.ok(ms < 4000, 'gravação sem esperar a pasta que já falhou: ' + ms);
    ok('pasta que não lista não atrasa a gravação');

    // Task 2 · a listagem da pasta antiga que termina depois da troca não vale
    await B.p.evaluate(async () => { const r = await navigator.storage.getDirectory(), d = await r.getDirectoryHandle('Outra-Ficticia', { create: true }); await d.getDirectoryHandle('00. Bases', { create: true }); window.__outra = d; });
    await B.f.evaluate(() => {
      const l = vacImagens.listar; vacImagens.listar = () => { vacImagens.listar = l; return new Promise(ok => { window.__solta = () => ok({ ok: true, itens: [{ caminho: 'IMAGENS/Linha/VELHA.svg', nome: 'VELHA.svg', pasta: '' }], pasta: 'IMAGENS/Linha', em: new Date().toISOString() }); }); };
      window.__velha = lerFotos(true);
    });
    const outra = await B.p.evaluateHandle(() => window.__outra);
    await B.f.evaluate(async () => { const h = await (await window.top.navigator.storage.getDirectory()).getDirectoryHandle('Outra-Ficticia'); await Store.usar(h); await Fotos.lendo; window.__solta(); await window.__velha; });
    await outra.dispose();
    assert.equal(await B.f.evaluate(() => Store.dirName), 'Outra-Ficticia');
    assert.deepEqual(await B.f.evaluate(() => (Fotos.r?.itens || []).map(i => i.caminho)), [], 'o resultado da pasta antiga não vale');
    ok('troca de pasta: a leitura antiga que chega tarde é descartada');

    // 360 px com fonte larga (DejaVu): nome de arquivo sem espaço não empurra o ✕ nem rola a janela de lado; a escolha Trocar cabe na tela
    const CAMERA = R + 'IMG_20261222_1530.png', LONGO = R + 'FotoDaInspecaoDoDispensadorDeGelDepoisDaTrocaDosBicosNoTerceiroTurnoSemEspacoNenhum.png';
    await A.p.evaluate(async nomes => {
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      for (const cam of nomes) {
        const p = cam.split('/'), arq = p.pop(); let d = raiz;
        for (const n of p) d = await d.getDirectoryHandle(n, { create: true });
        const w = await (await d.getFileHandle(arq, { create: true })).createWritable(); await w.write(Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))); await w.close();
      }
    }, [CAMERA, LONGO]);
    await A.f.evaluate(async () => { vacImagens.esquecer(); await lerFotos(true); App.tab = 'config'; render(); });
    await A.p.setViewportSize({ width: 360, height: 640 });
    const fonte = await A.f.addStyleTag({ content: "*{font-family:'DejaVu Sans'!important}" }), medidas = [];
    for (const arq of [CAMERA, LONGO]) {
      await abrir(arq); await A.f.waitForTimeout(300);
      medidas.push(await A.f.evaluate(() => {
        const j = document.querySelector('#l3FotoModal .l3-fver'), x = j.querySelector('.l3-fvh [data-fx]').getBoundingClientRect(), v = j.getBoundingClientRect();
        return { sobra: j.scrollWidth - j.clientWidth, xDentro: x.left >= v.left - 1 && x.right <= v.right + 1 && x.right <= innerWidth + 1 };
      }));
    }
    console.log('  janela 360 px: ' + JSON.stringify(medidas));
    assert.ok(medidas.every(m => m.sobra <= 1 && m.xDentro), 'sem rolagem lateral e ✕ inteiro: ' + JSON.stringify(medidas));
    ok('360 px: nome comprido quebra; sem rolagem lateral e ✕ inteiro');

    for (const arq of [CAMERA, EQ10]) {
      await A.p.evaluate(() => scrollTo(0, 0)); await A.p.waitForTimeout(200);   // casca no topo: o quadro começa perto do fim da tela
      await abrir(arq); await A.f.waitForTimeout(300); await trocar.click(); await A.f.waitForTimeout(300);
      const q = await (await A.f.frameElement()).boundingBox();
      const s = await A.f.evaluate(() => {
        const vis = el => { const r = el.getBoundingClientRect(), no = y => { const a = document.elementFromPoint(r.left + r.width / 2, y); return a === el || el.contains(a); }; return { top: r.top, bottom: r.bottom, livre: no(r.top + 2) && no(r.bottom - 2) }; };
        const d = document.querySelector('#fotoEq'), r = d.getBoundingClientRect();
        return { caixa: { top: r.top, bottom: r.bottom }, itens: [d.querySelector('input'), ...[...d.querySelectorAll('[data-fesc]')].slice(0, 3), d.querySelector('[data-fsem]')].map(vis) };
      });
      // o que a casca mostra: abaixo das barras fixas do alto e acima do fim da tela
      const fixo = await A.p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vac-topo-fixo')) || 0);
      const na = i => i.livre && i.top + q.y >= fixo - 1 && i.bottom + q.y <= 641;
      const m = { topo: Math.round(s.caixa.top + q.y), fim: Math.round(s.caixa.bottom + q.y), fixo, itens: s.itens.map(na) };
      console.log('  Trocar 360x640: ' + JSON.stringify(m));
      assert.equal(s.itens.length, 5);
      assert.ok(m.topo >= fixo - 1 && m.fim <= 641 && m.itens.every(Boolean), 'busca, 3 opções e "Sem equipamento" na tela: ' + JSON.stringify(m));
      await E.locator('input').press('Escape');
    }
    ok('360x640: a escolha Trocar cabe na tela, com a busca e 3 opções à vista');
    await A.f.locator('#l3FotoModal [data-fx]').first().click(); await fonte.evaluate(e => e.remove()); await A.p.setViewportSize({ width: 1440, height: 900 });

    // 4 · sem "configurar"
    await A.f.evaluate(() => {
      const c = JSON.parse(localStorage.getItem('vac.cadastros')); c.usuarios.push({ codigo: '9102', nome: 'Líder Fictício', perfil: 'LIDER', turno: 'T1', ativo: true });
      localStorage.setItem('vac.cadastros', JSON.stringify(c)); for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = '9102'; localStorage.setItem('vac.userId', '9102'); localStorage.setItem('vac.user', 'Líder Fictício');
      localStorage.setItem('vac.sessao', JSON.stringify({ id: '9102', ate: Date.now() + 36e5 })); vacAoTrocarUsuario();
    });
    await A.f.waitForFunction(() => !fmPode('configurar'));
    await abrir(RAIZ);
    assert.match(await linha(), /^Equipamento: EQ01 · /); assert.equal(await trocar.count(), 0);
    await A.f.evaluate(a => fotoTrocarEq(a), RAIZ); assert.equal(await A.f.locator('#fotoEq').count(), 0, 'chamada forçada é recusada');
    ok('sem "configurar": vê o equipamento, sem Trocar');

    assert.deepEqual([...A.erros, ...B.erros], [], 'sem erro de JavaScript');
    ok('janela da foto sem erro de JavaScript');
  }, ['de Verificação', 'B']);   // A é a "Pessoa Fictícia de Verificação" do cadastro
}

/* Task 4 · banco por equipamento, contagem no painel Equipamentos e correções órfãs */
async function banco() {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(decodeURIComponent(q.url))) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), erros = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); page.on('pageerror', e => erros.push(e.message));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await quadro(page, 'Módulo Linha 360°');
    await f.waitForSelector('#cv');
    const fotos = f.locator('#fGrid [data-fimg]'), sel = f.locator('#fEq'), bt = c => f.locator(`[data-eqfotos="${c}"]`);
    const opcoes = () => sel.locator('option').allInnerTexts();
    const buscar = async c => { await f.locator('#eqBusca').fill(c); await f.waitForFunction(c => eqRows.length && eqRows.every(r => r.cod.startsWith(c)), c); };

    // o painel pede a leitura da pasta mesmo sem abrir o banco
    await f.evaluate(() => { App.tab = 'config'; render(); }); await f.click('#eqPainelAbre');
    await bt('EQ10').waitFor();
    ok('painel: a contagem aparece sem abrir o banco antes');

    // 1 · filtro
    await f.click('#cfFotos'); await f.waitForSelector('#fGrid [data-fimg]');
    assert.equal(await sel.getAttribute('aria-label'), 'Equipamento');
    let o = await opcoes();
    assert.equal(o[0], 'Todos os equipamentos'); assert.equal(o[1], 'Sem equipamento (6)'); assert.ok(o.includes('EQ10 · Tray Loader (1)'), o.join(' | '));
    const cods = o.slice(2).map(t => t.split(' ')[0]); assert.deepEqual(cods, [...cods].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })), 'ordem por código');
    // EQ3, EQ4 e EQ31: ordem numérica, não de texto
    await f.evaluate(() => {
      for (const c of ['EQ31', 'EQ3', 'EQ4']) vacCad().equipamentos.push({ codigo: c, nome: 'Aparelho fictício ' + c, tipo: 'equipamento', ativo: true });
      const L = Fotos.r.itens.filter(i => !donoFoto(i.caminho).eq); ['EQ31', 'EQ3', 'EQ4'].forEach((c, n) => fotoDonoGravar(L[n].caminho, c));
    });
    assert.deepEqual((await opcoes()).slice(2).map(t => t.split(' ')[0]).filter(c => ['EQ3', 'EQ4', 'EQ31'].includes(c)), ['EQ3', 'EQ4', 'EQ31']);
    await f.evaluate(() => { for (const r of [...Store.data.fotosDono]) fotoDonoGravar(r.id, null); const L = vacCad().equipamentos; for (const c of ['EQ31', 'EQ3', 'EQ4']) L.splice(L.findIndex(e => e.codigo === c), 1); render(); });
    // A7: equipamento desativado continua com as fotos no banco, fora de "Sem equipamento"
    await f.evaluate(() => { vacCad().equipamentos.find(e => e.codigo === 'EQ10').ativo = false; render(); });
    o = await opcoes();
    assert.ok(o.includes('EQ10 · Tray Loader (desativado) (1)'), o.join(' | ')); assert.equal(o[1], 'Sem equipamento (6)');
    await sel.selectOption('-'); assert.equal(await f.evaluate(a => !!document.querySelector(`#fGrid [data-fimg="${a}"]`), EQ10), false, 'não cai em "Sem equipamento"');
    await f.evaluate(() => { vacCad().equipamentos.find(e => e.codigo === 'EQ10').ativo = true; render(); });
    await sel.selectOption('EQ10');
    assert.equal(await fotos.count(), 1); assert.equal(await f.locator('#fGrid .l3-fdono').innerText(), 'EQ10');
    await sel.selectOption('-');
    assert.equal(await fotos.count(), 6); assert.equal(await f.locator('#fGrid .l3-fdono').count(), 0, 'sem dono não leva selo');
    ok('banco: filtro por equipamento e selo do dono');

    // 2 · junto com "Não colocadas" e a subpasta
    const n = () => f.evaluate(() => Fotos.r.itens.filter(i => (!Fotos.pasta || i.pasta === Fotos.pasta) && (Fotos.eq === '' || donoFoto(i.caminho).eq === (Fotos.eq === '-' ? '' : Fotos.eq)) && (Fotos.filtro !== 'nao' || !fotosMapa().some(x => x.arq === i.caminho))).length);
    await f.evaluate(() => colocarFoto(Fotos.r.itens.find(i => !donoFoto(i.caminho).eq).caminho, [40, 40]));
    await f.click('[data-ffil="nao"]'); assert.equal(await fotos.count(), 5); assert.equal(await n(), 5);
    assert.equal(await f.locator('[data-ffil="todas"]').innerText(), 'Todas (6)');
    // subpasta com nome (a raiz tem o mesmo valor de "Todas"): a do EQ03 não tem foto sem dono; com o EQ03 escolhido, tem uma
    await f.selectOption('#fPasta', 'EQ03 Gel dispensor'); assert.equal(await n(), 0); assert.equal(await fotos.count(), 0);
    await sel.selectOption('EQ03'); assert.equal(await n(), 1); assert.equal(await fotos.count(), 1);
    await sel.selectOption('EQ10'); assert.equal(await fotos.count(), 0, 'subpasta de fora do EQ10');
    await f.selectOption('#fPasta', 'EQ10 Tray Loader'); assert.equal(await fotos.count(), 1);
    ok('banco: o filtro combina com "Não colocadas" e a subpasta');

    // 3 · painel
    await sel.selectOption('');
    await buscar('EQ10'); assert.equal(await bt('EQ10').innerText(), '1 foto');
    assert.equal(await bt('EQ10').getAttribute('aria-label'), 'Ver 1 foto de EQ10');
    assert.equal(await f.evaluate(() => document.querySelectorAll('#eqLista button button').length), 0);
    await bt('EQ10').click();
    assert.equal(await sel.inputValue(), 'EQ10'); assert.equal(await fotos.count(), 1, 'subpasta e "Não colocadas" anteriores não escondem');
    assert.equal(await f.evaluate(() => App.tab + ':' + !!App.cfFotos), 'config:true');
    assert.deepEqual(await f.evaluate(() => fotosDoEq('EQ10')), await f.evaluate(() => Fotos.r.itens.filter(i => i.pasta === 'EQ10 Tray Loader').map(i => i.caminho)));
    // fora da Configuração: camada Fotos da Visão da linha, só consulta, com as fotos do equipamento mesmo fora da planta
    await f.evaluate(() => ir('mapa')); await buscar('EQ10'); await bt('EQ10').click();
    assert.equal(await f.evaluate(() => App.tab + ':' + App.camada), 'mapa:fotos');
    assert.equal(await sel.inputValue(), 'EQ10'); assert.equal(await fotos.count(), 1);
    assert.equal(await fotos.getAttribute('draggable'), 'false');
    const nota = 'Com um equipamento escolhido aparecem também as fotos que ainda não estão na planta.';
    assert.ok((await f.locator('.l3-banco').innerText()).includes(nota));
    await sel.selectOption(''); assert.equal(await fotos.count(), 1, 'consulta sem filtro: só as colocadas');
    assert.ok(!(await f.locator('.l3-banco').innerText()).includes(nota));
    ok('painel: "N fotos" abre o banco do equipamento, na Configuração ou na Visão da linha');

    // 4 · pasta não lida
    await f.evaluate(() => { window.__r = Fotos.r; Fotos.r = { ok: false, itens: Fotos.r.itens.filter(i => i.pasta).slice(0, 2), motivo: 'x', pasta: 'IMAGENS/Linha' }; render(); });
    assert.equal(await f.locator('[data-eqfotos]').count(), 0); assert.equal(await sel.count(), 0, 'sem filtro que diria 0');
    assert.deepEqual(await f.evaluate(() => fotosDoEq('EQ10')), []);
    await f.evaluate(() => { Fotos.r = window.__r; ir('config'); });
    ok('pasta não lida: nenhuma contagem');

    // 5 · a correção entra na conta
    await f.evaluate(() => fotoDonoGravar(Fotos.r.itens.find(i => i.pasta === '' && !fotosMapa().some(x => x.arq === i.caminho)).caminho, 'EQ10'));
    await f.evaluate(() => { if (!App.cfFotos) document.querySelector('#cfFotos').click(); });
    await buscar('EQ10'); assert.equal(await bt('EQ10').innerText(), '2 fotos');
    assert.ok((await opcoes()).includes('EQ10 · Tray Loader (2)'));
    ok('correção no mapa muda o painel e o filtro');
    // leitura que parou no meio (ok:false com itens), com correção numa das fotos lidas: nada é contado
    await f.evaluate(() => { window.__r = Fotos.r; const c = Store.data.fotosDono.find(r => r.eq === 'EQ10').id; Fotos.r = { ok: false, itens: Fotos.r.itens.filter(i => i.caminho === c || i.pasta === 'EQ10 Tray Loader'), motivo: 'x', pasta: 'IMAGENS/Linha' }; render(); });
    assert.equal(await f.evaluate(() => Fotos.r.itens.length), 2);
    assert.equal(await f.locator('[data-eqfotos]').count(), 0); assert.equal(await sel.count(), 0);
    assert.deepEqual(await f.evaluate(() => fotosDoEq('EQ10')), [], 'leitura parcial não vira contagem');
    await f.evaluate(() => { Fotos.r = window.__r; render(); });
    ok('pasta lida pela metade: nenhuma contagem, nem a das correções');

    // 6 · correções órfãs
    const ORF = 'IMAGENS/Linha/Antiga/sumiu.jpg', VAZIA = 'IMAGENS/Linha/Antiga/vazia.jpg', NULA = 'IMAGENS/Linha/Antiga/nula.jpg', PLANTA = 'IMAGENS/Linha/Antiga/na-planta.jpg';
    const lista = f.locator('[data-forfas]');
    assert.equal(await lista.count(), 0);
    await f.evaluate(([a, b, c, d]) => { fotoDonoGravar(a, 'EQ10'); fotoDonoGravar(b, ''); fotoDonoGravar(c, null); fotoDonoGravar(d, 'EQ10'); colocarFoto(d, [70, 70]); }, [ORF, VAZIA, NULA, PLANTA]);
    assert.match(await f.locator('.l3-banco').innerText(), /Correções de fotos que não estão mais na pasta/);
    assert.equal(await lista.locator('li').count(), 2, 'nem a de eq nulo nem a que está na planta');
    assert.match(await lista.locator('li', { hasText: ORF }).innerText(), /sumiu\.jpg\s+EQ10 · por .+ em \d\d\/\d\d \d\d:\d\d\s+Remover/);
    assert.match(await lista.locator('li', { hasText: VAZIA }).innerText(), /sem equipamento · por /);
    await f.evaluate(() => { window.__p = window.vacPodeAqui; window.vacPodeAqui = () => false; render(); });
    assert.equal(await lista.locator('li').count(), 2); assert.equal(await lista.locator('button').count(), 0, 'Remover só com "configurar"');
    await f.evaluate(() => { window.vacPodeAqui = window.__p; window.__r = Fotos.r; Fotos.r = { ok: false, itens: Fotos.r.itens.slice(0, 2), motivo: 'x', pasta: 'IMAGENS/Linha' }; render(); });
    assert.equal(await lista.count(), 0, 'pasta não lida: não se sabe o que sumiu');
    await f.evaluate(() => { Fotos.r = window.__r; render(); });
    const reg = a => f.evaluate(a => Store.data.fotosDono.find(r => r.id === a).eq, a);
    assert.equal(await reg(ORF), 'EQ10', 'nada sai sem clique');
    const remover = lista.locator('li', { hasText: ORF }).getByRole('button', { name: 'Remover' }), perguntas = [];
    await f.evaluate(() => { window.__av = []; const t = window.toast; window.toast = (m, e) => { __av.push(String(m)); return t(m, e); }; });
    page.once('dialog', d => { perguntas.push(d.message()); d.dismiss(); }); await remover.click();
    assert.deepEqual(perguntas, [`Remover a correção de ${ORF}? A foto não está mais na pasta.`]);
    assert.equal(await reg(ORF), 'EQ10', 'cancelar não remove');
    page.once('dialog', d => d.accept()); await remover.click();
    assert.deepEqual(await f.evaluate(() => __av), ['Correção removida. Só nesta demonstração.']);
    assert.equal(await lista.locator('li').count(), 1); assert.equal(await reg(ORF), null); assert.equal(await reg(VAZIA), '');
    ok('correções órfãs: listadas com quem e quando; só o clique em Remover tira');

    // celular (360 px): um caminho comprido quebra a linha; nada sai da tela e o Remover continua alcançável
    const LONGA = 'IMAGENS/Linha/Antiga/IMG_20261222_143512_frente_do_elevador_da_linha_de_tubos.jpg';
    await page.setViewportSize({ width: 360, height: 780 });
    await f.evaluate(a => { fotoDonoGravar(a, 'EQ10'); render(); }, LONGA);
    await lista.locator('li', { hasText: LONGA }).waitFor();
    assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('[data-forfas], [data-forfas] *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth).map(e => e.tagName)), [], 'órfãs dentro da tela');
    await f.evaluate(a => { fotoDonoGravar(a, null); render(); }, LONGA);
    await page.setViewportSize({ width: 1440, height: 1000 });
    ok('360 px: a lista de correções órfãs cabe na tela');

    // foto corrigida que saiu da pasta: a janela diz que não encontrou e mantém o dono corrigido
    await f.evaluate(a => verFoto(fotosMapa().find(x => x.arq === a).id), PLANTA);
    const janela = f.locator('#l3FotoModal');
    await janela.locator('.l3-fvfalta').waitFor({ state: 'visible' });
    assert.ok((await janela.locator('.l3-fvfalta').innerText()).includes(`Não foi possível abrir ${PLANTA}.`));
    assert.match(await janela.locator('[data-fdono]').innerText(), /^Equipamento: EQ10 · Tray Loader \(corrigido no mapa por /);
    await janela.locator('[data-fx]').first().click();
    ok('foto corrigida fora da pasta: "não encontrada", com o dono corrigido');

    // foto grande: cabe inteira na área da imagem (sem corte), com a linha do equipamento à vista, no computador e a 360 px
    for (const [width, height] of [[1440, 900], [360, 780]]) {
      await page.setViewportSize({ width, height });
      for (const [w, h] of [[5200, 3900], [2400, 9000]]) {
        const m = await f.evaluate(async ([w, h]) => {
          document.querySelector('#l3FotoModal [data-fx]')?.click(); verFoto(Fotos.r.itens[0].caminho);
          const i = document.querySelector('#l3FotoModal img'); await new Promise(r => setTimeout(r, 250));
          const c = new OffscreenCanvas(w, h); c.getContext('2d').fillRect(0, 0, w, h); i.src = URL.createObjectURL(await c.convertToBlob({ type: 'image/png' })); await i.decode();
          const q = s => document.querySelector('#l3FotoModal ' + s).getBoundingClientRect(), a = i.getBoundingClientRect(), v = q('.l3-fvi'), d = q('[data-fdono]');
          return { dentro: a.top >= v.top - 1 && a.bottom <= v.bottom + 1 && a.right <= v.right + 1, altura: a.height, dono: d.height > 0 && d.bottom <= v.top + 1 };
        }, [w, h]);
        assert.ok(m.dentro && m.altura >= 100 && m.dono, `${width}px, foto ${w}x${h}: ${JSON.stringify(m)}`);
      }
    }
    await f.locator('#l3FotoModal [data-fx]').first().click(); await page.setViewportSize({ width: 1440, height: 1000 });
    ok('foto grande: inteira na janela, com o equipamento à vista');

    // "Colocar foto aqui" (botão direito) limpa o filtro de equipamento
    await f.evaluate(() => ir('config')); await f.evaluate(() => { if (!App.cfFotos) document.querySelector('#cfFotos').click(); });
    await sel.selectOption('EQ10');
    await f.locator('#cv').click({ button: 'right', position: { x: 30, y: 30 } });
    await f.getByText('Colocar foto aqui', { exact: true }).click();
    assert.equal(await f.evaluate(() => Fotos.eq + '|' + Fotos.filtro), '|nao'); assert.equal(await sel.inputValue(), '');
    ok('"Colocar foto aqui" mostra todas as não colocadas');

    assert.deepEqual(erros, [], 'sem erro de JavaScript (banco)');
  } finally { await browser.close(); srv.close(); }
}

(async () => { await demonstracao(); await estacoes(); await janela(); await banco(); })().catch(e => { console.error(e); process.exit(1); });

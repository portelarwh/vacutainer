// Entrega 5b · Task 4: retomar o passo 2 sem duplicar (restrição 1 do coordenador). Pasta fictícia e duas estações fictícias; fotos de canvas.
//  R1 pasta perdida depois de 3 de 5 fotos: "parou na foto 4 de 5", nada aprovado; com a pasta de volta, as 3 são reconhecidas pelo conteúdo,
//     só 2 são copiadas, sem _2;
//  R1b a pasta cai dentro da gravação da foto (createWritable): fica um arquivo de 0 byte; depois ele é preenchido e conferido, sem _2;
//  R2 aba fechada com as ops na fila antes da gravação (recarregar no meio): aprovar de novo não põe op nova; com a pasta de volta, um ponto,
//     um vínculo e uma entrada em cadPropostas;
//  R3 duas estações aprovando ao mesmo tempo: uma entrada em cadPropostas, um ponto por equipamento, fotos sem _2;
//  R3c a corrida do R3 sem depender da carga: o arquivo trocado (mesmo conteúdo) por outra estação entre pegar e ler; a aprovação relê e grava;
//  R3b duas abas do mesmo computador aprovando ao mesmo tempo duas propostas com o mesmo nome de foto e outro conteúdo: as duas fotos ficam
//     (<nome> e <nome>_2), cada fecho aponta para o seu SHA-256 e nenhuma cópia do navegador é apagada;
//  R4 passo 1 interrompido (fila do cadastro não gravada) e depois o passo 2: semCodigo até o passo 1 gravar; nenhum código em dobro;
//  R5 passo 2 em outra estação (proposta importada de novo, sem cd.prov): o N1 vem do propostaCel do cadastro.
const assert = require('assert/strict');
const abrirPasta = require('./pasta-ficticia.cjs');
const { sha, K, prop, foto, jpg, receber, arquivos, baseLinha, cadastro, portal, linha, passo1, cadNaLinha } = require('./cad-passo2-ajuda.cjs');
const quadro = require('./quadro-pronto.cjs');
const ok = m => console.log('ok ' + m);
const mais = (q, d) => ({ x: +(q.x + d).toFixed(2), y: +(q.y + d).toFixed(2) });
const cores = ['#1f6fe0', '#14804a', '#b26f00', '#c23b3a', '#6b4fbb', '#0e7c86', '#5a6b7b', '#a3478f'];
// gravação recusada (pasta fora) só para o arquivo marcado, também depois de recarregar
const fora = () => { if (FileSystemFileHandle.prototype.__fora) return; const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.__fora = 1;
  FileSystemFileHandle.prototype.createWritable = function (...a) { if (sessionStorage.getItem('teste.fora.' + this.name) === '1') return Promise.reject(new DOMException('pasta fora (teste)', 'NotAllowedError')); return o.apply(this, a); }; };
// aprova pela função, escolhendo "Usar o do celular" em todo conflito
const aprovar = (f, id) => f.evaluate(async id => { await vacCelCaixa.pronto(); const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A = await CadProp.analisar(it.p, Store.data, it), e = {};
  A.linhas.filter(l => l.estado === 'conflito').forEach(l => { e[l.k] = 'celular'; }); const r = await CadProp.aplicar(it.p, it, e); return r && { estado: r.estado, copiadas: r.copiadas, ja: r.ja, est: A.linhas.map(l => l.estado), ...(r.motivo ? { motivo: r.motivo } : {}) }; }, id);
const item = (f, id) => f.evaluate(async id => { await vacCelCaixa.pronto(); const i = vacCelCaixa.lista('cd').find(i => i.p.id === id); return i && JSON.parse(JSON.stringify(i)); }, id);
const pontosDe = (b, id) => (b.pontos || []).filter(q => String(q.id) === id).length;
const comEq = (b, c) => (b.pontos || []).filter(q => q.ativo !== false && (q.equipamentos || []).map(String).includes(String(c))).map(q => String(q.id));

async function pasta() {
  await abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
    p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
    await p.context().addInitScript(fora);
    let f = await linha(p); await f.evaluate(fora);
    const c0 = await cadastro(p), E = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA'), X = E[1].codigo, Y = E[2].codigo, pai = E[0].codigo;
    const J = []; for (const c of cores) J.push(await jpg(f, c));

    // R1) pasta perdida depois de 3 de 5 fotos
    const A = '20261115-9099-1-ra11', FA = k => X + '_Tray_20261115_0' + k + '.jpg', PA = prop(A, '9099', { fotos: [1, 2, 3, 4, 5].map(k => foto(FA(k), X, J[k - 1])) });
    await receber(f, PA, Object.fromEntries([1, 2, 3, 4, 5].map(k => [FA(k), J[k - 1]])));
    await f.evaluate(() => { const o = Store.sub; window.__subO = o; let n = 0; Store.sub = async function (c, cr) { if (cr && String(c).startsWith('IMAGENS/') && ++n >= 4) throw new DOMException('pasta fora (teste)', 'NotAllowedError'); return o.call(this, c, cr); }; });
    await f.evaluate(k => CadProp.abrir(k), K(A)); await f.waitForSelector('#cdLinhas');
    await f.click('#cdAprovar'); await f.waitForFunction(() => /Parou na foto 4 de 5/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
    assert.match(await f.locator('#cdRes').innerText(), /Nada foi aprovado/);
    let F = await arquivos(p), b = await baseLinha(p);
    assert.equal(Object.keys(F).length, 3, '3 fotos copiadas antes de a pasta cair');
    assert.ok(!(b.cadPropostas || []).some(x => x.id === A)); assert.equal(await f.evaluate(id => Store.queue.filter(o => o.cadProp === id).length, A), 0, 'nenhuma op na fila');
    assert.equal((await item(f, A)).st, 'pendente', 'nada gravado como aprovado'); assert.equal((await f.evaluate(id => vacCelArq.nomes(id), A)).length, 5, 'as fotos continuam no navegador');
    await f.evaluate(() => { Store.sub = __subO; });
    await f.click('#cdAprovar'); await f.waitForFunction(() => /Gravado/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
    assert.match(await f.locator('#cdRes').innerText(), /2 foto\(s\) copiada\(s\), 3 já estava\(m\) na pasta/);
    F = await arquivos(p);
    assert.deepEqual(Object.values(F).sort(), [1, 2, 3, 4, 5].map(k => sha(J[k - 1])).sort(), 'as 5 fotos, uma vez cada');
    assert.ok(!Object.keys(F).some(k => /_2\.jpg$/.test(k)), 'sem _2'); assert.equal((await baseLinha(p)).cadPropostas.filter(x => x.id === A).length, 1);
    await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
    ok('R1 pasta perdida depois de 3 de 5 fotos: "parou na foto 4 de 5", nada aprovado; de novo, 3 reconhecidas pelo conteúdo e 2 copiadas, sem _2');

    // R1b) a pasta cai dentro da gravação da foto: o arquivo fica com 0 byte
    const A1 = '20261115-9099-6-rf66', FA1 = X + '_Zero_20261115_01.jpg', PA1 = prop(A1, '9099', { fotos: [foto(FA1, X, J[7])] });
    await receber(f, PA1, { [FA1]: J[7] });
    await p.evaluate(n => sessionStorage.setItem('teste.fora.' + n, '1'), FA1);
    assert.equal((await aprovar(f, A1)).estado, 'parou');
    F = await arquivos(p); const z = Object.keys(F).find(k => k.endsWith('/' + FA1));
    assert.ok(z, 'o arquivo ficou criado'); assert.equal(await p.evaluate(async c => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); for (const x of ['IMAGENS', 'Linha', ...c.split('/').slice(0, -1)]) d = await d.getDirectoryHandle(x); return (await (await d.getFileHandle(c.split('/').pop())).getFile()).size; }, z), 0, 'com 0 byte');
    await p.evaluate(n => sessionStorage.removeItem('teste.fora.' + n), FA1);
    assert.equal((await aprovar(f, A1)).estado, 'gravado');
    F = await arquivos(p); assert.equal(F[z], sha(J[7]), 'preenchido com a foto'); assert.ok(!Object.keys(F).some(k => k.includes('_Zero_') && /_2\.jpg$/.test(k)), 'sem _2');
    ok('R1b a pasta cai dentro da gravação: arquivo de 0 byte; aprovar de novo o preenche e confere, sem _2');

    // R2) aba fechada com as ops na fila da Linha 360° antes da gravação
    const Bp = '20261115-9099-2-rb22', p12 = await f.evaluate(() => { const q = P('12'); return { x: +q.x, y: +q.y }; }), FB = Y + '_Peca_20261115_01.jpg';
    const PB = prop(Bp, '9099', { posicoes: [{ ponto: '12', de: p12, para: mais(p12, 1) }, { eq: Y, para: { x: 60, y: 30 } }], fotos: [foto(FB, Y, J[5])] });
    await receber(f, PB, { [FB]: J[5] });
    await p.evaluate(() => sessionStorage.setItem('teste.fora.linha360-base.json', '1'));
    const r2 = await aprovar(f, Bp); assert.equal(r2.estado, 'fila', 'aguardando gravação');
    const q2 = await f.evaluate(id => Store.queue.filter(o => o.cadProp === id).map(o => o.k), Bp);
    assert.deepEqual(q2, ['ponto', 'local', 'vinculo', 'cadProp']); assert.equal((await item(f, Bp)).st, 'pendente');
    await p.evaluate(() => { location.hash = '#/oee'; }); await p.waitForTimeout(500); await p.reload();
    await p.locator('.folder-info strong').filter({ hasText: 'Somente-Ficticio' }).waitFor({ timeout: 60000 });
    f = await linha(p); await f.evaluate(fora);
    await f.waitForFunction(id => Store.queue.filter(o => o.cadProp === id).length === 4 && (Store.data.cadPropostas || []).some(x => x.id === id), Bp, { timeout: 30000 });
    const r2b = await aprovar(f, Bp);
    assert.equal(r2b.estado, 'fila'); assert.equal(await f.evaluate(id => Store.queue.filter(o => o.cadProp === id).length, Bp), 4, 'aprovar de novo não põe op nova');
    await p.evaluate(() => sessionStorage.removeItem('teste.fora.linha360-base.json'));
    await f.evaluate(async () => { while (Store.saving) await new Promise(r => setTimeout(r, 50)); await Store.save(); });
    await f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 30000 });
    b = await baseLinha(p);
    assert.equal(b.cadPropostas.filter(x => x.id === Bp).length, 1, 'uma entrada em cadPropostas'); assert.equal(pontosDe(b, 'pc-' + Bp + '-' + Y), 1, 'um ponto');
    assert.deepEqual(comEq(b, Y), ['pc-' + Bp + '-' + Y], 'o equipamento num ponto só'); assert.deepEqual([+b.pontos.find(q => q.id === '12').x], [PB.mudancas.posicoes[0].para.x]);
    assert.equal((await aprovar(f, Bp)).estado, 'repetida'); assert.equal((await item(f, Bp)).st, 'gravado', 'concluída depois da gravação');
    F = await arquivos(p); assert.equal(Object.values(F).filter(v => v === sha(J[5])).length, 1, 'a foto uma vez só');
    ok('R2 aba fechada com a fila não gravada: aprovar de novo não põe op nova; com a pasta de volta, um ponto, um vínculo e uma entrada');

    // R4) passo 1 interrompido e depois o passo 2
    const C = '20261115-9099-3-rc33', FC = 'N1_Motor-da-linha_20261115_01.jpg';
    const PC = prop(C, '9099', { posicoes: [{ eq: 'N1', para: { x: 70, y: 20 } }], novos: [['N1', 'Motor da linha', pai]], fotos: [foto(FC, 'N1', J[6])] });
    let adm = await portal(p); await adm.evaluate(fora); await receber(adm, PC, { [FC]: J[6] });
    await p.evaluate(() => sessionStorage.setItem('teste.fora.vacutainer-cadastros.json', '1'));
    assert.equal((await passo1(p, PC)).estado, 'fila', 'a fila do cadastro não gravou');
    f = await linha(p);
    assert.deepEqual((await aprovar(f, C)).est, ['semCodigo', 'semCodigo', 'semCodigo'], 'sem código até o passo 1 gravar (pino, foto e, juiz P1, o novo)');
    assert.ok(!(await baseLinha(p)).cadPropostas.some(x => x.id === C));
    await p.evaluate(() => sessionStorage.removeItem('teste.fora.vacutainer-cadastros.json'));
    adm = await portal(p); await adm.evaluate(async () => { while (Cad.gravando) await new Promise(r => setTimeout(r, 20)); await Cad.gravar(); });
    await adm.waitForFunction(() => !Cad.fila.length && !Cad.gravando, null, { timeout: 15000 });
    const r4 = await passo1(p, PC); assert.equal(r4.estado, 'gravado'); const cod = r4.prov.N1;
    f = await linha(p); await cadNaLinha(f, C, 1);
    assert.equal((await aprovar(f, C)).estado, 'gravado');
    const c4 = await cadastro(p), cods = c4.equipamentos.map(e => String(e.codigo));
    assert.equal(new Set(cods).size, cods.length, 'nenhum código em dobro'); assert.deepEqual(c4.equipamentos.filter(e => e.propostaCel && e.propostaCel.id === C).map(e => e.codigo), [cod]);
    b = await baseLinha(p); assert.deepEqual(comEq(b, cod), ['pc-' + C + '-N1']);
    assert.equal((await arquivos(p))[cod + ' Motor-da-linha/' + cod + '_Motor-da-linha_20261115_01.jpg'], sha(J[6]));
    ok('R4 passo 1 interrompido: semCodigo até gravar; depois o passo 2 usa o código ' + cod + ', sem código em dobro');
    assert.deepEqual(erros.filter(e => !/pasta fora/.test(e)), [], 'sem erro de JavaScript');
  });
}

async function duas() {
  await require('./duas-estacoes.cjs')('linha', 'Módulo Linha 360°', async (A, B) => {
    for (const x of [A, B]) await x.f.waitForFunction(() => Store.perm && Store.baseFound && !Store.saving, null, { timeout: 60000 });
    const c0 = await A.p.evaluate(() => __ler('vacutainer-cadastros.json')), E = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA'), Z = E[1].codigo, pai = E[0].codigo;
    const J = []; for (const c of cores.slice(0, 3)) J.push(await jpg(A.f, c));
    const ler = () => A.p.evaluate(() => __ler('linha360-base.json'));

    // R3) duas estações aprovando ao mesmo tempo
    const H = '20261115-9099-4-rd44', p8 = await A.f.evaluate(() => { const q = P('8'); return { x: +q.x, y: +q.y }; }), FH = k => Z + '_Duas_20261115_0' + k + '.jpg';
    const PH = prop(H, '9099', { posicoes: [{ ponto: '8', de: p8, para: mais(p8, 1) }, { eq: Z, para: { x: 33, y: 66 } }], fotos: [1, 2].map(k => foto(FH(k), Z, J[k - 1])) });
    for (const x of [A, B]) await receber(x.f, PH, { [FH(1)]: J[0], [FH(2)]: J[1] });
    const rs = await Promise.all([A, B].map(x => aprovar(x.f, H)));
    assert.ok(rs.every(r => ['gravado', 'fila', 'repetida'].includes(r.estado)), JSON.stringify(rs));
    for (const x of [A, B]) { await x.f.evaluate(async () => { for (let i = 0; i < 20 && (Store.queue.length || Store.saving); i++) { while (Store.saving) await new Promise(r => setTimeout(r, 50)); if (Store.queue.length) await Store.save(); } }); }
    for (const x of [A, B]) assert.equal(await x.f.evaluate(() => Store.queue.length), 0, 'filas gravadas');
    const b = await ler();
    assert.equal(b.cadPropostas.filter(x => x.id === H).length, 1, 'uma entrada em cadPropostas'); assert.equal(pontosDe(b, 'pc-' + H + '-' + Z), 1, 'um ponto');
    assert.deepEqual(comEq(b, Z), ['pc-' + H + '-' + Z], 'um ponto por equipamento');
    const F = await arquivos(A.p), nomes = Object.keys(F).filter(k => k.includes('_Duas_'));
    assert.equal(nomes.length, 2, 'duas fotos: ' + nomes.join(', ')); assert.ok(!nomes.some(k => /_2\.jpg$/.test(k)), 'sem _2');
    ok('R3 duas estações aprovando ao mesmo tempo: uma entrada, um ponto por equipamento, fotos sem _2 (' + rs.map(r => r.estado).join(' e ') + ')');

    // R3c) a corrida do R3, sem depender da carga: outra estação fecha a gravação do mesmo arquivo (mesmo conteúdo) entre pegar o File e ler.
    // O File pego antes fica ilegível no Chromium (NotReadableError); a aprovação pega o arquivo de novo em vez de parar
    const Hc = '20261115-9099-9-rc99', FHc = Z + '_Corrida_20261115_01.jpg';
    const PHc = prop(Hc, '9099', { fotos: [foto(FHc, Z, J[2])] });
    await receber(B.f, PHc, { [FHc]: J[2] });
    await B.f.evaluate(([nome, b64]) => { const o = FileSystemFileHandle.prototype.getFile; let n = 0; window.__corrida = 0;
      FileSystemFileHandle.prototype.getFile = async function (...a) { const f = await o.apply(this, a);
        if (this.name === nome && f.size && n < 2) { n++; const w = await this.createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); window.__corrida++; }
        return f; }; }, [FHc, J[2].toString('base64')]);
    const rc = await aprovar(B.f, Hc);
    assert.equal(rc.estado, 'gravado', JSON.stringify(rc)); assert.ok(await B.f.evaluate(() => window.__corrida) >= 1, 'a outra gravação aconteceu no meio');
    assert.equal((await arquivos(A.p))[Object.keys(await arquivos(A.p)).find(k => k.endsWith('/' + FHc))], sha(J[2]), 'a foto certa na pasta');
    ok('R3c outra estação fecha a gravação do mesmo arquivo no meio da conferência: a aprovação relê o arquivo e grava (' + rc.estado + ')');

    // R5) passo 1 na estação A; passo 2 na estação B, com a proposta importada de novo
    const G = '20261115-9099-5-re55', FG = 'N1_Esteira-da-estacao_20261115_01.jpg';
    const PG = prop(G, '9099', { posicoes: [{ eq: 'N1', para: { x: 22, y: 77 } }], novos: [['N1', 'Esteira da estação', pai]], fotos: [foto(FG, 'N1', J[2])] });
    const r = await passo1(A.p, PG); assert.equal(r.estado, 'gravado'); const cod = r.prov.N1;
    await B.p.evaluate(() => { location.hash = '#/portal'; });
    const bAdm = await quadro(B.p, 'Módulo Administração'); await bAdm.waitForFunction(() => window.vacPagina?.pronto() && Cad.D, null, { timeout: 60000 });
    await bAdm.evaluate(async () => { Cad.mod = 0; await Cad.ler(); });
    B.f = await linha(B.p); await receber(B.f, PG, { [FG]: J[2] });
    const itB = await item(B.f, G); assert.equal(itB.prov, undefined, 'a estação B não tem cd.prov'); assert.equal(itB.passo1, undefined);
    await cadNaLinha(B.f, G, 1);
    assert.equal((await aprovar(B.f, G)).estado, 'gravado');
    const b5 = await ler(); assert.deepEqual(comEq(b5, cod), ['pc-' + G + '-N1'], 'o N1 vem do propostaCel do cadastro');
    assert.equal((await arquivos(A.p))[cod + ' Esteira-da-estacao/' + cod + '_Esteira-da-estacao_20261115_01.jpg'], sha(J[2]));
    ok('R5 passo 2 em outra estação, sem cd.prov: N1 → ' + cod + ' pelo propostaCel do cadastro');
    assert.deepEqual([...A.erros, ...B.erros], [], 'sem erro de JavaScript');
  });
}

// R3b) duas abas do mesmo computador (armazenamento, fila e Web Locks em comum), duas propostas, o mesmo nome de foto e outro conteúdo
async function abas() {
  await require('./duas-estacoes.cjs')('linha', 'Módulo Linha 360°', async (A, B) => {
    for (const x of [A, B]) await x.f.waitForFunction(() => Store.perm && Store.baseFound && !Store.saving, null, { timeout: 60000 });
    const c0 = await A.p.evaluate(() => __ler('vacutainer-cadastros.json')), Z = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA')[1].codigo;
    const J = [await jpg(A.f, cores[3]), await jpg(A.f, cores[4])], NOME = Z + '_Mesmo_20261115_01.jpg';
    const P1 = prop('20261115-9099-7-rg77', '9099', { fotos: [foto(NOME, Z, J[0])] }), P2 = prop('20261115-9099-8-rh88', '9099', { fotos: [foto(NOME, Z, J[1])] });
    await receber(A.f, P1, { [NOME]: J[0] }); await receber(A.f, P2, { [NOME]: J[1] });
    const rs = await Promise.all([aprovar(A.f, P1.id), aprovar(B.f, P2.id)]);
    // a base da Linha 360° não tem trava entre abas: a gravação de uma pode cobrir a da outra; a releitura (foco ou 1 min) devolve a perdida (R-01)
    const drena = () => Promise.all([A, B].map(x => x.f.evaluate(async () => { for (let i = 0; i < 20 && (Store.queue.length || Store.saving); i++) { while (Store.saving) await new Promise(r => setTimeout(r, 50)); if (Store.queue.length) await Store.save(); } })));
    await drena(); for (const x of [A, B]) { await x.f.evaluate(() => Store.reload()); await drena(); }
    const F = await arquivos(A.p), N = Object.keys(F).filter(k => k.includes('_Mesmo_')).sort();
    assert.equal(N.length, 2, 'as duas fotos ficam: ' + N.join(', ') + ' ' + JSON.stringify(rs));
    assert.deepEqual(N.map(k => k.split('/').pop()), [NOME, NOME.replace('.jpg', '_2.jpg')]);
    assert.deepEqual(new Set(N.map(k => F[k])), new Set([sha(J[0]), sha(J[1])]), 'com os dois conteúdos');
    const b = await A.p.evaluate(() => __ler('linha360-base.json'));
    for (const [P, j] of [[P1, J[0]], [P2, J[1]]]) { const x = b.cadPropostas.find(y => y.id === P.id); assert.ok(x, 'fecho de ' + P.id); assert.equal(x.fotos[0].sha256, sha(j)); assert.equal(F[x.fotos[0].para.replace('IMAGENS/Linha/', '')], sha(j), 'cada fecho aponta para o seu conteúdo'); }
    assert.deepEqual(await A.f.evaluate(ids => Promise.all(ids.map(id => vacCelArq.nomes(id))), [P1.id, P2.id]), [[NOME], [NOME]], 'nenhuma cópia do navegador apagada');
    ok('R3b duas abas, mesmo nome e outro conteúdo ao mesmo tempo: ' + N.map(k => k.split('/').pop()).join(' e ') + ', cada fecho com o seu SHA-256 (' + rs.map(r => r.estado).join(' e ') + ')');
    assert.deepEqual([...A.erros, ...B.erros], [], 'sem erro de JavaScript');
  }, ['A', 'A']);
}

(async () => {
  const so = process.argv[2];
  if (!so || so === 'pasta') await pasta();
  if (!so || so === 'duas') await duas();
  if (!so || so === 'abas') await abas();
})().catch(e => { console.error(e); process.exitCode = 1; });

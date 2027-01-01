// Entrega 5b · correções do juiz na proposta de cadastro do celular, na plataforma (pasta fictícia; fotos desenhadas em canvas). Prova:
//  J1 proposta só com equipamentos novos: aprovar antes do passo 1 não fecha (linha "novo" sem código, com o link do passo 1), não entra em
//     cadPropostas nem em aprovadas; depois do passo 1 fecha;
//  J2 ponto movido e equipamento novo sem pino: a posição entra, a proposta fica aberta; depois do passo 1 fecha;
//  J3 N1 com pino e o filho N2 sem pino: aberta antes do passo 1; depois fecha com o pino;
//  J4 o passo 1 deixa N1 (pai fora do cadastro) e o filho N2 de fora: a revisão mostra o motivo; sem confirmação não fecha; com a confirmação
//     fecha com o resto, o fecho lista o que ficou de fora e o pacote do mapa leva os N<k> em "fora" (não em aprovadas);
//  J5 foto de equipamento fora do cadastro: Arquivar e limpar não apaga nada sem confirmação; Baixar entrega a foto; confirmado, apaga e o
//     fecho e o arquivado listam a foto;
//  J6 equipamento renomeado no cadastro entre o envio e a aprovação (e outro com o nome antigo): passo 1 e passo 2 vão pelo código e mostram o
//     nome atual; nada é ligado pelo nome antigo;
//  J7 (juiz 3) foto de equipamento desativado (ainda no cadastro): a linha da revisão diz "(desativado)" e a foto é copiada.
const assert = require('assert/strict');
const fs = require('fs');
const abrirPasta = require('./pasta-ficticia.cjs');
const { sha, K, prop, foto, jpg, receber, arquivos, baseLinha, cadastro, portal, linha, passo1, cadNaLinha, propostas } = require('./cad-passo2-ajuda.cjs');
const ok = m => console.log('ok ' + m);
const mais = (q, d) => ({ x: +(q.x + d).toFixed(2), y: +(q.y + d).toFixed(2) });
// aprova pela função (sem escolha de conflito); semFora1 = a confirmação da caixa
const aprovar = (f, id, e = {}) => f.evaluate(async ([id, e]) => { await vacCelCaixa.pronto(); const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A = await CadProp.analisar(it.p, Store.data, it), r = await CadProp.aplicar(it.p, it, e);
  return r && { estado: r.estado, est: A.linhas.map(l => l.k + '=' + l.estado), aberta: r.aberta, fora1: r.fora1 }; }, [id, e]);
const item = (f, id) => f.evaluate(async id => { await vacCelCaixa.pronto(); const i = vacCelCaixa.lista('cd').find(i => i.p.id === id); return i && JSON.parse(JSON.stringify(i)); }, id);
const pacote = f => f.evaluate(() => JSON.parse(JSON.stringify(MapaEnv.pacote())));
// SO=J2,J4 roda só esses casos (cada um é independente)
const quer = n => !process.env.SO || process.env.SO.split(',').includes(n);
const fechada = (b, id) => (b.cadPropostas || []).some(x => x.id === id);

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  let f = await linha(p);
  const c0 = await cadastro(p), E = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA');
  const pai = E[0].codigo, X = E[1].codigo;
  const J = []; for (const c of ['#1f6fe0', '#14804a', '#b26f00', '#c23b3a', '#6b4fbb']) J.push(await jpg(f, c));
  const pt = id => f.evaluate(id => { const q = P(id); return { x: +q.x, y: +q.y }; }, id);
  // antes do passo 1: não fecha, não vai para aprovadas, caixa pendente; devolve o resultado
  const naoFecha = async (id, rot) => {
    const r = await aprovar(f, id);
    assert.notEqual(r.estado, 'gravado', rot + ': ' + JSON.stringify(r)); assert.ok(['parcial', 'fila'].includes(r.estado), rot + ': ' + JSON.stringify(r));
    if (r.estado === 'fila') await f.evaluate(async () => { for (let i = 0; i < 20 && (Store.queue.length || Store.saving); i++) { while (Store.saving) await new Promise(r => setTimeout(r, 50)); if (Store.queue.length) await Store.save(); } });
    const b = await baseLinha(p); assert.ok(!fechada(b, id), rot + ': fora de cadPropostas');
    assert.ok(!(await pacote(f)).aprovadas?.includes(id), rot + ': fora de aprovadas'); assert.equal((await item(f, id)).st, 'pendente', rot + ': caixa pendente');
    return r;
  };
  const fecha = async (id, rot, e = {}) => {
    const r = await aprovar(f, id, e); assert.equal(r.estado, 'gravado', rot + ': ' + JSON.stringify(r));
    assert.ok(fechada(await baseLinha(p), id), rot + ': em cadPropostas'); assert.ok((await pacote(f)).aprovadas?.includes(id) || e.semFora1, rot + ': em aprovadas');
    return r;
  };

  if (quer('J1')) {
    // J1) só equipamentos novos
    const A1 = '20261115-9099-11-ja11', PA = prop(A1, '9099', { novos: [['N1', 'Bomba do juiz', pai], ['N2', 'Motor do juiz', pai]] });
    await receber(f, PA);
    await f.evaluate(k => CadProp.abrir(k), K(A1)); await f.waitForSelector('#cdLinhas tr[data-cdl="novo:0"]');
    for (const k of ['novo:0', 'novo:1']) assert.match(await f.locator(`#cdLinhas tr[data-cdl="${k}"]`).innerText(), /Equipamento novo[\s\S]*Sem código[\s\S]*faça o passo 1/);
    assert.match(await f.getAttribute('#cdLinhas tr[data-cdl="novo:0"] a[data-cdpasso1]', 'href'), /importacao\/celular/, 'a linha leva ao passo 1');
    await f.click('#cdAprovar'); await f.waitForFunction(() => /passo 1/.test(document.getElementById('cdRes').innerText) && !/Conferindo|Aguardando/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
    assert.match(await f.locator('#cdRes').innerText(), /Nada entrou ainda[\s\S]*N1/);
    await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
    const r1 = await naoFecha(A1, 'J1');
    assert.deepEqual(r1.est, ['novo:0=semCodigo', 'novo:1=semCodigo']);
    const q1 = await passo1(p, PA); assert.equal(q1.estado, 'gravado');
    f = await linha(p); await cadNaLinha(f, A1, 2);
    const s1 = await fecha(A1, 'J1 depois do passo 1'); assert.deepEqual(s1.est, ['novo:0=repetida', 'novo:1=repetida']);
    ok('J1 só equipamentos novos: aberta antes do passo 1 (fora de cadPropostas e de aprovadas); depois do passo 1 fecha');
  }

  if (quer('J2')) {
    // J2) ponto movido e equipamento novo sem pino
    const A2 = '20261115-9099-12-jb22', p7 = await pt('7'), PB = prop(A2, '9099', { posicoes: [{ ponto: '7', de: p7, para: mais(p7, 1.5) }], novos: [['N1', 'Esteira do juiz', pai]] });
    await receber(f, PB);
    const r2 = await naoFecha(A2, 'J2'); assert.deepEqual(r2.est, ['pos:0=ok', 'novo:0=semCodigo']);
    const b2 = await baseLinha(p), q7 = b2.pontos.find(q => String(q.id) === '7'); assert.deepEqual([+q7.x, +q7.y], [PB.mudancas.posicoes[0].para.x, PB.mudancas.posicoes[0].para.y], 'a posição entra');
    assert.equal((await passo1(p, PB)).estado, 'gravado'); f = await linha(p); await cadNaLinha(f, A2, 1);
    assert.deepEqual((await fecha(A2, 'J2 depois do passo 1')).est, ['pos:0=repetida', 'novo:0=repetida']);
    ok('J2 ponto movido e novo sem pino: a posição entra e a proposta fica aberta; depois do passo 1 fecha');
  }

  if (quer('J3')) {
    // J3) N1 com pino e o filho N2 sem pino
    const A3 = '20261115-9099-13-jc33', PC = prop(A3, '9099', { posicoes: [{ eq: 'N1', para: { x: 41, y: 42 } }], novos: [['N1', 'Painel do juiz', pai], ['N2', 'Sensor do juiz', 'N1']] });
    await receber(f, PC);
    const r3 = await naoFecha(A3, 'J3'); assert.deepEqual(r3.est, ['pos:0=semCodigo', 'novo:0=semCodigo', 'novo:1=semCodigo']);
    const q3 = await passo1(p, PC); assert.equal(q3.estado, 'gravado'); f = await linha(p); await cadNaLinha(f, A3, 2);
    assert.deepEqual((await fecha(A3, 'J3 depois do passo 1')).est, ['pos:0=ok', 'novo:0=repetida', 'novo:1=repetida']);
    const b3 = await baseLinha(p); assert.deepEqual(b3.pontos.find(q => q.id === 'pc-' + A3 + '-N1').equipamentos, [q3.prov.N1]);
    const c3 = await cadastro(p); assert.equal(c3.equipamentos.find(e => e.codigo === q3.prov.N2).pai, q3.prov.N1, 'N2 sob o N1 criado');
    ok('J3 N1 com pino e N2 sem pino: aberta antes do passo 1; depois fecha com o pino de ' + q3.prov.N1);
  }

  if (quer('J4')) {
    // J4) o passo 1 deixa N1 (pai fora do cadastro) e o filho de fora
    const A4 = '20261115-9099-14-jd44', p9 = await pt('9'), FN1 = 'N1_Bomba-orfa_20261115_01.jpg';
    const PD = prop(A4, '9099', { posicoes: [{ ponto: '9', de: p9, para: mais(p9, 1) }, { eq: 'N1', para: { x: 44, y: 45 } }], novos: [['N1', 'Bomba órfã', 'EQ-SAIU'], ['N2', 'Filho da órfã', 'N1']], fotos: [foto(FN1, 'N1', J[0])] });
    await receber(f, PD, { [FN1]: J[0] });
    const q4 = await passo1(p, PD); assert.equal(q4.estado, 'gravado');
    f = await linha(p);
    const it4 = await item(f, A4); assert.deepEqual(it4.passo1.fora.map(x => x.prov), ['N1', 'N2'], 'o passo 1 guardou o que ficou de fora');
    await f.evaluate(k => CadProp.abrir(k), K(A4)); await f.waitForSelector('#cdFora1');
    assert.match(await f.locator('#cdLinhas tr[data-cdl="novo:0"]').innerText(), /De fora[\s\S]*o passo 1 deixou N1 de fora: pai não existe mais/);
    assert.match(await f.locator('#cdLinhas tr[data-cdl="novo:1"]').innerText(), /o passo 1 deixou N2 de fora: o pai N1 ficou de fora/);
    assert.match(await f.locator('#cdLinhas tr[data-cdl="pos:1"]').innerText(), /o passo 1 deixou N1 de fora/);
    assert.match(await f.locator('#cdLinhas tr[data-cdl="foto:0"]').innerText(), /o passo 1 deixou N1 de fora/);
    await f.click('#cdAprovar'); await f.waitForFunction(() => /confirmação/.test(document.getElementById('cdRes').innerText) && !/Conferindo|Aguardando/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
    assert.match(await f.locator('#cdRes').innerText(), /Gravado o que já dá[\s\S]*continua aberta[\s\S]*marque a confirmação/);
    let b4 = await baseLinha(p); assert.ok(!fechada(b4, A4), 'sem a confirmação não fecha');
    assert.deepEqual([+b4.pontos.find(q => String(q.id) === '9').x], [PD.mudancas.posicoes[0].para.x], 'o resto já entra');
    assert.ok(!('fora' in (await pacote(f))) || !(await pacote(f)).fora[A4], 'aberta: nada volta ao celular ainda');
    await f.check('#cdSemFora1'); await f.click('#cdAprovar');
    await f.waitForFunction(() => /Gravado\./.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
    await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
    b4 = await baseLinha(p); const fx4 = b4.cadPropostas.find(x => x.id === A4);
    assert.ok(fx4, 'com a confirmação fecha');
    assert.deepEqual(fx4.fora.map(x => [x.k, x.ref, x.passo1, x.de]), [['pos:1', 'N1', 1, undefined], ['foto:0', 'N1', 1, FN1], ['novo:0', 'N1', 1, undefined], ['novo:1', 'N2', 1, undefined]], 'o fecho lista o que ficou de fora');
    assert.ok(fx4.fora.every(x => /passo 1 deixou/.test(x.motivo)), 'com o motivo');
    const pk4 = await pacote(f);
    assert.ok(!(pk4.aprovadas || []).includes(A4), 'fechada com sobra não vai em aprovadas'); assert.deepEqual(pk4.fora[A4], ['N1', 'N2'], 'os N<k> de fora vão ao celular');
    assert.ok(!(pk4.fotosFora || {})[A4], 'a foto do N1 volta com ele: não vai em fotosFora');
    assert.deepEqual(await arquivos(p).then(F => Object.keys(F).filter(k => k.includes('Bomba-orfa'))), [], 'nenhuma foto sem código na pasta');
    ok('J4 o passo 1 deixa N1 e N2 de fora: motivo na revisão; sem confirmação não fecha; confirmada fecha, o fecho lista e o pacote leva fora:{id:[N1,N2]}');
  }

  if (quer('J5')) {
    // J5) foto de equipamento fora do cadastro: Arquivar e limpar
    const A5 = '20261115-9099-15-je55', FX = X + '_Tray_20261115_05.jpg', FF = 'EQ-FORA_Peca_20261115_01.jpg';
    const PE = prop(A5, '9099', { fotos: [foto(FX, X, J[1]), foto(FF, 'EQ-FORA', J[2])] });
    await receber(f, PE, { [FX]: J[1], [FF]: J[2] });
    const r5 = await aprovar(f, A5); assert.equal(r5.estado, 'gravado', JSON.stringify(r5)); assert.deepEqual(r5.est, ['foto:0=ok', 'foto:1=ausente']);
    let b5 = await baseLinha(p); assert.deepEqual(b5.cadPropostas.find(x => x.id === A5).fora.map(x => [x.de, x.motivo]), [[FF, 'equipamento fora do cadastro']], 'o fecho lista a foto que não foi');
    { const pk5 = await pacote(f); assert.ok(pk5.aprovadas.includes(A5)); assert.deepEqual(pk5.fotosFora && pk5.fotosFora[A5], [FF], 'juiz 2: o mapa leva o nome da foto que ficou de fora, para o celular não a apagar'); }
    const r5b = await f.evaluate(async k => { const r = await CadProp.arquivar(k); return { estado: r.estado, semCopia: r.semCopia }; }, K(A5));
    assert.deepEqual(r5b, { estado: 'confirmar', semCopia: [{ de: FF, motivo: 'equipamento fora do cadastro' }] });
    assert.deepEqual((await f.evaluate(id => vacCelArq.nomes(id), A5)).sort(), [FF, FX].sort(), 'sem confirmação nada é apagado');
    await propostas(p, f, `#cdArq [data-cdarq="${K(A5)}"]`);
    await f.evaluate(k => document.querySelector(`[data-cdarq="${k}"]`).click(), K(A5));
    await f.waitForSelector('#cdSemCopia [data-cdbaixa]', { timeout: 30000 });
    assert.match(await f.locator('#cdSemCopia').innerText(), new RegExp(FF.replace(/\./g, '\\.') + '[\\s\\S]*fora do cadastro'));
    assert.equal((await f.evaluate(id => vacCelArq.nomes(id), A5)).length, 2, 'mostrar a lista não apaga');
    const baixou = p.waitForEvent('download'); await f.click(`#cdSemCopia [data-cdbaixa="${FF}"]`); const dl = await baixou;
    assert.equal(dl.suggestedFilename(), FF); assert.equal(sha(fs.readFileSync(await dl.path())), sha(J[2]), 'Baixar entrega a foto');
    await f.click('#cdArqConf'); await f.waitForFunction(() => /Arquivada/.test((document.getElementById('cdArqRes') || {}).innerText || ''), null, { timeout: 30000 });
    assert.deepEqual(await f.evaluate(id => vacCelArq.nomes(id), A5), [], 'confirmado, apaga');
    assert.deepEqual((await item(f, A5)).arquivado.semCopia, [FF], 'o arquivado lista a foto sem cópia');
    b5 = await baseLinha(p); assert.equal(Object.entries(await arquivos(p)).filter(([k]) => k.endsWith('/' + FX)).map(([, v]) => v)[0], sha(J[1]), 'a copiada continua na pasta');
    await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
    ok('J5 foto de equipamento fora do cadastro: sem confirmação nada sai; Baixar entrega; confirmado apaga; fecho e arquivado listam ' + FF);
  }

  if (quer('J6')) {
    // J6) renomeado entre o envio e a aprovação; outro equipamento fica com o nome antigo
    const W = E[3].codigo, antigo = (await cadastro(p)).equipamentos.find(e => e.codigo === X).nome, novoNome = 'Bandeja renomeada do juiz';
    const A6 = '20261115-9099-16-jf66', FR = X + '_' + antigo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '_20261115_09.jpg';
    const PF = prop(A6, '9099', { novos: [['N1', 'Filho do renomeado', X]], fotos: [foto(FR, X, J[3])] });
    await receber(f, PF, { [FR]: J[3] });
    const adm = await portal(p);
    await adm.evaluate(async ([X, W, antigo, novo]) => { Cad.mod = 0; await Cad.ler(); const nm = c => Cad.D.equipamentos.find(e => e.codigo === c).nome;
      const r = Cad.ops([{ acao: 'edição', tipo: 'equipamentos', codigo: X, motivo: 'teste', mudancas: { nome: { antes: nm(X), depois: novo } } }, { acao: 'edição', tipo: 'equipamentos', codigo: W, motivo: 'teste', mudancas: { nome: { antes: nm(W), depois: antigo } } }]);
      return Cad.confirmar(r, 'ok'); }, [X, W, antigo, novoNome]);
    const c6 = await cadastro(p); assert.deepEqual([c6.equipamentos.find(e => e.codigo === X).nome, c6.equipamentos.find(e => e.codigo === W).nome], [novoNome, antigo], 'renomeados');
    const an6 = await adm.evaluate(id => { const it = vacCelCaixa.lista('cd').find(i => i.p.id === id); return CadPasso1.analisar(it.p, Cad.D).map(r => [r.prov, r.paiCod, r.estado]); }, A6);
    assert.deepEqual(an6, [['N1', X, 'ok']], 'passo 1 pelo código do pai');
    await adm.evaluate(k => CadPasso1.abrir(k), K(A6)); await adm.waitForSelector('#cp1Tab');
    const t6 = await adm.locator('#cp1Tab').innerText(); assert.match(t6, new RegExp(X + ' · ' + novoNome)); assert.ok(!t6.includes(W), 'nada do outro com o nome antigo');
    await adm.evaluate(() => Modal.close());
    const q6 = await passo1(p, PF); assert.equal(q6.estado, 'gravado');
    assert.equal((await cadastro(p)).equipamentos.find(e => e.codigo === q6.prov.N1).pai, X, 'criado sob ' + X);
    f = await linha(p); await cadNaLinha(f, A6, 1);
    const l6 = await f.evaluate(async id => { const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A = await CadProp.analisar(it.p, Store.data, it); return A.linhas.map(l => ({ k: l.k, cod: l.cod, rot: CadProp.rotulo(l), destino: l.destino || '' })); }, A6);
    const fo = l6.find(l => l.k === 'foto:0'), nv = l6.find(l => l.k === 'novo:0');
    assert.equal(fo.cod, X); assert.match(fo.destino, new RegExp('^IMAGENS/Linha/' + X + '[ _-]')); assert.ok(!fo.destino.includes(W), 'a foto não vai para o do nome antigo');
    assert.match(nv.rot, new RegExp('sob ' + X + ' · ' + novoNome)); assert.ok(!JSON.stringify(l6).includes(W), 'nenhuma linha liga ao ' + W);
    assert.equal((await aprovar(f, A6)).estado, 'gravado');
    const F6 = await arquivos(p); assert.ok(Object.keys(F6).some(k => k.startsWith(X) && k.endsWith('/' + FR) && F6[k] === sha(J[3])), 'a foto na pasta de ' + X);
    assert.ok(!Object.keys(F6).some(k => k.startsWith(W + ' ') || k.startsWith(W + '_')), 'nenhuma pasta de ' + W);
    ok('J6 renomeado entre o envio e a aprovação: passo 1 e 2 pelo código ' + X + ', com o nome atual; nada vai para ' + W + ' (nome antigo)');
  }

  if (quer('J7')) {
    // J7) juiz 3: foto de equipamento desativado (ainda no cadastro): a linha da revisão diz "(desativado)" e a foto é copiada
    const Z = E[4].codigo, nomeZ = E[4].nome, A7 = '20261115-9099-17-jg77', FZ = Z + '_Peca-desativada_20261115_10.jpg';
    const PZ = prop(A7, '9099', { fotos: [foto(FZ, Z, J[4])] }); await receber(f, PZ, { [FZ]: J[4] });
    const adm = await portal(p);
    await adm.evaluate(async z => { Cad.mod = 0; await Cad.ler(); return Cad.confirmar(Cad.ops([{ acao: 'inativação', tipo: 'equipamentos', codigo: z, mudancas: { ativo: { antes: true, depois: false } }, motivo: 'teste: desativado' }]), 'ok'); }, Z);
    assert.equal((await cadastro(p)).equipamentos.find(e => e.codigo === Z).ativo, false, Z + ' desativado');
    f = await linha(p); await f.waitForFunction(z => (vacCad().equipamentos || []).some(e => e.codigo === z && e.ativo === false), Z, { timeout: 30000 });
    await f.evaluate(k => CadProp.abrir(k), K(A7)); await f.waitForSelector('#cdLinhas tr[data-cdl="foto:0"]');
    const lin = await f.locator('#cdLinhas tr[data-cdl="foto:0"]').innerText();
    assert.match(lin, new RegExp('Foto ' + FZ.replace(/\./g, '\\.') + ' · ' + Z + ' ' + nomeZ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\(desativado\\)'), 'a linha diz (desativado): ' + lin);
    await f.click('#cdAprovar'); await f.waitForFunction(() => /Gravado\./.test(document.getElementById('cdRes').innerText), null, { timeout: 60000 });
    await f.click('#cdCaixa [data-cdfecha]'); await f.locator('#cdCaixa').waitFor({ state: 'detached' });
    const F7 = await arquivos(p); assert.ok(Object.keys(F7).some(k => k.startsWith(Z) && k.endsWith('/' + FZ) && F7[k] === sha(J[4])), 'a foto é copiada para a pasta de ' + Z);
    ok('J7 foto de ' + Z + ' desativado: a linha da revisão diz "(desativado)" ao lado do nome e a foto é copiada');
  }

  assert.deepEqual(erros, [], 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exitCode = 1; });

// Plataforma 3.2.138 · Administração › Cadastros: "salvo" só aparece quando a alteração está em vacutainer-cadastros.json. Dados fictícios. Cliques reais, uma tela de cada família. Prova:
//  1. gravação normal: um aviso só, de sucesso, e só depois de o arquivo da pasta mudar;
//  2. a pasta não responde: nenhum aviso de sucesso, um aviso só dizendo que ficou guardada neste navegador, e a alteração na fila; quando a pasta volta, ela é gravada;
//  3. quem só consulta o assunto Sistema não tem o botão de salvar; troca de senha recusada não diz "trocada" nem fecha a janela;
//  4. permissão retirada com a tela aberta: recusa com um aviso só, nada na fila e o texto digitado continua.
// Uso: node adm-cadastro-confirmacao.cjs [tela,tela… | perm]   (perm = só as provas 3 e 4)
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), abrir = require('./pasta-ficticia.cjs'), XLSX = require('../../scripts/html.cjs').library('xlsx');
let resposta = 'teste fictício';   /* o que o teste digita nas perguntas do navegador */
const csv = (nome, linhas) => ({ name: nome, mimeType: 'text/csv', buffer: Buffer.from(linhas.map(l => l.join(';')).join('\n')) });
const metas = n => { const h = 50000 * .69 / 1000, d = s => new Date(s + 'T12:00:00'), lin = o => { const x = 50000 * o / 100 / 1000; return [x, x / 2, String(+(x * 8.5).toFixed(3)).replace('.', ',') + ' (' + String(o).replace('.', ',') + '%)']; }, wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['EDTA'], ['Mês', '06:00–14:00', '14:00–14:30', 'Total'], [d(n === 1 ? '2027-01-01' : '2027-02-01'), ...lin(69 + n)]], { cellDates: true }), 'Meta OEE FY27'); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['PPH nominal', 'FY27'], ['EDTA', 'SST'], [50000, null]]), 'BASE DE DADOS');
  return { name: 'metas.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })) }; };
const png = { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
const pessoa = f => f.evaluate(() => Ficha.abrir('usuarios', Cad.D.usuarios.find(u => u.codigo !== '9099' && u.ativo !== false).codigo));
const senhas = ['Ficticia1', 'Ficticia2', 'Ficticia3'];
const colar = async (f, modo, txt) => { await f.click('#iModo [data-m=' + modo + ']'); await f.fill('#iTxt', txt); await f.click('#iLer'); };
const eq = f => f.evaluate(() => Cad.D.equipamentos.find(e => e.codigo !== 'LINHA' && e.ativo !== false).codigo);
/* tela: [seção, preparo (n muda a cada vez), botão, aviso de sucesso] */
/* a janela de senha foca o 1º campo pouco depois de abrir: escrever antes disso cai no campo errado */
const foco = (f, id) => f.waitForFunction(id => document.activeElement.id === id, id);
const T = {
  parametros: ['parametros', (f, n) => f.fill('#parGer [data-par=setor]', 'Setor Fictício ' + n), '#sGerOk', /^Parâmetros gerais salvos/],
  semaforo: ['parametros', (f, n) => f.fill('#parSem [data-par=semaforoVerdePct]', '9' + (5 + n)), '#sSemOk', /^Semáforo salvo/],
  producao: ['parametros', (f, n) => f.fill('[data-pprod=continuidadeMin]', String(40 + n)), '#ppOk', /^Parâmetros da Produção salvos/],
  celular: ['apps', (f, n) => f.fill('#mtAlH', String(120 + n)), '#mtAlOk', /^Avisos salvos/],
  gelparam: ['gel', async (f, n) => { await f.locator('[data-pgadd="motivos"]').click(); await f.locator('[data-pg^="motivos."][data-pk]:not([type=checkbox])').last().fill('Motivo fictício ' + n); }, '#gpOk', /^Motivos e parâmetros do gel salvos/],
  gelvigencia: ['gel', async (f, n) => { await f.fill('#gvDe', '2026-12-0' + n); await f.fill('[data-gv="t.100.gelG"]', '1,0' + n); await f.fill('#gvMotivo', 'teste'); }, '#gvOk', /^Vigência do formato salva/],
  gelordem: ['gel', async () => {}, '[data-gmv="1"]', /^Ordem salva/],
  cambio: ['cambio', async (f, n) => { await f.fill('#cbDe', '2026-12-0' + n); await f.fill('#cbV', '5,1' + n); }, '#cbAdd', /^Câmbio gravado/],
  matriz: ['matriz', async (f, n) => { await f.check('#mxT'); await f.locator('.mx tr:has([data-eq])').nth(n - 1).locator('[data-eq]').first().click(); }, '#mxOk', /atualizados na matriz/],
  lote: ['paradas', async (f, n) => { await f.click('#parLote'); await f.selectOption('#plV', n % 2 ? '1' : '0'); if (await f.locator('#plOk').isDisabled()) await f.selectOption('#plV', n % 2 ? '0' : '1'); }, '#plOk', /código\(s\) de parada alterado/],
  equipmes: ['importar', async (f, n) => { await colar(f, 'eqmes', 'Resource Name\tDescription\tDepartment\tWork Center\tResource Type\nMESF' + n + '\tZQX ' + n + ' FICTICIA\tD1\tW1\t0'); await f.selectOption('[data-eqi="0"]', '+'); }, '#iGo', /de equipamentos gravada/],
  componentes: ['importar', async (f, n) => colar(f, 'comp', 'Equipamento\tNome\n' + await eq(f) + '\tComponente fictício ' + n), '#iGo', /componente\(s\) importado/],
  ficha: ['equipamentos', async (f, n) => { await f.evaluate(c => Ficha.abrir('equipamentos', c), await eq(f)); await f.fill('#fBox [data-p=nome]', 'Nome fictício ' + n); }, '#fSalvar', /^Alteração gravada/],
  whatsapp: ['apps', (f, n) => f.fill('#mtWa', 'Mensagem fictícia ' + n), '#mtWaOk', /^Mensagem salva/],
  gelexcluir: ['gel', async (f, n) => { if (!await f.locator('[data-gvdel]').count()) for (const d of [5, 6]) { await f.fill('#gvDe', '2027-01-0' + d); await f.fill('[data-gv="t.100.gelG"]', '1,1' + d); await f.fill('#gvMotivo', 'teste'); await f.click('#gvOk'); await f.waitForFunction(() => !Cad.gravando && !Cad.fila.length); await f.waitForTimeout(400); } }, '[data-gvdel]', /^Vigência excluída/],
  ordemequip: ['equipamentos', async () => {}, async (f, p) => {   // a casca ajusta a altura e a linha pode andar entre medir e soltar: como a pessoa, só solta com a marca do destino à vista
    const L = f.locator('.eq-dnd tr[data-cod]:not([data-fixo])'); await L.nth(2).scrollIntoViewIfNeeded(); let pego = false;
    for (let i = 0; i < 20 && !pego; i++) { const a = await L.nth(2).locator('.eq-h').boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); pego = await L.nth(2).evaluate(r => r.classList.contains('eq-arr')); if (!pego) await p.mouse.up(); }
    for (let i = 0; i < 20 && !await L.nth(1).evaluate(r => r.classList.contains('eq-ac')); i++) { const b = await L.nth(1).boundingBox(); await p.mouse.move(b.x + 200, b.y + 6, { steps: 4 }); await p.mouse.move(b.x + 200, b.y + 4); }
    await p.mouse.up(); }, /^Ordem salva/],
  cargatabela: ['familias', async (f, n) => { await f.setInputFiles('#cgImp', csv('familias.csv', [['codigo', 'nome'], ['FIC' + n, 'Familia ficticia ' + n]])); await f.waitForSelector('#cgOk'); }, '#cgOk', /famílias importado/i],
  planilhaparadas: ['paradas', async (f, n) => { const c = await f.evaluate(() => Cad.D.paradas.find(x => x.ativo !== false).codigo); await f.setInputFiles('#parImp', csv('codigos.csv', [['codigo', 'nome'], [c, 'Parada ficticia ' + n]])); await f.waitForSelector('#plOk'); }, '#plOk', /parada importado/],
  metasexcel: ['importar', async (f, n) => { await f.click('#iModo [data-m=meta]'); await f.setInputFiles('#mofArq', metas(n)); await f.waitForSelector('#mofGo'); }, '#mofGo', /gravado\(s\) em/],
  materiais: ['importar', async (f, n) => { await f.click('#iModo [data-m=mat]'); await f.uncheck('#iSoBOM'); await f.fill('#iTxt', 'Material\tTexto breve\tUMB\n90000' + n + '\tMATERIAL FICTICIO ' + n + '\tUN'); await f.click('#iLer'); }, '#iGo', /alteração\(ões\) gravada/],
  cs12: ['importar', async (f, n) => { await f.click('#iModo [data-m=cs12]'); await f.fill('#iTxt', fs.readFileSync(path.join(__dirname, '../amostras/cs12prep.txt'), 'utf8').replace('950,000', '94' + n + ',000')); await f.click('#iLer'); if (n === 1) await f.selectOption('[data-map]', '__novo__'); else await f.fill('#iDe', '2026-12-01').then(() => f.click('#iLer')); await f.waitForSelector('#iGo'); }, '#iGo', /alteração\(ões\) gravada/],
  perfis: ['perfis', async (f, n) => { await f.evaluate(() => __tira('perfis', 'TV')); await f.waitForSelector('#cadPerfisPad'); }, '#cadPerfisPad', /perfil\(is\) criados/],
  foto: ['equipamentos', async (f, n) => f.evaluate(c => Ficha.abrir('equipamentos', c), await eq(f)), f => f.setInputFiles('#fFotoUp', png), /^Foto copiada/],
  documento: ['equipamentos', async (f, n) => f.evaluate(c => Ficha.abrir('equipamentos', c), await eq(f)), f => f.setInputFiles('#fDocUp', { ...png, name: 'doc.pdf' }), /^Documento copiado/],
  zerarsenha: ['usuarios', async (f, n) => { await pessoa(f); await f.click('[data-usen=prov]'); await f.waitForSelector('#usuProv'); await f.waitForFunction(() => !Cad.gravando && !Cad.fila.length); await f.evaluate(() => Modal.close(true)); await pessoa(f); }, '[data-usen=zerar]', /^Senha zerada/],
  trocarsenha: ['seguranca', async (f, n) => { await f.click('#sTroca'); await foco(f, 'pwA'); await f.fill('#pwA', senhas[n - 1]); await f.fill('#pwN', senhas[n]); await f.fill('#pwN2', senhas[n]); }, '#pwOk', /^Senha trocada/],
  esquecisenha: ['seguranca', async (f, n) => { await f.evaluate(() => __perfil('editar', false)); await f.evaluate(() => { Lock.off(); App.render(); }); await f.click('#sEsq'); await foco(f, 'pwNome2'); await f.fill('#pwNome2', 'Pessoa Fictícia de Verificação'); await f.fill('#pwN', 'Ficticia9' + n); await f.fill('#pwN2', 'Ficticia9' + n); await f.fill('#pwConf', 'REDEFINIR'); }, '#pwOk', /^Senha redefinida/],
  restauracao: ['backups', async (f, n) => { await f.evaluate(() => __perfil('editar', true)); await copias(f); }, '[data-br]', /^Cadastro restaurado/],
  senhadobackup: ['backups', async (f, n) => copias(f), '[data-bs]', /^Senha restaurada/],
  editores: ['seguranca', (f, n) => f.fill('#sEd', 'Pessoa Fictícia de Verificação\nOutra ' + n), '#sEdOk', /^Editores salvos/],
};
/* backup existe depois da primeira gravação; a lista é lida da pasta */
const copias = async f => { await f.evaluate(async () => { const L = clone(Cad.D.seguranca.editores || []); await Cad.op({ acao: 'edição', tipo: 'seguranca', codigo: null, mudancas: { editores: { antes: Cad.D.seguranca.editores ?? null, depois: L.concat('Preparo ' + Math.random()) } }, motivo: null }); App.render(); }); await f.waitForSelector('[data-br]'); await f.waitForTimeout(300); };
const SUCESSO = /salv[oa]s?\b|gravad[oa]\(|gravad[oa]\.|\bimportado|\balterado\(|atualizados|trocada|redefinida|restaurad[oa]\b|zerada|excluída|criados\.|copiad[oa] para|Alteração (gravada|registrada)|gravando…/i;
const diz = L => L.filter(x => !/nada foi gravado|ainda não gravada|ficou guardada neste navegador/.test(x) && SUCESSO.test(x)), guardou = L => L.filter(x => /guardada neste navegador/.test(x));
(async () => {
  const perm = process.argv[2] === 'perm', so = perm ? [] : process.argv[2] ? process.argv[2].split(',') : Object.keys(T);
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    p.removeAllListeners('dialog'); p.on('dialog', d => d.type() === 'prompt' ? d.accept(resposta) : d.accept());
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 });
    await f.evaluate(async () => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });   /* sem a tentativa automática de 60 em 60 s, que repetiria o aviso no meio da medição */
      const CAD = 'vacutainer-cadastros.json', h = () => parent.fixtureDir.getFileHandle(CAD), wf = Store.writeFile;
      window.__ler = async () => JSON.parse(await (await (await h()).getFile()).text());
      window.__perfil = async (nivel, semSenha) => { const c = await __ler(), q = c.perfis.find(x => x.codigo === 'ADMIN_TESTE'); q.semSenha = semSenha; q.assuntos = Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, nivel])); c.seguranca = { ...c.seguranca, salt: 'sal', senhaHash: await sha256hex('sal' + 'Ficticia1'), trocar: null }; c.rev++; c.revId = 't' + c.rev; const w = await (await h()).createWritable(); await w.write(JSON.stringify(c)); await w.close(); Cad.mod = 0; await Cad.ler(); };
      window.__tira = async (t, cod) => { const c = await __ler(); c[t] = c[t].filter(x => x.codigo !== cod); c.rev++; c.revId = 't' + c.rev; const w = await (await h()).createWritable(); await w.write(JSON.stringify(c)); await w.close(); Cad.mod = 0; await Cad.ler(); App.render(); };
      window.__fora = false; Store.writeFile = async function (d, n, ...x) { if (__fora && n === CAD) throw new Error('pasta fora'); return wf.call(this, d, n, ...x); };
      window.__av = []; const t0 = window.toast; window.toast = (...x) => { __av.push({ t: String(x[0]), rev: Cad.base.rev, fila: Cad.fila.length }); return t0(...x); };
      await __perfil('editar', true);
    });
    const ir = async s => { await f.evaluate(s => { Modal.guard = null; Modal.close(true); App.show('cad'); Cad.ui.sec = s; Cad.ui.imp = null; cadHash(); App.render(); }, s); await p.waitForTimeout(150); };
    await ir('parametros'); await p.waitForTimeout(1800);   /* a casca acompanha a aba em até cerca de 1 s e redesenha uma vez */
    const clicar = async bt => { const rev = await f.evaluate(async () => { __av.length = 0; return (await __ler()).rev; }); if (typeof bt === 'function') await bt(f, p); else await f.locator(bt).first().click({ timeout: 5000 }); await f.waitForFunction(() => __av.length && !Cad.gravando, null, { timeout: 15000 }); await p.waitForTimeout(500);
      const r = await f.evaluate(async () => ({ av: __av.slice(), lado: [...document.querySelectorAll('.par-msg')].map(x => x.textContent).filter(Boolean), fila: Cad.fila.length, rev: (await __ler()).rev })); return { ...r, txt: r.av.map(x => x.t).concat(r.lado), gravou: r.rev > rev }; };
    const falhas = [], ve = (c, m) => { if (!c) falhas.push(m); };

    for (const nome of so) if (T[nome]) try {
      const [sec, prep, bt, ok] = T[nome];
      await ir(sec); await prep(f, 1); let r = await clicar(bt);
      ve(r.gravou && r.fila === 0 && r.av.length === 1 && ok.test(r.av[0].t) && r.av[0].fila === 0, nome + ' · normal: um aviso de sucesso, depois de gravar: ' + JSON.stringify(r));
      await ir(sec); await prep(f, 2); await f.evaluate(() => { __fora = true; }); r = await clicar(bt);
      ve(!r.gravou && r.fila > 0 && diz(r.txt).length === 0 && r.av.length === 1 && guardou(r.txt).length >= 1, nome + ' · pasta fora: só "guardada neste navegador": ' + JSON.stringify(r));
      const fila = await f.evaluate(async () => { __fora = false; while (Cad.gravando) await new Promise(r => setTimeout(r, 20)); await Cad.gravar(); return [Cad.fila.length, Cad.status]; }); ve(fila[0] === 0 && fila[1] === 'salvo', nome + ' · a pasta voltou: a fila é gravada: ' + fila);
    } catch (e) { falhas.push(nome + ' · não consegui usar a tela: ' + e.message.split('\n').slice(0, 3).join(' ')); await f.evaluate(async () => { __fora = false; await Cad.gravar(); }); }
    if (!process.argv[2] || so.includes('conflito')) {   /* outra estação mudou o mesmo dado: depois de decidir, um aviso só diz o resultado, e a senha provisória aparece */
      const outra = (i, campo) => f.evaluate(async ([i, c]) => { const h = await parent.fixtureDir.getFileHandle('vacutainer-cadastros.json'), d = JSON.parse(await (await h.getFile()).text()), u = d.usuarios.filter(u => u.codigo !== '9099' && u.ativo !== false)[0]; if (c === 'senha') u.senha = { hash: 'x' + i, salt: 'y', it: 1, em: '2026-11-15', por: 'outra' }; else d.seguranca.editores = ['Outra ' + i]; d.rev++; d.revId = 'outra' + i; const w = await h.createWritable(); await w.write(JSON.stringify(d)); await w.close(); __av.length = 0; }, [i, campo]);
      const decide = async bt => { await f.waitForSelector(bt); await f.click(bt); await f.waitForFunction(() => !Cad.gravando && Cad.status === 'salvo'); await f.waitForTimeout(700); return f.evaluate(() => __av.map(a => a.t)); };
      await ir('usuarios'); await pessoa(f); await outra(1, 'senha'); await f.click('[data-usen=prov]'); let a = await decide('[data-ca]');
      const prov = await f.evaluate(async () => { const u = (await __ler()).usuarios.filter(u => u.codigo !== '9099' && u.ativo !== false)[0], n = document.querySelector('#usuProv'); return [!!n && n.offsetParent !== null, !!n && await vacLogin.confere(u, n.textContent) === true, !!(u.senha && u.senha.provisoria)]; });
      ve(prov[0] && prov[1] && prov[2], 'conflito · senha provisória aplicada: a janela mostra o número que foi gravado: ' + JSON.stringify([prov, a]));
      await f.evaluate(() => Modal.close(true)); await pessoa(f); await outra(2, 'senha'); await f.click('[data-usen=prov]'); a = await decide('[data-cd]');
      ve(!await f.locator('#usuProv').isVisible().catch(() => false) && a.length === 1 && /descartada/.test(a[0]), 'conflito · senha provisória descartada: sem número e um aviso: ' + JSON.stringify(a));
      for (const [i, bt, re] of [[3, '[data-ca]', /^Editores salvos/], [4, '[data-cd]', /descartada/]]) { await ir('seguranca'); await f.fill('#sEd', 'Minha ' + i); await outra(i, 'editores'); await f.click('#sEdOk'); a = await decide(bt); ve(a.length === 1 && re.test(a[0]), 'conflito · editores ' + bt + ': um aviso só do resultado: ' + JSON.stringify(a)); }
    }
    if (!process.argv[2] || so.includes('provisoria')) for (const fora of [false, true]) {   /* senha provisória: a resposta é uma janela com a senha, não um aviso */
      await ir('usuarios'); await pessoa(f); await f.evaluate(v => { __fora = v; }, fora); await f.click('[data-usen=prov]'); await f.waitForSelector('#usuProv'); const j = await f.locator('.vac-modal, .modal, dialog').filter({ has: f.locator('#usuProv') }).first().innerText().catch(() => f.locator('body').innerText());
      ve(/Ainda não vale/.test(j) === fora, 'provisoria · ' + (fora ? 'pasta fora: a janela avisa que a senha ainda não vale' : 'normal: sem ressalva')); await f.evaluate(async () => { __fora = false; await Cad.gravar(); });
    }
    assert.deepEqual(falhas, [], falhas.length + ' falha(s):\n' + falhas.join('\n')); console.log('ok ' + so.length + ' tela(s): "salvo" só depois de gravar; com a pasta fora, um aviso só de que ficou guardada, e grava quando volta');
    if (process.argv[2] && !perm) return;

    // 3) só consulta: sem botão; senha de edição conhecida, mas o perfil não edita Sistema
    await f.evaluate(() => __perfil('ver', true));
    for (const [sec, bts] of [['parametros', ['#sGerOk', '#sSemOk', '#ppOk']], ['seguranca', ['#sEdOk']], ['backups', ['[data-br]']]]) { await ir(sec); await p.waitForTimeout(400); for (const b of bts) assert.equal(await f.locator(b).count(), 0, 'quem só consulta não tem ' + b); }
    await f.evaluate(() => __perfil('ver', false)); await ir('seguranca'); await f.click('#sDesb'); await foco(f, 'pwS'); await f.fill('#pwS', 'Ficticia1'); await f.click('#pwOk'); await f.waitForSelector('#sTroca');
    await f.click('#sTroca'); await foco(f, 'pwA'); await f.fill('#pwA', 'Ficticia1'); await f.fill('#pwN', 'Ficticia2'); await f.fill('#pwN2', 'Ficticia2'); let r = await clicar('#pwOk');
    assert.deepEqual([r.gravou, r.fila, diz(r.txt).length, await f.locator('#pwN').count(), await f.evaluate(() => Lock.ok())], [false, 0, 0, 1, true], 'troca de senha recusada: ' + JSON.stringify(r));
    console.log('ok quem só consulta não vê o botão; troca de senha recusada não diz que trocou, e a janela e o desbloqueio ficam');

    // 4) permissão retirada com a tela aberta
    await f.evaluate(() => __perfil('editar', true)); await ir('seguranca'); await f.fill('#sEd', 'Nome que não será gravado'); await f.evaluate(() => __perfil('ver', true)); r = await clicar('#sEdOk');
    assert.deepEqual([r.gravou, r.fila, r.av.length, diz(r.txt).length, await f.inputValue('#sEd')], [false, 0, 1, 0, 'Nome que não será gravado'], 'recusa: ' + JSON.stringify(r)); assert.match(r.av[0].t, /só consulta/);
    console.log('ok permissão retirada com a tela aberta: recusa com um aviso só, nada na fila e o texto continua');
    assert.deepEqual(erros, []);
  });
})().catch(e => { console.error(e); process.exit(1); });

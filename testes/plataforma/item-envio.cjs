// item-envio — Linha 2.28.0 (pedido do responsável, 15/12/2026): cada atendimento, rotina ou turno salvo vai sozinho para a pasta da
// pessoa no Drive, um arquivo por item (item-<k>-<id>.json), 3 s depois da última gravação; o receptor v4 (CELULAR/receptor-drive.gs,
// rodando em Node por testes/receptor-sim.cjs) junta no resumo do dia (Gestao/equipe). Celular simulado (Pixel 7), dados fictícios.
//  E1. atendimento incompleto salvo → arquivo na pasta do técnico e, no resumo, "em andamento";
//  E2. três gravações seguidas → um POST só, com o conteúdo da última;  E3. salvar sem mudar → nenhum POST;
//  E4. completar → mesmo arquivo, sem "em andamento";  E5. sem sinal → nada sai; volta o sinal → sai;
//  E6. apagar → POST "apagado" e o item sai do resumo;  E7. turno aberto da Operação → item-mt (completo:false);  E8. rotina → item-rt;
//  nenhum ordem-*.json; nenhum erro de JavaScript; nenhum pedido externo.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-ITENS/exec', TOKEN = 'grava-ficticio';
const HOJE = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const ok = m => console.log('ok ' + m);
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'item-envio-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe', env: { ...process.env, LINHA_DRIVE_URL: '', LINHA_DRIVE_TOKEN: '', LINHA_DRIVE_TOKEN_LEITURA: '' } });
  const LINHA = fs.readFileSync(path.join(site, 'index.html')); fs.rmSync(site, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], corpos = []; let recusa = null, versao = 0;   // recusa(o) → resposta forçada; versao → força a versão que o receptor diz ter
    const R = receptor({ TOKEN, TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x' });
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
    await ctx.route(URL_RX + '*', r => { const q = r.request(); let j;
      if (q.method() === 'GET') { j = R.get(); if (versao) j.v = versao; } else { const o = JSON.parse(q.postData()); corpos.push(o); j = (recusa && recusa(o)) || R.post(o); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const semente = { 'linha.instalado': '1', 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 },
      'mt.operador': 'Operador Fictício', 'mt.operadorId': '9001', 'mm.tec': 'Técnico Fictício', 'mm.tecId': '9002', 'linha.backup': { url: URL_RX, token: TOKEN, ap: 'cel-1', auto: true, arq: true } };
    await ctx.addInitScript(s => { if (!localStorage.getItem('it.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('it.semente', '1'); } }, semente);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
    const ate = async (fn, rot, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return; await p.waitForTimeout(100); } assert.fail('não aconteceu: ' + rot); };
    const itensMm = () => corpos.filter(o => o.item && o.item.k === 'mm' && !o.item.apagado);
    const resumo = () => R.json('Gestao/equipe/' + HOJE + '.json') || { mm: [], mt: [], rt: [] };
    const pastaTec = () => (R.pasta('Técnicos') || { pastas: [] }).pastas.find(x => /^9002 /.test(x.nome));

    // E1
    await p.goto(base); await p.click('[data-m="man"]'); await p.waitForSelector('#novo');
    await p.click('#novo'); await p.waitForSelector('#bSalvar');
    await p.evaluate(() => { AT[0].eq = 'EQ01'; });
    await p.click('#bSalvar'); await p.waitForSelector('#novo');
    const id = await p.evaluate(() => AT[0].id);
    await ate(() => itensMm().some(o => JSON.parse(o.conteudo).mm[0].eq === 'EQ01'), 'item do atendimento enviado', 7000);
    await p.waitForTimeout(3500); let n0 = itensMm().length;   // o rascunho do "+ Novo" também pode ter ido: conta a partir daqui
    const e1 = itensMm()[n0 - 1];
    assert.match(e1.nome, /^item-mm-.+\.json$/); assert.match(e1.sub, /^Técnicos\/9002 /); assert.equal(e1.item.id, id); assert.equal(e1.item.dia, HOJE);
    const c1 = JSON.parse(e1.conteudo); assert.equal(c1.a, 'linha-plataforma'); assert.equal(c1.mm.length, 1); assert.equal(c1.item.completo, false); assert.equal(c1.mm[0].id, id);
    assert.ok(pastaTec() && pastaTec().arquivos.some(a => a.nome === e1.nome && !a.lixo), 'arquivo na pasta do técnico');
    assert.equal(resumo().mm[0].id, id); assert.equal(resumo().mm[0]._andamento, true);
    ok('E1 atendimento incompleto salvo vai para Técnicos/<ID> <nome>/item-mm-<id>.json e entra no resumo do dia como em andamento');

    // E2
    for (const t of ['a', 'ab', 'abc']) { await p.evaluate(t => { AT[0].acao = t; salvar(); }, t); await p.waitForTimeout(400); }
    await p.waitForTimeout(1200); assert.equal(itensMm().length, n0, 'nada sai antes de 3 s depois da última gravação');
    await ate(() => itensMm().length === n0 + 1, 'um POST depois da última gravação');
    await p.waitForTimeout(3500); assert.equal(itensMm().length, n0 + 1, 'um POST só');
    assert.equal(JSON.parse(itensMm()[n0].conteudo).mm[0].acao, 'abc'); assert.equal(itensMm()[n0].nome, e1.nome); n0++;
    ok('E2 três gravações seguidas: um POST só, 3 s depois da última, com o conteúdo final e o mesmo nome de arquivo');

    // E3
    await p.evaluate(() => salvar()); await p.waitForTimeout(4000); assert.equal(itensMm().length, n0, 'conteúdo igual não reenvia');
    ok('E3 salvar sem mudar nada não envia');

    // E4
    await p.evaluate(h => { Object.assign(AT[0], { tec: 'Técnico Fictício', tecId: '9002', eq: 'EQ01', mf: 'MF01', tipo: 'corretiva', cond: 'linha', parou: true, ini: h + 'T08:00', fim: h + 'T08:40', sint: 'ruído', causa: 'rolamento', acao: 'troca', sit: 'concluida' }); salvar(); }, HOJE);
    assert.deepEqual(await p.evaluate(() => MM.faltas(AT[0])), [], 'atendimento completo');
    await ate(() => itensMm().length === n0 + 1, 'item completo enviado');
    assert.equal(JSON.parse(itensMm()[n0].conteudo).item.completo, true); assert.equal(itensMm()[n0].nome, e1.nome); n0++;
    assert.equal(resumo().mm.length, 1); assert.equal(resumo().mm[0]._andamento, undefined);
    assert.equal(pastaTec().arquivos.filter(a => !a.lixo && /^item-mm-/.test(a.nome)).length, 1, 'um arquivo só');
    ok('E4 completar substitui o mesmo arquivo e tira o "em andamento" do resumo');

    // E5
    await ctx.setOffline(true);
    await p.evaluate(() => { AT[0].obs = 'sem sinal'; salvar(); }); await p.waitForTimeout(4500);
    assert.equal(itensMm().length, n0, 'sem sinal nada sai');
    await ctx.setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event('online')));
    await ate(() => itensMm().length === n0 + 1, 'sai quando o sinal volta');
    assert.equal(JSON.parse(itensMm()[n0].conteudo).mm[0].obs, 'sem sinal');
    ok('E5 sem sinal o item espera e sai quando o sinal volta');

    // E6
    await p.evaluate(() => { SEL.add(AT[0].id); apagarSel(); });
    await ate(() => corpos.some(o => o.item && o.item.apagado), 'POST apagado');
    const ap = corpos.find(o => o.item && o.item.apagado); assert.equal(ap.item.k, 'mm'); assert.equal(ap.item.id, id); assert.equal(ap.nome, e1.nome); assert.equal(ap.sub, e1.sub);
    assert.deepEqual(resumo().mm, []); assert.ok(!pastaTec().arquivos.some(a => a.nome === e1.nome && !a.lixo), 'arquivo no lixo');
    ok('E6 apagar no celular tira o item do resumo e põe o arquivo no lixo');

    // E9 · o nome do técnico mudou: o arquivo vai para a pasta nova e o da pasta antiga vai para o lixo (receptor v4)
    const criar = (id, eq, tec) => p.evaluate(([id, eq, tec, h]) => { const a = novo(); Object.assign(a, { id, tec, tecId: '9002', eq, mf: 'MF01', ini: h + 'T09:00', sint: 's' + id }); AT.unshift(a); salvar(); return a.id; }, [id, eq, tec, HOJE]);
    const itensDe = id => corpos.filter(o => o.item && o.item.id === id && !o.item.apagado);
    await criar('ren-1', 'EQ01', 'Técnico Fictício'); await ate(() => itensDe('ren-1').length === 1, 'envio inicial', 9000);
    const sub0 = itensDe('ren-1')[0].sub, nome0 = itensDe('ren-1')[0].nome;
    await p.evaluate(() => { const a = AT.find(x => x.id === 'ren-1'); a.tec = 'Técnico Renomeado'; salvar(); });
    await ate(() => itensDe('ren-1').length === 2, 'envio com o nome novo', 9000);
    const sub1 = itensDe('ren-1')[1].sub; assert.notEqual(sub1, sub0); assert.match(sub1, /^Técnicos\/9002 Técnico Renomeado/);
    assert.ok(R.arquivo(sub1 + '/' + nome0), 'arquivo na pasta nova'); assert.equal(R.arquivo(sub0 + '/' + nome0), null, 'arquivo da pasta antiga foi para o lixo');
    assert.equal(resumo().mm.filter(x => x.id === 'ren-1').length, 1, 'o resumo tem o item uma vez só');
    ok('E9 técnico renomeado: o arquivo muda de pasta, o antigo vai para o lixo e o resumo não duplica');
    const apagadosAntes = corpos.filter(o => o.item && o.item.apagado && o.item.id === 'ren-1').length;
    versao = 3; await p.evaluate(() => localStorage.removeItem('linha.bk.cap'));   // receptor v3: não sabe apagar item; o comportamento anterior continua
    await p.evaluate(() => { const a = AT.find(x => x.id === 'ren-1'); a.tec = 'Técnico Terceiro'; salvar(); });
    await ate(() => itensDe('ren-1').length === 3, 'envio com receptor v3', 9000);
    assert.equal(corpos.filter(o => o.item && o.item.apagado && o.item.id === 'ren-1').length, apagadosAntes, 'v3 não recebe pedido de apagar item');
    assert.ok(R.arquivo(sub1 + '/' + nome0), 'com receptor v3 o arquivo antigo fica (comportamento da 2.28.0)');
    versao = 0; await p.evaluate(() => localStorage.removeItem('linha.bk.cap'));
    ok('E9 com receptor v3 nada de apagar: o arquivo antigo fica como antes');

    // E10 · um item recusado não trava os outros; 3 recusas seguidas ou token recusado encerram a rodada
    const rodada = async (fn, esperaMs = 6000) => { const n = corpos.length; await p.evaluate(() => VAC_LINHA_BK.itens()); await p.waitForTimeout(esperaMs); return corpos.slice(n).filter(o => o.item && !o.item.apagado); };
    recusa = o => o.item && o.item.id === 'rec-1' ? { ok: false, erro: 'boom' } : null;
    await criar('rec-1', 'EQ01', 'Técnico Terceiro'); await criar('rec-2', 'EQ01', 'Técnico Terceiro');
    await ate(() => itensDe('rec-2').length >= 1, 'o segundo chega apesar de o primeiro ser recusado', 10000);
    assert.ok(R.arquivo(itensDe('rec-2')[0].sub + '/' + itensDe('rec-2')[0].nome), 'rec-2 no Drive');
    assert.equal(await p.evaluate(() => (JSON.parse(localStorage.getItem('linha.bk.itens')) || {})['mm:rec-1']), undefined, 'o recusado continua pendente');
    assert.match(await p.evaluate(() => VAC_LINHA_BK.erro()), /boom/);
    recusa = null; await p.evaluate(() => VAC_LINHA_BK.itens()); await ate(() => R.arquivo(itensDe('rec-1')[0].sub + '/' + itensDe('rec-1')[0].nome), 'o recusado sai na rodada seguinte', 10000);
    ok('E10 item recusado é pulado: os outros chegam e ele volta na rodada seguinte');
    for (const i of [1, 2, 3, 4]) await criar('tri-' + i, 'EQ01', 'Técnico Terceiro');
    recusa = o => o.item && /^tri-/.test(o.item.id) ? { ok: false, erro: 'boom' } : null;
    await ate(() => corpos.filter(o => o.item && /^tri-/.test(o.item.id)).length >= 3, 'três tentativas', 10000); await p.waitForTimeout(2500);
    const nTri = corpos.filter(o => o.item && /^tri-/.test(o.item.id)).length;
    assert.equal(nTri, 3, 'três recusas seguidas param a rodada (4 itens pendentes, exatamente 3 tentativas na rodada)');
    recusa = o => ({ ok: false, erro: 'token' });
    const antesTk = corpos.length; await p.evaluate(() => VAC_LINHA_BK.itens()); await p.waitForTimeout(5000);
    assert.equal(corpos.slice(antesTk).filter(o => o.item && !o.item.apagado).length, 1, 'token recusado encerra a rodada no primeiro item');
    recusa = null; await p.evaluate(() => VAC_LINHA_BK.itens());
    await ate(() => [1, 2, 3, 4].every(i => itensDe('tri-' + i).some(o => R.arquivo(o.sub + '/' + o.nome))), 'todos saem quando o receptor volta', 12000);
    ok('E10 três recusas seguidas ou token recusado encerram a rodada; tudo sai quando o receptor volta');

    // E11 · a pasta do receptor foi para a lixeira do Drive: nada é dado como enviado, e tudo sai quando ela volta
    { const env = id => p.evaluate(id => (JSON.parse(localStorage.getItem('linha.bk.itens')) || {})['mm:' + id], id); R.raiz.setTrashed(true); await criar('cfg-1', 'EQ01', 'Técnico Terceiro'); await ate(() => itensDe('cfg-1').length >= 1, 'tentou enviar', 10000); await p.waitForTimeout(1500);
      assert.equal(await env('cfg-1'), undefined, 'continua pendente'); assert.match(await p.evaluate(() => VAC_LINHA_BK.erro()), /sem a pasta do Drive configurada.*restaure antes de criar outra/); const { sub, nome } = itensDe('cfg-1')[0]; assert.equal(await p.evaluate(() => AT.some(a => a.id === 'cfg-1')), true);
      R.raiz.setTrashed(false); assert.equal(R.arquivo(sub + '/' + nome), null); await p.evaluate(() => VAC_LINHA_BK.itens()); await ate(() => R.arquivo(sub + '/' + nome), 'sai quando a pasta volta', 12000); }
    ok('E11 pasta do receptor na lixeira: o item fica na fila com o motivo e sai quando ela volta');

    // E8 rotina (na Manutenção)
    await p.evaluate(h => { ROT.push({ id: 'r-teste', data: h, tec: 'Técnico Fictício', tecId: '9002', linhas: [{ id: 'l1', eq: 'EQ01', tipo: 'preventiva', min: 30 }], atualizadoEm: new Date().toISOString() }); rotSalvar(); }, HOJE);
    await ate(() => corpos.some(o => o.item && o.item.k === 'rt'), 'item da rotina');
    const rt = corpos.find(o => o.item && o.item.k === 'rt'); assert.equal(rt.nome, 'item-rt-r-teste.json'); assert.match(rt.sub, /^Técnicos\/9002 /);
    assert.equal(resumo().rt[0].id, 'r-teste');
    ok('E8 rotina vai como item-rt-<id>.json na pasta do técnico');

    // E7 turno aberto (na Operação)
    await p.evaluate(() => VAC_LINHA.trocar()); await p.click('[data-m="op"]'); await p.waitForFunction(() => window.VAC_LINHA && VAC_LINHA.modulo === 'op' && typeof salvarT === 'function');
    await p.evaluate(h => { TURNOS.push({ id: 't-teste', data: h, turno: 'T1', operador: 'Operador Fictício', operadorId: '9001', cat: '360060', lote: 'L1', op: 'O1', fechado: false, slots: [{ de: '06:00', ate: '07:00', real: 41, par: [] }], scrapModo: 'total', scrapTotal: null, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, obs: '' }); salvarT(); }, HOJE);
    await ate(() => corpos.some(o => o.item && o.item.k === 'mt'), 'item do turno');
    const mt = corpos.find(o => o.item && o.item.k === 'mt'); assert.equal(mt.nome, 'item-mt-t-teste.json'); assert.match(mt.sub, /^Operação\/9001 /);
    assert.equal(JSON.parse(mt.conteudo).item.completo, false); assert.equal(resumo().mt[0]._andamento, true);
    ok('E7 turno aberto da Operação vai como item-mt-<id>.json em Operação/<ID> <nome>, marcado em andamento');

    assert.ok(!corpos.some(o => /^ordem-/.test(String(o.nome || ''))), 'nenhum ordem-*.json');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('nenhum ordem-*.json; sem erro de JavaScript e sem pedido além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

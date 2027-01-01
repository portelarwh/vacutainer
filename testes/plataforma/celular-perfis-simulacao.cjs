// Módulos do Linha por perfil, entrega 1 (23/12/2026): simulação com 12 celulares, 12 pessoas em 3 turnos e 6 perfis. A plataforma publica
// quatro cadastros seguidos (troca de perfil, módulo ligado e desligado, pessoa e perfil inativados e de volta). Cada celular, em ordem sorteada,
// se identifica, escolhe Agora não, troca de pessoa, recebe cadastro novo, recebe um antigo depois do novo e reabre o app. Depois de cada passo,
// o que aparece é comparado com o esperado, calculado aqui a partir do cadastro (sem usar o código do app). No fim, um celular com turno não
// enviado perde o módulo Operação e o backup do Drive ainda leva o turno.
// Semente fixa (SEMENTE=<n> troca), relógio fixo, sem espera por tempo fixo, sem internet. Exclusivamente dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), ok = m => console.log('ok ' + m);
const SEMENTE = +(process.env.SEMENTE || 20261223), DIA = '2026-11-20', URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TRAB = ['op', 'man', 'ges', 'chk'], MODS = [...TRAB, 'cad'];   // o Cadastro (Entrega 5a) aparece sem o campo e não conta para abrir direto nem para o aviso
let z = SEMENTE >>> 0; const rnd = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const um = L => L[Math.floor(rnd() * L.length)], embaralha = L => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };

const cel = (op, man, ges, chk, enviar = false) => ({ par: false, op, man, ges, chk, enviar }), clone = x => JSON.parse(JSON.stringify(x));
const pf = (codigo, nome, celular) => ({ codigo, nome, ...(celular ? { celular } : {}), ativo: true });
const C0 = { rev: 60, perfis: [pf('OPER', 'Operador', cel(true, false, false, true)), pf('OPER2', 'Operador II', cel(false, false, false, true)), pf('LIDER', 'Líder'), pf('TEC', 'Técnico', cel(false, true, false, true)), pf('QUAL', 'Qualidade', cel(false, false, true, true)), pf('NADA', 'Visitante', cel(false, false, false, false))],
  usuarios: [['0801', 'Ana Fictícia', 'OPER'], ['0802', 'Bruno Fictício', 'OPER2'], ['0803', 'Carla Fictícia', 'OPER'], ['0804', 'José Homônimo Fictício', 'OPER2'], ['0805', 'Davi Fictício', 'TEC'], ['0806', 'Elisa Fictícia', 'LIDER'], ['0807', 'Fábio Fictício', 'QUAL'], ['0808', 'José Homônimo Fictício', 'LIDER'],
    ['0809', 'Gil Fictício', 'NADA'], ['0810', 'Hugo Fictício', 'TEC'], ['0811', 'Íris Fictícia', 'QUAL'], ['0812', 'Jonas Fictício', 'OPER2']].map(([codigo, nome, perfil], i) => ({ codigo, nome, perfil, turno: 'T' + (i % 3 + 1), ativo: true })) };
const P = (C, c) => C.perfis.find(x => x.codigo === c), U = (C, c) => C.usuarios.find(x => x.codigo === c);
const C1 = clone(C0); C1.rev = 61; U(C1, '0803').perfil = 'TEC'; P(C1, 'OPER2').celular.op = true; P(C1, 'LIDER').celular = cel(true, false, true, true, true);
const C2 = clone(C1); C2.rev = 62; U(C2, '0805').ativo = false; U(C2, '0802').ativo = false; P(C2, 'QUAL').ativo = false; U(C2, '0804').perfil = 'QUAL';
const C3 = clone(C2); C3.rev = 63; U(C3, '0805').ativo = true; P(C3, 'QUAL').ativo = true; P(C3, 'QUAL').celular = cel(false, false, true, false); P(C3, 'TEC').celular = cel(false, true, false, false); U(C3, '0801').ativo = false;
const CADS = [C0, C1, C2, C3];
// o esperado, direto do cadastro
const esperado = e => { const C = CADS[e.cad], u = C.usuarios.find(x => x.ativo && x.codigo === e.eu), p = u && C.perfis.find(x => x.ativo && x.codigo === u.perfil), c = p && (p.celular || { ...cel(true, true, true, true), enviar: ['LIDER', 'SUP', 'ADMIN'].includes(p.codigo) });
  return { pergunta: !u && !e.depois, u: u || null, p: p || null, mods: c ? MODS.filter(k => c[k] !== false) : MODS, trab: c ? TRAB.filter(k => c[k]) : TRAB, envia: !!(c && c.enviar) }; };

(async () => {
  let app = ''; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const pcx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await pcx.newPage(); page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date(DIA + 'T09:00:00Z')); await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
    const pac = [];
    for (const [i, C] of CADS.entries()) { await page.clock.setFixedTime(new Date(`${DIA}T${10 + i}:00:00Z`));
      const r = await f.evaluate(C => { const D = { ...JSON.parse(JSON.stringify(Cad.D)), ...C }; return { pac: MT_APP.pacoteCad(D), html: MT_APP.gerarLinha(D) }; }, C); pac.push(r.pac); if (!i) app = r.html; }
    assert.deepEqual(pac.map(x => [x.gente.length, x.perfis.length]), [[12, 6], [12, 6], [10, 5], [10, 6]], 'só ativos em cada cadastro'); await pcx.close();

    const nome = e => `${e.nome} (cadastro ${e.cad}, eu ${e.eu || 'ninguém'})`;
    const abre = async e => { const n = await e.ctx.newPage(); n.on('pageerror', x => erros.push(e.nome + ': ' + x.message)); n.on('dialog', d => d.accept()); if (e.m) await e.m.close(); e.m = n; await n.goto(base + '/Linha.html'); };
    const celular = async (n, { ls = {}, rede } = {}) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (rede && r.request().url() === URL_RX) { rede.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, v: 6, pdf: true, sub: true }) }); } externos.push(r.request().url()); return r.abort(); });
      await ctx.clock.install({ time: new Date(DIA + 'T14:20:00-03:00') });
      await ctx.addInitScript(s => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
      return { nome: n, ctx, m: null, cad: 0, eu: '', depois: false }; };
    // confere a tela com o esperado; `direto`: o app acabou de abrir, então o perfil de um módulo só entra nele
    const confere = async (e, direto) => { const x = esperado(e), m = e.m, q = nome(e);
      if (x.pergunta) { await m.locator('#pfBusca').waitFor(); assert.equal(await m.locator('#pfLista [data-pf]').count(), CADS[e.cad].usuarios.filter(u => u.ativo).length, q + ': lista só os ativos'); return; }
      if (direto && x.u && x.trab.length === 1) { await m.locator('#vacHome').waitFor(); assert.equal(await m.evaluate(() => VAC_LINHA.modulo), x.trab[0], q + ': abre direto o único módulo'); await m.locator('#vacHome').click(); vistos.direto++; }
      await m.locator('.mods2').waitFor({ state: 'attached' });
      assert.deepEqual(await m.locator('[data-m]').evaluateAll(L => L.map(b => b.dataset.m)), x.mods, q + ': módulos');
      assert.equal(await m.evaluate(() => VAC_PERF.envia()), x.envia, q + ': envia checklist');
      const sub = await m.locator('.cab .sub').innerText();
      if (x.u) assert.ok(sub.startsWith(`${x.u.nome} · ${x.p ? x.p.nome : 'Perfil não encontrado'}`), q + ': ' + sub); else assert.equal(sub, 'Escolha o módulo', q);
      if (x.u && !x.p) vistos.perfilInativo++; if (!x.trab.length) { assert.match(await m.locator('#pfAviso').innerText(), x.mods.includes('cad') ? /só tem a consulta do Cadastro no celular/ : /não tem módulo no celular/, q + ': aviso sem módulo de trabalho'); vistos.semModulo++; }   // só com o Cadastro: devolução 1 do juiz, P3-3
      await m.locator('#dados').waitFor(); };   // Dados e envio sempre acessível
    const escolhe = async (e, id) => { const u = U(CADS[e.cad], id), iguais = CADS[e.cad].usuarios.filter(x => x.ativo && x.nome === u.nome).length;
      await e.m.fill('#pfBusca', u.nome); assert.equal(await e.m.locator('#pfLista [data-pf]').count(), iguais, 'busca por nome: ' + u.nome); if (iguais > 1) vistos.homonimo++;
      await e.m.locator(`#pfLista [data-pf="${id}"]`).click(); assert.match(await e.m.locator('#bkm').innerText(), new RegExp('ID ' + id), 'a confirmação mostra o ID'); await e.m.locator('#bkm #pfSim').click(); e.eu = id; e.depois = false; };
    const ativos = e => CADS[e.cad].usuarios.filter(u => u.ativo).map(u => u.codigo);
    const vistos = { direto: 0, perfilInativo: 0, semModulo: 0, homonimo: 0, pessoaInativa: 0, agoraNao: 0, troca: 0, novo: 0, antigo: 0, reabre: 0 };

    // passos de um celular
    const responde = async (e, id) => { if (id) await escolhe(e, id); else { await e.m.click('#canc'); e.depois = true; vistos.agoraNao++; } await confere(e, !!id); };
    const passo = { reabre: async e => { await abre(e); vistos.reabre++; await confere(e, true); },
      novo: async e => { const antes = esperado(e), k = e.cad + 1; await e.m.evaluate(o => VAC_LINHA_QR.aplicar(o), pac[k]); e.cad = k; e.depois = false; vistos.novo++; if (antes.u && !esperado(e).u) vistos.pessoaInativa++; await abre(e); await confere(e, true); },
      antigo: async e => { const g = await e.m.evaluate(() => JSON.stringify(localStorage)), er = await e.m.evaluate(o => { try { VAC_LINHA_QR.aplicar(o); return ''; } catch (x) { return x.message; } }, pac[Math.floor(rnd() * e.cad)]); vistos.antigo++;
        assert.match(er, /é mais antigo que o deste celular.*Nada foi trocado/, nome(e)); assert.equal(await e.m.evaluate(() => JSON.stringify(localStorage)), g, nome(e) + ': cadastro antigo não muda nada'); await abre(e); await confere(e, true); },
      troca: async e => { await e.m.click('#dados'); await e.m.click('#pfTroca'); if (esperado(e).u) await e.m.locator('#bkm #pfSim').click(); await e.m.locator('#pfBusca').waitFor(); await escolhe(e, um(ativos(e).filter(x => x !== e.eu))); vistos.troca++; await confere(e, false); } };

    // 1) os 12 celulares recebem o mesmo cadastro; cada pessoa se identifica e vê só o seu
    const L = [], adiam = embaralha(C0.usuarios.map(u => u.codigo)).slice(0, 3); for (const u of C0.usuarios) { const e = await celular('celular ' + u.codigo); await abre(e); await confere(e, true); L.push(e);
      if (!adiam.includes(u.codigo)) { await responde(e, u.codigo); continue; }
      await responde(e, ''); await passo.reabre(e); await e.m.click('#dados'); await e.m.click('#pfTroca'); await e.m.locator('#pfBusca').waitFor(); await escolhe(e, u.codigo); await confere(e, false); }   // Agora não, reabre sem insistir e se identifica depois em Dados e envio
    ok('12 celulares com o mesmo cadastro: cada um vê só os módulos do seu perfil (homônimos separados pelo ID)');

    // um celular sem dono: Agora não vale até o próximo cadastro, que pergunta de novo
    { const e = await celular('celular sem dono'); await abre(e); await responde(e, ''); for (let k = 1; k < 4; k++) { await passo.novo(e); assert.ok(await e.m.locator('#pfBusca').count(), 'cadastro novo pergunta de novo'); await responde(e, ''); await passo.antigo(e); } await e.ctx.close(); }
    ok('Agora não: mostra tudo, não insiste, e só cadastro novo pergunta de novo');

    // 2) rodadas em ordem sorteada, até todos chegarem ao último cadastro
    let n = 0;
    for (let r = 0; r < 7; r++) for (const e of embaralha(L)) {
      if (esperado(e).pergunta) { await responde(e, rnd() < .35 ? '' : um(ativos(e))); n++; continue; }
      const op = ['reabre', 'troca']; if (e.cad < 3) op.push('novo', 'novo', 'novo'); if (e.cad) op.push('antigo'); await passo[um(op)](e); n++;
    }
    for (const e of L) { while (e.cad < 3) { if (esperado(e).pergunta) await responde(e, ''); await passo.novo(e); n++; } }
    // no fim, cada um volta a ser a própria pessoa, quando ela ainda está no cadastro; quem saiu fica em Agora não
    for (const [i, e] of L.entries()) { const id = C0.usuarios[i].codigo, vale = ativos(e).includes(id);
      if (esperado(e).pergunta) await responde(e, vale ? id : ''); else if (vale && e.eu !== id) { await e.m.click('#dados'); await e.m.click('#pfTroca'); if (esperado(e).u) await e.m.locator('#bkm #pfSim').click(); await escolhe(e, id); await confere(e, false); }
      await passo.reabre(e); await e.ctx.close(); }
    for (const [k, v] of Object.entries(vistos)) assert.ok(v > 0, `a simulação não passou por "${k}" com a semente ${SEMENTE}: ${JSON.stringify(vistos)}`);
    ok(`${n} passos sorteados (semente ${SEMENTE}), tela sempre igual ao esperado: ${Object.entries(vistos).map(x => x.join(' ')).join(', ')}`);

    // 3) turno não enviado: o cadastro novo tira a Operação do perfil e o backup ainda leva o turno
    const rede = [], turno = { id: 'tsim1', data: DIA, turno: 'T1', operador: 'Carla Fictícia', operadorId: '0803', cat: 'C1', lote: 'L1', op: '', fechado: true, fechadoEm: DIA + 'T16:00:00.000Z', slots: [{ de: '06:00', ate: '07:00', real: 40, par: [] }], scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, gel: { itens: {} }, obs: '' };
    const e = await celular('celular do turno', { rede, ls: { 'linha.eu': '0803', 'mt.turnos': [turno] } }); e.eu = '0803'; await abre(e); await confere(e, true); assert.ok(esperado(e).mods.includes('op'));
    await e.m.evaluate(o => VAC_LINHA_QR.aplicar(o), pac[1]); e.cad = 1; await e.m.evaluate(u => localStorage.setItem('linha.backup', JSON.stringify({ url: u, token: 'token-ficticio', ap: 'cel1' })), URL_RX);
    assert.ok(!esperado(e).mods.includes('op')); await abre(e); await confere(e, true);
    assert.match(await e.m.locator('#pfAviso').innerText(), /Há 1 turno não enviado de Operação/); assert.equal(await e.m.locator('#dados .dbad').innerText(), '1', 'continua nos pendentes');
    const foi = () => rede.some(x => /backup-linha-/.test(x) && x.includes('tsim1')), fim = Date.now() + 30000; while (!foi() && Date.now() < fim) await e.m.clock.runFor(1000);
    assert.ok(foi(), 'o backup do Drive leva o turno do módulo escondido'); assert.equal(JSON.parse(await e.m.evaluate(() => localStorage.getItem('mt.turnos')))[0].id, 'tsim1', 'e o turno segue no celular');
    for (const x of rede) assert.ok(!/"gente"|"perfis"/.test(x), 'a lista de pessoas não vai ao Drive'); await e.ctx.close();
    ok('turno não enviado de módulo escondido: avisa, continua nos pendentes e vai no backup');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });

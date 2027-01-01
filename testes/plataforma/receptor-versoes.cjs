// O app do celular com o receptor de cada versão no Drive (24/12/2026): v6, v7 e v8 são os .gs reais guardados em testes/amostras, v9 é o deste repositório.
// O responsável atualiza o receptor quando puder; até lá o app novo tem de enviar o backup igual, dizer o que falta e não mandar pedido que o receptor não conhece. Dados fictícios.
const assert = require('assert/strict'), { montar, at, rot, PESSOAS, JOR, GRAVA } = require('./avisos-base.cjs'), { receptor, codigo, chavesAviso } = require('../receptor-sim.cjs');
const ok = m => console.log('ok ' + m), HORA = '2026-12-14T15:35', AGORA = Date.parse(HORA + ':00-03:00'), PAR = chavesAviso(), NOVOS = ['avisoInscrever', 'avisoSair', 'avisoContato', 'avisoConfig', 'avisoNovos', 'cadEnviar'];
const cria = v => receptor({ TOKEN: GRAVA, TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x', ...PAR }, { agora: AGORA, fonte: codigo(v === 'v9' ? '' : v) });
const GENTE = { geradoEm: '2026-12-14T00:00:00Z', perfis: [{ c: 'P1', n: 'Líder', celular: { op: true, man: true, ges: true, chk: true, enviar: true } }], gente: PESSOAS.map(x => ({ ...x, p: 'P1' })) };
const AVISOS = { v: 1, geradoEm: GENTE.geradoEm, cadRev: 7, fuso: 'America/Sao_Paulo', jornadas: JOR, ev: { man: { on: true, antesMin: 30, antes: true, depois: true, para: [] } } };
const LS = { 'linha.eu': '9002', 'linha.gente': GENTE, 'linha.avisos': AVISOS, 'linha.gestao.adm': '1', 'linha.gestao.admId': '9002', 'linha.meta': { linha: 'Linha 3', geradoEm: GENTE.geradoEm, cadRev: 7, adms: ['9002'] }, 'mm.atend': [at('a1', {}), at('a2', { sint: 'Outra falha' })], 'mm.rotinas': [rot('r1', { fechada: true })] };
const navegador = [() => { sessionStorage.setItem('linha.aberto', '1'); class N {} Object.defineProperty(N, 'permission', { get: () => 'default' }); N.requestPermission = async () => 'granted'; Object.defineProperty(window, 'Notification', { configurable: true, value: N });
  const reg = { pushManager: { getSubscription: async () => null, subscribe: async () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio', unsubscribe: async () => true }) }, getNotifications: async () => [], update: async () => {} };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, addEventListener() {}, startMessages() {}, controller: null } }); }, {}];
// o que está no Drive: caminho e conteúdo, sem a hora de cada gravação
const arvore = (p, c = '') => [...p.arquivos.filter(a => !a.lixo).map(a => c + a.nome), ...p.pastas.filter(x => !x.lixo).flatMap(x => arvore(x, c + x.nome + '/'))].sort();
(async () => {
  const T = await montar(), limpo = s => s.replace(/\s+/g, ' ').trim(); let falhou = null;
  const ate = async (p, f, q) => { for (let i = 0; i < 120; i++) { if (await f()) return; await p.clock.runFor(1000); await p.waitForTimeout(20); } assert.fail('não aconteceu: ' + q); };
  const itens = R => arvore(R.raiz).filter(n => !/^(Gestao|Checklist)\//.test(n)), push = async p => { if (!await p.locator('#avPush').count()) await p.click('#dados'); await p.locator('#avPush .avq').waitFor(); return limpo(await p.locator('#avPush').innerText()); };
  try {
    const drive = {};
    for (const v of ['v6', 'v7', 'v8', 'v9']) { const R = cria(v), corpos = []; assert.equal(R.get().v, +v[1]); const p = await T.abrir({ hora: HORA, R, corpos, init: navegador, ls: LS });
      await ate(p, () => itens(R).length >= 3, v + ': backup no Drive, veio ' + itens(R)); await p.clock.runFor(120000); await p.waitForTimeout(200); drive[v] = itens(R);
      const texto = { v6: /precisa ser atualizado para a versão 8/, v7: /precisa ser atualizado para a versão 8/, v8: /desativados/, v9: /desativados/ }[v]; await ate(p, async () => texto.test(await push(p)), v + ': avisos, veio: ' + await push(p)); assert.equal(await p.locator('#avLiga').count(), +v[1] >= 8 ? 1 : 0, v + ': botão de ativar');
      await p.evaluate(() => VAC_LINHA_TURNO.sincronizar()); /* a rodada seguinte, já sabendo a versão do receptor */
      const acoes = corpos.map(c => c.acao || 'gravar'), estranhos = acoes.filter(a => NOVOS.includes(a)); if (+v[1] >= 8) { await ate(p, () => corpos.some(c => c.acao === 'avisoConfig' && c.resp.ok), v + ': configuração publicada'); } else assert.deepEqual(estranhos, [], v + ': nenhum pedido da v8');
      if (v === 'v6') assert.deepEqual(acoes.filter(a => /^chk/.test(a)), [], 'v6: nenhum pedido de checklist'); assert.deepEqual(corpos.filter(c => c.resp.ok !== true && !['ausente'].includes(c.resp.erro)).map(c => [c.acao, c.resp.erro]), [], v + ': nada recusado');
      await p.reload(); await p.locator('.mods2').waitFor(); await p.click('[data-m="chk"]'); await p.locator('#c').waitFor(); const porque = p.locator('#tnPorque', { hasText: 'versão 7' }); if (v === 'v6') await ate(p, () => porque.count(), 'v6: o checklist diz que precisa da versão 7'); else { await p.clock.runFor(3000); await p.waitForTimeout(150); assert.equal(await porque.count(), 0, v + ': checklist disponível'); }
      await p.context().close(); ok(`receptor ${v}: backup chega (${drive[v].length} arquivos), avisos e checklist dizem o que falta, nenhum pedido desconhecido`); }
    assert.deepEqual(drive.v7, drive.v6, 'mesmos arquivos com v6 e v7'); assert.deepEqual(drive.v8, drive.v7, 'mesmos arquivos com v7 e v8'); assert.deepEqual(drive.v9, drive.v8, 'mesmos arquivos com v8 e v9'); ok('o backup grava os mesmos arquivos com v6, v7, v8 e v9');

    // o mesmo celular, com o receptor trocado no caminho e de volta (o responsável atualiza, e desfaz se algo falhar)
    { const V = { v6: cria('v6'), v7: cria('v7'), v8: cria('v8'), v9: cria('v9') }; let v = 'v6'; const vivo = { get: () => V[v].get(), post: o => V[v].post(o) }, corpos = [], p = await T.abrir({ hora: HORA, R: vivo, corpos, init: navegador, ls: LS }); await ate(p, () => itens(V.v6).length >= 3, 'backup na v6'); await p.close(); const ctx = p.context();
      for (const novo of ['v7', 'v8', 'v9', 'v8', 'v7']) { v = novo; corpos.length = 0; const q = await ctx.newPage(); await q.goto(T.base); await q.locator('.mods2').waitFor(); await q.evaluate(() => { localStorage.removeItem('linha.bk.cap'); }); await q.reload(); await q.locator('.mods2').waitFor();
        await ate(q, async () => (+novo[1] >= 8 ? /desativados/ : /precisa ser atualizado para a versão 8/).test(await push(q)), novo + ' depois da troca, veio: ' + await push(q)); const n = 'novo-' + novo + corpos.length; await q.evaluate(([x, id]) => { const L = JSON.parse(localStorage.getItem('mm.atend')); L.push({ ...x, id }); localStorage.setItem('mm.atend', JSON.stringify(L)); }, [at('x', {}), n]); await q.reload(); await q.locator('.mods2').waitFor();
        await ate(q, () => itens(V[novo]).some(a => a.includes(n)) || corpos.some(c => JSON.stringify(c).includes(n) && c.resp.ok), novo + ': o atendimento novo sobe'); if (+novo[1] < 8) assert.deepEqual(corpos.map(c => c.acao).filter(a => NOVOS.includes(a)), [], novo + ' depois da troca: nenhum pedido da v8'); await q.close(); }
      await ctx.close(); ok('receptor trocado com o app em uso (v6, v7, v8, v9 e volta à v8 e à v7): o envio continua e os avisos acompanham a versão'); }
    assert.deepEqual(T.erros, []); assert.deepEqual(T.externos, []); console.log('receptor-versoes ok');
  } catch (e) { falhou = e; } finally { await T.fim(); } if (falhou) { console.error('FALHOU ' + falhou.stack); process.exit(1); }
})();

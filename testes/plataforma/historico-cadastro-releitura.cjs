// HIST-CAD (22/12/2026). Pasta fictícia em OPFS; relógio fixo (pasta-ficticia.cjs). Dois defeitos achados no auditoria-historico-ordens-cadastro:
// A. A casca relê a pasta depois de cada gravação. Se a leitura do cadastro falhava (NotReadableError: o arquivo mudou durante a leitura), a casca
//    ficava sem cadastro: a sessão sumia para todos os módulos, a gravação seguinte era recusada ("Sessão ou perfil não permite gravar") e, fora do
//    navegador de teste, a tela de entrada voltava. Agora, na mesma pasta e sessão, mantém o último cadastro lido por até 2 min (erro não é
//    ausência, contrato 3). Ausente, 0 byte, JSON inválido, formato ou versão incompatível e troca de pasta continuam como antes.
// B. O histórico da auditoria que não gravava se perdia. Agora é guardado no navegador antes de tentar e só sai depois de gravado.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
const ESPERA = { timeout: 60000 };
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Store.mode === 'pasta' && Cad.base && Cad.fonte === 'pasta', null, ESPERA);
    /* cadastro com a lista ativa cheia (20.000): a próxima alteração tira a entrada mais velha, c0 (agosto); 9099 edita o cadastro */
    await f.evaluate(async () => {
      const h = await Store.dir.getFileHandle(CAD_FILE), doc = JSON.parse(await (await h.getFile()).text());
      doc.auditoria = Array.from({ length: CAD_AUD_MAX }, (_, i) => ({ em: (i < 2 ? '2026-08-0' + (i + 1) : '2026-11-10') + 'T10:00:00', por: 'Pessoa Fictícia', acao: 'edição', tipo: 'linhas', codigo: 'c' + i, campo: null, antes: null, depois: null, motivo: null }));
      const eu = (doc.usuarios || []).find(u => String(u.codigo) === '9099'); if (eu) eu.perfil = 'ADMIN';
      const w = await h.createWritable(); await w.write(JSON.stringify(doc)); await w.close(); Cad.mod = 0; await Cad.ler();
      if (!Lock.ok()) Lock.on(Cad.D.seguranca && Cad.D.seguranca.senhaHash);
    });
    /* fora do navegador de teste a casca mostra a tela de entrada quando não há sessão; aqui ela passa a valer também */
    await p.evaluate(() => {
      Object.defineProperty(Navigator.prototype, 'webdriver', { configurable: true, get: () => false });
      const pn = performance.now.bind(performance); window.__pnMais = 0; performance.now = () => window.__pnFixo != null ? window.__pnFixo : pn() + window.__pnMais;   /* relógio monotônico adiantável pelo teste */
      const gd = FileSystemDirectoryHandle.prototype.getDirectoryHandle; window.__negarBases = false;
      FileSystemDirectoryHandle.prototype.getDirectoryHandle = function (n, ...a) { if (window.__negarBases && n === '00. Bases') return Promise.reject(new DOMException('Sem permissão na pasta.', 'NotAllowedError')); return gd.call(this, n, ...a); };
      window.__recusas = 0; window.__recusar = false; const g = window.__getFile = FileSystemFileHandle.prototype.getFile;
      FileSystemFileHandle.prototype.getFile = async function () { if (window.__recusar && this.name === 'vacutainer-cadastros.json') { window.__recusas++; throw new DOMException('O arquivo mudou durante a leitura.', 'NotReadableError'); } return g.call(this); };
      window.__cadArq = async () => (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('vacutainer-cadastros.json');   /* gravação "de outra estação": fora do quadro, sem a trava da sessão */
      window.__gravarCad = async t => { const w = await (await window.__cadArq()).createWritable(); await w.write(t); await w.close(); };
      window.__estado = () => ({ recusas: window.__recusas, escrever: vacAppHost.canWrite('portal'), rev: vacAppHost.cadastro ? vacAppHost.cadastro.rev : null, logado: !!vacAppHost.usuario, porta: !!document.querySelector('.porta'), aviso: (document.querySelector('.inline-alert.error') || {}).textContent || '' });
    });
    const estado = () => p.evaluate(() => window.__estado());
    const releitura = async (recusar, ate) => { await p.evaluate(r => { window.__recusas = 0; window.__recusar = r; vacAppHost.changed(); }, recusar); await p.waitForFunction(ate, null, ESPERA); return estado(); };
    const antes = await estado();
    assert.deepEqual([antes.escrever, antes.logado, antes.porta], [true, true, false], 'antes: logado e pode gravar: ' + JSON.stringify(antes));

    /* A1. falha passageira: mantém o cadastro, a sessão e a permissão; avisa na tela; a tela de entrada não volta */
    const a1 = await releitura(true, () => window.__recusas >= 4 && /Valendo o cadastro lido|Cadastro geral/.test((document.querySelector('.inline-alert.error') || {}).textContent || ''));
    assert.equal(a1.rev, antes.rev, 'mantém o cadastro: ' + JSON.stringify(a1));
    assert.deepEqual([a1.escrever, a1.logado, a1.porta], [true, true, false], 'mantém sessão e permissão, sem tela de entrada: ' + JSON.stringify(a1));
    assert.match(a1.aviso, /Cadastro geral: .*Valendo o cadastro lido às \d\d:\d\d até a próxima leitura \(no máximo 2 min\)/, 'aviso na tela: ' + JSON.stringify(a1));
    assert.ok(!/\.\.|retirados da visão/.test(a1.aviso), 'aviso sem ponto duplo e sem dizer que os valores saíram: ' + JSON.stringify(a1.aviso));
    console.log('ok A1 falha passageira (' + a1.recusas + ' recusas): cadastro rev ' + a1.rev + ', sessão e permissão mantidos; aviso na tela; sem tela de entrada');

    /* A2. com o aviso na tela, a Administração grava e o histórico recebe a entrada que saiu (c0) */
    const r = await f.evaluate(async () => {
      const L0 = Cad.D.linhas[0];
      await Cad.ops([{ acao: 'edição', tipo: 'linhas', codigo: L0.codigo, mudancas: { nome: { antes: L0.nome, depois: L0.nome + ' (teste)' } }, motivo: 'teste da releitura' }]);
      for (let i = 0; i < 60 && Cad.status !== 'salvo'; i++) await new Promise(r => setTimeout(r, 250));
      let L = null;
      for (let i = 0; i < 60 && !Array.isArray(L); i++) { if (i) await new Promise(r => setTimeout(r, 250)); try { const d = await Store.sub(CAD_BKP, false); L = (await (await (await d.getFileHandle('historico-auditoria_2026-08.jsonl')).getFile()).text()).trim().split('\n').map(x => JSON.parse(x).codigo); } catch (e) { L = 'ERRO ' + e.message; } }
      return { status: Cad.status, hist: L };
    });
    assert.equal(r.status, 'salvo', JSON.stringify(r));
    assert.deepEqual(r.hist, ['c0'], 'a entrada que saiu da lista ativa chega ao histórico: ' + JSON.stringify(r));
    console.log('ok A2 com o aviso na tela, a Administração grava e o histórico recebe c0');

    /* A3. depois de 2 min só com falha, vale o comportamento de antes: sem cadastro. O relógio do computador atrasado 1 h não estica o prazo (juiz) */
    await p.clock.setFixedTime(new Date('2026-11-15T11:00:00Z'));
    await p.evaluate(() => { window.__pnMais += 130000; });
    const a3b = await releitura(true, () => !vacAppHost.cadastro && /retirados da visão/.test((document.querySelector('.inline-alert.error') || {}).textContent || ''));
    assert.deepEqual([a3b.escrever, a3b.rev], [false, null], 'passados 2 min sem leitura boa (relógio do computador atrasado 1 h), a casca fica sem cadastro como antes: ' + JSON.stringify(a3b));
    await p.clock.setFixedTime(new Date('2026-11-15T12:03:30Z'));
    console.log('ok A3 mais de 2 min sem leitura boa: sem cadastro, como antes, mesmo com o relógio do computador atrasado 1 h');

    /* A4. a leitura boa seguinte vale na hora */
    const a4 = await releitura(false, () => !!vacAppHost.cadastro && !document.querySelector('.inline-alert.error'));
    assert.deepEqual([a4.escrever, a4.logado, a4.rev], [true, true, 8], 'leitura boa: volta na hora e o aviso sai: ' + JSON.stringify(a4));
    console.log('ok A4 a leitura boa seguinte devolve o cadastro e tira o aviso');

    /* A11 (HIST-2). computador suspenso: o relógio monotônico para e o do computador anda 1 h; vale o que vencer primeiro: sem cadastro */
    await p.evaluate(() => { window.__pnFixo = performance.now(); });
    await p.clock.setFixedTime(new Date('2026-11-15T13:05:00Z'));
    const a11 = await releitura(true, () => window.__recusas >= 4 && !vacAppHost.cadastro);
    assert.deepEqual([a11.escrever, a11.rev], [false, null], 'relógio do computador 1 h adiante com o monotônico parado: sem cadastro: ' + JSON.stringify(a11));
    await p.evaluate(() => { window.__pnFixo = null; });
    await p.clock.setFixedTime(new Date('2026-11-15T12:03:30Z'));   /* volta a hora (a sessão vence pela hora do computador) */
    await releitura(false, () => !!vacAppHost.cadastro && !document.querySelector('.inline-alert.error'));
    console.log('ok A11 computador suspenso (monotônico parado, relógio +1 h): sem cadastro');

    /* A5. pessoa desativada noutra estação durante a falha: mantém só enquanto não lê; a leitura boa tira o acesso na hora */
    await releitura(true, () => window.__recusas >= 4 && /Valendo o cadastro lido/.test((document.querySelector('.inline-alert.error') || {}).textContent || ''));
    await p.evaluate(async () => { const doc = JSON.parse(await (await window.__getFile.call(await window.__cadArq())).text()); doc.rev = (+doc.rev || 0) + 1; doc.usuarios.find(u => String(u.codigo) === '9099').ativo = false; await window.__gravarCad(JSON.stringify(doc)); });
    const sessao = await p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; return ['vac.user', 'vac.userId', 'vac.sessao'].map(k => [x + k, localStorage.getItem(x + k)]); });
    const a5a = await estado();
    assert.equal(a5a.escrever, true, 'durante a falha vale o último cadastro lido: ' + JSON.stringify(a5a));
    const a5 = await releitura(false, () => !vacAppHost.usuario);
    assert.deepEqual([a5.escrever, a5.logado], [false, false], 'a leitura boa com a pessoa desativada tira o acesso na hora: ' + JSON.stringify(a5));
    console.log('ok A5 pessoa desativada noutra estação: o acesso sai na 1ª leitura boa (durante a falha valia o cadastro anterior)');

    /* A6. JSON inválido não é falha passageira: fica sem cadastro como antes */
    const texto = await p.evaluate(async () => { const doc = JSON.parse(await (await window.__getFile.call(await window.__cadArq())).text()); doc.usuarios.find(u => String(u.codigo) === '9099').ativo = true; const t = JSON.stringify(doc); await window.__gravarCad(t); return t; });
    /* SESSAO-CONFERIDA: reativada, a pessoa não volta sozinha; entra de novo */
    await p.waitForFunction(k => localStorage.getItem(k) === null, sessao[2][0], ESPERA); await releitura(false, () => (vacAppHost.cadastro?.usuarios || []).some(u => String(u.codigo) === '9099' && u.ativo)); assert.equal((await estado()).logado, false, 'reativada: a sessão encerrada não volta');
    await p.evaluate(L => { for (const [k, v] of L) if (v !== null) localStorage.setItem(k, v); }, sessao); await releitura(false, () => !!vacAppHost.usuario);
    await p.evaluate(() => window.__gravarCad('{"schema":"vac-cadastros",'));
    const a6 = await releitura(false, () => !vacAppHost.cadastro);
    assert.deepEqual([a6.escrever, a6.rev], [false, null], 'JSON inválido: sem cadastro, como antes: ' + JSON.stringify(a6));
    await p.evaluate(t => window.__gravarCad(t), texto);
    await releitura(false, () => !!vacAppHost.usuario);
    console.log('ok A6 JSON inválido continua sem cadastro (só a falha passageira mantém)');

    /* A7 (juiz). gravação neste navegador (revisão nova publicada) e releitura com falha: não volta para a revisão anterior */
    const revArq = async () => p.evaluate(async () => JSON.parse(await (await window.__getFile.call(await window.__cadArq())).text()).rev);
    const r7a = await revArq();
    await p.evaluate(() => { window.__recusas = 0; window.__recusar = true; });
    const s7 = await f.evaluate(async () => { const L0 = Cad.D.linhas[0]; await Cad.ops([{ acao: 'edição', tipo: 'linhas', codigo: L0.codigo, mudancas: { nome: { antes: L0.nome, depois: L0.nome + ' 2' } }, motivo: 'teste A7' }]); for (let i = 0; i < 60 && Cad.status !== 'salvo'; i++) await new Promise(r => setTimeout(r, 250)); return Cad.status; });
    await p.waitForFunction(() => window.__recusas >= 4 && /Valendo o cadastro lido/.test((document.querySelector('.inline-alert.error') || {}).textContent || ''), null, ESPERA);
    const r7 = await revArq(), a7 = await estado();
    assert.equal(s7, 'salvo'); assert.ok(r7 > r7a, 'gravou revisão nova: ' + r7a + ' → ' + r7);
    assert.equal(a7.rev, r7, 'mantém a revisão gravada neste navegador, não a anterior: ' + JSON.stringify(a7) + ' arquivo ' + r7);
    await releitura(false, () => !!vacAppHost.cadastro && !document.querySelector('.inline-alert.error'));
    console.log('ok A7 gravação neste navegador e falha na releitura: mantém a revisão nova (' + r7 + ')');

    /* A8 (juiz). erro que não é passageiro e depois falha passageira: continua sem cadastro */
    await p.evaluate(() => window.__gravarCad('{"schema":"vac-cadastros",'));
    await releitura(false, () => !vacAppHost.cadastro);
    await p.evaluate(t => window.__gravarCad(t), await p.evaluate(async () => { const doc = JSON.parse(localStorage.getItem('vac.app.' + vacAppHost.scope + '.vac.cadastros') || 'null'); return JSON.stringify(doc); }));
    const a8 = await releitura(true, () => window.__recusas >= 4);
    await p.waitForTimeout(2500);   /* uma volta da nova tentativa: a decisão já foi tomada */
    assert.equal((await estado()).rev, null, 'depois de JSON inválido, a falha passageira não traz o cadastro antigo de volta: ' + JSON.stringify(a8));
    await releitura(false, () => !!vacAppHost.usuario);
    console.log('ok A8 erro não passageiro seguido de falha passageira: sem cadastro');

    /* A10 (juiz). pasta recusada (NotAllowedError em 00. Bases) e depois falha passageira no cadastro: continua sem cadastro */
    await releitura(false, () => !!vacAppHost.usuario && !document.querySelector('.inline-alert.error'));
    await p.evaluate(() => { window.__negarBases = true; });
    await releitura(false, () => !vacAppHost.cadastro);
    await p.evaluate(() => { window.__negarBases = false; });
    await releitura(true, () => window.__recusas >= 4);
    await p.waitForTimeout(2500);   /* uma volta da nova tentativa: a decisão já foi tomada */
    const a10 = await estado();
    assert.deepEqual([a10.escrever, a10.rev], [false, null], 'depois da pasta recusada, a falha passageira não devolve o cadastro: ' + JSON.stringify(a10));
    await releitura(false, () => !!vacAppHost.usuario);
    console.log('ok A10 pasta recusada seguida de falha passageira: sem cadastro');

    /* A9. outro login (entrada nova) durante a falha: não aproveita o cadastro mantido */
    await releitura(false, () => !!vacAppHost.usuario && !document.querySelector('.inline-alert.error'));
    const kS = await p.evaluate(() => 'vac.app.' + vacAppHost.scope + '.vac.sessao'), sess = await p.evaluate(k => localStorage.getItem(k), kS);
    await p.evaluate(([k, v]) => { const o = JSON.parse(v); o.em = '2026-11-15T12:59:00'; localStorage.setItem(k, JSON.stringify(o)); }, [kS, sess]);
    const a9 = await releitura(true, () => window.__recusas >= 4 && !vacAppHost.cadastro);
    assert.equal(a9.rev, null, 'outro login: sem cadastro mantido: ' + JSON.stringify(a9));
    await p.evaluate(([k, v]) => localStorage.setItem(k, v), [kS, sess]);
    await releitura(false, () => !!vacAppHost.usuario);
    console.log('ok A9 outra entrada (login) durante a falha: sem cadastro mantido');

    /* B. histórico: guardado no navegador antes de gravar, sai só depois de gravado; sem repetir; ao abrir a página; por pasta e página */
    const b = await f.evaluate(async () => {
      const pasta = 'cadastro', mes = 'historico-auditoria_2026-07.jsonl', mes5 = 'historico-auditoria_2026-05.jsonl';   /* a fonte registrada pela Administração */
      const ler = async (n = mes) => { try { const d = await Store.sub(CAD_BKP, false); return (await (await (await d.getFileHandle(n)).getFile()).text()).trim().split('\n').map(x => JSON.parse(x)); } catch (e) { return 'ERRO ' + e.name; } };
      /* HIST-2: o lote já gravado espera a conferência seguinte (v) e não conta como guardado à espera */
      const pend = () => { const L = []; for (const k of localStorage.chaves()) if (k.startsWith('vac.historicoAuditoria.lote.')) { const v = JSON.parse(localStorage.getItem(k)); if (!v.v) L.push(...(Array.isArray(v) ? v : v.l).map(x => x.codigo)); } return L.sort(); };
      const e = codigo => ({ em: '2026-07-10T10:0' + codigo.slice(-1) + ':00', por: 'Pessoa Original ' + codigo, acao: 'edição', tipo: 'linhas', codigo });
      const cw = FileSystemFileHandle.prototype.createWritable; let modo = 'recusa', presas = [];
      /* solta TODAS as gravações presas e volta ao normal antes: a retomada automática pode prender uma gravação antes da do teste, e a segunda ficava presa para sempre (CI parado 36 min, 22/12/2026) */
      const solta = () => { modo = 'normal'; for (const s of presas.splice(0)) s(); }, prendeu = async () => { for (let i = 0; i < 1000 && !presas.length; i++) await new Promise(r => setTimeout(r, 20)); if (!presas.length) throw new Error('a gravação não chegou a começar'); };
      FileSystemFileHandle.prototype.createWritable = function (...a) {
        if (this.name !== mes && this.name !== mes5) return cw.apply(this, a);
        if (modo === 'recusa') return Promise.reject(new DOMException('Sessão ou perfil não permite gravar.', 'NotAllowedError'));
        if (modo === 'presa') return new Promise(r => presas.push(() => r(cw.apply(this, a))));
        return cw.apply(this, a);
      };
      const out = {};
      out.ok1 = await vacHistoricoAuditoria.arquivar(pasta, [e('h1')]); out.arq1 = await ler(); out.pend1 = pend();
      modo = 'presa'; const p2 = vacHistoricoAuditoria.arquivar(pasta, [e('h2')]); await prendeu(); out.pendDurante = pend();
      solta(); out.ok2 = await p2; out.arq2 = await ler(); out.pend2 = pend();
      localStorage.setItem('vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.zzrepetida', JSON.stringify({ c: true, l: [e('h1')] }));   /* lote que ficou de uma página fechada depois de gravar */
      modo = 'normal'; out.ok3 = await vacHistoricoAuditoria.arquivar(pasta, [e('h3')]); out.arq3 = await ler(); out.pend3 = pend();
      /* B2b: a retomada automática começa antes, sem o lote novo, e fica presa; a gravação do lote novo vem em seguida e também termina */
      const k = n => ({ ...e('k' + n), em: '2026-05-10T10:0' + n + ':00' }); modo = 'recusa'; await vacHistoricoAuditoria.arquivar(pasta, [k(1)]);
      modo = 'presa'; const pr = vacHistoricoAuditoria.retomar(); await prendeu(); const pk = vacHistoricoAuditoria.arquivar(pasta, [k(2)]); out.pendK = pend(); solta(); await pr; out.okK = await pk; out.arqK = await ler(mes5); out.pendK2 = pend();
      modo = 'recusa'; out.ok4 = await vacHistoricoAuditoria.arquivar(pasta, [e('h4')]); out.pend4 = pend();
      FileSystemFileHandle.prototype.createWritable = cw;
      out.chaves = Object.keys(parent.localStorage).filter(k => k.includes('historicoAuditoria.lote.')).map(k => k.replace(/^vac\.app\.[^.]+\./, 'vac.app.<pasta>.').slice(0, 60));
      out.escopo = parent.vacAppHost.scope;
      out.cru = Object.keys(parent.localStorage).some(k => k.startsWith('vac.app.' + parent.vacAppHost.scope + '.vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.'));
      /* lote guardado pela 3.2.152 (chave pelo texto da função): a próxima página que abrir adota e grava */
      localStorage.setItem('vac.historicoAuditoria.pend.' + encodeURIComponent('portal|' + String(() => Store.sub(CAD_BKP, true))) + '.x', JSON.stringify([e('h9')]));
      return out;
    });
    const cod = x => Array.isArray(x) ? x.map(y => y.codigo) : x;
    assert.equal(b.ok1, false); assert.match(String(b.arq1), /^ERRO/, JSON.stringify(b)); assert.deepEqual(b.pend1, ['h1'], 'B1 recusada: fica guardada: ' + JSON.stringify(b));
    assert.deepEqual(b.pendDurante, ['h1', 'h2'], 'B2 o lote novo é guardado ANTES de gravar (página fechada no meio não perde): ' + JSON.stringify(b));
    assert.equal(b.ok2, true); assert.deepEqual(cod(b.arq2), ['h1', 'h2'], JSON.stringify(b)); assert.deepEqual(b.pend2, [], 'B2 gravado, sai do navegador: ' + JSON.stringify(b));
    assert.deepEqual(b.arq2.map(x => [x.por, x.em]), [['Pessoa Original h1', '2026-07-10T10:01:00'], ['Pessoa Original h2', '2026-07-10T10:02:00']], 'autor e hora originais');
    assert.equal(b.ok3, true); assert.deepEqual(cod(b.arq3), ['h1', 'h2', 'h3'], 'B3 lote repetido não duplica a linha: ' + JSON.stringify(b)); assert.deepEqual(b.pend3, []);
    assert.deepEqual([b.pendK, b.okK, cod(b.arqK), b.pendK2], [['k1', 'k2'], true, ['k1', 'k2'], []], 'B2b retomada presa antes do lote novo: os dois gravam, uma vez: ' + JSON.stringify(b));
    assert.deepEqual(b.pend4, ['h4'], JSON.stringify(b));
    assert.equal(b.cru, true, 'B4 guardado no escopo da pasta e da página (vac.app.<pasta>.…lote.portal|cadastro…): ' + JSON.stringify(b.chaves));
    console.log('ok B2b retomada automática presa antes do lote novo: as duas gravações terminam');
    console.log('ok B1–B4 recusada fica guardada; guardada antes de gravar; sai só depois; sem repetir linha; autor e hora originais; escopo da pasta e da página');

    /* B5. outra aba abre a Administração na mesma pasta: o que ficou guardado (h4) é gravado ao abrir, sem esperar outra alteração */
    const q = await p.context().newPage(); q.on('pageerror', e => erros.push('2ª aba: ' + e.message));
    await q.clock.setFixedTime(new Date('2026-11-15T12:04:00Z'));
    await q.goto(p.url().replace(/#.*$/, '') + '#/portal');
    const g = await require('./quadro-pronto.cjs')(q, 'Módulo Administração');
    await g.waitForFunction(() => typeof Cad !== 'undefined' && Store.mode === 'pasta' && Cad.base, null, ESPERA);
    const b5 = await g.evaluate(async () => { let L = null; for (let i = 0; i < 60; i++) { try { const d = await Store.sub(CAD_BKP, false), t = await (await (await d.getFileHandle('historico-auditoria_2026-07.jsonl')).getFile()).text(); L = t.trim().split('\n').map(x => JSON.parse(x).codigo); if (L.includes('h4') && L.includes('h9')) break; } catch (e) { L = 'ERRO ' + e.message; } await new Promise(r => setTimeout(r, 500)); } return L; });
    assert.deepEqual(b5, ['h1', 'h2', 'h3', 'h4', 'h9'], 'B5 ao abrir a página, h4 é gravado uma vez, e o lote da 3.2.152 (h9) também: ' + JSON.stringify(b5));
    const sobra = await g.evaluate(async () => { globalThis.__vacHistEspera = 0; await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar(); return localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.')); });   /* HIST-2: o gravado sai na conferência seguinte */
    assert.deepEqual(sobra, [], 'nada fica guardado');
    /* B6 (juiz). duas linhas idênticas no mesmo lote ficam as duas; a mesma linha enviada de novo não repete */
    const b6 = await g.evaluate(async () => {
      const pasta = 'cadastro', x = { em: '2026-06-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'igual' };
      const ok1 = await vacHistoricoAuditoria.arquivar(pasta, [x, x]), ok2 = await vacHistoricoAuditoria.arquivar(pasta, [x]);
      const d = await Store.sub(CAD_BKP, false), t = await (await (await d.getFileHandle('historico-auditoria_2026-06.jsonl')).getFile()).text();
      return { ok1, ok2, n: t.trim().split('\n').length };
    });
    assert.deepEqual(b6, { ok1: true, ok2: true, n: 2 }, 'B6 lote com duas linhas idênticas grava as duas; reenvio não repete: ' + JSON.stringify(b6));
    console.log('ok B6 duas linhas idênticas no mesmo lote ficam as duas');
    console.log('ok B5 outra aba, ao abrir a Administração, grava o que ficou guardado (h4) e o lote da 3.2.152 (h9), uma vez só');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  });
})().catch(e => { console.error(e); process.exit(1); });

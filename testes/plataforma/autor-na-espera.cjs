// AUTOR-ESPERA (01/01/2027) · ação que espera a pasta antes de gravar é de quem clicou. Se a pessoa da sessão mudou durante a espera, nada é gravado nem fica na fila, e a tela avisa.
//  Equipamentos › Concluir OS: controle; desativada no cadastro; sai e descarta; outra pessoa entra por outra aba. Antes, a OS saía sem autor ou assinada por quem entrou.
//  Iniciativas › Anexar arquivo e Paradas › Limpar base: controle; sai; outra pessoa por outra aba.
// A espera fica presa e é solta pelo teste; a troca é a de verdade, pela casca. Cada caso abre a própria pasta. Pessoas e dados fictícios.
const assert = require('assert/strict'), crypto = require('crypto'), duas = require('./duas-estacoes.cjs'), falhas = [], so = process.argv[2] || '', OS = 'OS-FICT-9', ANA = '9099', BIA = '9089', PIN = { [ANA]: '4829', [BIA]: '7305' }, NOME = 'Pessoa Fictícia A', T = 'Texto da Ana';
const senha = p => ({ alg: 'PBKDF2-SHA256', tam: 4, iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(p, 'ab', 1000, 32, 'sha256').toString('hex'), em: '2026-11-01T08:00:00' });
const bases = B => { const a = B.cad.usuarios.find(u => u.codigo === ANA); B.cad.usuarios.push({ ...a, codigo: BIA, nome: 'Pessoa Fictícia B' }); for (const u of B.cad.usuarios) if (PIN[u.codigo]) u.senha = senha(PIN[u.codigo]); B.cad.perfis.find(p => p.codigo === a.perfil).semSenha = true;
  B.equip.os.push({ id: OS, equipamento: 'EQ01', titulo: 'Mola', descricao: '', tipo: 'corretiva', prioridade: 'media', status: 'aberta', responsavel: '', responsavelId: null, programadaPara: null, sapNota: null, origem: { tipo: 'manual' }, criadaEm: '2026-11-14T10:00:00.000Z', apontamentos: [] }); };
/* age: faz a ação com a espera armada (presa no arquivo cujo nome casa com trava; modo: na leitura, ao abrir para escrever ou ao fechar a escrita). le: o que interessa do módulo (b: a base da tela ou do arquivo). limpo: nada mudou; certo: a ação da Ana */
const M = {
  equip: { titulo: 'Equipamentos', arq: 'equipamentos-base.json', trava: '^equipamentos-base', modo: 'getFile', aviso: /A pessoa mudou.*OS-FICT-9 não foi concluída/,
    abre: async f => { await f.evaluate(id => { App.osSel = id; ir('os'); }, OS); await f.locator('.det [data-st="concluída"]').click(); await f.fill('#ocFeito', T); await f.fill('#ocMin', '15'); }, age: f => f.locator('.mod-bg [data-ok]').click(),
    le: "const o=b.os.find(o=>o.id==='OS-FICT-9');return{st:o.status,ap:(o.apontamentos||[]).map(a=>[a.porId,a.txt])}", limpo: () => ({ st: 'aberta', ap: [] }), certo: { st: 'concluída', ap: [[ANA, T]] },
    fica: async f => { assert.equal(await f.inputValue('#ocFeito'), T, 'o texto fica na janela'); assert.equal(await f.isEnabled('.mod-bg [data-ok]'), true); } },
  inic: { titulo: 'Iniciativas / Ações', arq: 'iniciativas-base.json', trava: 'laudo', modo: 'close', aviso: /A pessoa mudou.*não foi anexado/,
    abre: f => f.evaluate(() => { App.sel = Store.data.acoes[0].id; ir('acoes'); }), age: f => f.setInputFiles('#evArq', { name: 'laudo.txt', mimeType: 'text/plain', buffer: Buffer.from('fictício') }),
    le: "return{ev:b.acoes.flatMap(a=>(a.evidencias||[]).filter(e=>e.txt==='laudo.txt').map(e=>e.porId))}", limpo: () => ({ ev: [] }), certo: { ev: [ANA] },
    /* sem ninguém na sessão a pasta não aceita apagar: o arquivo fica e o aviso diz onde */
    fica: async (f, A, av) => { const L = await A.p.evaluate(async () => { const L = [], anda = async d => { for await (const [n, h] of d.entries()) if (h.kind === 'directory') await anda(h); else if (/laudo/.test(n)) L.push(n); }; await anda(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); return L; }); assert.ok(!L.length || L.every(n => av.some(t => t.includes('ficou solto em') && t.includes(n))), 'arquivo solto na pasta sem aviso: ' + JSON.stringify([L, av])); } },
  paradas: { titulo: 'Paradas', arq: 'paradas-base.json', trava: '_antes', modo: 'close', aviso: /A pessoa mudou.*Nada foi apagado/,
    abre: async f => { await f.evaluate(() => { App.tab = 'config'; App.render(); }); await f.locator('#cfWipe').click(); await f.fill('#wpTxt', 'LIMPAR'); }, age: f => f.locator('.mod-bg .b.crit').click(),
    le: 'return{n:b.eventos.length}', limpo: a => a, certo: { n: 0 } },
};
const caso = (m, nome, abas, muda) => { const X = M[m]; nome = X.titulo + ': ' + nome; if (so && so !== m) return; return duas(m, 'Módulo ' + X.titulo, async (A, B) => {
  const sessao = (x, id) => x.p.waitForFunction(id => { const s = JSON.parse(localStorage.getItem('vac.app.' + vacAppHost.scope + '.vac.sessao') || '{}'); return (s.id || '') === id; }, id);
  for (const x of [A, B]) if (x) { x.p.setDefaultTimeout(20000); await x.p.evaluate(() => { localStorage.setItem('vac.login.forcar', '1'); localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.login.forcar', '1'); }); }
  const conta = async x => { await x.p.locator('button.avatar').click(); const f = await require('./quadro-pronto.cjs')(x.p, 'Módulo Administração'); await f.locator('#vlTroca').waitFor(); return f; };
  const descarta = async f => { if (await f.locator('#vlDescarta').waitFor({ timeout: 1500 }).then(() => true, () => false)) await f.locator('#vlDescarta').click(); };
  const noArquivo = () => A.p.evaluate(async ([a, s]) => { const b = await __ler(a); return { ...new Function('b', s)(b), ids: [...new Set(b.auditoria.map(a => a.id || a.qid))], por: b.auditoria.slice(-1).map(a => a.por || '') }; }, [X.arq, X.le]);
  const f = A.f; await f.waitForFunction(() => vacPagina.conectado() && !Store.saving && !Store.queue.length); await A.p.waitForTimeout(1500); await f.waitForFunction(() => !Store.saving && !Store.queue.length);
  await f.evaluate(([trava, modo, le]) => { parent.__av = []; const t = toast; toast = (...a) => { parent.__av.push(String(a[0])); return t(...a); }; const P = FileSystemFileHandle.prototype, fecha = modo === 'close', k = fecha ? 'createWritable' : modo, g = P[k], re = new RegExp(trava), espera = async () => { window.__presa = true; await window.__porta; };
    P[k] = async function (...a) { const prende = window.__porta && re.test(this.name); if (prende && !fecha) await espera(); const r = await g.apply(this, a); if (prende && fecha) { const c = r.close.bind(r); r.close = async () => { await espera(); return c(); }; } return r; };
    parent.__tela = () => ({ ...new Function('b', le)(Store.data), fila: Store.queue.length }); }, [X.trava, X.modo, X.le]);
  const antes = await noArquivo(); await X.abre(f); assert.equal(await f.evaluate(() => vacPessoa.eu().id), ANA);
  await f.evaluate(() => { window.__porta = new Promise(r => { parent.__solta = () => { window.__porta = null; r(); }; }); }); await X.age(f); await f.waitForFunction(() => window.__presa);
  if (muda) await muda({ A, B, conta, descarta, sessao });
  /* o quadro de quem clicou é lido na hora em que a espera termina: com outra pessoa, a casca troca o quadro logo depois */
  const tela = await A.p.evaluate(async () => { let u; __solta(); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 50)); try { u = __tela(); } catch (e) { } if (__av.length) break; } return u; });
  await A.p.waitForTimeout(2500); const av = await A.p.evaluate(() => __av), { ids, por, ...r } = await noArquivo(), { ids: i0, por: p0, ...r0 } = antes;
  if (!muda) { assert.deepEqual(r, X.certo, JSON.stringify(av)); assert.ok(ids.length > i0.length); assert.deepEqual(por, [NOME]); }
  else { assert.deepEqual({ arquivo: r, tela, aud: ids.filter(i => !i0.includes(i)) }, { arquivo: X.limpo(r0), tela: { ...X.limpo(r0), fila: 0 }, aud: [] }); assert.ok(av.some(t => X.aviso.test(t)), 'sem aviso: ' + JSON.stringify(av)); if (X.fica && (abas.length === 1 || m === 'inic')) await X.fica(f, A, av); }
  assert.deepEqual([...A.erros, ...(B ? B.erros : [])], [], 'erros na página');
}, abas, { bases }).then(() => console.log('ok ' + nome), e => { falhas.push(nome); console.error('FALHA ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 900)); }); };
const desativa = async ({ A, sessao }) => { await A.p.evaluate(async id => { const j = await __ler('vacutainer-cadastros.json'); j.usuarios.find(u => u.codigo === id).ativo = false; j.rev++; j.revId = 'outra-' + j.rev; const w = await (await fixtureDir.getFileHandle('vacutainer-cadastros.json')).createWritable(); await w.write(JSON.stringify(j)); await w.close(); vacAppHost.changed(); }, ANA); await sessao(A, ''); };
const sai = async ({ A, conta, descarta, sessao }) => { const f = await conta(A); await f.locator('#vlSair').click(); await descarta(f); await sessao(A, ''); };
const outra = async ({ A, B, conta, descarta, sessao }) => { const f = await conta(B); await f.locator('#vlTroca').click(); await descarta(f); await f.locator('#vlId').fill(BIA); await f.locator('#vlOk').click(); await f.locator('#vlP1 input').first().click(); await B.p.keyboard.type(PIN[BIA]); await sessao(A, BIA); };
(async () => {
  for (const m of Object.keys(M)) {
    await caso(m, 'controle, Ana continua na sessão e a ação sai assinada por ela', ['A']);
    if (m === 'equip') await caso(m, 'Ana é desativada no cadastro durante a espera, nada é gravado', ['A'], desativa);
    await caso(m, 'Ana sai e descarta durante a espera, nada é gravado', ['A'], sai);
    await caso(m, 'outra pessoa entra por outra aba durante a espera, nada é gravado em nome dela', ['A', 'A'], outra);
  }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exit(1); } console.log('ok autor-na-espera');
})();

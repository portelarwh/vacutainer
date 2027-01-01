// MOT-13 · Resumo da linha (Relatórios): atrasadas e "vencem em 7 dias" de Iniciativas valem no dia da leitura, como o selo da Visão da linha.
// O mesmo export gravado em 27/11 é lido em 29/11: selo = tela = CSV. Export sem a lista de ações: sem número, nunca zero. Dados fictícios.
const assert = require('assert/strict'), fs = require('fs');
(async () => {
  await require('./pasta-ficticia.cjs')('inic', 'Módulo Iniciativas / Ações', async (f, p, erros) => {
    await p.clock.setFixedTime(new Date('2026-11-27T12:00:00Z'));
    const ex = await f.evaluate(() => {
      const a = (id, prazo, status = 'a fazer') => ({ id, titulo: 'Ação ' + id + ' (fictícia)', descricao: '', status, prioridade: 'media', responsavel: 'Pessoa Fictícia', responsavelId: '9099', apoios: [], apoiosIds: [], prazo, prazoOriginal: prazo, criadaEm: '2026-11-10T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], historico: [] });
      return calcExports({ acoes: [a('AC-1', '2026-11-20'), a('AC-2', '2026-11-28'), a('AC-3', '2026-11-28'), a('AC-4', '2026-11-28'), a('AC-5', '2026-12-05'), a('AC-6', '2026-11-28', 'suspensa'), a('AC-7', '2026-11-28', 'concluída'), a('AC-8', null)], projetos: [], kas: [], importacoes: [] });
    });
    assert.deepEqual(ex.kpis.slice(0, 2).map(k => k.slice(0, 3)), [['Ações abertas', '7', '1 atrasada(s)'], ['Vencem em 7 dias', '3', 'abertas com prazo']], 'publicado em 27/11');
    const poe = e => p.evaluate(async e => { const h = await fixtureDir.getFileHandle('iniciativas-base.json'), b = JSON.parse(await (await h.getFile()).text()); b.exports = e; b.rev++; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, e);
    /* a casca lê as bases: o botão fica "Atualizando…" até a leitura mais nova terminar. Com a espera fixa de 1,2 s e a máquina ocupada, o resumo ainda era o da base anterior (6 em vez de 7) */
    const lido = async () => { const b = p.getByRole('button', { name: 'Atualizar', exact: true }).first(); await b.waitFor({ timeout: 30000 }); await p.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Atualizar' && !b.disabled), null, { timeout: 30000 }); await p.waitForTimeout(200); };
    const ler = async () => {
      await p.evaluate(() => { location.hash = '#/inicio'; }); await p.getByRole('button', { name: 'Atualizar', exact: true }).first().click(); await lido();
      const inicio = await p.locator('main').innerText(); await p.evaluate(() => { location.hash = '#/relatorios'; }); const linha = n => p.locator('table tr', { hasText: n }).first();
await linha('Ações abertas').waitFor(); const tela = []; for (const n of ['Ações abertas', 'Vencem em 7 dias']) tela.push((await linha(n).locator('td').allInnerTexts()).slice(1).join('|'));
      const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'CSV', exact: true }).click()]); const csv = fs.readFileSync(await d.path(), 'utf8').split('\r\n').filter(l => /Ações abertas|Vencem em 7 dias/.test(l)).map(l => l.replace(/^\uFEFF/, '').split(';').map(c => c.replace(/^"|"$/g, '')).slice(1).join('|'));
      const [h] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'HTML', exact: true }).click()]); return { inicio, tela, csv, html: fs.readFileSync(await h.path(), 'utf8') };
    };
    // a sessão fictícia acompanha o relógio do teste (a aba Resumo da linha é da visão completa)
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.endsWith('vac.sessao')) localStorage.setItem(k, JSON.stringify({ id: '9099', ate: Date.parse('2026-11-30T12:00:00Z') })); });
    await poe(ex); await p.clock.setFixedTime(new Date('2026-11-29T12:00:00Z')); let r = await ler();
    assert.match(r.inicio, /\b4 (?:ações? )?(?:vencidas?|atrasadas?)/i, 'selo com 4: ' + (r.inicio.match(/.{0,40}(?:vencid|atrasad).{0,20}/gi) || []));
    assert.match(r.tela[0], /^Ações abertas\|7\|.*4 atrasada\(s\)/); assert.match(r.tela[1], /^Vencem em 7 dias\|1\|/); assert.deepEqual(r.csv, r.tela, 'CSV = tela'); assert.match(r.html, /<tr>(?:(?!<\/tr>).)*Ações abertas(?:(?!<\/tr>).)*4 atrasada\(s\)/s, 'HTML = tela: ' + r.html.match(/.{80}Ações abertas.{160}/s)); assert.match(r.html, /<tr>(?:(?!<\/tr>).)*Vencem em 7 dias<\/td><td>1</s);
    console.log('ok Resumo da linha: selo, tela, CSV e HTML com 4 atrasadas e 1 a vencer, com o export de dois dias antes');
    const { acoes, ...sem } = ex; void acoes; await poe(sem); await p.evaluate(() => { location.hash = '#/inicio'; }); await p.getByRole('button', { name: 'Atualizar' }).first().click(); await p.getByText('Fonte não disponível').first().waitFor();
    await p.evaluate(() => { location.hash = '#/relatorios'; }); await p.locator('table tr', { hasText: 'Produção boa' }).first().waitFor(); assert.equal(await p.locator('table tr', { hasText: /Ações abertas|Vencem em 7 dias/ }).count(), 0);
    console.log('ok export sem a lista de ações: fonte não disponível e nenhum número no resumo, nunca zero');
    assert.deepEqual(erros, []);
  });
})().catch(e => { console.error(e); process.exit(1); });

/* Conecta a pasta ficticia pelo botao "Conectar pasta da rede" e so retorna com a pasta conectada.
   Causa da instabilidade (diagnosticada): o botao ja esta visivel enquanto o modulo da pagina (iframe) ainda abre.
   O clique entao cai na protecao do produto "Ha alteracoes pendentes nesta pasta" (hasPending() conta modulo
   "ainda abrindo"), o seletor de pasta nao e chamado e o dialogo cobre o botao. Em maquina carregada isso
   acontecia em mais da metade das execucoes. Aqui: clica; se o produto mostrar esse dialogo, fecha com
   "Voltar e conferir" (o que um usuario faria), espera o modulo abrir e clica de novo. Falha so depois de
   todas as tentativas, com o motivo. Nao usa "Trocar mesmo assim" (isso pularia a protecao). */
module.exports = async function conectarPasta(p, nome, { tentativas = 8, espera = 20000 } = {}) {
  const botao = p.locator('.heading-actions').locator('[data-act="connect"]');
  const info = p.locator('.folder-info strong').filter({ hasText: nome });
  const pendente = p.getByRole('button', { name: 'Voltar e conferir' });
  await botao.waitFor({ timeout: 60000 });
  /* coordenação, 24/12/2026: o aviso também abria depois dos 300 ms conferidos abaixo (o módulo ainda abrindo) e cobria o clique seguinte
     do teste; agora espera o módulo abrir (vacPagina.pronto) antes de clicar e antes de dar a pasta por conectada */
  const estado = async () => { let tem = false; for (const fr of p.frames()) { if (fr === p.mainFrame()) continue;
    const v = await fr.evaluate(() => window.vacPagina && typeof vacPagina.pronto === 'function' ? (vacPagina.pronto() ? 2 : 1) : 0).catch(() => 0); if (v === 2) return 'aberto'; if (v) tem = true; } return tem ? 'abrindo' : 'sem'; };
  const esperaModulo = async () => { const fim = Date.now() + espera; while (Date.now() < fim && (await estado()) === 'abrindo') await p.waitForTimeout(200); };
  let motivo = 'sem resposta';
  for (let i = 0; i < tentativas; i++) {
    if (await pendente.isVisible().catch(() => false)) { await pendente.click(); await p.waitForTimeout(1000); }
    /* o clique anterior conectou, so que devagar (maquina carregada): clicar de novo pediria a troca da pasta com o modulo ainda
       abrindo, e o aviso "Ha alteracoes pendentes" ficava aberto sobre a tela (o teste seguinte nao alcancava os botoes) */
    await esperaModulo();
    if (await info.isVisible().catch(() => false)) { if (await pendente.isVisible().catch(() => false)) continue; return; }
    try { await botao.click({ timeout: espera }); } catch (e) { motivo = 'botao nao clicavel: ' + e.message.split('\n')[0]; continue; }
    const r = await Promise.race([
      info.waitFor({ timeout: espera }).then(() => 'ok', () => 'tempo'),
      pendente.waitFor({ timeout: espera }).then(() => 'pendente', () => 'tempo')
    ]);
    if (r === 'ok') {
      /* a pasta ja estava conectando sozinha (a 2a estacao reconecta a pasta lembrada pela 1a): o clique acima caiu no aviso de troca
         com o modulo abrindo. A pasta certa esta conectada; fecha o aviso como a pessoa faria ("Voltar e conferir"), sem trocar */
      await p.waitForTimeout(300); await esperaModulo(); await p.waitForTimeout(300);
      if (await pendente.isVisible().catch(() => false)) { await pendente.click(); await pendente.waitFor({ state: 'hidden', timeout: espera }); }
      return;
    }
    motivo = r === 'pendente' ? 'o produto mostrou "Ha alteracoes pendentes" (modulo ainda abrindo)' : 'nao conectou em ' + espera + ' ms';
  }
  throw new Error('Pasta "' + nome + '" nao conectou apos ' + tentativas + ' tentativas: ' + motivo);
};

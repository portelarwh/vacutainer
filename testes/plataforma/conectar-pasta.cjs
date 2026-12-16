/* Conecta a pasta ficticia pelo botao "Conectar pasta da rede" e so retorna com a pasta conectada.
   Causa da instabilidade (diagnosticada): o botao ja esta visivel enquanto o modulo da pagina (iframe) ainda abre.
   O clique entao cai na protecao do produto "Ha alteracoes pendentes nesta pasta" (hasPending() conta modulo
   "ainda abrindo"), o seletor de pasta nao e chamado e o dialogo cobre o botao. Em maquina carregada isso
   acontecia em mais da metade das execucoes. Aqui: clica; se o produto mostrar esse dialogo, fecha com
   "Voltar e conferir" (o que um usuario faria), espera o modulo abrir e clica de novo. Falha so depois de
   todas as tentativas, com o motivo. Nao usa "Trocar mesmo assim" (isso pularia a protecao). */
module.exports = async function conectarPasta(p, nome, { tentativas = 8, espera = 8000 } = {}) {
  const botao = p.locator('.heading-actions').locator('[data-act="connect"]');
  const info = p.locator('.folder-info strong').filter({ hasText: nome });
  const pendente = p.getByRole('button', { name: 'Voltar e conferir' });
  await botao.waitFor({ timeout: 60000 });
  let motivo = 'sem resposta';
  for (let i = 0; i < tentativas; i++) {
    if (await pendente.isVisible().catch(() => false)) { await pendente.click(); await p.waitForTimeout(1000); }
    try { await botao.click({ timeout: espera }); } catch (e) { motivo = 'botao nao clicavel: ' + e.message.split('\n')[0]; continue; }
    const r = await Promise.race([
      info.waitFor({ timeout: espera }).then(() => 'ok', () => 'tempo'),
      pendente.waitFor({ timeout: espera }).then(() => 'pendente', () => 'tempo')
    ]);
    if (r === 'ok') return;
    motivo = r === 'pendente' ? 'o produto mostrou "Ha alteracoes pendentes" (modulo ainda abrindo)' : 'nao conectou em ' + espera + ' ms';
  }
  throw new Error('Pasta "' + nome + '" nao conectou apos ' + tentativas + ' tentativas: ' + motivo);
};

// Ajuda dos testes: devolve o quadro de um módulo só depois de a casca posicionar a aba inicial.
// A casca abre a aba inicial um pouco depois de o módulo desenhar a tela e só então tira a classe 'abrindo' do iframe.
// Teste que troca de aba antes disso tem a troca desfeita (falhas intermitentes do CI em 22/12/2026: waste-abas e limpeza-catalogo-csv).
module.exports = async (page, titulo, timeout = 60000) => {
  const q = page.locator('iframe[title="' + titulo + '"]:not(.abrindo)');
  return (await q.elementHandle({ timeout })).contentFrame();
};

// Tira um módulo (op = Operação, man = Manutenção, ges = Gestão) do Linha.html gerado pela Administração.
// O Linha é o único app enviado aos celulares; os testes de cada módulo servem o módulo que veio dentro dele.
module.exports = (linha, mod) => {
  const m = String(linha).match(/\/\*MODS\*\/([\s\S]*?)\/\*MODS\*\//);
  if (!m) throw new Error('Linha.html sem os módulos');
  const h = JSON.parse(m[1])[mod];
  if (!h) throw new Error('Linha.html sem o módulo ' + mod);
  return h;
};

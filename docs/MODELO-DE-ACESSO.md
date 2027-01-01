# Modelo de acesso (quem pode o quê)

Estado: vigente · atualizado 2027-01-01

Decisão do responsável (26/11/2026, auditoria B02): documentar o modelo de acesso como ele é.

## O que o ID e a senha fazem
- **Identificam** quem fez cada alteração (auditoria com nome e ID, contrato 8) e decidem **o que a tela oferece** (perfil, página inicial, o que aparece como "somente consulta").
- A senha é de **4 números** (decisão do responsável, 01/01/2027; antes eram 6), não todos iguais nem em sequência. Só o hash (PBKDF2-SHA256, 150 mil iterações, com sal) é gravado, em `00. Bases/vacutainer-cadastros.json`. Cinco erros bloqueiam o ID naquele computador por 5 minutos.
- A sessão vale no navegador de cada computador (`vac.sessao`) e **não expira**: acaba em Sair, Trocar usuário ou quando o cadastro lido mostra a pessoa inativa, ausente ou com a senha mudada em outro computador. Na virada do turno, a barra do topo pergunta "Você ainda é Fulano?", sem impedir nada.
- Num computador compartilhado, toque em **Sair** ao terminar. Isso vale ainda mais para o **ADMIN**, que edita o cadastro sem senha: quem chegar depois edita com o nome dele.

## Visão V1 (o que cada perfil vê no menu)
Decisão do responsável (07/12/2026). A plataforma abre na **visão V1**, enxuta, para todos os perfis e para quem está sem sessão. Só o perfil **ADMIN** vê a visão completa; o botão "Ver como V1", no rodapé do menu, mostra a V1 para ele conferir. A V1 é **só filtro de menu e de abas**: não muda base, fórmula, permissão nem gravação. As permissões do perfil continuam valendo por cima, e uma página escondida não fica protegida por isso. A lista de abas e a regra ficam em [FUNCIONALIDADES › VISAO-V1](FUNCIONALIDADES.md#visao-v1--visão-v1-por-perfil--plataforma-3230-07122026).

Operador, Liderança e Supervisor veem um menu menor, só com o que a função usa (26/12/2026). O botão "Ver todas as páginas" traz a V1 inteira para aquela pessoa. A lista fica em [FUNCIONALIDADES › MENU-FUNCAO](FUNCIONALIDADES.md#menu-funcao--menu-por-função--plataforma-4010-27122026-em-revisão).

Perfis em uso (decisão de 07/12/2026). PCP, Almoxarifado e TV continuam na lista de perfis padrão, mas não são usados por enquanto.
| Quem | Perfil | Abre em |
|---|---|---|
| Operador líder | LIDER (Liderança) | Produção |
| Supervisor | SUP | Visão da linha |
| Técnico de manutenção | TEC | Paradas |
| Especialista de processo | PROC (Processos) | Visão da linha |
| Especialista de automação | AUTO | Equipamentos |
| Especialista de qualidade | QUAL (Qualidade) | Waste |
| Consulta geral | CONSULTA | Visão da linha |
| Responsável | ADMIN | Visão da linha (visão completa) |

## O que o ID e a senha NÃO fazem
- **Não protegem o arquivo.** A plataforma roda inteira no navegador, sem servidor. Quem consegue **escrever** na pasta de rede pode editar os `.json` direto e ignorar perfis e permissões. Quem consegue **ler** a pasta vê o cadastro, incluindo o hash de cada senha; com 4 números, são 10 mil combinações e o hash pode ser quebrado offline em instantes.
- Por isso a senha de 4 números **não é segredo forte**: serve para saber quem foi, não para impedir um mal-intencionado com acesso à pasta.

## A proteção real é a permissão da pasta de rede
Recomendação de configuração (NTFS/compartilhamento):
| Quem | Permissão na pasta da plataforma |
|---|---|
| Quem só consulta (Entrar só para consulta) | **Leitura** |
| Operação e liderança (lançam, importam, fecham) | **Leitura e escrita** em `00. Bases` e `00. Backups` |
| Administradores do cadastro | **Leitura e escrita**, mais controle da pasta |
| Todos | **Sem permissão** de excluir fora dos administradores; backup da pasta fora do compartilhamento |

Boas práticas: grupo de rede por perfil (não por pessoa); o `Plataforma.html` somente leitura para todos (só o administrador atualiza); backup diário da pasta em outro local; não guardar a pasta em compartilhamento aberto a toda a rede.

## O que a plataforma já faz para ajudar
- Sem login válido, **nenhuma gravação** passa (exceção única: o cadastro inicial de uma pasta nova, contrato 4).
- Uma recusa de gravação aparece como falta de **permissão**, não como "arquivo não encontrado".
- Gravação com releitura, backup antes de cada gravação e fila durável (contrato 3); a auditoria registra quem mudou o quê.
- O escape de HTML e a neutralização de fórmula em CSV/Excel reduzem o risco de conteúdo malicioso vindo de dados digitados.

## Quando isso não basta
Se houver necessidade de impedir tecnicamente que alguém com acesso à pasta altere dados (requisito de auditoria externa, por exemplo), é preciso mudar o desenho: autenticação em servidor e gravação só por ele. Isso é uma evolução fora do escopo atual e deve virar decisão do responsável.

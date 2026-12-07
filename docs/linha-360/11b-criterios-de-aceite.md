# Linha 360° · Critérios de aceite por funcionalidade

Estado: proposta · atualizado 2026-12-05

Parte 11b de 18 da [especificação funcional](../linha-360-especificacao.md) (§15).

## 15. Critérios de aceite funcional

A Linha 360° será considerada funcionalmente aprovada quando os critérios desta seção forem atendidos e validados pelos usuários responsáveis.

Os critérios deverão ser utilizados para:

- Refinamento técnico;
- Planejamento da implementação;
- Criação dos testes;
- Homologação;
- Aceite da entrega;
- Prevenção de interpretações diferentes sobre o escopo.

### 15.1 Acesso e carregamento inicial

A funcionalidade será aceita quando:

1. O usuário autorizado conseguir acessar a Linha 360°;
2. A linha padrão for carregada corretamente;
3. O mapa publicado for apresentado;
4. As áreas e os equipamentos forem carregados;
5. O sistema informar a última atualização dos dados;
6. Os modos de visualização permitidos estiverem disponíveis;
7. Os filtros padrão forem aplicados;
8. As camadas respeitarem o modo selecionado;
9. O usuário sem permissão receber uma mensagem adequada;
10. Uma falha em uma integração não impedir a abertura completa do mapa.

### 15.2 Criação do mapa

A funcionalidade será aceita quando o usuário autorizado conseguir:

1. Criar um mapa em branco;
2. Carregar uma imagem da planta;
3. Ajustar posição e escala da imagem;
4. Substituir a imagem sem excluir automaticamente os elementos posicionados;
5. Salvar a configuração como rascunho;
6. Visualizar alterações antes da publicação;
7. Descartar alterações ainda não publicadas;
8. Publicar uma nova versão;
9. Consultar a versão publicada;
10. Restaurar uma versão anterior por meio de um novo rascunho.

### 15.3 Desenho de áreas por pontos

A criação de áreas será aceita quando:

1. O usuário selecionar a opção **Criar área**;
2. Cada clique criar um novo ponto;
3. Os pontos forem conectados visualmente;
4. O usuário conseguir fechar a área clicando no primeiro ponto;
5. O usuário também conseguir utilizar o comando **Fechar área**;
6. O sistema impedir o fechamento de um polígono inválido;
7. O usuário conseguir desfazer o último ponto;
8. O usuário conseguir cancelar o desenho;
9. O desenho permanecer disponível durante o zoom e a movimentação do mapa;
10. O formulário da área abrir após o fechamento do polígono.

### 15.4 Cadastro e edição de áreas

A área será considerada corretamente cadastrada quando:

1. Possuir nome;
2. Possuir código, quando obrigatório;
3. Possuir categoria ou tipo;
4. Estiver vinculada à linha;
5. Possuir cor definida;
6. Possuir polígono válido;
7. Possuir status;
8. Registrar o usuário responsável pela criação;
9. Registrar data e hora;
10. Ficar disponível no rascunho do mapa.

A edição será aceita quando o usuário autorizado conseguir:

- Mover um ponto;
- Adicionar um ponto;
- Remover um ponto;
- Mover a área completa;
- Alterar nome;
- Alterar cor;
- Alterar tipo;
- Duplicar;
- Bloquear;
- Inativar.

### 15.5 Equipamentos localizados dentro da área

A associação automática será aceita quando:

1. O sistema identificar os equipamentos posicionados dentro do polígono;
2. A validação utilizar a coordenada central do equipamento;
3. O sistema apresentar a lista antes de criar os vínculos;
4. O usuário conseguir confirmar todos;
5. O usuário conseguir remover itens da seleção;
6. O usuário conseguir incluir equipamento próximo;
7. Equipamentos parcialmente sobrepostos forem identificados;
8. O sistema solicitar definição da área principal em caso de conflito;
9. A associação for registrada somente após confirmação;
10. A alteração do perímetro recalcular os equipamentos afetados.

### 15.6 Posicionamento de equipamentos

O posicionamento será aceito quando:

1. O equipamento existente aparecer na biblioteca;
2. O usuário conseguir arrastá-lo para o mapa;
3. O sistema registrar as coordenadas;
4. O sistema identificar a área de destino;
5. O usuário conseguir confirmar ou alterar a área sugerida;
6. O equipamento permanecer na posição após salvar e recarregar;
7. O usuário conseguir redimensionar;
8. O usuário conseguir girar;
9. O usuário conseguir reposicionar;
10. O equipamento puder ser removido do mapa sem exclusão do cadastro original.

### 15.7 Prevenção de conflitos espaciais

A validação será aceita quando:

1. Áreas produtivas do mesmo nível não puderem ser publicadas com sobreposição não resolvida;
2. A região sobreposta for destacada;
3. Os elementos envolvidos forem identificados;
4. Equipamentos sobrepostos forem sinalizados;
5. O sistema diferenciar erro, alerta e informação;
6. O usuário conseguir corrigir o conflito;
7. Sobreposições permitidas entre camadas diferentes forem preservadas;
8. A publicação for bloqueada somente nos conflitos definidos como impeditivos.

### 15.8 Criação de registros pelo mapa

A criação será aceita quando o usuário conseguir criar pelo mapa:

- Problema;
- Ordem de serviço ou solicitação;
- Ação;
- Checklist;
- Desvio de qualidade;
- Risco de segurança;
- Observação;
- Foto;
- Ponto de inspeção.

Ao criar um registro, o sistema deverá:

1. Identificar a linha;
2. Identificar a área;
3. Identificar o equipamento, quando aplicável;
4. Registrar a coordenada;
5. Abrir o formulário adequado;
6. Exigir os campos obrigatórios;
7. Salvar no módulo oficial;
8. Exibir o item no mapa;
9. Manter o mesmo identificador do módulo de origem;
10. Registrar a criação na auditoria.

### 15.9 Arrastar e soltar registros

O arrastar e soltar será aceito quando:

1. O usuário conseguir arrastar um registro existente;
2. Os destinos válidos forem destacados;
3. Destinos inválidos forem bloqueados;
4. O sistema diferenciar equipamento, área e ponto livre;
5. O contexto do destino for preenchido automaticamente;
6. O vínculo for apresentado antes da confirmação;
7. O registro não for duplicado;
8. O posicionamento permanecer após recarregar;
9. A movimentação posterior manter histórico;
10. A remoção do mapa não excluir o registro original.

### 15.10 Criação por formulário

A criação convencional será aceita quando:

1. O botão **Adicionar** estiver disponível para o usuário autorizado;
2. O usuário conseguir selecionar o tipo de registro;
3. O formulário apresentar os campos de localização;
4. O usuário conseguir selecionar a localização pelo mapa;
5. O usuário conseguir selecionar linha, área e equipamento pelos campos;
6. A localização selecionada for validada;
7. O registro aparecer no ponto correto após salvar;
8. Os campos obrigatórios respeitarem as regras do módulo de origem.

### 15.11 Checklists

A funcionalidade será aceita quando:

1. Um checklist existente puder ser vinculado a área, equipamento ou ponto;
2. Um novo checklist puder ser criado;
3. Frequência, turno, prazo e responsáveis puderem ser definidos;
4. O status estiver visível no mapa;
5. Checklists atrasados possuírem destaque;
6. Itens reprovados puderem gerar problema;
7. Itens reprovados puderem gerar ação;
8. Itens reprovados puderem gerar ordem de serviço;
9. O registro criado herdar a localização;
10. O histórico de execução puder ser consultado.

### 15.12 Mapa de calor

O mapa de calor será aceito quando:

1. O usuário conseguir ativar e desativar a camada;
2. O usuário conseguir escolher o indicador;
3. O usuário conseguir selecionar quantidade;
4. O usuário conseguir selecionar impacto;
5. O usuário conseguir selecionar índice ponderado;
6. A legenda informar os intervalos;
7. Os valores responderem aos filtros;
8. O sistema diferenciar zero de ausência de dados;
9. O usuário conseguir visualizar por área;
10. O usuário conseguir visualizar por equipamento;
11. O usuário conseguir visualizar por ponto;
12. O detalhamento informar os registros que formaram o resultado.

### 15.13 Normalização do mapa de calor

A normalização será aceita quando:

1. O usuário conseguir visualizar o valor absoluto;
2. O usuário conseguir selecionar uma taxa disponível;
3. O sistema informar o denominador utilizado;
4. O período for equivalente;
5. A legenda for atualizada;
6. Rankings utilizarem o mesmo critério do mapa;
7. Comparações incompatíveis forem bloqueadas ou informadas;
8. O método escolhido aparecer no título ou na legenda.

### 15.14 OEE por equipamento

A visualização será aceita quando:

1. Equipamentos com OEE próprio exibirem o valor individual;
2. A meta estiver disponível;
3. Disponibilidade, Performance e Qualidade puderem ser consultadas;
4. A diferença para a meta estiver correta;
5. A tendência estiver disponível;
6. O valor herdado estiver claramente identificado;
7. Equipamento sem medição própria não receber automaticamente o OEE da linha como valor individual;
8. Dados ausentes não aparecerem como zero;
9. A fonte e a última atualização estiverem disponíveis;
10. O equipamento puder ser localizado pelo ranking de perda.

### 15.15 Pessoas e alocação

A alocação será aceita quando:

1. O usuário autorizado conseguir selecionar uma pessoa;
2. A pessoa puder ser arrastada para área, equipamento ou posto;
3. O sistema verificar disponibilidade;
4. O sistema verificar conflito de horário;
5. O sistema verificar competência mínima;
6. Alertas forem exibidos antes da confirmação;
7. A alocação for registrada por período e turno;
8. A pessoa aparecer no mapa;
9. Uma realocação manter histórico;
10. Dados pessoais não necessários não forem exibidos.

### 15.16 Conhecimento por equipamento

A gestão de competências será aceita quando:

1. Uma pessoa puder receber competência por equipamento;
2. A competência puder ser separada por tipo;
3. O nível puder variar de 0 a 5;
4. Avaliador e data forem registrados;
5. A validade puder ser configurada;
6. Evidências puderem ser relacionadas;
7. Competências vencidas não forem consideradas cobertura válida;
8. O histórico de avaliações for preservado;
9. O usuário conseguir consultar equipamentos por pessoa;
10. O usuário conseguir consultar pessoas por equipamento.

### 15.17 Cobertura mínima

O cálculo será aceito quando:

1. Cada equipamento puder possuir requisitos mínimos;
2. Os requisitos puderem variar por competência;
3. A quantidade mínima de pessoas puder ser definida;
4. O nível mínimo puder ser definido;
5. Pessoas disponíveis forem consideradas;
6. Pessoas alocadas forem identificadas;
7. Competências vencidas forem excluídas;
8. O sistema diferenciar cobertura adequada, parcial e insuficiente;
9. Dependência de uma única pessoa for identificada;
10. O usuário conseguir acessar o detalhamento da lacuna.

### 15.18 Pesquisa global

A pesquisa será aceita quando:

1. Localizar área;
2. Localizar equipamento por código ou nome;
3. Localizar pessoa;
4. Localizar problema;
5. Localizar ordem de serviço;
6. Localizar ação;
7. Localizar checklist;
8. Agrupar resultados por tipo;
9. Centralizar o resultado no mapa;
10. Abrir o painel de detalhes;
11. Informar quando o item ainda não possuir localização;
12. Permitir vinculação quando o usuário possuir autorização.

### 15.19 Filtros

Os filtros serão aceitos quando:

1. Linha, período e turno puderem ser selecionados;
2. Área e equipamento puderem ser selecionados;
3. Status, criticidade e responsável puderem ser aplicados;
4. Filtros ativos estiverem visíveis;
5. Um filtro individual puder ser removido;
6. Todos os filtros puderem ser limpos;
7. Mapa, cards e rankings forem atualizados em conjunto;
8. O painel de detalhes respeitar os filtros;
9. O usuário conseguir salvar uma combinação de filtros;
10. O sistema conseguir restaurar o padrão.

### 15.20 Modos e camadas

A funcionalidade será aceita quando:

1. Os modos definidos estiverem disponíveis conforme a permissão;
2. Cada modo ativar suas camadas padrão;
3. O usuário conseguir ativar ou desativar camadas;
4. A troca de modo preservar o contexto aplicável;
5. O mapa evitar a exibição simultânea excessiva de elementos;
6. Registros próximos forem agrupados;
7. O detalhamento aumentar conforme o zoom;
8. A legenda acompanhar as camadas ativas;
9. A indisponibilidade de uma camada for informada;
10. As preferências puderem ser salvas.

### 15.21 Painel de gestão

O painel será aceito quando:

1. Os cards mínimos estiverem disponíveis;
2. Os valores responderem aos filtros;
3. Cada card apresentar atualização e tendência;
4. A seleção de um card filtrar o mapa;
5. Rankings permitirem localizar os itens;
6. Alertas prioritários apresentarem origem;
7. Pendências puderem ser abertas;
8. O usuário conseguir retornar à visão anterior;
9. Dados desatualizados estiverem identificados;
10. A configuração do painel puder ser personalizada conforme a permissão.

### 15.22 Histórico e versões

O controle de versões será aceito quando:

1. Alterações estruturais forem salvas como rascunho;
2. A versão publicada permanecer disponível durante a edição;
3. O sistema registrar editor;
4. O sistema registrar publicador;
5. O sistema registrar motivo;
6. Duas versões puderem ser comparadas;
7. Diferenças forem exibidas no mapa;
8. Uma versão anterior puder ser utilizada para criar novo rascunho;
9. Nenhum histórico for apagado na restauração;
10. A publicação executar validações.

### 15.23 Permissões

As permissões serão aceitas quando:

1. Um visualizador não conseguir editar o mapa;
2. Um operador conseguir criar apenas registros autorizados;
3. Um editor conseguir alterar o rascunho;
4. Um editor sem permissão de publicação não conseguir publicar;
5. Um publicador conseguir revisar e publicar;
6. Dados de competências respeitarem permissão específica;
7. Exportações respeitarem o perfil;
8. O servidor validar todas as permissões;
9. Tentativas bloqueadas forem auditadas;
10. A interface não apresentar ações indisponíveis sem necessidade.

### 15.24 Rastreabilidade

A auditoria será aceita quando registrar:

- Usuário;
- Data e hora;
- Ação;
- Registro afetado;
- Linha;
- Área;
- Equipamento;
- Valor anterior;
- Novo valor;
- Origem;
- Justificativa, quando necessária;
- Resultado da operação.

O histórico deverá ser pesquisável pelos usuários autorizados.

### 15.25 Integrações e qualidade dos dados

As integrações serão aceitas quando:

1. Cada informação possuir fonte definida;
2. Identificadores forem estáveis;
3. Registros não forem duplicados;
4. Alterações do módulo oficial forem refletidas;
5. Dados espaciais permanecerem sob responsabilidade da Linha 360°;
6. Falhas de integração não apagarem o último dado válido;
7. Dados desatualizados forem marcados;
8. Dados ausentes forem diferenciados de zero;
9. O usuário conseguir consultar a última atualização;
10. Operações de contingência forem sincronizadas sem duplicidade.

### 15.26 Desktop e tablet

A experiência será aceita quando:

1. As funções principais operarem em desktop;
2. Consulta, zoom e seleção operarem em tablet;
3. Arrastar e soltar funcionar por toque;
4. Botões possuírem tamanho adequado;
5. O menu de contexto possuir alternativa para toque;
6. Os painéis se adaptarem à tela;
7. A interface não exigir rolagem horizontal desnecessária;
8. O mapa puder ser usado em tela cheia;
9. Funções não suportadas no tablet forem claramente informadas;
10. A criação rápida de registros permanecer disponível.

### 15.27 Desempenho

O desempenho será aceito quando:

1. A estrutura inicial carregar dentro da meta definida;
2. Áreas e equipamentos forem apresentados dentro da meta;
3. Clique e seleção não apresentarem atraso perceptível;
4. Zoom e movimentação permanecerem fluidos;
5. Filtros não recarregarem toda a página sem necessidade;
6. Registros forem agrupados em grandes volumes;
7. Operações longas apresentarem andamento;
8. O usuário puder continuar utilizando partes não afetadas;
9. Os testes de carga forem executados com volume representativo;
10. Os resultados forem registrados e aprovados.

### 15.28 Acessibilidade

A acessibilidade será aceita quando:

1. As funções essenciais puderem ser acessadas por teclado;
2. O foco estiver visível;
3. As cores possuírem contraste suficiente;
4. Informações críticas não dependerem somente da cor;
5. Campos possuírem rótulos;
6. Mensagens de erro forem compreensíveis;
7. O mapa possuir alternativa textual para informações essenciais;
8. Ícones possuírem descrição;
9. A ampliação do texto não quebrar as funções principais;
10. Os testes de acessibilidade forem executados.

### 15.29 Recuperação de falhas

A recuperação será aceita quando:

1. Falhas de rede não apagarem o rascunho;
2. Pontos desenhados puderem ser recuperados;
3. O sistema informar o que foi salvo;
4. O usuário conseguir tentar novamente;
5. A nova tentativa não duplicar registros;
6. O último estado válido permanecer disponível;
7. Conflitos de edição forem informados;
8. Sobrescritas silenciosas não ocorrerem;
9. Erros técnicos forem registrados;
10. O usuário receber orientação objetiva.

### 15.30 Homologação final

A homologação deverá envolver representantes de:

- Operação;
- Supervisão;
- Manutenção;
- Qualidade;
- Segurança;
- Engenharia;
- Gestão de pessoas ou treinamento;
- Tecnologia da informação;
- Administração da plataforma.

A entrega será considerada aprovada quando:

1. Os cenários prioritários forem executados;
2. Os critérios obrigatórios forem atendidos;
3. Erros impeditivos estiverem resolvidos;
4. Riscos residuais estiverem documentados;
5. Responsáveis pelas informações estiverem definidos;
6. Permissões estiverem validadas;
7. Integrações críticas estiverem funcionando;
8. Usuários-chave estiverem treinados;
9. O plano de suporte estiver definido;
10. O aceite funcional estiver registrado.

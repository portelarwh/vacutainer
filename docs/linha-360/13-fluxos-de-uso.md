# Linha 360° · Fluxos principais de uso e cenários operacionais

Estado: proposta · atualizado 2026-12-05

Parte 13 de 18 da [especificação funcional](../linha-360-especificacao.md) (§18).

## 18. Fluxos principais de uso e cenários operacionais

Esta seção define como o usuário deverá utilizar a Linha 360° nas principais situações operacionais.

Os fluxos deverão servir como referência para:

- Experiência do usuário;
- Protótipos;
- Desenvolvimento;
- Testes;
- Homologação;
- Treinamento;
- Demonstração da funcionalidade.

---

### 18.1 Criar o mapa inicial da linha

#### Pré-condições

- Usuário com permissão para editar o mapa;
- Linha cadastrada;
- Equipamentos cadastrados;
- Mapa ainda não publicado ou em fase de configuração.

#### Fluxo principal

1. O usuário acessa a Linha 360°;
2. Seleciona a linha;
3. Seleciona **Editar mapa**;
4. O sistema verifica se existe um mapa publicado;
5. O usuário escolhe uma das opções:
   - Carregar imagem da planta;
   - Criar mapa em branco;
   - Utilizar um mapa existente como referência;
6. O sistema cria um novo rascunho;
7. O usuário configura a imagem de fundo, quando aplicável;
8. O usuário cria as áreas produtivas;
9. O usuário posiciona os equipamentos;
10. O sistema executa as validações;
11. O usuário salva o rascunho;
12. O usuário envia para revisão;
13. O publicador revisa;
14. O mapa é publicado.

#### Resultado esperado

- Mapa publicado;
- Áreas válidas;
- Equipamentos posicionados;
- Histórico da publicação;
- Versão anterior preservada, quando existente.

---

### 18.2 Criar uma área produtiva por pontos

#### Pré-condições

- Modo de edição ativo;
- Rascunho disponível;
- Usuário com permissão para editar áreas.

#### Fluxo principal

1. O usuário seleciona **Criar área**;
2. Seleciona a categoria da área;
3. Clica no primeiro ponto;
4. Continua clicando para formar o perímetro;
5. O sistema conecta os pontos;
6. O usuário clica novamente no primeiro ponto;
7. O sistema fecha o polígono;
8. O sistema valida o formato;
9. O formulário da área é aberto;
10. O usuário informa nome, código, tipo e cor;
11. O sistema identifica os equipamentos dentro do polígono;
12. O usuário revisa os equipamentos encontrados;
13. O usuário confirma;
14. A área é salva no rascunho.

#### Fluxos alternativos

- O usuário utiliza o botão **Fechar área**;
- O usuário desfaz o último ponto;
- O usuário move um ponto antes de confirmar;
- O usuário cancela o desenho;
- O sistema identifica autointerseção;
- O sistema identifica sobreposição;
- O usuário corrige o polígono.

#### Resultado esperado

- Área válida;
- Polígono salvo;
- Equipamentos identificados;
- Vínculos pendentes ou confirmados;
- Alteração disponível no rascunho.

---

### 18.3 Alterar o perímetro de uma área

#### Fluxo principal

1. O usuário entra no modo de edição;
2. Seleciona a área;
3. Seleciona **Editar pontos**;
4. Move, adiciona ou remove vértices;
5. O sistema recalcula o polígono;
6. O sistema identifica equipamentos que entraram;
7. O sistema identifica equipamentos que saíram;
8. O sistema identifica registros abertos afetados;
9. O usuário revisa o impacto;
10. O usuário confirma a alteração;
11. O sistema salva no rascunho;
12. A alteração fica pendente de publicação.

#### Resultado esperado

Nenhum equipamento ou registro deverá mudar de área silenciosamente.

---

### 18.4 Posicionar um equipamento por arrastar e soltar

#### Pré-condições

- Equipamento cadastrado;
- Equipamento disponível na biblioteca;
- Usuário no modo de edição.

#### Fluxo principal

1. O usuário pesquisa o equipamento;
2. Arrasta o equipamento para o mapa;
3. As áreas válidas são destacadas;
4. O usuário solta o equipamento;
5. O sistema registra a coordenada;
6. O sistema identifica a área;
7. O sistema sugere o vínculo;
8. O usuário confirma;
9. O usuário ajusta tamanho e rotação, quando necessário;
10. O sistema salva a posição no rascunho.

#### Fluxos alternativos

- Equipamento solto fora de uma área;
- Equipamento sobreposto a outro;
- Equipamento já posicionado;
- Equipamento parcialmente sobre duas áreas;
- Equipamento bloqueado para edição.

#### Resultado esperado

- Equipamento posicionado;
- Área vinculada ou status sem área;
- Sobreposições tratadas;
- Histórico da alteração preservado.

---

### 18.5 Criar um problema diretamente no mapa

#### Pré-condições

- Usuário autorizado a criar problemas;
- Mapa publicado;
- Modo de consulta ativo.

#### Fluxo principal

1. O usuário seleciona um equipamento, área ou ponto;
2. Abre o menu de contexto;
3. Seleciona **Criar problema**;
4. O sistema abre o formulário;
5. Os campos de localização são preenchidos automaticamente;
6. O usuário informa título;
7. Informa descrição;
8. Seleciona categoria;
9. Define criticidade;
10. Adiciona evidências, quando necessário;
11. Define responsável ou fila;
12. Salva o problema;
13. O módulo oficial gera o identificador;
14. O problema aparece no mapa;
15. O painel lateral apresenta o registro.

#### Resultado esperado

- Problema criado no módulo oficial;
- Identificador preservado;
- Localização vinculada;
- Problema visível conforme filtros;
- Auditoria registrada.

---

### 18.6 Arrastar uma ordem de serviço para o equipamento

#### Pré-condições

- Ordem de serviço existente;
- Equipamento posicionado;
- Usuário autorizado a vincular a ordem.

#### Fluxo principal

1. O usuário abre a camada de Manutenção;
2. Pesquisa a ordem de serviço;
3. Arrasta a ordem;
4. Solta sobre o equipamento;
5. O sistema identifica linha, área e equipamento;
6. O vínculo proposto é apresentado;
7. O usuário confirma;
8. O sistema salva o vínculo espacial;
9. A ordem aparece sobre o equipamento;
10. O painel lateral apresenta os detalhes disponíveis.

#### Regras

- A ordem original não deverá ser duplicada;
- O identificador externo deverá ser preservado;
- O vínculo poderá ser removido sem excluir a ordem;
- A movimentação deverá manter histórico.

---

### 18.7 Criar e posicionar um checklist específico

#### Fluxo principal

1. O usuário seleciona um equipamento, área ou posto;
2. Seleciona **Associar checklist**;
3. Escolhe:
   - Selecionar checklist existente;
   - Criar novo checklist;
4. Define frequência;
5. Define data de início;
6. Define turno;
7. Define responsáveis;
8. Define prazo;
9. Confirma a localização;
10. Salva;
11. O checklist aparece no mapa;
12. O sistema agenda as execuções conforme a regra definida.

#### Resultado esperado

- Checklist vinculado;
- Localização definida;
- Agenda criada;
- Responsáveis definidos;
- Status disponível na camada de Checklists.

---

### 18.8 Tratar reprovação de checklist

#### Fluxo principal

1. O usuário executa o checklist;
2. Um item é reprovado;
3. O sistema solicita a classificação da reprovação;
4. O usuário adiciona evidência;
5. O sistema oferece:
   - Criar problema;
   - Criar ação;
   - Criar ordem de serviço;
   - Registrar desvio de qualidade;
6. O usuário seleciona uma opção;
7. O novo registro herda a localização;
8. O novo registro é vinculado ao checklist;
9. O mapa exibe os registros relacionados.

#### Resultado esperado

A reprovação não deverá permanecer apenas como resultado do checklist sem encaminhamento quando a regra exigir tratamento.

---

### 18.9 Consultar o OEE de um equipamento

#### Fluxo principal

1. O usuário seleciona o modo **OEE e perdas**;
2. Ativa a camada **OEE por equipamento**;
3. Seleciona o período;
4. Seleciona o turno;
5. Localiza o equipamento;
6. O mapa apresenta o OEE resumido;
7. O usuário seleciona o equipamento;
8. O painel lateral apresenta:
   - OEE;
   - Meta;
   - Disponibilidade;
   - Performance;
   - Qualidade;
   - Tendência;
   - Principais perdas;
   - Última atualização;
9. O usuário abre o Pareto;
10. Seleciona uma perda;
11. O sistema destaca os registros relacionados.

#### Resultado esperado

O usuário deverá compreender o resultado e seus principais fatores sem navegar por várias páginas.

---

### 18.10 Identificar a área mais crítica

#### Fluxo principal

1. O usuário ativa o mapa de calor;
2. Seleciona o indicador;
3. Seleciona o método:
   - Quantidade;
   - Impacto;
   - Índice ponderado;
4. Seleciona o nível **Área**;
5. Define o período;
6. Aplica filtros;
7. O sistema calcula a intensidade;
8. As áreas são coloridas;
9. O ranking é atualizado;
10. O usuário seleciona a primeira área;
11. O mapa enquadra o polígono;
12. O painel apresenta os fatores do resultado.

#### Resultado esperado

O sistema deverá mostrar:

- Área mais crítica;
- Valor;
- Critério;
- Registros de origem;
- Principais causas;
- Pendências;
- Comparação com o período anterior.

---

### 18.11 Comparar quantidade e impacto das falhas

#### Fluxo principal

1. O usuário seleciona a visualização por quantidade;
2. Identifica os equipamentos com mais ocorrências;
3. Alterna para visualização por impacto;
4. O mapa recalcula as intensidades;
5. O ranking é atualizado;
6. O usuário compara os resultados;
7. Seleciona os equipamentos relevantes;
8. Abre a comparação;
9. Analisa:
   - Quantidade de falhas;
   - Minutos de parada;
   - Perda de produção;
   - Perda de OEE;
   - Criticidade;
   - Recorrência.

#### Resultado esperado

O usuário deverá conseguir diferenciar:

- Equipamento com muitas falhas pequenas;
- Equipamento com poucas falhas de grande impacto;
- Equipamento com problema recorrente;
- Equipamento com maior perda total.

---

### 18.12 Alocar uma pessoa em um equipamento

#### Pré-condições

- Pessoa disponível;
- Equipamento posicionado;
- Requisitos mínimos configurados;
- Competências cadastradas;
- Usuário autorizado.

#### Fluxo principal

1. O usuário abre o modo **Pessoas e competências**;
2. Pesquisa a pessoa;
3. Arrasta a pessoa para o equipamento;
4. O sistema verifica disponibilidade;
5. Verifica conflitos;
6. Verifica competência;
7. Verifica validade;
8. Compara com o requisito mínimo;
9. Apresenta o resultado;
10. O usuário confirma;
11. A alocação é registrada;
12. A pessoa aparece no equipamento.

#### Fluxos alternativos

- Pessoa sem competência;
- Pessoa em treinamento;
- Habilitação vencida;
- Pessoa já alocada;
- Operação permitida com acompanhamento;
- Exceção autorizada com justificativa.

#### Resultado esperado

Nenhuma pessoa deverá ser considerada habilitada apenas por estar posicionada no equipamento.

---

### 18.13 Identificar lacunas de conhecimento

#### Fluxo principal

1. O usuário abre o modo **Pessoas e competências**;
2. Seleciona o turno;
3. Ativa a camada de cobertura;
4. O sistema compara requisitos e pessoas disponíveis;
5. Os equipamentos são classificados;
6. O usuário seleciona um equipamento em vermelho ou roxo;
7. O painel apresenta:
   - Requisitos;
   - Pessoas necessárias;
   - Pessoas habilitadas;
   - Pessoas alocadas;
   - Competências ausentes;
   - Habilitações vencidas;
   - Dependências críticas;
8. O usuário cria uma necessidade de treinamento;
9. Define pessoa, competência, nível desejado e prazo.

#### Resultado esperado

O sistema deverá transformar a lacuna identificada em uma ação de desenvolvimento rastreável.

---

### 18.14 Consultar todos os equipamentos de uma pessoa

#### Fluxo principal

1. O usuário pesquisa uma pessoa;
2. Abre o perfil operacional;
3. Seleciona **Visualizar no mapa**;
4. O sistema destaca os equipamentos relacionados;
5. A intensidade ou o marcador representa o nível;
6. O painel apresenta:
   - Tipo de competência;
   - Nível;
   - Validade;
   - Status;
   - Última avaliação;
7. O usuário filtra por competência;
8. O mapa atualiza os equipamentos.

#### Resultado esperado

O usuário deverá identificar rapidamente em quais equipamentos a pessoa pode operar, realizar setup, ajustar, inspecionar ou treinar.

---

### 18.15 Realocar uma pessoa durante o turno

#### Fluxo principal

1. O líder seleciona a pessoa alocada;
2. Seleciona **Realocar**;
3. Arrasta para outro equipamento;
4. O sistema verifica o novo requisito;
5. Verifica conflito;
6. Verifica impacto da retirada no equipamento anterior;
7. Apresenta:
   - Cobertura anterior;
   - Nova cobertura;
   - Riscos;
8. O líder confirma;
9. O sistema encerra a alocação anterior;
10. Cria a nova alocação;
11. Registra data e hora;
12. Atualiza os dois equipamentos.

#### Resultado esperado

O sistema deverá avaliar tanto o equipamento de destino quanto o equipamento que perdeu a pessoa.

---

### 18.16 Pesquisar e localizar um registro

#### Fluxo principal

1. O usuário utiliza a pesquisa global;
2. Digita código, nome ou número;
3. O sistema agrupa resultados por tipo;
4. O usuário seleciona o resultado;
5. A camada necessária é ativada;
6. O mapa centraliza o ponto;
7. O item recebe destaque;
8. O painel lateral é aberto.

#### Fluxo alternativo

Se o registro não possuir posição:

1. O sistema informa que não existe localização;
2. Um usuário autorizado seleciona **Vincular ao mapa**;
3. Seleciona equipamento, área ou ponto;
4. Confirma;
5. O vínculo é criado.

---

### 18.17 Analisar pendências de uma área

#### Fluxo principal

1. O usuário seleciona uma área;
2. Abre o resumo;
3. Seleciona **Pendências**;
4. O sistema apresenta:
   - Problemas abertos;
   - Problemas sem responsável;
   - Ordens de serviço vencidas;
   - Ações vencidas;
   - Checklists atrasados;
   - Treinamentos pendentes;
   - Competências vencidas;
5. O usuário ordena por prioridade;
6. Seleciona um item;
7. O mapa destaca a localização;
8. O painel apresenta os detalhes.

#### Resultado esperado

As pendências deverão estar relacionadas ao local e aos registros oficiais.

---

### 18.18 Comparar antes e depois de uma ação

#### Fluxo principal

1. O usuário seleciona uma ação concluída;
2. Seleciona **Analisar efetividade**;
3. O sistema identifica a data de conclusão;
4. O usuário define os períodos anterior e posterior;
5. Seleciona o indicador:
   - Falhas;
   - Paradas;
   - OEE;
   - Scrap;
   - Recorrência;
   - Custo;
6. O sistema compara os períodos;
7. Apresenta valores e variações;
8. Exibe os registros associados;
9. O usuário classifica a ação como:
   - Efetiva;
   - Parcialmente efetiva;
   - Sem efeito comprovado;
   - Ainda sem dados suficientes.

#### Resultado esperado

A conclusão da ação não deverá ser considerada automaticamente como evidência de melhora.

---

### 18.19 Publicar uma nova versão do mapa

#### Fluxo principal

1. O editor conclui as alterações;
2. Seleciona **Validar rascunho**;
3. O sistema verifica:
   - Polígonos;
   - Sobreposições;
   - Equipamentos duplicados;
   - Equipamentos sem área;
   - Vínculos inconsistentes;
   - Elementos fora do mapa;
4. O editor corrige erros;
5. Envia para revisão;
6. O publicador compara com a versão atual;
7. Revisa a lista de alterações;
8. Informa o motivo;
9. Aprova;
10. O sistema publica a nova versão;
11. A versão anterior é arquivada;
12. A auditoria é registrada.

#### Resultado esperado

Usuários em modo de consulta deverão visualizar somente a versão publicada.

---

### 18.20 Restaurar uma versão anterior

#### Fluxo principal

1. O usuário autorizado abre o histórico;
2. Seleciona uma versão;
3. Compara com a atual;
4. Seleciona **Criar rascunho a partir desta versão**;
5. Informa a justificativa;
6. O sistema cria um novo rascunho;
7. Executa validações;
8. O usuário revisa;
9. Envia para publicação;
10. A nova versão é publicada.

#### Resultado esperado

A restauração não deverá apagar versões posteriores nem alterar diretamente o mapa publicado.

---

### 18.21 Operação durante falha de integração

#### Fluxo principal

1. Uma fonte deixa de atualizar;
2. O sistema mantém o último dado válido;
3. A camada é marcada como desatualizada;
4. A última atualização é exibida;
5. O usuário continua utilizando as demais funções;
6. Registros manuais autorizados são identificados como contingência;
7. As operações pendentes são armazenadas;
8. A integração retorna;
9. O sistema sincroniza;
10. Duplicidades são verificadas;
11. O status volta ao normal.

#### Resultado esperado

Uma falha isolada não deverá tornar toda a Linha 360° indisponível.

---

### 18.22 Uso em reunião de gestão da linha

#### Fluxo principal

1. O líder abre a Linha 360° em tela cheia;
2. Seleciona o turno ou período;
3. Abre a Visão geral;
4. Revisa:
   - OEE;
   - Produção;
   - Paradas;
   - Problemas críticos;
   - Ordens de serviço;
   - Ações;
   - Checklists;
   - Cobertura de pessoas;
5. Seleciona a área mais crítica;
6. Abre os registros de origem;
7. Define ou atualiza responsáveis;
8. Define prazos;
9. Registra novas ações;
10. Salva uma visualização ou compartilha o link interno.

#### Resultado esperado

A reunião deverá utilizar os registros oficiais e gerar ações claras, responsáveis e prazos diretamente relacionados ao mapa.

---

### 18.23 Uso no início do turno

#### Fluxo principal

1. A liderança seleciona o turno;
2. Consulta o status dos equipamentos;
3. Verifica paradas em andamento;
4. Verifica ordens abertas;
5. Verifica problemas críticos;
6. Verifica checklists previstos;
7. Verifica pessoas disponíveis;
8. Verifica cobertura por equipamento;
9. Realiza ajustes de alocação;
10. Confirma a equipe;
11. Salva o estado inicial do turno, quando aplicável.

#### Resultado esperado

A linha deverá iniciar o turno com os principais riscos, pendências e lacunas identificados.

---

### 18.24 Uso no encerramento do turno

#### Fluxo principal

1. A liderança seleciona o turno encerrado;
2. Revisa:
   - Produção;
   - OEE;
   - Paradas;
   - Problemas;
   - Ordens de serviço;
   - Ações;
   - Checklists;
   - Desvios de qualidade;
   - Riscos de segurança;
3. Identifica registros sem responsável;
4. Identifica registros sem localização;
5. Atualiza pendências;
6. Registra observações para o próximo turno;
7. Gera ou compartilha o resumo;
8. Encerra a passagem de turno.

#### Resultado esperado

O próximo turno deverá receber uma visão objetiva das condições da linha e das pendências em aberto.

---

### 18.25 Regras gerais dos fluxos

Todos os fluxos deverão:

1. Respeitar as permissões;

2. Preservar o contexto do mapa;

3. Evitar navegação desnecessária;

4. Utilizar dados oficiais;

5. Registrar auditoria;

6. Informar o resultado da operação;

7. Preservar o trabalho em caso de falha recuperável;

8. Evitar duplicidade;

9. Diferenciar dado ausente de zero;

10. Manter o vínculo espacial;

11. Preservar o histórico;

12. Funcionar em desktop e, quando aplicável, em tablet;

13. Apresentar alternativas ao arrastar e soltar;

14. Permitir retorno à visualização anterior;

15. Exibir mensagens objetivas em caso de bloqueio ou exceção.
    ## 19. Relatórios, exportações e compartilhamento

A Linha 360° deverá permitir transformar a situação visual da linha em relatórios operacionais, registros de passagem de turno, materiais para reuniões e análises gerenciais.

Os relatórios deverão utilizar os mesmos:

- Dados;
- Indicadores;
- Filtros;
- Períodos;
- Regras de cálculo;
- Permissões;
- Fontes oficiais;
- Critérios de atualização utilizados na tela.

Nenhum relatório deverá apresentar valores diferentes da Linha 360° para o mesmo período, filtro e regra de cálculo.

---

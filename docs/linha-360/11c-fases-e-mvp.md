# Linha 360° · Fases de implementação, MVP e prioridades

Estado: proposta · atualizado 2026-12-05

Parte 11c de 18 da [especificação funcional](../linha-360-especificacao.md) (§16).

## 16. Fases de implementação e priorização

A implementação da Linha 360° deverá ser realizada em fases para reduzir risco, permitir validações intermediárias e evitar que funcionalidades avançadas sejam construídas antes da estabilização da base espacial.

Cada fase deverá ser validada antes do início da fase seguinte.

---

### 16.1 Fase 1 — Mapa e estrutura espacial

> Atualização (2026-12-05): já existem a planta SVG, as áreas em polígono, os postos, os checklists, as fotos, as camadas ITP, Utilização e Estado, os Formulários A4 e a Limpeza em 3 níveis (ver [FUNCIONALIDADES](../FUNCIONALIDADES.md) e [ESCOPO-EQUIPAMENTOS](../ESCOPO-EQUIPAMENTOS.md)). **Não existem:** publicar versão do mapa, histórico de versões, mapa de calor e competências. Estas fases e o MVP abaixo são o desenho original.

#### Objetivo

Criar a base visual e estrutural necessária para representar a linha, suas áreas e seus equipamentos.

#### Escopo

- Abrir a aba Linha 360°;
- Carregar uma imagem da planta;
- Criar mapa em branco;
- Navegar pelo mapa;
- Aplicar zoom;
- Utilizar modo tela cheia;
- Criar áreas por pontos;
- Fechar o polígono clicando no primeiro ponto;
- Criar áreas por comando de fechamento;
- Editar os pontos do polígono;
- Nomear e classificar áreas;
- Definir cores;
- Identificar equipamentos dentro da área;
- Posicionar equipamentos por arrastar e soltar;
- Posicionar equipamentos por formulário;
- Mover, redimensionar e girar equipamentos;
- Salvar alterações como rascunho;
- Publicar uma versão;
- Consultar histórico básico de versões.

#### Resultado esperado

Ao final da Fase 1, deverá existir um mapa navegável contendo:

- Imagem ou fundo da linha;
- Áreas produtivas;
- Equipamentos posicionados;
- Vínculos entre equipamentos e áreas;
- Separação entre consulta e edição;
- Rascunho e versão publicada.

#### Fora do escopo desta fase

- Mapa de calor avançado;
- Competências;
- Alocação de pessoas;
- Cálculo de cobertura;
- Comparações avançadas;
- Recomendações automáticas;
- Inteligência preditiva.

---

### 16.2 Fase 2 — Registros operacionais no mapa

#### Objetivo

Transformar o mapa em uma interface ativa para lançamento e consulta de informações operacionais.

#### Escopo

- Criar problema pelo mapa;
- Vincular problema existente;
- Criar ordem de serviço ou solicitação;
- Vincular ordem de serviço existente;
- Criar ação;
- Vincular ação existente;
- Criar e posicionar checklist;
- Vincular checklist existente;
- Criar observação;
- Adicionar foto;
- Criar ponto de inspeção;
- Criar desvio de qualidade;
- Criar risco de segurança;
- Posicionar registros por arrastar e soltar;
- Posicionar registros por formulário;
- Agrupar registros próximos;
- Exibir painel lateral de detalhes;
- Criar menu de contexto;
- Implementar pesquisa global;
- Aplicar filtros básicos.

#### Resultado esperado

Ao final da Fase 2, o usuário deverá conseguir:

- Selecionar um equipamento;
- Consultar registros relacionados;
- Criar um registro no local selecionado;
- Arrastar um registro existente para o mapa;
- Localizar problemas, ordens de serviço e checklists;
- Navegar até o ponto correspondente;
- Consultar informações sem sair da Linha 360°.

#### Dependências

- Cadastros oficiais disponíveis;
- Identificadores únicos;
- Formulários dos módulos de origem;
- Regras de permissão;
- Estrutura básica de auditoria.

---

### 16.3 Fase 3 — OEE, indicadores e mapa de calor

#### Objetivo

Transformar os registros e indicadores em uma visão visual de desempenho e criticidade.

#### Escopo

- Exibir OEE por equipamento;
- Exibir meta;
- Exibir Disponibilidade, Performance e Qualidade;
- Diferenciar OEE próprio de OEE herdado;
- Mostrar tendência;
- Mostrar status operacional;
- Criar mapa de calor por quantidade;
- Criar mapa de calor por impacto;
- Criar índice ponderado de criticidade;
- Exibir mapa de calor por área;
- Exibir mapa de calor por equipamento;
- Exibir mapa de calor por ponto;
- Criar rankings;
- Criar cards;
- Criar resumo por área;
- Criar resumo por equipamento;
- Comparar períodos;
- Salvar visualizações.

#### Resultado esperado

Ao final da Fase 3, o usuário deverá conseguir responder:

- Qual área está mais crítica;
- Qual equipamento está gerando maior impacto;
- Onde estão concentradas as perdas;
- Qual equipamento está abaixo da meta;
- Qual componente do OEE está provocando a perda;
- Quais registros formaram o resultado;
- Como o período atual se compara ao anterior.

#### Dependências

- Fonte oficial de OEE;
- Metas cadastradas;
- Paradas vinculadas aos equipamentos;
- Dados de produção;
- Critérios de criticidade;
- Regras de normalização;
- Qualidade mínima dos dados.

---

### 16.4 Fase 4 — Pessoas, alocação e competências

#### Objetivo

Incorporar a força de trabalho e o conhecimento técnico à gestão espacial da linha.

#### Escopo

- Visualizar pessoas disponíveis;
- Alocar pessoa em linha, área, equipamento ou posto;
- Realocar pessoa;
- Registrar vigência da alocação;
- Cadastrar competência por equipamento;
- Cadastrar competência por tipo;
- Utilizar níveis de 0 a 5;
- Registrar avaliação e validade;
- Exibir competências vencidas;
- Definir requisitos mínimos por equipamento;
- Calcular cobertura;
- Identificar lacunas;
- Identificar dependência crítica;
- Criar matriz de conhecimento;
- Consultar equipamentos por pessoa;
- Consultar pessoas por equipamento;
- Criar necessidade de treinamento;
- Criar plano de desenvolvimento.

#### Resultado esperado

Ao final da Fase 4, o sistema deverá permitir identificar:

- Quem está em cada equipamento;
- Quem pode operar cada máquina;
- Quem pode realizar setup;
- Onde falta cobertura;
- Onde existe dependência de uma única pessoa;
- Quais pessoas estão em treinamento;
- Quais competências estão vencidas;
- Quais treinamentos devem ser priorizados.

#### Dependências

- Cadastro oficial de pessoas;
- Estrutura de turnos;
- Regras de competência;
- Avaliadores definidos;
- Requisitos mínimos por equipamento;
- Permissões para dados de pessoas.

---

### 16.5 Fase 5 — Gestão avançada e inteligência operacional

#### Objetivo

Utilizar os dados integrados para priorização, comparação e suporte à tomada de decisão.

#### Escopo

- Comparar áreas;
- Comparar equipamentos semelhantes;
- Comparar turnos;
- Comparar antes e depois de uma intervenção;
- Correlacionar problemas, ordens de serviço, OEE e competências;
- Identificar recorrências;
- Identificar concentração anormal de eventos;
- Criar alertas avançados;
- Criar recomendações de priorização;
- Criar visualização histórica;
- Reproduzir evolução no tempo;
- Criar indicadores de efetividade das ações;
- Criar análises de risco operacional;
- Criar visão executiva;
- Gerar relatórios programados.

#### Resultado esperado

Ao final da Fase 5, a Linha 360° deverá apoiar decisões como:

- Qual equipamento deve ser tratado primeiro;
- Qual perda apresenta maior impacto;
- Qual ação produziu resultado;
- Qual área está aumentando sua criticidade;
- Qual turno precisa de reforço;
- Qual treinamento reduz maior risco operacional;
- Onde existe recorrência sem solução definitiva.

#### Condição para iniciar

A Fase 5 somente deverá começar após:

- Estabilização das integrações;
- Validação da qualidade dos dados;
- Uso consistente das fases anteriores;
- Definição dos responsáveis;
- Validação das regras de cálculo;
- Existência de histórico suficiente.

---

### 16.6 Produto mínimo viável

O produto mínimo viável deverá incluir as Fases 1 e 2.

O MVP deverá permitir:

1. Carregar ou criar o mapa;
2. Criar áreas por pontos;
3. Fechar e editar polígonos;
4. Identificar equipamentos dentro das áreas;
5. Posicionar equipamentos;
6. Salvar rascunho;
7. Publicar uma versão;
8. Selecionar equipamentos;
9. Criar problemas;
10. Vincular ordens de serviço;
11. Posicionar checklists;
12. Criar ações;
13. Criar registros por formulário;
14. Posicionar registros por arrastar e soltar;
15. Pesquisar equipamentos e registros;
16. Aplicar filtros básicos;
17. Consultar detalhes pelo painel lateral;
18. Manter histórico das alterações.

O MVP deverá ser validado com usuários reais antes da implementação das funcionalidades avançadas.

---

### 16.7 Protótipo inicial

Superado (2026-12-05): a planta real da linha já existe; não há protótipo a fazer.

---


### 16.8 Ordem técnica recomendada

Utilizar a seguinte ordem de construção:

1. Modelo de coordenadas;
2. Imagem de fundo;
3. Navegação, zoom e enquadramento;
4. Polígonos;
5. Cadastro de áreas;
6. Posicionamento de equipamentos;
7. Vinculação automática entre equipamento e área;
8. Rascunho;
9. Publicação e versões;
10. Painel de detalhes;
11. Biblioteca de elementos;
12. Arrastar e soltar;
13. Registros no mapa;
14. Pesquisa;
15. Filtros;
16. Camadas;
17. OEE;
18. Mapa de calor;
19. Pessoas;
20. Competências;
21. Cobertura;
22. Comparações;
23. Alertas;
24. Inteligência operacional.

Essa ordem deverá ser ajustada somente quando houver dependência técnica ou operacional documentada.

---

### 16.9 Validação por fase

Cada fase deverá possuir:

- Escopo aprovado;
- Protótipo ou demonstração;
- Critérios de aceite;
- Casos de teste;
- Responsáveis pela validação;
- Registro dos problemas encontrados;
- Correção dos erros impeditivos;
- Aprovação formal;
- Documentação atualizada;
- Treinamento necessário.

Não avançar para a fase seguinte com erros estruturais não resolvidos.

---

### 16.10 Prioridades

Utilizar a seguinte classificação:

#### Prioridade P0 — Obrigatória para funcionamento

- Abrir o mapa;
- Criar áreas;
- Posicionar equipamentos;
- Salvar e publicar;
- Manter os vínculos;
- Garantir permissões;
- Evitar perda de dados.

#### Prioridade P1 — Obrigatória para o MVP

- Criar registros pelo mapa;
- Arrastar e soltar;
- Pesquisa;
- Filtros;
- Painel lateral;
- Histórico;
- Integração com módulos de origem.

#### Prioridade P2 — Gestão de desempenho

- OEE por equipamento;
- Mapa de calor;
- Cards;
- Rankings;
- Comparações;
- Indicadores por área.

#### Prioridade P3 — Pessoas e competências

- Alocação;
- Níveis de conhecimento;
- Requisitos mínimos;
- Cobertura;
- Matriz;
- Treinamentos.

#### Prioridade P4 — Inteligência avançada

- Correlações;
- Recomendações;
- Alertas avançados;
- Análises preditivas;
- Reprodução histórica;
- Relatórios programados.

---

### 16.11 Itens que não deverão bloquear o MVP

Não deverão bloquear a entrega inicial:

- Inteligência artificial;
- Recomendações automáticas;
- Análise preditiva;
- Simulação avançada;
- Reprodução completa da linha do tempo;
- Relatórios executivos avançados;
- Comparação entre várias plantas;
- Aplicativo móvel dedicado;
- Representação tridimensional;
- Realidade aumentada.

Esses itens poderão ser avaliados após a comprovação de uso e valor das funcionalidades principais.

---

### 16.12 Indicadores de sucesso da implantação

Após a implantação, acompanhar:

- Percentual de equipamentos posicionados;
- Percentual de áreas cadastradas;
- Percentual de registros com localização;
- Usuários ativos;
- Frequência de uso;
- Tempo médio para localizar um problema;
- Tempo médio para criar um registro;
- Quantidade de problemas criados pelo mapa;
- Quantidade de ordens vinculadas;
- Redução de registros sem localização;
- Uso do mapa de calor;
- Uso da visão de OEE;
- Cobertura da matriz de conhecimento;
- Redução de equipamentos sem cobertura;
- Satisfação dos usuários.

As metas deverão ser definidas após a medição da situação inicial.

# Linha 360° · Exportações e relatórios

Estado: proposta · atualizado 2026-12-05

Parte 14 de 18 da [especificação funcional](../linha-360-especificacao.md) (§19).

### 19.1 Objetivos

A funcionalidade deverá permitir:

- Registrar a condição da linha em determinado momento;
- Compartilhar problemas e prioridades;
- Apoiar reuniões operacionais;
- Apoiar passagem de turno;
- Apresentar resultados para supervisão e gestão;
- Exportar informações para análises complementares;
- Distribuir relatórios programados;
- Preservar os filtros utilizados;
- Manter rastreabilidade sobre os dados apresentados.

---

### 19.2 Tipos de saída

A Linha 360° deverá permitir gerar:

- Imagem da visão atual;
- Relatório em PDF;
- Planilha em Excel;
- Arquivo CSV;
- Lista de registros;
- Resumo por área;
- Resumo por equipamento;
- Relatório de OEE e perdas;
- Relatório de problemas;
- Relatório de manutenção;
- Relatório de checklists;
- Relatório de pessoas e competências;
- Relatório de passagem de turno;
- Relatório executivo;
- Link interno compartilhável;
- Impressão da tela.

As opções disponíveis deverão respeitar as permissões do usuário.

---

### 19.3 Captura da visão atual

O usuário deverá conseguir exportar a visualização atual do mapa.

A captura deverá considerar:

- Linha selecionada;
- Modo de visualização;
- Período;
- Turno;
- Filtros ativos;
- Camadas visíveis;
- Zoom;
- Área enquadrada;
- Mapa de calor;
- Elementos destacados;
- Legenda;
- Data e hora da geração;
- Data e hora da última atualização dos dados.

O usuário poderá escolher:

- Exportar somente o mapa;
- Exportar mapa e cards;
- Exportar mapa, cards e rankings;
- Exportar a tela completa;
- Exportar a área selecionada.

Informações abertas em painéis laterais deverão ser incluídas somente quando o usuário selecionar essa opção.

---

### 19.4 Exportação em PDF

O PDF deverá possuir estrutura padronizada:

1. Título;
2. Linha;
3. Planta ou unidade;
4. Período;
5. Turno;
6. Filtros;
7. Data e hora da geração;
8. Última atualização dos dados;
9. Mapa;
10. Legenda;
11. Cards principais;
12. Rankings;
13. Pendências;
14. Observações;
15. Fontes dos dados.

O PDF deverá permitir selecionar:

- Orientação retrato;
- Orientação paisagem;
- Tamanho de página;
- Inclusão do mapa;
- Inclusão de indicadores;
- Inclusão de registros detalhados;
- Inclusão de evidências;
- Inclusão de dados de pessoas, conforme permissão.

O conteúdo não deverá ser cortado ou ficar ilegível durante a impressão.

---

### 19.5 Exportação em Excel

A exportação em Excel deverá organizar os dados em abas.

Estrutura recomendada:

#### Aba Resumo

- Linha;
- Período;
- Turno;
- Indicadores;
- Metas;
- Tendências;
- Filtros aplicados;
- Atualização dos dados.

#### Aba Áreas

- Área;
- Tipo;
- Equipamentos;
- OEE;
- Paradas;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Cobertura de conhecimento;
- Índice de criticidade.

#### Aba Equipamentos

- Código;
- Nome;
- Área;
- Status;
- OEE;
- Meta;
- Disponibilidade;
- Performance;
- Qualidade;
- Minutos de parada;
- Problemas;
- Ordens de serviço;
- Cobertura de conhecimento.

#### Aba Registros

- Tipo;
- Identificador;
- Título;
- Linha;
- Área;
- Equipamento;
- Criticidade;
- Status;
- Responsável;
- Data de abertura;
- Prazo;
- Origem;
- Localização no mapa.

#### Aba Pessoas e competências

Disponível somente mediante permissão:

- Pessoa;
- Função;
- Turno;
- Área;
- Equipamento;
- Competência;
- Nível;
- Status;
- Validade;
- Cobertura.

#### Aba Parâmetros

- Período;
- Filtros;
- Regras de cálculo;
- Método do mapa de calor;
- Normalização;
- Fonte;
- Data da atualização;
- Data da exportação.

A exportação deverá manter valores numéricos como números, evitando gravá-los apenas como texto.

---

### 19.6 Exportação em CSV

O CSV deverá ser utilizado para exportações tabulares simples.

O usuário deverá selecionar o conjunto de dados:

- Equipamentos;
- Áreas;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Pessoas;
- Competências;
- Paradas;
- Indicadores;
- Registros espaciais.

O arquivo deverá informar:

- Codificação utilizada;
- Separador;
- Formato de data;
- Unidade dos indicadores;
- Campos exportados;
- Filtros aplicados.

Dados restritos deverão ser removidos conforme a permissão.

---

### 19.7 Relatório de passagem de turno

O relatório deverá apresentar:

- Linha;
- Turno encerrado;
- Próximo turno;
- Responsável pelo preenchimento;
- Produção realizada;
- Meta;
- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Principais paradas;
- Problemas críticos;
- Equipamentos indisponíveis;
- Ordens de serviço abertas;
- Ações pendentes;
- Checklists não executados;
- Desvios de qualidade;
- Riscos de segurança;
- Pessoas e cobertura;
- Observações para o próximo turno.

O relatório deverá permitir:

- Preenchimento automático com os dados disponíveis;
- Inclusão de observação manual;
- Definição de prioridade;
- Definição de responsável;
- Confirmação de recebimento pelo próximo turno;
- Consulta do histórico.

O relatório não deverá substituir os registros oficiais. Problemas, ações e ordens deverão estar vinculados aos respectivos módulos.

---

### 19.8 Relatório para reunião de gestão

O relatório da reunião deverá priorizar:

- Resultado do período;
- Comparação com a meta;
- Tendência;
- Área mais crítica;
- Equipamento com maior impacto;
- Principais perdas;
- Problemas recorrentes;
- Problemas críticos;
- Ordens de serviço prioritárias;
- Ações vencidas;
- Checklists reprovados;
- Desvios de qualidade;
- Riscos de segurança;
- Lacunas de conhecimento;
- Decisões;
- Responsáveis;
- Prazos.

Durante a reunião, deverá ser possível criar ou atualizar ações diretamente nos registros oficiais.

O relatório deverá apresentar claramente:

- O que exige decisão;
- O que exige acompanhamento;
- O que está vencido;
- O que melhorou;
- O que piorou;
- Quem é o responsável;
- Qual é o prazo.

---

### 19.9 Relatório executivo

O relatório executivo deverá apresentar uma visão resumida, evitando excesso de detalhes operacionais.

Conteúdo recomendado:

- OEE;
- Produção;
- Perdas;
- Scrap;
- Disponibilidade da linha;
- Principais riscos;
- Áreas críticas;
- Tendência;
- Impacto financeiro, quando disponível;
- Ações prioritárias;
- Evolução das ações;
- Cobertura de conhecimento;
- Comparação entre períodos;
- Principais conclusões.

Os detalhes deverão estar disponíveis por referência ou anexo, sem sobrecarregar a página principal.

---

### 19.10 Relatório de OEE e perdas

O relatório deverá apresentar:

- OEE da linha;
- OEE por equipamento;
- Meta;
- Disponibilidade;
- Performance;
- Qualidade;
- Tendência;
- Pareto de perdas;
- Minutos de parada;
- Microparadas;
- Perda de velocidade;
- Scrap;
- Produção perdida;
- Equipamentos abaixo da meta;
- Principais causas;
- Problemas relacionados;
- Ações relacionadas.

O relatório deverá diferenciar:

- OEE próprio;
- OEE herdado;
- Equipamento sem medição;
- Dado ausente;
- Equipamento fora do cálculo.

---

### 19.11 Relatório de manutenção

O relatório deverá apresentar:

- Equipamentos em manutenção;
- Ordens abertas;
- Ordens vencidas;
- Ordens prioritárias;
- Backlog;
- Falhas recorrentes;
- MTTR;
- MTBF;
- Equipamentos aguardando peças;
- Manutenções planejadas;
- Tempo de indisponibilidade;
- Problemas relacionados;
- Impacto no OEE;
- Responsáveis;
- Prazos.

O usuário deverá conseguir filtrar por:

- Corretiva;
- Preventiva;
- Preditiva;
- Emergencial;
- Planejada;
- Área;
- Equipamento;
- Prioridade;
- Responsável;
- Status.

---

### 19.12 Relatório de checklists

O relatório deverá apresentar:

- Checklists previstos;
- Checklists executados;
- Checklists atrasados;
- Taxa de realização;
- Itens reprovados;
- Problemas gerados;
- Ações geradas;
- Ordens de serviço geradas;
- Áreas com maior reprovação;
- Equipamentos com maior reprovação;
- Responsáveis;
- Frequências;
- Tendência de conformidade.

O relatório deverá permitir acessar os registros originados pelas reprovações.

---

### 19.13 Relatório de pessoas e competências

Disponível somente para usuários autorizados.

O relatório deverá apresentar:

- Pessoas por turno;
- Pessoas por área;
- Pessoas por equipamento;
- Competências por pessoa;
- Competências por equipamento;
- Níveis de conhecimento;
- Competências vencidas;
- Competências próximas do vencimento;
- Equipamentos sem cobertura;
- Dependências críticas;
- Pessoas em treinamento;
- Planos de capacitação;
- Cobertura por turno;
- Polivalência.

O relatório não deverá apresentar informações pessoais sem relação direta com a atividade profissional.

---

### 19.14 Link interno compartilhável

O usuário deverá conseguir gerar um link que preserve:

- Mapa;
- Linha;
- Modo de visualização;
- Período;
- Turno;
- Filtros;
- Camadas;
- Zoom;
- Posição;
- Elemento selecionado;
- Indicador do mapa de calor;
- Comparação ativa.

Ao abrir o link:

1. O sistema deverá verificar a autenticação;
2. Verificar as permissões;
3. Aplicar os filtros permitidos;
4. Ocultar dados não autorizados;
5. Informar quando a visualização não estiver mais disponível;
6. Manter os dados atualizados, salvo quando o link representar uma captura histórica.

O link não deverá permitir acesso público sem autorização específica.

---

### 19.15 Diferença entre link dinâmico e captura histórica

O sistema deverá oferecer dois tipos de compartilhamento.

#### Link dinâmico

Apresenta os dados atualizados conforme:

- Período;
- Filtros;
- Permissões;
- Fontes atuais.

#### Captura histórica

Preserva a condição no momento da geração:

- Valores;
- Mapa;
- Indicadores;
- Versão do mapa;
- Filtros;
- Data e hora;
- Fontes;
- Última atualização.

O tipo deverá ser informado claramente ao usuário.

---

### 19.16 Relatórios programados

Usuários autorizados poderão programar relatórios.

Configurações mínimas:

- Tipo de relatório;
- Linha;
- Período;
- Turno;
- Filtros;
- Formato;
- Frequência;
- Horário;
- Destinatários;
- Data de início;
- Data de término;
- Status.

Frequências possíveis:

- Por turno;
- Diária;
- Semanal;
- Mensal;
- Personalizada.

O sistema deverá registrar:

- Execuções;
- Envios;
- Falhas;
- Destinatários;
- Arquivo gerado;
- Data e hora;
- Usuário responsável pela configuração.

---

### 19.17 Destinatários e permissões

Um relatório não deverá enviar dados que o destinatário não está autorizado a consultar.

O sistema deverá verificar:

- Perfil do destinatário;
- Linha permitida;
- Informações de pessoas;
- Dados de qualidade restritos;
- Dados de segurança restritos;
- Documentos;
- Evidências;
- Indicadores financeiros.

Se um relatório possuir destinatários com permissões diferentes, o sistema deverá:

- Gerar versões adequadas; ou
- Utilizar o nível mais restritivo; ou
- Bloquear a configuração e explicar o conflito.

---

### 19.18 Exportação do mapa de calor

A exportação deverá incluir:

- Indicador;
- Método de cálculo;
- Nível espacial;
- Período;
- Filtros;
- Normalização;
- Escala;
- Intervalos;
- Legenda;
- Fonte;
- Última atualização;
- Valores por área ou equipamento.

Uma imagem do mapa de calor sem legenda, período e indicador não deverá ser considerada uma exportação válida.

---

### 19.19 Evidências e anexos

O usuário poderá optar por incluir evidências nos relatórios detalhados.

Exemplos:

- Fotos;
- Comentários;
- Documentos;
- Imagens do problema;
- Evidência de conclusão;
- Resultado de checklist.

Regras:

- Respeitar permissões;
- Evitar arquivos muito grandes;
- Utilizar miniaturas;
- Identificar o registro de origem;
- Informar quando o anexo não estiver disponível;
- Não duplicar o arquivo no armazenamento.

---

### 19.20 Identificação obrigatória da exportação

Toda exportação deverá registrar e, quando aplicável, apresentar:

- Nome do relatório;
- Linha;
- Planta;
- Período;
- Turno;
- Filtros;
- Usuário que gerou;
- Data e hora;
- Fonte;
- Última atualização;
- Versão do mapa;
- Regra de cálculo;
- Status dos dados;
- Identificador da exportação.

Isso deverá permitir reproduzir ou auditar o resultado.

---

### 19.21 Nomenclatura dos arquivos

Utilizar um padrão consistente.

Exemplo:

    Linha360_[Linha]_[TipoRelatorio]_[Periodo]_[DataGeracao]

Exemplo de arquivo:

    Linha360_Vacutainer_PassagemTurno_2026-11-16_Turno2.pdf

Caracteres inválidos deverão ser removidos automaticamente.

---

### 19.22 Auditoria das exportações

O sistema deverá registrar:

- Usuário;
- Data e hora;
- Tipo de relatório;
- Formato;
- Linha;
- Período;
- Filtros;
- Quantidade de registros;
- Destino;
- Resultado;
- Identificador do arquivo;
- Compartilhamento realizado.

Exportações contendo dados restritos deverão possuir nível de auditoria reforçado.

---

### 19.23 Limites de volume

Quando a exportação ultrapassar o limite definido:

1. O sistema deverá informar o volume;
2. Recomendar redução do período ou aplicação de filtros;
3. Permitir processamento em segundo plano;
4. Informar o andamento;
5. Comunicar a conclusão;
6. Disponibilizar o arquivo por período limitado;
7. Registrar falhas;
8. Evitar travar a tela.

O sistema não deverá gerar arquivos incompletos sem informar o usuário.

---

### 19.24 Falhas na geração

Quando ocorrer falha:

- Informar qual relatório falhou;
- Preservar a configuração;
- Permitir nova tentativa;
- Evitar geração duplicada;
- Registrar o erro;
- Informar se algum arquivo foi criado;
- Impedir o compartilhamento de arquivo incompleto.

---

### 19.25 Impressão

A versão para impressão deverá:

- Remover controles desnecessários;
- Ajustar a orientação;
- Manter título e identificação;
- Incluir filtros;
- Incluir legenda;
- Preservar cores com contraste;
- Manter valores numéricos;
- Evitar cortes;
- Identificar a data de geração;
- Identificar dados desatualizados.

A impressão direta deverá ser considerada uma opção rápida, não substituindo relatórios estruturados.

---

### 19.26 Critérios de aceite

A funcionalidade será aceita quando:

1. O usuário conseguir exportar a visão atual;

2. O mapa exportado preservar os elementos visíveis;

3. A legenda estiver disponível;

4. Os filtros estiverem identificados;

5. O período e o turno estiverem identificados;

6. O PDF estiver legível;

7. O Excel separar os conjuntos de dados em abas;

8. Valores numéricos forem exportados como números;

9. As permissões forem respeitadas;

10. Dados restritos não forem expostos;

11. Links internos preservarem o contexto;

12. Links verificarem autenticação e autorização;

13. Relatórios programados registrarem execução;

14. Falhas de geração forem informadas;

15. Exportações forem auditadas;

16. Dados ausentes forem diferentes de zero;

17. O status de atualização estiver disponível;

18. O relatório de passagem de turno permitir observações e confirmação;

19. O relatório da reunião apresentar responsáveis e prazos;

20. O usuário conseguir acessar os registros de origem quando autorizado.
    ## 20. Riscos, dependências e decisões pendentes

A implementação da Linha 360° dependerá da qualidade dos cadastros, da disponibilidade das integrações, da definição das responsabilidades e da validação das regras operacionais.

Esta seção deverá ser utilizada para:

- Identificar riscos antes do desenvolvimento;
- Evitar decisões técnicas baseadas em premissas não validadas;
- Definir responsáveis;
- Registrar dependências;
- Priorizar ações preparatórias;
- Controlar decisões ainda não concluídas;
- Evitar que pendências sejam tratadas como requisitos já aprovados.

---

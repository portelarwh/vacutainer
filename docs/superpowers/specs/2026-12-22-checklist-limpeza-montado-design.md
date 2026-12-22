# Checklist de limpeza por equipamento e checklist montado

Estado: vigente · atualizado 2026-12-22

Pedido do responsável (22/12/2026): ao escolher N1, N2 ou N3, separar também por equipamento; reorganizar as atividades e montar um checklist específico. Ele delegou o desenho e pediu a entrega pronta, sem aprovação intermediária. Tela: Linha 360° › Limpeza e organização (`motor/linha`, funções `cil*`).

## Problema confirmado

- Execução, folha A4 e papel por pessoa do nível agrupam sempre por categoria; o catálogo, por categoria ou frequência. Equipamento só existe no Plano do dia, sem escolha de nível.
- "Só a METRO, N1 e N2, na minha ordem" não é possível em nenhuma subaba.
- Na divisão por pessoa, o bloqueio de energia (SEG-02) sai na folha de uma pessoa só.
- A folha A4 do Plano do dia corta o cabeçalho na largura.

## Decisões

1. **Agrupar por:** Categoria (padrão, como hoje), Equipamento, Frequência e Responsável, com o mesmo nome e as mesmas opções no catálogo, na execução, na folha A4, no papel por pessoa e na ordem do CSV. Preferência de tela: não vai para a base.
2. **Equipamento** = texto `equip` do catálogo, com o código do cadastro como rótulo (`cilEquipCad`). Itens `GERAL` nunca somem em silêncio.
3. **Fases ao agrupar por equipamento:** abertura (SEG-01 a SEG-03), equipamentos, demais gerais, fechamento (GMP-01 a GMP-05 e REG-01). Dentro do equipamento, a ordem do catálogo.
4. **Cadeado pessoal:** toda folha de pessoa com atividade de bloqueio traz a linha do SEG-02, sem somar minutos nem mudar a divisão.
5. **Checklist montado:** bloco aditivo `cil.montados` (`{id, nome, itens:[{id, chave?}], equips, niveis, ativo, criado…, atualizado…}`), operação `{k:'cil', t:'mont'}`. `schemaVersion` e `exportsVersion` não mudam. A lista guarda o código, não o texto. Nada se apaga: desativa.
6. **Execução do montado é parcial:** grava `nivel: 0`, `montadoId`, nome e a lista congelada na abertura, em campo próprio. Nunca cumpre nível, gatilho nem pendência de nível. O OK conta por atividade, como já conta hoje. A tela e o papel dizem "Parcial: não cumpre o Nível N da linha".
7. **Gerais fora da base:** oferecidos com contagem. Feito em checklist de um equipamento, o item geral só conta para a linha se a pessoa declarar "linha toda".
8. **Base fixa:** SEG-01 a 03, GMP-01 a 05 e REG-01 entram sempre e não saem da lista.
9. **Ordem livre:** botões Subir e Descer, além de arrastar. A tela avisa (não impede) quando atividade com bloqueio fica antes do SEG-02.
10. **Permissões atuais:** salvar para todos = `configurar`; montar e usar na hora = `lancar`; reabrir = `fechar`.
11. **Duas pessoas editando:** a operação leva o `atualizadoEm` lido; se a base mudou, grava como cópia "(conflito)" e avisa.
12. **Fora desta entrega:** celular, vínculo pela árvore de equipamentos e reclassificação dos itens gerais.

## Entregas

1. Agrupar por equipamento em toda escolha de nível, cadeado por pessoa e cabeçalho da folha do plano.
2. Montar, reordenar, salvar, reusar, duplicar e imprimir.
3. Executar o montado, com a regra parcial, JSON, CSV e exports.

## Tela de montar (conceito escolhido entre três)

"Mapa da linha": o líder pensa em qual máquina, até que nível e em quanto tempo.

- **Esquerda, escolher:** uma linha por equipamento e colunas N1, N2 e N3. Cada célula mostra quantidade e minutos; um toque põe ou tira o bloco. Abrir o equipamento permite marcar uma a uma. Há busca e "Linha inteira". Célula sem atividade diz "nada".
- **Direita, meu checklist:** soma das durações, tempo pela equipe (mesma regra da plataforma) contra o tempo disponível, quantidade, nome já sugerido, Salvar, Imprimir A4, Executar e Salvar como novo. Lista com alça, Subir, Descer e Retirar, mover o bloco inteiro e Desfazer.
- **N1, N2 e N3 são independentes por equipamento:** N2 sozinho avisa que o N1 ficou de fora e oferece completar.
- **Base fixa** entra ao escolher o primeiro bloco, com cadeado e sem Retirar.
- **Gerais fora da lista:** aviso com a contagem e botão Ver.
- **Salvos:** Executar, Imprimir, Editar, Duplicar e Desativar.
- **Executar:** uma atividade por cartão, OK, NOK e NA com pelo menos 56 px, observação obrigatória no NOK, as mesmas regras da execução do nível (pessoa pelo ID, verificador diferente do executor, abertura de OS).

Aproveitado da segunda proposta (evolutiva):

- **"Montar só este"** em cada grupo de equipamento da lista do nível abre a montagem já preenchida.
- **Atividade nova:** a lista salva é fixa. Ao abrir, a tela avisa quando o catálogo ganhou atividade dos mesmos equipamentos e níveis, com botão para incluir.
- **Teclado:** setas, Home e End na alça.
- **Verificador GMP:** a execução parcial mantém a exigência atual.

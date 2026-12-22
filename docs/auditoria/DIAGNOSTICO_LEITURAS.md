# Diagnóstico de leituras da pasta

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

Revisão do HTML: `08afedb02ca0deb76ff8d864f663097e2f8ff960`, plataforma 3.2.27. A sonda usou Chromium 156 e Playwright 1.63, com uma pasta fictícia em OPFS, servindo a plataforma por HTTP local. Contou chamadas a `Blob.prototype.text` sobre instâncias `File` de bases/cadastro no documento principal e nos iframes. Cada cenário limpa o contador e coleta também leituras assíncronas iniciadas imediatamente após a interação. Os tempos locais são informativos.

| Cenário | Leituras observadas |
| --- | --- |
| Entrar em Lançamento após conectar Produção | 6 no módulo, aproximadamente 216 kB |
| Abrir Equipamentos pela primeira vez | 8, aproximadamente 216 kB. A base própria foi lida quatro vezes, duas pela casca |
| Primeiro clique em uma ficha após entrar em Equipamentos | 5, aproximadamente 201 kB, junto à entrada de foco no iframe |
| Trocar de ficha novamente, com o mesmo iframe em foco | 0. A nova ficha ficou disponível em 75 ms na segunda execução |
| Disparar o evento de foco isoladamente no iframe | 5. Equipamentos, Paradas, Iniciativas, Produção e Linha 360° |
| Voltar ao módulo Produção já montado | 0 no caminho ensaiado |
| Disparar o evento de foco na janela principal | 9 na casca, aproximadamente 249 kB. O código também aciona a atualização geral a cada minuto |

## Onde confirmar

- [Evento de foco no fragmento compartilhado](../../Plataforma.html#L1377) e [recarga em Equipamentos](../../Plataforma.html#L36143). O seletor da ficha chama renderização em memória. O foco pode iniciar outra leitura em paralelo.
- [Montagem e conexão de ModuleFrame](../../Plataforma.html#L60557), [verificação antes da montagem](../../Plataforma.html#L61363) e [conferência de formato](../../Plataforma.html#L60851). A primeira abertura combina montagem, conexão e leitura do módulo.
- [Atualização da casca no foco e por intervalo](../../Plataforma.html#L59687) e [leitura dos arquivos completos](../../Plataforma.html#L60944). O caminho lê o JSON para obter os resumos. O clique comum em uma aba já montada não chama diretamente esse leitor.

## Repetição e limites

Da raiz do checkout, com Node 22, dependências do lockfile e Chromium acessível pelo auxiliar de testes do projeto:

```sh
node docs/auditoria/reproducoes/leitura-pasta.cjs
```

A sonda reaproveita a fixture de persistência e adiciona instrumentação em memória. Ela não altera o produto, não usa arquivos industriais e não faz medição de SMB. Para comparar resultados, registre a versão do navegador, repita a frio e com o módulo montado e trate o primeiro clique após mudança de foco como cenário próprio. A contagem cobre leituras completas por `File.text()` dos arquivos selecionados. Ela não conta consultas de metadados, leituras por outros métodos ou o custo de montagem da interface.

A hipótese a verificar na rede da fábrica é quanto dos três a quatro segundos está em abertura/leitura de arquivos, interpretação do JSON, cálculo e renderização. O primeiro ajuste candidato é evitar leituras integrais repetidas nas consultas, mantendo a validação de revisão antes de gravar e os rascunhos locais. [Diagnóstico geral](AUDIT_MASTER.md)

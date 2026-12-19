# Ficha do app · Apontamento de paradas

Exemplo resolvido da skill `criar-apps` (passo 1 e 2). Serve de teste de regressão da skill.

```
Nome / prefixo:        Paradas de linha / par_
Perfil:                industrial
Quem usa e onde:       operador de luva, em pé, tablet fixo ao lado da linha (paisagem, 1280×800);
                       líder confere no mesmo tablet
Tarefa principal:      registrar o início de uma parada (≤ 2 toques) e retomar (1 toque)
O que vê ao abrir:     a linha está rodando ou parada (cor + ícone + texto + cronômetro);
                       tempo parado no turno vs meta; nº de paradas; maior perda
Dados e origem:        digitado pelo operador (origem = manual); identificação por matrícula (texto)
D1 Dados:   N1 local (localStorage) + fila de saída para um servidor opcional; esquema N2 = molde/schema-industrial.sql
D2 Offline: SIM, por padrão. Reenviar não duplica (cliente_id)
D3 Login:   matrícula informada uma vez por turno (sem senha). Sem dado sensível
D4 Perfis:  operador (registra e retoma), líder (corrige/anula). Neste exemplo a separação é só visual;
            em produção, a permissão vive no banco (RLS)
D5 Impressão: CSV com ; e BOM (Excel BR)
D6 Aparelho: tablet fixo; funciona também em 390 px
```

## Decisões e suposições (a confirmar com a planta)

- **Motivos** são exemplo. A classificação oficial de paradas da planta vence; não alterar sem autorização.
- **Turnos** 06–14, 14–22, 22–06 (exemplo). Madrugada pertence ao turno que começou antes da meia-noite.
- **Meta** de 45 min parados por turno é exemplo. Em produção: meta por linha, com vigência.
- **Hora** é a do aparelho (mostrada na tela). Em produção, sincronizar com o servidor.
- **Sem registro ≠ zero:** turno sem apontamento mostra "—" e "Sem paradas registradas".
- **Modelo append-only:** cada parada é um conjunto de eventos (`inicio`, `fim`, `corrige`, `reabre`, `anula`). Nada é editado; o estado é derivado por `montarParadas()`.
- **Fora do escopo:** perfis com permissão real, relação com ordem/lote, motivos em 2 níveis, calendário próprio de produção.

## Critérios de aceite

1. Registrar uma parada: 2 toques (Registrar parada → motivo), sem digitar (exceto "Outros").
2. Retomar: 1 toque.
3. Sem rede: registra, mostra "n a enviar", e envia sozinho ao voltar a rede, sem duplicar.
4. Turno sem paradas: "—" e "Sem paradas registradas", nunca "0 min".
5. Correção e anulação ficam registradas; nada se apaga.
6. Backup JSON restaura sem duplicar.

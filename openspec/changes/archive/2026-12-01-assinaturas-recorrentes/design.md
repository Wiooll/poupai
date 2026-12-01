## Context

O app já tem `RecurringTransaction` (Dexie, tabela `recurringTransactions`) e um `useEffect` em `FinanceContext.tsx` que gera `Transaction` desde `startDate` até hoje, com ID determinístico `rec_<regraId>_<yyyymmdd>`. A UI de cadastro (`RecurringTransactions.tsx`) existe, mas está desconectada desde a change `remover-abas-conta-recorrencias`.

Problemas atuais que afetam a nova função:
- A regra não guarda `contaId`/`cartaoId`; o lançamento gerado não entra em fatura nem saldo.
- O sync recalcula tudo desde `startDate`, então reativar uma regra pausada gera cobranças retroativas.
- A data é calculada encadeando `addMonths` a partir do cursor, e o dia 31 deriva para 28.
- A lógica está embutida em um `useEffect`, sem testes.

O formulário de transação (`TransactionsTable.tsx`) já usa o padrão do toggle **Parcelado** (`parcelado` + `numParcelas` → `addParcelado`).

## Goals / Non-Goals

**Goals:**
- Criar assinaturas (despesa ou receita) marcando "Recorrente" ao lançar uma transação.
- Lançamentos gerados entram em fatura de cartão e saldo de conta.
- Pausar pula o período pausado. Cancelar preserva o histórico.
- Visão de assinaturas com total mensal e próxima cobrança.
- Lógica de ocorrências pura e testada.

**Non-Goals:**
- Converter uma transação existente em recorrente.
- Gerar lançamentos futuros (o sync continua gerando só até hoje).
- Reajuste automático de valor ou histórico de preços.
- Notificações de vencimento.
- Reativar a aba antiga de Recorrências.

## Decisions

**1. Utilitário puro `src/utils/recurrence.ts`.**
Funções: `getOccurrenceDates(rule, from, until)`, `getNextOccurrence(rule, today)`, `toMonthlyAmount(rule)`. O `useEffect` do contexto só orquestra (lê regras, chama o utilitário, grava).
- Alternativa: manter a lógica no contexto. Rejeitada por não ser testável sem montar o provider.

**2. Datas calculadas como `início + n períodos`.**
A n-ésima ocorrência é `addMonths(start, n)` (ou `addDays`/`addWeeks`/`addYears`), nunca encadeada. `date-fns` já limita ao último dia do mês, então 31/01 → 28/02 → 31/03.
- Alternativa: encadear a partir do cursor (atual). Rejeitada pela deriva do dia.

**3. Cursor `generatedUntil` na regra.**
Campo opcional (`yyyy-MM-dd`) com a última data já processada. O sync gera ocorrências com data maior que o cursor e menor ou igual a hoje (e ao `endDate`), depois grava o novo cursor na regra. Sem cursor, usa `startDate` como início (compatível com regras antigas). Ao **retomar**, `generatedUntil` recebe a data de hoje, pulando o período pausado.
- Alternativa: guardar períodos de pausa. Rejeitada por ser mais complexa, sem ganho para o usuário.
- O ID determinístico continua como segunda barreira contra duplicidade.

**4. Conta e cartão na regra.**
Novos campos opcionais `contaId` e `cartaoId`, preenchidos do formulário com a mesma regra do lançamento avulso (cartão só se a forma de pagamento for "Cartão de crédito"; conta nos demais casos). O sync copia os campos para cada `Transaction`. Sem campo novo em `Transaction`.

**5. Cancelar x Pausar x Excluir.**
- Pausar/Retomar: alterna `active`.
- Cancelar: `active=false` e `canceledAt` com a data. A regra sai da lista ativa e dos totais, mas continua visível como "Cancelada". Os lançamentos gerados permanecem.
- A visão de assinaturas não oferece excluir a regra (evita órfãos sem querer). Uma regra cancelada não pode ser retomada.

**6. Editar a regra.**
`updateRecurringTransaction` altera só a regra. Lançamentos já gerados não são reescritos. Como o cursor impede regenerar o passado, valor e descrição novos valem só para as próximas ocorrências. Se `startDate` ou `frequency` mudar, o cursor é reiniciado para a data de hoje, para não recriar o passado com o novo calendário.

**7. Criação no formulário.**
No `TransactionsTable`, o estado do formulário ganha `recorrente`, `frequencia` e `dataFim`. `recorrente` e `parcelado` são exclusivos (ligar um desliga o outro). Ao salvar com `recorrente`, chama `addRecurringTransaction` com `startDate = data` do formulário e `generatedUntil` indefinido. O sync cria a primeira ocorrência (se a data já chegou) e as demais. Não grava também uma transação avulsa, para evitar duplicidade. Validação nova: `dataFim` não pode ser anterior à `data`.

**8. Visão de assinaturas.**
Novo componente `Subscriptions.tsx`, renderizado em `Management.tsx`. Mostra dois totais mensais (despesas e receitas) calculados por `toMonthlyAmount`: mensal = valor, anual = valor ÷ 12, semanal = valor × 52 ÷ 12, diária = valor × 365 ÷ 12. Cada linha traz descrição, valor, frequência, forma de pagamento (conta/cartão), próxima cobrança, status e ações. Só regras ativas entram nos totais.

**9. Selo na tabela.**
Lançamentos com `generatedByRecurrence` mostram um ícone `Repeat` (lucide), seguindo o selo de parcela.

## Risks / Trade-offs

- [Edição de `startDate`/`frequency` com cursor reiniciado pode pular uma cobrança] → Aceito e documentado; o usuário pode lançar a cobrança avulsa se precisar.
- [Total mensal diário/semanal é uma aproximação] → Exibir como valor estimado.
- [Regras antigas sem cursor, no primeiro sync após o update, geram o que já geravam] → Comportamento idêntico ao atual, sem regressão.
- [Dois sincronizadores concorrentes (efeito rodando duas vezes) podem tentar gravar o mesmo ID] → ID determinístico + `bulkAdd` dentro de tratamento de erro; falha de chave duplicada não deve quebrar o app.
- [Receita recorrente aparece junto de despesas na lista] → Totais separados e rótulo de tipo em cada linha.
- [Backup restaurado sem os campos novos] → Todos opcionais, o sync cai no fallback.

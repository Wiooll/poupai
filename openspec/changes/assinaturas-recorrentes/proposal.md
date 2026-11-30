## Why

O app já possui regras de recorrência e um sync que gera lançamentos, mas o usuário não consegue criá-las (a aba foi removida) e a lógica tem falhas que ficam visíveis ao expor a função: a regra não guarda conta/cartão (assinaturas no cartão não entram na fatura), pausar e reativar gera cobranças retroativas e o dia 31 "deriva" para o dia 28. O usuário quer registrar assinaturas de serviços direto ao lançar uma transação e acompanhar quanto gasta por mês.

## What Changes

- Novo toggle **Recorrente** no formulário de nova transação (despesa e receita), com frequência e data de fim opcional. É exclusivo com **Parcelado**.
- A regra passa a guardar `contaId`/`cartaoId`, e os lançamentos gerados herdam esses campos (entram na fatura do cartão e no saldo da conta).
- O sync passa a usar um cursor `generatedUntil`. Ao reativar uma regra pausada, o cursor avança para hoje e o período pausado é pulado.
- As datas das ocorrências são calculadas como `início + n períodos`, evitando a deriva do dia 31.
- Nova ação **Cancelar** assinatura: grava `canceledAt`, desativa a regra e mantém o histórico de lançamentos.
- Editar uma regra vale apenas para as próximas ocorrências. Lançamentos passados não mudam.
- Nova seção **Assinaturas** em Gestão: lista de regras com próxima cobrança, status, ações Pausar/Retomar e Cancelar, e totais mensais separados (gastos recorrentes e receitas recorrentes).
- Selo visual nos lançamentos gerados por recorrência na tabela de transações.
- Regras antigas sem cursor continuam funcionando (fallback para `startDate`), sem migração de dados.
- Atualização do README e da versão do app (4.12.0 → 4.13.0), incluindo as novidades exibidas ao usuário.

## Capabilities

### New Capabilities
- `recurring-subscriptions`: criação de recorrências no lançamento de transações, geração de lançamentos com conta/cartão, pausar/retomar sem retroatividade, cancelamento, visão de assinaturas e totais mensais.

### Modified Capabilities

## Impact

- `src/types.ts`: novos campos opcionais em `RecurringTransaction` (`contaId`, `cartaoId`, `generatedUntil`, `canceledAt`).
- `src/context/FinanceContext.tsx`: sync de recorrência, pausar/cancelar; extração da lógica para um utilitário testável.
- `src/components/TransactionsTable.tsx`: toggle Recorrente e selo nos lançamentos gerados.
- `src/components/Management.tsx`: nova seção Assinaturas (reaproveitando partes de `RecurringTransactions.tsx`).
- `src/services/db.ts`: sem novo índice previsto. Os campos novos são opcionais.
- Backup/restauração: os campos novos trafegam junto das regras, sem mudança de formato obrigatória.
- `README.md`, `src/constants/app.ts`, `src/constants/releases.ts` e `package.json`: versão 4.13.0 e novidades.
- Testes: novos testes unitários para o cálculo de ocorrências, pausa e total mensal.

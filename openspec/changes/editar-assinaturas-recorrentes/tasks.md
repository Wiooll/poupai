## 1. Validação e regra de conta/cartão

- [x] 1.1 Criar `validateRecurringEdit` em `src/utils/recurrence.ts` (descrição, valor, categoria, pagamento, conta/cartão obrigatórios quando existirem, data de fim válida e não anterior ao início), com mensagens em pt-br
- [x] 1.2 Criar função pura que monta o patch da edição, gravando só `cartaoId` para "Cartão de crédito" e só `contaId` nos demais casos, e removendo o campo oposto
- [x] 1.3 Cobrir em `src/utils/recurrence.test.ts`: cada erro de validação, data de fim igual e anterior ao início, troca de conta para cartão e de cartão para conta

## 2. Contexto financeiro

- [x] 2.1 Conferir se `updateRecurringTransaction` remove `contaId`/`cartaoId` quando recebem `undefined` (como já faz com `endDate`) e ajustar de forma mínima se necessário
- [x] 2.2 Garantir que editar sem mudar início ou frequência não reinicia o cursor `generatedUntil`

## 3. Interface

- [x] 3.1 Adicionar o botão "Editar" (ícone de lápis) em `Subscriptions.tsx`, oculto para assinaturas canceladas
- [x] 3.2 Criar o modal de edição no padrão do "Tornar recorrente", com tipo, frequência e início somente para leitura
- [x] 3.3 Campos editáveis: descrição, valor, categoria (compatível com o tipo, mantendo a atual), forma de pagamento, conta ou cartão e data de fim
- [x] 3.4 Exibir o aviso de escopo e as mensagens de erro de validação, sem salvar em caso de erro
- [x] 3.5 Salvar via `updateRecurringTransaction`, tratando falha com mensagem genérica em pt-br

## 4. Versão, documentação e validação

- [x] 4.1 Atualizar a versão para 4.14.0 em `package.json`, `package-lock.json` e `src/constants/app.ts`
- [x] 4.2 Adicionar a novidade da 4.14.0 em `src/constants/releases.ts` e `CHANGELOG.md`, com acentuação correta
- [x] 4.3 Atualizar o `README.md` descrevendo a edição de assinaturas
- [x] 4.4 Revisar a ortografia pt-br de todos os textos novos (`scripts/check-ptbr-ui.mjs`)
- [ ] 4.5 Rodar testes, lint e build, e validar manualmente: editar valor, trocar cartão por conta, definir data de fim, conferir que lançamentos antigos não mudam e que a próxima cobrança usa o novo valor
- [x] 4.6 Gerar o resumo das alterações em pt-br para a descrição do commit

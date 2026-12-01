# recurring-subscriptions Specification

## Purpose
TBD - created by archiving change assinaturas-recorrentes. Update Purpose after archive.
## Requirements
### Requirement: Criar recorrência ao lançar uma transação
O sistema SHALL oferecer, no formulário de nova transação, a opção "Recorrente" para despesas e receitas, com frequência (diária, semanal, mensal ou anual) e data de fim opcional. A opção SHALL ser mutuamente exclusiva com "Parcelado".

#### Scenario: Marcar uma despesa como recorrente
- **WHEN** o usuário marca "Recorrente", escolhe a frequência mensal e salva a transação
- **THEN** o sistema cria uma regra de recorrência com a data informada como início e não cria um lançamento avulso duplicado

#### Scenario: Recorrente e parcelado são exclusivos
- **WHEN** o usuário marca "Recorrente" com "Parcelado" já marcado
- **THEN** o sistema desmarca "Parcelado"

#### Scenario: Data de fim anterior ao início
- **WHEN** o usuário informa uma data de fim anterior à data da transação
- **THEN** o sistema exibe uma mensagem de erro em português e não salva

#### Scenario: Receita recorrente
- **WHEN** o usuário marca uma receita (como salário) como recorrente
- **THEN** o sistema cria a regra com tipo receita

### Requirement: Transformar um lançamento existente em recorrente
O sistema SHALL permitir transformar um lançamento já salvo em recorrente, escolhendo a frequência e uma data de fim opcional. O lançamento original SHALL ser mantido e vinculado à nova regra, e a regra SHALL herdar descrição, categoria, tipo, valor, forma de pagamento e conta ou cartão do lançamento. A ação SHALL NOT estar disponível para transferências, compras parceladas e lançamentos que já sejam recorrentes.

#### Scenario: Converter um lançamento
- **WHEN** o usuário escolhe "Tornar recorrente" em um lançamento de 10/05, com frequência mensal
- **THEN** o lançamento de 10/05 é mantido sem duplicidade e as próximas cobranças são geradas a partir de 10/06

#### Scenario: Lançamento no cartão
- **WHEN** o lançamento convertido pertence a um cartão de crédito
- **THEN** as cobranças geradas herdam o mesmo cartão e entram nas faturas correspondentes

#### Scenario: Lançamento não elegível
- **WHEN** o lançamento é uma transferência, uma parcela ou já é recorrente
- **THEN** a ação "Tornar recorrente" não é exibida

#### Scenario: Data de fim anterior ao lançamento
- **WHEN** o usuário informa uma data de fim anterior à data do lançamento
- **THEN** o sistema exibe uma mensagem de erro em português e não converte

### Requirement: Geração de lançamentos com conta e cartão
O sistema SHALL gerar um lançamento para cada ocorrência vencida (data menor ou igual a hoje) e SHALL copiar `contaId` ou `cartaoId` da regra para o lançamento gerado, de modo que ele entre no saldo da conta ou na fatura do cartão.

#### Scenario: Assinatura no cartão de crédito
- **WHEN** uma regra com `cartaoId` gera uma ocorrência
- **THEN** o lançamento criado contém o mesmo `cartaoId` e é contabilizado na fatura correspondente

#### Scenario: Assinatura debitada em conta
- **WHEN** uma regra com `contaId` gera uma ocorrência
- **THEN** o lançamento criado contém o mesmo `contaId` e afeta o saldo da conta

#### Scenario: Sem duplicidade
- **WHEN** o sincronismo é executado mais de uma vez para a mesma ocorrência
- **THEN** o sistema mantém um único lançamento para aquela regra e data

#### Scenario: Início no futuro
- **WHEN** a data de início da regra é posterior a hoje
- **THEN** nenhum lançamento é gerado até que a data chegue, e a regra aparece na visão de assinaturas

### Requirement: Cálculo de datas sem deriva de dia
O sistema SHALL calcular cada ocorrência a partir da data de início somada de n períodos, e não a partir da ocorrência anterior.

#### Scenario: Recorrência mensal iniciada no dia 31
- **WHEN** uma regra mensal começa em 31/01
- **THEN** as ocorrências são 31/01, 28/02 (ou 29/02 em ano bissexto), 31/03 e 30/04

### Requirement: Pausar e retomar sem retroatividade
O sistema SHALL permitir pausar e retomar uma recorrência, e SHALL NOT gerar lançamentos para o período em que ela esteve pausada.

#### Scenario: Pausa de três meses
- **WHEN** o usuário pausa uma regra mensal, três meses depois a retoma
- **THEN** nenhum lançamento é criado para os três meses pausados e a geração continua a partir da retomada

#### Scenario: Regra antiga sem cursor
- **WHEN** existe uma regra criada antes desta versão, sem cursor de geração
- **THEN** o sistema usa a data de início como ponto de partida, mantendo o comportamento anterior

### Requirement: Cancelar assinatura preservando o histórico
O sistema SHALL permitir cancelar uma assinatura, registrando a data de cancelamento, desativando a regra e mantendo os lançamentos já gerados. Uma assinatura cancelada SHALL NOT poder ser retomada.

#### Scenario: Cancelamento
- **WHEN** o usuário confirma o cancelamento de uma assinatura
- **THEN** a regra fica com status "Cancelada", deixa de gerar lançamentos e sai dos totais mensais, e os lançamentos anteriores continuam nas transações

### Requirement: Edição vale apenas para o futuro
O sistema SHALL aplicar alterações de valor e descrição de uma regra somente às próximas ocorrências, sem alterar lançamentos já gerados.

#### Scenario: Reajuste de valor
- **WHEN** o usuário altera o valor de uma assinatura de R$ 30,00 para R$ 35,00
- **THEN** as ocorrências já geradas permanecem com R$ 30,00 e as seguintes são geradas com R$ 35,00

### Requirement: Visão de assinaturas com total mensal
O sistema SHALL exibir, na área de Gestão, a lista de recorrências com descrição, valor, frequência, forma de pagamento, próxima cobrança e status, com ações de pausar/retomar e cancelar, e SHALL exibir separadamente o total mensal estimado de despesas e de receitas recorrentes ativas.

#### Scenario: Total mensal normalizado
- **WHEN** existem uma despesa mensal de R$ 40,00 e uma despesa anual de R$ 120,00 ativas
- **THEN** o total mensal de gastos recorrentes exibido é R$ 50,00

#### Scenario: Receitas separadas
- **WHEN** existe uma receita recorrente ativa
- **THEN** o valor aparece no total de receitas recorrentes e não reduz o total de gastos

#### Scenario: Regra pausada ou cancelada
- **WHEN** uma regra está pausada ou cancelada
- **THEN** ela aparece na lista com o status correspondente e não entra nos totais mensais

#### Scenario: Próxima cobrança
- **WHEN** uma regra mensal ativa teve a última ocorrência em 10/05 e hoje é 15/05
- **THEN** a próxima cobrança exibida é 10/06

### Requirement: Identificação visual de lançamentos recorrentes
O sistema SHALL exibir um indicador visual na tabela de transações para os lançamentos gerados por recorrência.

#### Scenario: Lançamento gerado
- **WHEN** a tabela lista um lançamento com origem em recorrência
- **THEN** a linha exibe o ícone de recorrência junto à descrição

### Requirement: Textos em português do Brasil
Todos os textos novos da interface SHALL estar em português do Brasil com ortografia correta.

#### Scenario: Revisão de textos
- **WHEN** a interface de recorrência e assinaturas é exibida
- **THEN** rótulos, mensagens e botões usam acentuação e grafia corretas em pt-br

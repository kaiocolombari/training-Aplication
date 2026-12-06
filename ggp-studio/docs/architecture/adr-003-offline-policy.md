# ADR-003 — Assigned-cache e escrita offline conservadora

**Status:** adotado parcialmente.

## Decisão
O cache só armazena respostas de rotas que o usuário autenticado conseguiu acessar. A API determina o conjunto de alunos autorizados. O cache é isolado por identidade, expira em 30 dias e mantém até 200 recursos recentes.

Rascunhos offline de treino, avaliação e periodização são armazenados na outbox cifrada. Uma escrita iniciada com falha de rede é marcada como `unknown`, pois o servidor pode ter persistido a alteração antes da queda de conexão.

## Por que não há replay automático
O backend implementa deduplicação específica para execução por `SessionId` único e o Studio usa esse contrato com `PUT /api/treinos/{treinoId}/execucoes/atual`. Isso não cobre a criação de treinos, avaliações ou periodizações: repetir um POST após timeout ainda pode duplicar o agregado. Não há revisão otimista genérica. A UI exige conferência do servidor antes de reconstruir operações `unknown`.

## Próximo contrato necessário
- operationId gerado pelo cliente e deduplicado transacionalmente no servidor para todos os agregados;
- revisão por agregado (ETag/row version);
- pull incremental com cursor;
- ACK explícito por operação;
- resposta de conflito contendo revisão remota e payload local;
- UI de resolução de conflito.

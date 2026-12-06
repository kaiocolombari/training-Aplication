# Mapa funcional e status

| Módulo | Estado |
|---|---|
| Dashboard | UI implementada; indicadores de apresentação ainda precisam ser substituídos por agregações reais |
| Athlete Workspace | Diretório, perfil, histórico de avaliações e periodizações por aluno |
| Training Studio | Catálogo, prescrição, criação de treino/exercícios, editor de microciclo (semanas/dias/treinos), volume semanal e captura de execução |
| Assessment Studio | Histórico, formulário, POST real, consulta de histórico de alterações por avaliação |
| Fitness Intelligence | Séries concluídas, tonelagem e séries efetivas por grupo; adesão calculada quando há agenda; ML não ativo |
| Biblioteca | Catálogo e grupos musculares via API |
| Serviços locais | SQLite WAL, cache cifrado, Credential Manager |
| Offline | Cache assigned-cache cifrado, TTL e limite de recursos; outbox cifrada para rascunhos de treino/avaliação/periodização; replay automático pendente |
| Anatomia | Visualizador WebGL 3D procedural local, rotação, vistas anterior/posterior e seleção de grupos; não é atlas anatômico detalhado |

## Limitações de escrita do Training Studio
A criação do treino e a associação de exercícios são chamadas HTTP separadas. Se a segunda etapa falhar, o contêiner pode existir sem todos os exercícios. A UI informa para conferir antes de repetir. Ainda não há transação de domínio agregada para criar o treino e toda sua composição de forma atômica.

## Limitações do Assessment Studio
O formulário inicial grava peso, altura, percentual de gordura e objetivo. Os outros instrumentos (anamnese, perimetria, dobras, testes de carga e fotos) serão ligados aos controllers próprios após a implementação das telas especializadas.

## Auditoria e execuções
O histórico desktop combina o endpoint de histórico da avaliação e as execuções dos treinos do atleta. A consulta global `/api/auditoria` permanece exclusiva para ADMIN, respeitando o `[Authorize(Roles = "ADMIN")]` do backend; PERSONAL não recebe acesso ampliado por estar no desktop.

## Idempotência e concorrência
O registro de execução usa `PUT /api/treinos/{treinoId}/execucoes/atual` com `SessionId` estável. O backend possui índice único para `SessionId` e atualiza a sessão encontrada, permitindo repetição da mesma sessão sem criar uma segunda linha. Os demais POSTs não possuem chave genérica nem versão otimista; continuam sem replay automático.

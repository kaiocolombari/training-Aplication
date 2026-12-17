# Mapa funcional e status

| Módulo | Estado |
|---|---|
| Dashboard | Indicadores operacionais reais via `/api/personal/acompanhamento` (sessões, revisões, alertas de dor e pendências) + qualidade cadastral calculada localmente |
| Athlete Workspace | Diretório, perfil, histórico de avaliações e periodizações por aluno |
| Training Studio | Catálogo, prescrição, criação de treino/exercícios, editor de microciclo (semanas/dias/treinos), volume semanal e captura de execução |
| Assessment Studio | Histórico, formulário principal, anamnese, perímetros, dobras cutâneas, teste de carga e cargas por exercício usando controllers/DTOs reais; fotos/anexos vinculados à avaliação e exportação ainda pendentes |
| Fitness Intelligence | Indicadores operacionais da API, qualidade cadastral local, séries concluídas, tonelagem e séries efetivas por grupo; adesão quando há agenda; ML não ativo |
| Biblioteca | Catálogo e grupos musculares via API |
| Serviços locais | SQLite WAL, cache cifrado, Credential Manager, logs operacionais limitados a 5.000 eventos |
| Offline | Cache cifrado por usuário, TTL e limite; feed incremental de invalidação com cursor por usuário; outbox cifrada para rascunhos e resultados incertos; replay automático e conflitos versionados pendentes |
| Anatomia | Visualizador WebGL 3D procedural local, rotação, vistas anterior/posterior e seleção de grupos; não é atlas anatômico detalhado |
| Acesso desktop | Tela de entrada obrigatória por e-mail/senha profissional; API existente valida conta e papel ADMIN/PERSONAL; tokens no Windows Credential Manager; sem cadastro ou senha paralelos |
| Contexto de trabalho | Seleção global de aluno no cabeçalho, seleção contextual no Anatomy Studio e reuso do atleta ativo nos módulos de prescrição/avaliação |
| Temas | Claro, escuro e automático conforme preferência do sistema; preferência de interface salva localmente |

## Limitações de escrita do Training Studio
A criação do treino e a associação de exercícios são chamadas HTTP separadas. Se a segunda etapa falhar, o contêiner pode existir sem todos os exercícios. A UI informa para conferir antes de repetir. Ainda não há transação de domínio agregada para criar o treino e toda sua composição de forma atômica.

## Limitações do Assessment Studio
O formulário inicial grava peso, altura, percentual de gordura e objetivo. As telas especializadas já gravam anamnese, perimetria, dobras cutâneas, testes de carga e cargas por exercício pelos controllers próprios. A API ainda não oferece um contrato de anexos/fotos associado diretamente à avaliação; arquivos da equipe não são tratados como anexos de avaliação.

## Auditoria e execuções
O histórico desktop combina o endpoint de histórico da avaliação e as execuções dos treinos do atleta. A consulta global `/api/auditoria` permanece exclusiva para ADMIN, respeitando o `[Authorize(Roles = "ADMIN")]` do backend; PERSONAL não recebe acesso ampliado por estar no desktop.

## Idempotência e concorrência
O registro de execução usa `PUT /api/treinos/{treinoId}/execucoes/atual` com `SessionId` estável. O backend possui índice único para `SessionId` e atualiza a sessão encontrada, permitindo repetição da mesma sessão sem criar uma segunda linha. Os demais POSTs não possuem chave genérica nem versão otimista; continuam sem replay automático.

## Feed incremental
`GET /api/sync/changes` fornece metadados de auditoria dos alunos acessíveis a ADMIN/PERSONAL, paginados por cursor. O Studio usa o feed para decidir quando pode priorizar cache ou quando deve atualizar a workspace. A resposta não contém entidades nem payloads alterados; as leituras continuam passando pelos endpoints autorizados. Isso não resolve conflitos de escrita entre dispositivos.

## Limites do visualizador anatômico
O Anatomy Studio apresenta uma silhueta corporal 3D contínua e sobreposições esquemáticas de regiões musculares. Arraste para girar, alterne anterior/posterior e clique em uma região para selecioná-la; a seleção também pode ser feita pela lista. O aluno ativo pode ser alterado no próprio módulo. A malha não é um atlas anatômico validado, não representa profundidade/variações individuais e não deve ser usada para diagnóstico.

## Contexto global e temas
O seletor no cabeçalho define o aluno em foco e atualiza os dados contextuais carregados pelos módulos. A troca de aluno dispara a atualização de avaliações e periodizações. Os temas claro, escuro e sistema alteram a camada visual e não modificam dados do usuário ou da API. O tema é uma preferência local do dispositivo.

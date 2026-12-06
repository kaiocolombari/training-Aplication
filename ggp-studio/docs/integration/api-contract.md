# Contrato de integração da API

## Autenticação
- POST `/api/auth/mobile/login`: email, senha, termosVersao.
- GET `/api/auth/me`: Bearer token.
- POST `/api/auth/mobile/refresh`: refreshToken.
- POST `/api/auth/mobile/logout`: refreshToken.

## Leituras
- GET `/api/aluno`
- GET `/api/exercicios/catalogo?limite=100`
- GET `/api/grupos-musculares`
- GET `/api/relatorios`
- GET `/api/alunos/{alunoId}/avaliacoes`
- GET `/api/alunos/{alunoId}/periodizacoes`
- GET `/api/treinos`
- GET `/api/periodizacoes/{periodizacaoId}/semanas`
- GET `/api/periodizacao-semanas/{semanaId}/dias`
- GET `/api/periodizacao-dias/{diaId}/treinos`
- GET `/api/periodizacao-semanas/{semanaId}/volumes`
- GET `/api/treinos/{treinoId}/exercicios`
- GET `/api/treinos/{treinoId}/execucoes`
- GET `/api/avaliacoes/{avaliacaoId}/historico`
- GET `/api/auditoria` (ADMIN; aceita busca, tipo, datas e paginação)

## Escritas
- POST `/api/treinos/{alunoId}` recebe `{ nome }`.
- POST `/api/treinos/{treinoId}/exercicios` recebe `exercicio`, `exercicioCatalogoId`, `ordem`, `series`, `repeticoes`, `intervalo`, `carga`, `rirMax`, `observacoes` e `variacoes`.
- POST `/api/alunos/{alunoId}/avaliacoes` recebe `peso`, `altura`, `percentualGordura`, `realizadaEm`, `objetivo` e `observacoes`.
- POST `/api/alunos/{alunoId}/periodizacoes` recebe `nome` e `dataInicio`.
- POST `/api/periodizacoes/{periodizacaoId}/semanas` recebe `numero`.
- POST `/api/periodizacao-semanas/{semanaId}/dias` recebe `data` e `diaSemana` (0=domingo a 6=sábado).
- POST `/api/periodizacao-dias/{diaId}/treinos` recebe `treinoId` e `ordem`; a API valida que o treino pertence ao mesmo aluno do ciclo.
- POST `/api/periodizacao-semanas/{semanaId}/volumes` recebe `grupoMuscularId`, `seriesDiretas` e `seriesLivres`.
- PUT `/api/treinos/{treinoId}/execucoes/atual` recebe `sessionId`, data, tempos e exercícios/séries executados.

## Segurança e consistência
A allowlist de métodos/rotas está no processo Rust. O backend continua sendo autoridade de autorização. A captura de execução usa `SessionId`, coluna com índice único no backend; `ExecucaoTreinoService` procura e atualiza a sessão pelo mesmo identificador, desde que ela pertença ao treino informado. Isso dá deduplicação específica para sessão de treino. Os demais POSTs não fornecem idempotência genérica nem revisão otimista. O cliente não repete automaticamente escrita após falha de rede e não habilita replay offline.

## Sincronização de sessão entre clientes
- Todos os clientes usam a mesma API e o mesmo contrato de tokens Bearer/refresh; o site usa cookies HttpOnly + antiforgery.
- O mobile compartilha uma única renovação por processo. O desktop serializa a rotação de refresh entre comandos Tauri e reutiliza o access token que outro comando já renovou. O site usa Web Locks entre abas compatíveis e verifica `/api/auth/me` antes de tentar uma nova rotação.
- A renovação do site não depende de `localStorage` para compartilhar tokens; os cookies permanecem HttpOnly e são atualizados pelo servidor.
- O servidor continua validando conta ativa e permissões em cada request. Cache offline do Studio não concede autorização remota.

## Otimização de tráfego e consultas
- A API comprime respostas JSON com Brotli/Gzip (`CompressionLevel.Fastest`); os clientes não precisam de cabeçalhos especiais além do suporte HTTP padrão a `Accept-Encoding`.
- `AppDbContext` é registrado com pooling EF Core e Npgsql mantém seu pool de conexões padrão.
- `GET /api/personal/acompanhamento` agrega sessões e alertas no banco; apenas as 60 execuções mais recentes carregam exercícios e séries para os cards. A fila de revisão carrega exercícios sem a coleção de séries.
- A migration `DashboardExecutionQueryIndexes` adiciona índices para sessões finalizadas, revisões pendentes e estado de dor. Aplicar a migration em todos os ambientes antes de atualizar a API.

## Cache local do Studio
- Chaves de cache incluem o ID do usuário autenticado; a tela de configurações contabiliza apenas os recursos dessa identidade.
- Limpeza por TTL (30 dias) e limite (200 recursos) são executados por usuário; SQLite usa WAL e `synchronous=NORMAL`.
- Respostas de escrita invalidam o cache daquela identidade. Não existe replay automático de POSTs offline; execuções podem ser repetidas pelo mesmo `SessionId`, mas outras criações exigem conferência manual.

# GGP Studio

Desktop privado da equipe GGP para planejamento de treinamento, avaliação física e inteligência de performance. O Studio é uma aplicação especializada que reutiliza a API ASP.NET Core e o PostgreSQL do projeto; não cria uma segunda fonte de verdade.

## Estado da implementação

**Fundação funcional**
- Tauri 2 + React 19 + TypeScript + Vite.
- Interface desktop com dashboard, Athlete Workspace, Training Studio, Assessment Studio, Fitness Intelligence, biblioteca e configurações.
- Frontend organizado por `app/`, `features/` e `shared/`, com telas de Intelligence, Library, Settings e Outbox extraídas do shell principal.
- Autenticação real por API, sessão validada em `/api/auth/me` e refresh token.
- Tokens e chave de criptografia armazenados no Windows Credential Manager.
- SQLite local em modo WAL; cache de respostas GET com AES-256-GCM.
- Cache separado por usuário autenticado e limpeza no logout.
- Cache com expiração de 30 dias e limite de 200 recursos recentes.
- Sessão offline limitada a 72 horas desde a última validação.
- Outbox local cifrada para rascunhos de treino/avaliação, com limite de 100 operações e 1 MB por payload.
- Feed incremental de alterações por aluno, restrito a ADMIN/PERSONAL e filtrado pelos alunos acessíveis; o cursor é persistido por usuário no SQLite.
- Refresh consulta o feed incremental: quando não há alterações, prefere cache local; quando há alterações, revalida os recursos da workspace pela API.
- Fitness Intelligence consulta os indicadores operacionais reais de `/api/personal/acompanhamento`; qualidade cadastral e métricas de treino derivadas são calculadas localmente.
- Instrumentos especializados do Assessment Studio: anamnese, perímetros, dobras cutâneas, teste de carga e cargas por exercício, usando os DTOs existentes.
- Logs locais estruturados em SQLite para bootstrap, autenticação, fallback de cache, mutações e rascunhos offline, com retenção limitada aos 5.000 eventos mais recentes.
- Motor Rust determinístico inicial para cobertura cadastral da base (nome/e-mail, conforme o DTO disponível).
- Fallback para cache quando a API está indisponível.
- Cliente HTTP nativo reutiliza pool de conexões, aceita Brotli/Gzip, limita conexão inicial a 5 s e serializa refresh de token entre comandos simultâneos.
- SQLite usa WAL, synchronous NORMAL, cache de página em memória e índices de expiração/fila; contadores e limite de cache são isolados por usuário.
- Allowlist de rotas e métodos nativos; operações de escrita não são repetidas automaticamente em falhas de rede.
- Criação de treino e inclusão de exercícios usando DTOs e endpoints existentes.
- Registro de avaliações físicas usando o endpoint existente.
- Editor de microciclo: cria semanas, dias, vincula treinos existentes e grava volume muscular semanal usando os controllers reais.
- Captura manual de execução com séries prescritas, confirmação explícita do profissional e `SessionId` estável no endpoint PUT de execução.
- Leitura de execuções por treino, cálculo local de séries concluídas, tonelagem e séries efetivas (quando o backend fornece `HardSets`).
- Linha do tempo combinando histórico de avaliação e execuções; auditoria global somente para ADMIN, conforme autorização da API.
- Visualizador WebGL 3D procedural executado localmente, com vistas anterior/posterior, rotação por arraste e seleção de regiões musculares.

**Ainda não concluído**
- Replay automático da outbox offline. A fila permanece manual porque a maior parte das operações de escrita não tem chave de idempotência no servidor.
- Conflitos e controle otimista de versão entre desktop, web e mobile. O feed atual informa alterações por aluno, mas não é uma revisão transacional de cada agregado.
- Editor completo de periodização avançada (blocos, progressões, deload, prescrição automática e templates de ciclo).
- Histórico unificado de auditoria para PERSONAL: o endpoint global atual é restrito a ADMIN; personais veem histórico de avaliação e execução permitido pela API.
- Engine analítica longitudinal completa, com janela temporal configurável, calibração de coeficientes musculares e relatórios exportáveis. Os cálculos atuais são descritivos e dependem dos registros disponíveis.
- Modelo anatômico clínico/anatomicamente detalhado e ML local. O visualizador atual é uma representação 3D esquemática procedural, não um atlas anatômico nem ferramenta diagnóstica.
- Testes automatizados de integração ponta a ponta com PostgreSQL/API real e credenciais de ADMIN/PERSONAL.

Sem uma sessão profissional válida, a tela de entrada bloqueia o acesso à workspace. A versão operacional não injeta fixtures no lugar de dados da API; o modo demonstrativo não é ativado automaticamente.

## Requisitos Windows

- Windows 10/11 x64.
- Node.js e npm.
- Rust stable (rustup) e Cargo.
- Microsoft C++ Build Tools (Desktop development with C++).
- Microsoft Edge WebView2 Runtime.
- API GGP em execução para dados reais.

## Executar em desenvolvimento

Na raiz do repositório:

```powershell
Set-Location .\ggp-studio
npm install
npm run tauri:dev
```

Build web/TypeScript:

```powershell
npm run build
```

Build do instalador:

```powershell
npm run tauri:build
```

Artefatos nativos ficam em `src-tauri/target/release/bundle`. O primeiro build Rust baixa e compila dependências Tauri e SQLite, por isso pode demorar bastante.

Os instaladores gerados nesta entrega também estão copiados em `artifacts/` dentro de `ggp-studio/` (MSI e NSIS x64).

## Conectar à API

1. Inicie PostgreSQL e TreinoAPI como no README principal.
2. Aplique migrations pendentes no ambiente que será usado (`dotnet ef database update --project .\TreinoAPI\TreinoAPI.csproj --startup-project .\TreinoAPI\TreinoAPI.csproj`).
3. Abra o GGP Studio. Sem uma sessão profissional válida, a tela de entrada é obrigatória.
4. Informe a URL da API (desenvolvimento local: `https://localhost:7285`), o e-mail e a senha da conta profissional.
5. Confirme o aceite dos termos vigentes e entre. Somente os perfis ADMIN e PERSONAL podem acessar a workspace; a API continua sendo responsável pela autenticação e autorização.

O login usa `POST /api/auth/mobile/login`, incluindo a versão de termos definida pelo serviço de termos da API. A sessão é validada em `GET /api/auth/me`; a renovação usa `POST /api/auth/mobile/refresh`. O Studio não armazena a senha: access/refresh tokens ficam no Windows Credential Manager. Sem sessão, não são exibidos dados fictícios como se fossem dados reais. Após login, a API é a fonte primária e o cache cifrado só atende leituras previamente autorizadas quando a API estiver indisponível.

O cabeçalho permite selecionar o aluno em foco para os módulos da workspace. O Anatomy Studio também inclui seletor próprio e permite girar o modelo, alternar as vistas anterior/posterior e selecionar regiões musculares clicando diretamente nelas. O modelo é esquemático, não um atlas clínico. Os temas claro, escuro e automático pelo sistema estão disponíveis no cabeçalho.

Rotas de leitura integradas:
- `GET /api/aluno`
- `GET /api/exercicios/catalogo?limite=100`
- `GET /api/grupos-musculares`
- `GET /api/relatorios`
- `GET /api/personal/acompanhamento`
- `GET /api/alunos/{alunoId}/avaliacoes`
- `GET /api/alunos/{alunoId}/periodizacoes`
- `GET /api/periodizacoes/{periodizacaoId}/semanas`
- `GET /api/periodizacao-semanas/{semanaId}/dias`
- `GET /api/periodizacao-dias/{diaId}/treinos`
- `GET /api/periodizacao-semanas/{semanaId}/volumes`
- `GET /api/treinos/{treinoId}/exercicios`
- `GET /api/treinos/{treinoId}/execucoes`
- `GET /api/avaliacoes/{avaliacaoId}/historico`
- `GET /api/auditoria` (ADMIN apenas)
- `GET /api/sync/changes?since={isoDate}&afterId={guid}&limit=500` (ADMIN/PERSONAL; somente metadados dos alunos acessíveis)
- `GET /api/anamneses`, `GET /api/testecarga` e leituras especializadas de perímetros, dobras e cargas por teste.

Rotas de escrita integradas:
- `POST /api/treinos/{alunoId}`
- `POST /api/treinos/{treinoId}/exercicios`
- `POST /api/alunos/{alunoId}/avaliacoes`
- `POST /api/alunos/{alunoId}/periodizacoes`
- `POST /api/periodizacoes/{periodizacaoId}/semanas`
- `POST /api/periodizacao-semanas/{semanaId}/dias`
- `POST /api/periodizacao-dias/{diaId}/treinos`
- `POST /api/periodizacao-semanas/{semanaId}/volumes`
- `PUT /api/volumes-semanais/{volumeId}`
- `PUT /api/treinos/{treinoId}/execucoes/atual`
- `POST /api/anamneses/{alunoId}`, `POST /api/avaliacoes/{avaliacaoId}/perimetro`, `POST /api/avaliacoes/{avaliacaoId}/dobras-cutaneas`
- `POST /api/testecarga/{alunoId}`, `POST /api/carga-exercicio/{testeCargaId}`

O editor envia treino e exercícios em chamadas separadas. Se a primeira operação for concluída e a segunda falhar, confira o registro criado antes de tentar novamente. O cliente não repete automaticamente operações de escrita após erro de rede. O registro de execução usa `PUT` e o campo `SessionId`, que o backend já utiliza como chave única de sessão; o servidor também recupera uma colisão concorrente no índice único e reaplica a atualização sobre a sessão criada pelo primeiro request. Isso não equivale a idempotência genérica para todos os POSTs.

## Arquitetura

- `src/app/`: shell React e composição da workspace.
- `src/features/`: funcionalidades por domínio (`athletes`, `assessment`, `anatomy`, `training`, `intelligence`, `library`, `settings`, `sync`).
- `src/features/dashboard/Overview.tsx`: dashboard demonstrativo carregado sob demanda; gráficos sintéticos não são exibidos em sessões reais.
- `src/shared/`: adaptador Tauri/API, contratos TypeScript, analytics determinístico e fixtures de demonstração.
- `src-tauri/src/lib.rs`: bootstrap e registro dos comandos Tauri.
- `src-tauri/src/commands/`: comandos de autenticação, recursos remotos e serviços locais.
- `src-tauri/src/{models,api,security,storage,analytics}.rs`: contratos nativos, refresh HTTP, allowlist testável, SQLite/criptografia/logs e cálculos locais.
- `src-tauri/Cargo.toml`: dependências Rust.
- `src-tauri/tauri.conf.json`: janela, bundle e política de segurança.
- `src-tauri/target/`: artefatos locais de compilação (não versionar).
- `docs/design-references.md`: referências de UX do Trainerize, TrueCoach e TrainHeroic e os padrões adaptados ao Studio.
- `docs/integration/api-contract.md`: rotas, autenticação, compressão, idempotência de execução e sincronização entre clientes.

Fluxo de dados:

```text
React UI
  │ invoke()
  ▼
Tauri commands (Rust)
  ├── HTTPS + Bearer ──► ASP.NET Core API ──► PostgreSQL
  ├── Windows Credential Manager (tokens + chave AES)
  └── SQLite WAL (cache cifrado + metadados locais)
```

O Studio não acessa PostgreSQL diretamente. As permissões e regras de negócio permanecem no backend. Qualquer PERSONAL ativo pode trabalhar com os alunos acessíveis pela equipe, conforme a regra atual da API; o vínculo de convite é proveniência, não restrição de acesso.

## Dados locais e segurança

- Banco SQLite criado no diretório privado da aplicação fornecido pelo Tauri.
- Tokens de acesso/refresh e chave de cache no Windows Credential Manager.
- Payloads JSON do cache cifrados com AES-256-GCM, nonce aleatório por gravação.
- Cache isolado por identificador do usuário autenticado.
- Logout solicita revogação remota quando possível, remove credenciais e apaga o cache local.
- Senhas não são persistidas.
- HTTPS obrigatório; HTTP permitido somente para localhost, 127.0.0.1 e ::1.
- Allowlist de rotas e métodos no núcleo Rust; o frontend não pode escolher livremente qualquer endpoint.
- URL da API validada como origem HTTPS (HTTP apenas loopback), sem credenciais, caminho, query ou fragmento.

O modo offline não consegue detectar uma revogação ocorrida no servidor enquanto a máquina estiver desconectada. A equipe deve usar somente dispositivos privados e protegidos. O cache é uma cópia temporária de leitura, não uma réplica oficial do banco.

## Offline e sincronização incremental

O desenho aprovado é manter localmente somente dados que o usuário profissional já conseguiu carregar pela API. O cache atual segue essa fronteira e separa os usuários locais. A outbox local guarda rascunhos cifrados, limitados a 100 operações e 1 MB por payload, com isolamento por conta. Estado `pending` significa que o dispositivo estava offline antes de enviar; `unknown` significa que houve falha de rede após iniciar a escrita e o resultado remoto pode ser incerto. O feed `GET /api/sync/changes` devolve somente metadados de auditoria cujo `RecursoId` corresponde a um aluno acessível; o Studio persiste o cursor por usuário e, quando não há eventos novos, prefere o cache. Quando há alterações, revalida os recursos da workspace pela API. Alterações em entidades filhas sem o `AlunoId` propagado para a auditoria podem não invalidar o cache nesta versão. Isso é sincronização incremental de invalidação/refresh, não uma réplica completa nem sincronização bidirecional de escrita. Não existe replay automático: confira a API antes de reconstruir ou repetir uma operação em estado unknown. A única chave de deduplicação já disponível e usada pelo Studio é `SessionId` para execução de treino; os demais POSTs ainda não possuem idempotência genérica nem revisão otimista.

Próxima evolução recomendada:
1. Estender chave de idempotência persistente para criação de treinos, avaliações, periodizações e composição semanal, com deduplicação transacional no backend.
2. Adicionar versão/revisão por agregado e respostas de conflito explícitas (ETag/row version).
3. Implementar outbox cifrada com estados pending/sending/confirmed/conflict/unknown.
4. Evoluir o feed incremental atual para payloads delta versionados e política de expiração do assigned-cache.
5. Criar interface de resolução manual de conflitos após a API fornecer ETags/versões e respostas 409 consistentes.

## Processamento local e inteligência

O comando Rust `analyze_roster` calcula cobertura básica localmente. O motor TypeScript lê execuções por treino e calcula sessões concluídas, séries concluídas, tonelagem e séries efetivas por grupo muscular, usando `HardSets` calculado no backend quando presente. A adesão compara execuções concluídas com sessões planejadas nas semanas/dias carregados; sem denominador de agenda, mostra N/D. Esses indicadores são descritivos, não recomendação clínica ou predição. O visualizador anatômico Three.js é carregado sob demanda e não envia dados para serviços externos.

## Performance e sincronização entre clientes

- A API mantém PostgreSQL como fonte da verdade e habilita compressão Brotli/Gzip para JSON, com nível `Fastest` para reduzir tráfego sem custo alto de CPU.
- `AppDbContext` usa pooling do EF Core; o pool de conexões Npgsql permanece habilitado pela configuração padrão do provider.
- O painel de acompanhamento agrega contadores de sessão/dor no PostgreSQL e só materializa o grafo completo de exercícios/séries para as 60 execuções mais recentes. A fila de revisão carrega exercícios, sem séries.
- Índices específicos cobrem execução concluída, revisão pendente e status de dor. A migration `DashboardExecutionQueryIndexes` deve ser aplicada antes de publicar a API atualizada.
- O Studio evita refresh concorrente dentro do processo desktop. Web usa Web Locks quando suportado e confirma `/api/auth/me` antes de girar refresh token; mobile já compartilha uma única renovação por processo.
- Web, mobile e Studio continuam usando os mesmos controllers/DTOs e as mesmas permissões; o cache local nunca substitui autorização do backend.

## Validação atual

```powershell
# Frontend
npm run build

# Núcleo nativo
cargo check --manifest-path .\src-tauri\Cargo.toml

# Testes unitários do núcleo (allowlist de escrita)
cargo test --manifest-path .\src-tauri\Cargo.toml --lib
```

O build atual mantém o bundle principal em aproximadamente 311 kB (94 kB gzip); dashboard e anatomia são chunks sob demanda. O chunk de anatomia ainda ultrapassa 500 kB. Esses comandos verificam compilação TypeScript/Vite e Rust. Ainda é necessário executar `npm run tauri:dev` em uma máquina com WebView2/C++ Build Tools e testar com a API real.

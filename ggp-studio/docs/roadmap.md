# GGP Studio — roadmap de implementação

Este documento acompanha o estado real do código. "Implementado" significa que existe código integrado e compilável; não significa que foi validado contra uma API/PostgreSQL de produção.

## Etapa 1 — Fundação arquitetural
**Estado: implementada em código; validação operacional pendente.**
- API/DTOs auditados para autenticação, alunos, treinos, periodização, avaliações, execuções e auditoria.
- Frontend organizado em `app/`, `features/` (dashboard, athletes, training, assessment, intelligence, library, settings, sync e anatomy) e `shared/`; dashboard e anatomia carregados sob demanda.
- Núcleo Rust dividido em `commands/`, `models.rs`, `api.rs`, `security.rs`, `storage.rs` e `analytics.rs`.
- SQLite WAL com cache cifrado AES-256-GCM, outbox e logs limitados.
- Tokens e chave de cache no Windows Credential Manager.
- Refresh serializado, allowlist de rotas/métodos e validação da URL.
- Logs operacionais sem tokens/senhas.
- Entrada obrigatória por e-mail e senha de conta `ADMIN` ou `PERSONAL`; o Studio não mantém cadastro, senha ou provedor de identidade próprio. A sessão é validada/renovada pela API existente e os tokens ficam no Credential Manager.
- Sem sessão válida, o aplicativo não apresenta dados fictícios como se fossem a workspace real. A API é a origem primária; cache só é usado depois de uma sessão profissional previamente validada.
- Contexto global de atleta selecionável no cabeçalho e reutilizado pelos módulos; Anatomy Studio também permite selecionar o aluno no próprio espaço de trabalho.
- Temas claro, escuro e automático pelo sistema, com preferência local da interface.
- Anatomia 3D revisada com silhueta corporal contínua, sobreposição visual de regiões musculares, clique por raycasting e rotação por arraste; continua explicitamente esquemática, não clínica.

## Etapa 2 — Sincronização offline
**Estado: parcialmente implementada.**
- Cache de recursos GET separado por usuário, TTL e limite.
- Outbox transacional/local cifrada para rascunhos e operações de resultado incerto.
- Feed incremental `GET /api/sync/changes`, filtrado por IDs de recursos de alunos acessíveis, com paginação e cursor persistido por usuário.
- Quando não há alterações, o Studio prioriza o cache; quando há alterações, revalida a workspace pela API.
- Limite conhecido: o feed usa `RecursoId` da auditoria; alterações em entidades filhas que não carreguem o ID do aluno no registro de auditoria podem não invalidar o cache. A invalidação completa por agregado ainda depende de propagar o `AlunoId` para a auditoria.
- Ainda pendente: versões/ETags por agregado, conflitos 409, idempotência para os POSTs e replay automático seguro. Não será habilitado até a API garantir deduplicação e concorrência.
- Próximos contratos de backend: `Idempotency-Key` persistida por usuário/operação, resposta reproduzível para repetição, versão por agregado (`ETag`/`If-Match` ou `rowversion`) e resposta 409 com versão atual e metadados suficientes para reconciliação.
- Próximo fluxo de cliente: estados `pending`, `sending`, `confirmed`, `conflict` e `unknown`; replay somente de operações idempotentes confirmadas pelo backend; painel de resolução manual para conflitos sem sobrescrever dados remotos silenciosamente.

## Etapa 3 — Athlete Workspace
**Estado: parcialmente implementada.**
- Diretório de alunos, seleção do atleta, avaliações, periodizações, execução e linha do tempo; telas e serviços separados por feature.
- Histórico de avaliação e execuções; auditoria global continua exclusiva de ADMIN.
- Ainda pendente: consolidar todos os dados contextuais em uma única consulta eficiente e apresentar timeline unificada de alterações para PERSONAL.
- Próximos incrementos: resumo contextual com identidade, objetivos, anamnese, medidas, avaliações, periodizações, prescrições e execuções; timeline unificada com paginação; filtros por período/tipo; atalhos contextuais para iniciar prescrição, avaliação ou análise muscular.

## Etapa 4 — Training Studio
**Estado: parcialmente implementada.**
- Catálogo de exercícios, criação de treino e inclusão de exercícios.
- Editor de microciclo (semanas/dias/treinos), volume muscular semanal e captura de execução.
- Ainda pendente: templates, blocos de progressão/deload, simulação comparativa antes de persistir, calendário visual completo e atomicidade de composição do treino.
- Próximos incrementos: templates reutilizáveis por profissional/equipe; editor de séries com RIR/RPE, carga, repetição, descanso e variações suportadas pelo DTO; blocos de progressão/deload; calendário por aluno; prévia de alterações e diferenças antes de salvar; endpoint transacional de composição para impedir treinos parcialmente montados.
- Volume muscular deve distinguir séries diretas/indiretas e apresentar a origem do cálculo; coeficientes precisam ser configuráveis e validados antes de qualquer recomendação automática.

## Etapa 5 — Assessment Studio
**Estado: parcialmente implementada.**
- Formulário principal e histórico de avaliações.
- Anamnese, perímetros, dobras cutâneas, testes de carga e cargas por exercício ligados aos DTOs existentes.
- Anatomia 3D procedural compartilhada visualmente; não é atlas anatômico clínico.
- Ainda pendente: fotos/arquivos ligados a avaliações, comparação longitudinal completa e exportação de relatórios.
- Próximos incrementos: contrato explícito de anexos vinculados a `AvaliacaoId` com autorização, limites e retenção; comparador de medidas por data com unidades e dados ausentes explícitos; relatórios exportáveis com identificação da origem dos dados e trilha de auditoria.
- Anatomia deve evoluir para atlas licenciado ou modelo próprio validado, com mapeamento de regiões para grupos musculares e estados acessíveis por clique/teclado; não apresentar a malha procedural atual como anatomia clínica.

## Etapa 6 — Fitness Intelligence
**Estado: parcialmente implementada.**
- Indicadores operacionais da API (sessões, revisões pendentes, alertas de dor e pendências), séries concluídas, tonelagem, adesão quando há agenda e séries efetivas.
- Cobertura de qualidade cadastral local e distribuição de volume.
- ML/IA deliberadamente fora do escopo atual.
- Ainda pendente: séries temporais robustas, filtros temporais, comparações, calibração de coeficientes e relatórios exportáveis.
- Próximos incrementos: agregados por aluno e equipe; filtros por janela temporal; comparações entre ciclos e períodos equivalentes; métricas de consistência/qualidade dos dados; gráficos de evolução com intervalos e lacunas visíveis; exportação de relatórios.
- Preparação para ML: dataset versionado, consentimento/base legal revisados, anonimização/pseudonimização, definição de alvo, avaliação de viés e divisão temporal treino/validação/teste. Não treinar nem exibir predição enquanto esses critérios não forem aprovados.

## Etapa 7 — Integração e lançamento
**Estado: pendente de validação de ambiente real.**
- Build/typecheck local dos projetos, testes unitários Rust da allowlist e geração de migration/instalador.
- Ainda pendente: E2E com PostgreSQL e contas ADMIN/PERSONAL, testes de sincronização/concorrência/performance/segurança em ambiente real, aplicação de migration no banco alvo, atualização automática e treinamento da equipe.
- Matriz mínima de E2E: login/logout/refresh para ADMIN e PERSONAL; bloqueio de ALUNO; seleção/troca de aluno; autorização por aluno; criação e leitura de treino/periodização/avaliação; dados ausentes; sessão expirada; API indisponível; cache isolado por usuário; cursor incremental; operação desconhecida e conflito.
- Matriz de qualidade: acessibilidade por teclado/leitor de tela, escalas de janela, temas claro/escuro, renderização WebGL em GPU suportada, resize, ciclo de vida da cena e fallback quando WebGL não estiver disponível.
- Lançamento: assinatura/versionamento do instalador, atualização incremental, backup e rollback, política de logs/suporte, manual de operação e treinamento dos profissionais.

## Etapas transversais obrigatórias
- **Identidade e acesso:** login de profissionais pela API; sessão e refresh no cofre do sistema; logout com revogação; bloqueio de perfis não profissionais; nenhuma senha no cache/log.
- **Contexto do aluno:** seletor global persistente durante a navegação, seleção explícita antes de criar/alterar dados e indicação visível do aluno ativo em todos os módulos de domínio.
- **Interface:** temas claro/escuro/sistema, estados vazios/erro/carregamento, navegação por teclado, responsividade e feedback de salvamento/sincronização.
- **Dados reais:** fixtures só em modo de demonstração explicitamente ativado; não misturar amostras fictícias com respostas da API nem apresentar zero como dado clínico.

## Critérios para declarar a primeira versão completa
1. Todas as etapas com fluxos principais operacionais, sem dados demonstrativos confundidos com dados reais.
2. Contratos de versão/idempotência/conflito implementados no backend e consumidos pelo Studio.
3. Testes automatizados de integração e E2E passando com banco e contas de teste.
4. Instalador atualizado, procedimento de atualização/rollback e documentação operacional testados.
5. Aprovação dos fluxos com equipe usando contas e dados de homologação.

## Dependências externas
- Banco PostgreSQL de desenvolvimento/homologação acessível para aplicar migrations e validar consultas.
- Contas profissionais de teste ADMIN e PERSONAL e alunos de teste.
- Definição de política de conflitos para edição concorrente de treinos/avaliações.
- Definição de política de atualização e distribuição dos instaladores Windows.

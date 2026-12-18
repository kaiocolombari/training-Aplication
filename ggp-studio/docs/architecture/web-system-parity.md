# Paridade do web-system no GGP Studio

## Escopo integrado

O Studio incorpora o código-fonte de web-system/app/src em src/features/web-console, incluindo componentes, contextos, funções de cálculo, interfaces, telas, serviços, tipos, utilitários e assets. O conjunto copiado contém 121 arquivos de origem.

A navegação usa createMemoryRouter e RouterProvider dentro do próprio processo Tauri. Não há iframe, servidor web paralelo ou redirecionamento para o navegador. O CSS de apresentação do web-system foi reproduzido em web-console.css com seletores próprios sob .web-console-root; os utilitários Tailwind permanecem disponíveis sem carregar o reset global do web-system sobre a interface nativa do Studio.

## Áreas disponíveis

- Painel inicial, indicadores e listas de alunos.
- Gestão de equipe, vínculos, convites e solicitações de cadastro.
- Ficha e atendimento: avaliações, anamnese, comparação, prescrição, periodização, volume, intensidade e salvamento.
- Controle do aluno, histórico, execução mobile, evolução e visualizador anatômico/tendíneo.
- Biblioteca de exercícios, vídeos e sugestões.
- Comunicação: conversas, anexos, avisos, notificações e denúncias.
- Tarefas, feedback, arquivos de equipe, central de e-mails, relatórios, indicadores, manutenção e auditoria.
- Configurações, preferências, controle avançado e rotas públicas já existentes no web-system.

O Studio mantém também os seus módulos desktop próprios (visão geral, atletas, treinamento, avaliações, inteligência, biblioteca, anatomia e sincronização). A opção Gestão completa abre a implementação integral do web-system; Visão do aluno abre a prévia do aplicativo.

## Adaptação para Tauri

Os serviços copiados mantêm os contratos de domínio e usam o adaptador em service/api.ts. Em runtime Tauri, as leituras e mutações passam pelos comandos de desktopApi e pelo cliente Rust autenticado por Bearer token, com refresh de sessão e cache de leitura SQLite. Para não ampliar as origens CORS do backend apenas para o WebView, o chat no Studio envia mensagens/anexos pela API HTTP e atualiza conversas/mensagens por polling; presença e indicador de digitação em tempo real ficam indisponíveis no desktop por enquanto.

- Leituras: allowlist explícita em src-tauri/src/security.rs; recursos permitidos podem ser lidos do cache local quando offline.
- Mutações JSON: api_mutate com allowlist por método/rota.
- Uploads: api_upload com multipart, limite de 50 MB por arquivo e 80 MB por requisição.
- Downloads: api_download com limite de 50 MB.
- A autorização final continua sendo validada pela API; a allowlist do desktop é uma camada adicional de proteção.

Limite operacional atual: as mutações do console web exigem API online e não entram automaticamente na outbox offline do Studio. O cache local é usado para leituras; o fluxo offline com fila/sincronização continua disponível nos módulos nativos que já o implementam. Isso evita enfileirar operações administrativas ou uploads sem semântica de idempotência. O console mostra os erros de conectividade em vez de fingir que uma alteração foi salva.

## Autenticação e permissões

O Studio continua aceitando somente contas profissionais ADMIN/PERSONAL. A autenticação e o encerramento de sessão usam o cofre/fluxo nativo do Studio. As telas e rotas do portal web foram copiadas, mas cadastro de aluno por convite não é habilitado no desktop; o fluxo de entrada do aluno continua no aplicativo mobile. As regras de permissão das telas e a autorização da API são preservadas.

## Visão do aluno

A prévia usa o aluno selecionado no Studio e carrega a ficha completa via GET /api/cadastros/alunos/{id}. Apresenta as abas Hoje, Treinos, Evolução, Músculos e Perfil, incluindo o modelo 3D Écorché compartilhado e os exercícios da ficha. A tela de execução é somente demonstrativa: não grava séries nem envia dados como se o aluno tivesse realizado o treino. Indicadores de evolução usam registros concluídos e não substituem dados ausentes pela prescrição.

## Manutenção da cópia

A pasta src/features/web-console é a cópia embarcada e adaptada. Ao sincronizar novas alterações do web-system, comparar os arquivos antes de copiar para preservar os adaptadores Tauri em:
- service/api.ts
- service/authService.ts
- service/chatRealtimeService.ts
- screen/painel.tsx
- WebConsole.tsx e desktopContext.tsx

O arquivo app.css preserva a origem; web-console.css é a versão escopada usada pelo Studio. Após atualizar o app.css de origem, execute npm run scope:web-console-css para regenerar a folha isolada.

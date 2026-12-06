# Cache de treinos, catálogo e histórico mobile

## Cache semanal e modo offline

- O dashboard é persistido em `AsyncStorage` por aluno e semana local, usando a segunda-feira como início (`@treino-system/dashboard:v2:<alunoId>:AAAA-MM-DD`).
- Ao abrir o app, o cache da semana é exibido primeiro. Em seguida, a API é consultada em segundo plano para atualizar a ficha e baixar todos os dias de todas as semanas prescritas na periodização.
- O cache offline mantém os treinos, exercícios, prescrições e metadados/URLs dos vídeos associados à semana atual. Fora de conexão, o calendário libera apenas os dias dessa semana; em conexão, permite navegar por todos os dias publicados pelo personal.
- O player de vídeo usa o cache nativo do Expo Video depois que uma demonstração é reproduzida online. Vídeos que nunca foram abertos podem não estar no aparelho; nesse caso o exercício, a descrição e a prescrição continuam acessíveis e o player explica que aquela demonstração não foi baixada.
- Avaliações, execuções, notificações e feedbacks são compactados para limitar o tamanho (últimas 12 avaliações, execuções dos últimos 30 dias até 100 registros, 6 ciclos de volume e 30 notificações/feedbacks).
- Se um GET falhar e a informação não estiver no cache, o app informa que está em modo offline e que aquele conteúdo ainda não foi baixado. Não apresenta uma agenda vazia como se o personal não tivesse prescrito treinos.
- A primeira autenticação e o aceite dos termos exigem conexão. Com **Manter conectado** ativado, o perfil e os tokens são preservados para permitir reabrir a área do aluno offline após uma autenticação válida anterior; as operações que dependem do servidor continuam aguardando conexão.
- Notas adicionadas aos dias do calendário são locais ao aparelho e não são enviadas à equipe.
- A tela inicial e a lista de treinos oferecem atualização manual e gesto de puxar para baixo.

## Atualização da biblioteca de vídeos

- `GET /api/exercicios/catalogo/version` retorna uma versão leve calculada a partir da quantidade de exercícios ativos e do maior `AtualizadoEmUtc`.
- Inclusão/edição de sinônimos e inclusão/remoção/seleção de vídeo principal atualizam o timestamp do exercício.
- O mobile consulta essa versão ao abrir o cache e, enquanto o app está em primeiro plano, a cada 90 segundos.
- Quando a versão muda, o dashboard e as URLs dos vídeos são atualizados. A sessão ativa recebe apenas os novos campos `videoUrl` e `videoTitle` por ID de exercício; séries, cargas, descansos, cronômetros e progresso não são substituídos.
- Os bytes dos vídeos não são baixados em lote durante o carregamento da ficha. O player nativo usa o cache de mídia do `expo-video` ao reproduzir cada demonstração, evitando consumir armazenamento e dados móveis com vídeos que talvez não sejam assistidos.

## Relatórios de vídeo ausente

- O mobile envia um feedback `VIDEO_NAO_ENCONTRADO` com nome do exercício, nome/ID do treino, ID do exercício, plataforma e horário.
- A equipe encontra esses registros em **Feedback dos alunos**. O botão **Verificar novamente** executa a busca atual do catálogo e apresenta candidatos/quantidade de vídeos, sem associar exercícios automaticamente.
- Se o exercício existir, edite seus sinônimos na Biblioteca. Se não existir, cadastre o exercício e adicione o vídeo autorizado.

## Histórico compacto

- Ao concluir, a sessão ativa é removida de `@treino-system/active-session` e é gravado um resumo separado: treino, datas, duração, séries concluídas, exercícios, repetições e melhor carga por exercício.
- O histórico antigo em formato de sessão completa é convertido para o novo resumo na próxima hidratação.
- Entradas com mais de 30 dias são removidas durante a hidratação/conclusão; a tela exibe apenas as sessões do mês corrente.
- A fila de sincronização offline continua guardando o payload detalhado até que a API confirme o recebimento. Esse dado é separado do histórico visual compacto.
- Quando a API volta a responder de forma estável, a fila é enviada automaticamente; tentativas malsucedidas mantêm os pacotes no aparelho para nova tentativa.
- Uma sessão só pode ser iniciada no dia em que está programada. Dias anteriores e futuros permanecem disponíveis para consulta, mas não para iniciar o treino.

## Evolução / ML

A área de projeção está marcada como **Em breve**. Nenhum valor preditivo é apresentado até que o modelo de Machine Learning seja implementado, validado e aprovado.

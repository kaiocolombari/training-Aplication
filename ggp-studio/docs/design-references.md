# Referências de produto e decisões de UX

O Studio adota padrões de interação observados em produtos de coaching e performance. As referências orientam fluxos e hierarquia de informação; não copiamos identidade visual, textos proprietários ou assets.

## Trainerize — visão operacional e progresso

Referência: https://www.trainerize.com/

Padrões adotados:
- Dashboard com visão rápida de pendências e contexto operacional.
- Indicadores de progresso separados por dimensão, evitando condensar tudo em um score opaco.
- Histórico e métricas apresentados como séries temporais quando há dados suficientes.

Adaptação no GGP Studio:
- Athlete Workspace prioriza identidade, contexto e histórico do atleta.
- Fitness Intelligence distingue dados reais, indicadores indisponíveis e amostras de demonstração.
- A adesão permanece N/D quando não existe denominador de sessões planejadas.

## TrueCoach — calendário e prescrição

Referência: https://truecoach.co/

Padrões adotados:
- Programação organizada em calendário e blocos semanais.
- Prescrição de exercício com séries, repetições, descanso e orientação técnica.
- Execução registrada em relação ao exercício prescrito.

Adaptação no GGP Studio:
- Periodization Workbench separa ciclo, semana, dia e treinos vinculados.
- O editor de treinamento conserva a hierarquia exercício → prescrição.
- A captura de execução reutiliza as prescrições e permite marcar exercícios realizados.

## TrainHeroic — coaching de performance

Referência: https://www.trainheroic.com/coach/

Padrões adotados:
- Workspace de coach centralizado para roster, programação e acompanhamento.
- Ênfase em qualidade da experiência do atleta e em contexto de execução.
- Biblioteca de treinos e acompanhamento de conformidade.

Adaptação no GGP Studio:
- Navegação desktop orientada a tarefas profissionais.
- Volume por grupo muscular é apresentado separando séries diretas e livres.
- Execuções são agregadas localmente para séries concluídas, tonelagem e séries efetivas.

## Diretrizes visuais próprias do Studio

- Desktop-first, com sidebar persistente e conteúdo em painéis de densidade controlada.
- Paleta verde profunda, sage e lime para diferenciar estrutura, dados e foco; sem reproduzir as cores/branding dos produtos citados.
- Tipografia com hierarquia editorial, labels técnicos discretos e números tabulares em métricas.
- Estados de conexão, demonstração, cache e indisponibilidade são explicitados.
- Componentes 3D são carregados sob demanda para evitar custo WebGL na inicialização do workspace.
- Dados reais nunca são substituídos silenciosamente por números demonstrativos.

## Limites das referências

As telas e fluxos de produtos comerciais variam por plano, versão e configuração. As referências acima são direcionais, não uma especificação completa nem uma afirmação de equivalência funcional. O Studio deve preservar os contratos e permissões da API GGP mesmo quando isso divergir de um concorrente.

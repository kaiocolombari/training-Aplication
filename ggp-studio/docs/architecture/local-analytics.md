# Motor analítico local

A primeira função Rust determinística é `analyze_roster`, que recebe os perfis carregados pelo endpoint `GET /api/aluno` (DTO AlunoDTO) e calcula:
- total de perfis;
- ativos e pendentes pelo status de cadastro;
- cobertura de nome completo;
- cobertura de e-mail;
- cobertura dos dois campos;
- percentual de completude antropométrica básica.

A interface usa esse resultado no Fitness Intelligence. Como o DTO de listagem não inclui massa e estatura, a métrica inicial usa os campos que realmente estão presentes no contrato do endpoint. Existe fallback TypeScript para ambientes em que o comando nativo ainda não esteja disponível.

## Próximas métricas
1. Volume prescrito por músculo e por semana.
2. Volume efetivamente realizado usando ExecucaoTreino/ExecucaoExercicio/ExecucaoSerie.
3. Adesão por sessões concluídas versus sessões planejadas.
4. Progressão de carga e repetições por exercício.
5. Tendências antropométricas com intervalos e qualidade dos dados.

Coeficientes de participação muscular devem ser configuráveis e apresentados como estimativas. Nenhum resultado atual é diagnóstico clínico ou modelo preditivo.

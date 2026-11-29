# Mídias do catálogo de exercícios

## Imagens em sequência

- Fonte: [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db)
- Dataset: `free-exercise-db-exercises.json` (876 registros)
- Licença declarada pelo repositório: **Unlicense**
- As imagens são vinculadas somente quando o nome normalizado do exercício corresponde exatamente ao nome ou a um sinônimo já existente no catálogo. O processo é idempotente e não cria exercícios duplicados.
- O dataset contém 876 exercícios (873 com imagens). Na comparação atual com os 343 exercícios do seed do catálogo, 87 nomes/sinônimos tiveram correspondência exata. Os demais não são associados automaticamente para evitar vincular uma demonstração ao exercício errado; ampliar essa cobertura exige revisão de equivalências ou importar novos exercícios sem duplicar os existentes.
- Cada imagem mantém URL, ordem, descrição da etapa, origem, licença e referência da fonte na tabela `ImagensExercicios`.
- As etapas textuais do `exercise-catalog-seed.json` agora são persistidas em `ExerciciosCatalogo.Etapas` e retornadas pela API, além da descrição associada a cada foto.
- O aplicativo mostra as imagens em uma galeria sequencial quando não há vídeo disponível e apresenta a instrução correspondente à etapa.

As imagens são servidas pelo endereço raw do GitHub neste primeiro ciclo. Para produção com maior volume, recomenda-se copiar os arquivos para armazenamento próprio/CDN e manter a referência de origem/licença junto ao arquivo.

**Nota de curadoria:** o repositório declara Unlicense para o dataset, mas a procedência histórica de cada fotografia não é individualmente documentada no projeto. Antes de uma distribuição comercial ampla, mantenha a revisão de mídia e a possibilidade de desativar/remover qualquer arquivo cuja titularidade seja questionada.

## Vídeos existentes

- Fonte: [namnq/workout-free-videos](https://github.com/namnq/workout-free-videos)
- Versão importada: `v2.0.0`
- Licença declarada: **CC0-1.0**

Não usar a licença do código de outro repositório como prova automática de licença para suas imagens ou vídeos. A licença e a origem são registradas por mídia.

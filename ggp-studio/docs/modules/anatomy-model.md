# Atlas anatômico Écorché

## Arquivos e distribuição

- `public/ecorche/ecorche.glb`: arquivo-fonte quantizado, adequado para inspeção no Blender.
- `public/ecorche/ecorche.meshopt.glb`: versão Meshopt usada pelo GGP Studio e pelo web-system.
- Os dois projetos Vite apontam `publicDir` para `../public`; por isso compartilham o mesmo asset sem duplicar o GLB.
- O mobile inclui uma cópia em `mobile-app/assets/models/ecorche/ecorche.meshopt.glb`, registrada como asset Expo.
- Créditos e licença estão junto do modelo em `public/ecorche/ATTRIBUTION.md` e `public/ecorche/LICENSE.md`, com cópias no diretório de assets do mobile.

## Metadados das malhas

O GLB contém 634 estruturas nomeadas. Cada nó anatômico expõe seus `extras` em `object.userData`, principalmente:

- `name`: nome anatômico em inglês; deve ser preferido ao nome do nó do GLTF.
- `layer`: `skeleton`, `deep muscles` ou `superficial muscles`.
- `side`: `left`, `right` ou `midline`.
- `source`, `fma` e, em algumas estruturas, `group`.

Os visualizadores excluem o esqueleto e permitem filtrar camada superficial/profunda e lado. A opção "Ambas" mantém a camada superficial translúcida para revelar a musculatura profunda. A classificação para estatísticas usa os IDs musculares já adotados em cada cliente; estruturas sem correspondência continuam visíveis e selecionáveis, mas não são atribuídas artificialmente a um grupo de treino.

O toggle de sinergistas começa desligado. Quando ativado, as contribuições secundárias estimadas por regras de nome do exercício entram no mapa como séries/estímulos equivalentes e aparecem com seu percentual ao selecionar um grupo. Essa classificação é heurística de prescrição, não medição biomecânica.

## Camada tendínea

O arquivo não contém um catálogo completo de tendões como malhas independentes. Ele nomeia o tendão calcâneo (Aquiles) esquerdo e direito. Outras terminações tendíneas/aponeuróticas são representadas por cores claras nos vértices das malhas musculares; os visualizadores isolam essas regiões com um filtro de cor aproximado. A fáscia toracolombar é apresentada como estrutura relacionada, não como tendão.

As estatísticas do Aquiles são uma estimativa de exposição baseada nos exercícios e séries associados à panturrilha (principalmente gastrocnêmio e sóleo). Não representam tensão mecânica, carga real no tendão, diagnóstico ou risco de lesão. Não há camada de ossos no produto neste estágio.

## Licença

O material geométrico é distribuído sob CC BY-SA 4.0. O uso comercial é permitido, mas a atribuição deve ser mantida e adaptações do material geométrico devem respeitar a condição ShareAlike. O Écorché deriva de BodyParts3D e Z-Anatomy; consulte `ATTRIBUTION.md` para os créditos e avisos das fontes. O modelo não é dispositivo médico e não deve ser usado para diagnóstico ou tratamento.

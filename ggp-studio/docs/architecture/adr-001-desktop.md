# ADR-001 — Desktop privado com Tauri 2

**Status:** aceito.

## Contexto
O GGP já possui Web System, API ASP.NET Core, PostgreSQL e app mobile. O desktop deve oferecer uma bancada especializada sem duplicar regras de negócio ou fonte de verdade.

## Decisão
- Tauri 2 para o shell nativo e WebView2 no Windows.
- React + TypeScript para a camada visual.
- Rust para comunicação HTTP, credenciais, persistência local e futuros motores de cálculo.
- SQLite como cache local assigned-cache; PostgreSQL permanece central.
- Distribuição privada para a equipe.
- Integração compartilhada com a API existente.
- Processamento analítico local.

## Consequências
- O app não acessa PostgreSQL diretamente.
- A API continua validando identidade, escopo e permissões.
- O cache é isolado por usuário local.
- O modo offline não conhece revogações remotas até reconectar.
- O build desktop requer WebView2 e toolchain C++ do Windows.

## Evolução modular Rust
Extrair módulos internos quando as fronteiras estiverem estáveis: domain, training, analytics, sync e media. Não criar microserviços por padrão.

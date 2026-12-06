# Modelo de dados local

O SQLite é operacional e não autoritativo. As tabelas iniciais são:

- `settings`: URL da API, identidade local cifrada e data da última validação.
- `cached_resources`: cache GET cifrado, chave lógica `{usuarioId}:{path}`, expiração de 30 dias, limite de 200 recursos recentes.
- `sync_outbox`: rascunhos locais cifrados, estado e metadados operacionais.

## Isolamento
O identificador do usuário é incorporado à chave de cache e ao prefixo do tipo de agregado da outbox. Consultas, contagens e descartes são filtrados por esse prefixo. O payload da outbox também inclui userId dentro do envelope cifrado.

## Limites
- 100 operações por conta.
- 1 MB por payload.
- Estados usados: pending (rascunho criado sem tentativa de envio) e unknown (requisição de escrita iniciada, mas resultado de rede incerto).
- Não há replay automático.

## Sessão offline
A identidade local cifrada só é restaurada se a última validação estiver dentro de 72 horas. Isso reduz a janela de disponibilidade local, mas não detecta revogação remota ocorrida durante desconexão.

# ADR-002 — Segurança local

**Status:** implementado parcialmente.

- Tokens access/refresh armazenados no Windows Credential Manager.
- Chave AES-256 do cache gerada aleatoriamente e guardada no Credential Manager.
- Cache JSON cifrado com AES-256-GCM e nonce aleatório por gravação.
- Sessão local cifrada.
- Cache separado pelo ID da conta autenticada.
- Logout tenta revogar o refresh token, remove tokens/sessão e apaga snapshots.
- Senha não é persistida.
- HTTPS obrigatório; HTTP apenas em loopback.

## Riscos residuais
A revogação de acesso não é observável enquanto offline. O dispositivo precisa ser privado, protegido por conta Windows e com disco cifrado. O Credential Manager protege segredos em repouso sob a identidade do Windows, mas não substitui controles de endpoint, bloqueio de tela ou política de backup.

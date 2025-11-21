API – Tags de Perfil (Cargo e Interesse)
====================================

Objetivo
--------
Definir claramente como o app atualiza e limpa as tags `role` (cargo) e `interest` (interesse) do perfil de usuário (tipo Chef), para que o backend implemente/alimente um contrato estável evitando múltiplas tentativas e garantindo persistência após reiniciar o app.

Escopo
------
Focado apenas em atualização e remoção de `role` e `interest`. Outros campos do perfil (imagens, cidade, bio) ficam fora deste documento.

Resumo Desejado do Contrato
---------------------------
1. Endpoint único para criar/atualizar/limpar: `POST /api/profile/tags`
2. Payload com chaves claras: `{ "role": "CHEF", "interest": "FREELANCE" }`
3. Limpeza aceita enviando `{ "role": null, "interest": null }` (ou strings vazias) OU via `DELETE /api/profile/tags`.
4. Resposta sempre inclui objeto `user` atualizado com campos normalizados (`role` e `interest` em UPPERCASE ou `null`).
5. Em caso de validação falha, incluir campos `message` e opcional `code`.

Endpoints Atuais/Alvos
----------------------
Base: `https://chamachef-api-stg-722481930201.southamerica-east1.run.app/api`

1. Atualizar / Limpar (principal)
   - Método: `POST`
   - Rota: `/profile/tags`
   - Auth: Bearer token obrigatório.

2. Limpar (alternativa – escolher se manter)
   - Método: `DELETE`
   - Rota: `/profile/tags`

3. Limpar (alternativa dedicada – opcional)
   - Método: `POST`
   - Rota: `/profile/tags/clear`
   - Body: `{ "clear": true }`

4. Consultar estado após atualização
   - Método: `GET`
   - Rota: `/users/{userId}`

Enums Suportados
----------------
`role` (cargo): `COZINHEIRO`, `AUXILIAR`, `CHEF`, `CONFEITEIRO`, `GARCOM`, `OUTROS`

`interest` (interesse): `FREELANCE`, `CONTRATO`, `AMBOS`

Regras de Normalização
----------------------
- Backend deve aceitar case-insensitive e retornar sempre em UPPERCASE.
- Valores inválidos: retornar 400 com `message` explicativa e idealmente `code`, ex.: `INVALID_ROLE`, `INVALID_INTEREST`.

Payloads Exemplos
-----------------
Atualização completa:
```json
{ "role": "CHEF", "interest": "FREELANCE" }
```
Apenas cargo:
```json
{ "role": "AUXILIAR" }
```
Apenas interesse:
```json
{ "interest": "AMBOS" }
```
Limpeza (Opção A preferida):
```json
{ "role": null, "interest": null }
```
Limpeza (variante strings vazias):
```json
{ "role": "", "interest": "" }
```
Limpeza (Opção B – DELETE): sem body.
Limpeza (Opção C – clear):
```json
{ "clear": true }
```

Formato de Resposta (Proposto)
-----------------------------
Sucesso (atualização):
```json
{
  "user": {
    "id": "123",
    "name": "Fulano",
    "role": "CHEF",
    "interest": "FREELANCE",
    "city": "São Paulo"
  }
}
```
Sucesso (limpeza):
```json
{
  "user": {
    "id": "123",
    "name": "Fulano",
    "role": null,
    "interest": null,
    "city": "São Paulo"
  }
}
```
Erro (exemplo de validação):
```json
{
  "message": "Valor de role inválido.",
  "code": "INVALID_ROLE"
}
```

cURL – Testes Rápidos
---------------------
Substitua `TOKEN` e `USER_ID` conforme necessário.

Atualizar tags:
```bash
BASE="https://chamachef-api-stg-722481930201.southamerica-east1.run.app/api"
curl -i -X POST "$BASE/profile/tags" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role":"CHEF","interest":"FREELANCE"}'
```
Limpar via null:
```bash
curl -i -X POST "$BASE/profile/tags" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role":null,"interest":null}'
```
Limpar via vazio:
```bash
curl -i -X POST "$BASE/profile/tags" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role":"","interest":""}'
```
Limpar via DELETE:
```bash
curl -i -X DELETE "$BASE/profile/tags" \
  -H "Authorization: Bearer TOKEN"
```
Limpar via clear endpoint:
```bash
curl -i -X POST "$BASE/profile/tags/clear" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"clear":true}'
```
Verificar resultado:
```bash
curl -s -X GET "$BASE/users/USER_ID" \
  -H "Authorization: Bearer TOKEN" | jq '{role:.role, interest:.interest}'
```

Decisão Necessária do Backend
-----------------------------
Escolher UMA estratégia oficial de limpeza:
- A) `POST /profile/tags` com `null` (recomendado)
- B) `DELETE /profile/tags`
- C) `POST /profile/tags/clear {"clear":true}`

Após definir:
1. Implementar essa rota com retorno consistente (`user`).
2. Garantir que `GET /users/{id}` reflita imediatamente a remoção (cache/replicação coerentes).
3. Documentar possíveis códigos de erro (tabela simples de `code` → significado).

Erros – O que o App Precisa
---------------------------
Sempre que 4xx:
- `message`: string amigável para mostrar ao usuário.
- `code`: identificador técnico para lógica futura (ex.: bloqueio seletivo).

Exemplos sugeridos:
- `INVALID_ROLE`
- `INVALID_INTEREST`
- `ROLE_REQUIRED` (se backend decidir exigir cargo em algum fluxo)
- `INTEREST_REQUIRED`

Fluxo no App (Resumo)
--------------------
1. Usuário abre modal de edição.
2. Ajusta/remover tags.
3. App envia payload (única chamada preferida).
4. Se sucesso: atualiza contexto com `user.role` e `user.interest` (ou null).
5. Se erro: exibe `message`. Se for limpeza e falhar, app hoje faz fallback local (será removido se contrato estabilizar).

Limpeza do Fallback Atual (Plano)
---------------------------------
Assim que backend confirmar formato, removeremos:
- Tentativas múltiplas com variantes no frontend.
- Fallback local silencioso de limpeza.
- Logs de debug `[tags] clearing attempt`.

Checklist para Backend
----------------------
- [ ] Confirmar endpoint principal.
- [ ] Confirmar estratégia de limpeza (A/B/C).
- [ ] Implementar resposta com `user` normalizado.
- [ ] Retornar `role`/`interest` = null na limpeza.
- [ ] Garantir que `GET /users/{id}` reflete imediatamente.
- [ ] Padronizar erros (mensagem + código).
- [ ] Documentar enums aceitos.

Próximos Passos (Frontend)
-------------------------
Após confirmação do backend:
1. Ajustar `profile.tsx` para usar somente o formato aprovado.
2. Remover múltiplas tentativas e logs.
3. Testar ciclo completo (adicionar, alterar, limpar, reiniciar app).
4. Validar persistência ao reabrir.

Envio de Erro Atual (Importante)
--------------------------------
Para concluir a integração, retornar para nós (copiar do log):
- Status e body da tentativa de limpeza que hoje falha.

FIM.

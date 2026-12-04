# Contrato da mensagem de commit

Formato: `tipo(escopo): descrição no imperativo`

| Regra          | Valor                                                                                               |
| -------------- | --------------------------------------------------------------------------------------------------- |
| tipos          | `feat`, `fix`, `refactor`, `test`, `chore`, `docs`, `build`, `ci` (+ demais do config-conventional) |
| escopos        | `api`, `web`, `identity`, `fleet`, `alerts`, `mail`, `db`, `specs` (opcional)                       |
| primeira linha | ≤ 72 caracteres, sem ponto final                                                                    |
| corpo          | cada linha ≤ 100 caracteres                                                                         |
| trailers       | qualquer `Co-Authored-By:` é recusado                                                               |

| Mensagem                                               | Resultado                       |
| ------------------------------------------------------ | ------------------------------- |
| `feat(mail): adiciona e-mail de teste`                 | aceita                          |
| `chore: configura husky`                               | aceita                          |
| `adicionei coisas`                                     | recusada (tipo ausente)         |
| `feat(banco): cria tabela`                             | recusada (escopo fora da lista) |
| `feat(mail): adiciona e-mail.`                         | recusada (ponto final)          |
| `feat(mail): x` + linha `Co-Authored-By: Fulano <f@x>` | recusada (`sem-coautoria`)      |
| `chore: x` + corpo com uma linha de 101 caracteres     | recusada (corpo > 100)          |

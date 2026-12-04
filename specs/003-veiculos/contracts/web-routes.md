# Contrato de rotas da interface

Todas dentro do layout logado, com `authGuard`.

| Rota                   | Tela              | Comportamento                                                                                                                                      |
| ---------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/veiculos`            | Lista             | tabela placa · modelo · ano · km · vencimentos (chip do pior estado); busca por placa/modelo; botão "Novo veículo"; vazio → convite ao 1º cadastro |
| `/veiculos/novo`       | Formulário        | placa (formatada ao digitar), modelo, ano, km inicial, 3 datas opcionais; salvar → detalhe do veículo criado; 409 → erro no campo placa            |
| `/veiculos/:id`        | Detalhe           | dados, 3 vencimentos com estado, histórico do hodômetro (50 + "Ver mais"), "Registrar leitura" com mínimo sugerido; ações Editar e Excluir         |
| `/veiculos/:id/editar` | Formulário        | mesmos campos, km só leitura com a dica "muda por uma nova leitura"; salvar → detalhe                                                              |
| `/painel`              | Painel (alterado) | cartão "Veículos": total, quantos com documento vencido e quantos vencendo; link para `/veiculos`                                                  |

- 404 da API em qualquer tela de veículo → mensagem "Veículo não encontrado" com link para a lista.
- Excluir abre diálogo "Excluir o veículo {placa}? O histórico de leituras também será apagado." →
  confirmar → volta à lista com snackbar.
- A toolbar do layout logado ganha o link "Veículos".
- Chips de estado: `OVERDUE` "venceu há N dias" (cor de erro), `DUE_SOON` "vence em N dias" / "vence hoje"
  (cor terciária), `OK` "em dia", `NOT_SET` "não informado".

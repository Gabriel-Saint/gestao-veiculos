# Contrato: front

Sem rotas novas.

- `/veiculos/:id` (dono): cartão "Manutenção" com os planos (tipo, a cada X km, última em Y km e data,
  próxima, "faltam N km" / "atrasada há N km" com chip de estado), ações "Novo plano", "Registrar
  execução", "Alterar intervalo" e "Excluir" (com confirmação). Formulários em diálogo.
- `/painel` (dono): cartão "Alertas" no topo com a lista de `GET /api/alerts` (chip de gravidade, título,
  detalhe, link) ou "Nenhum alerta. Tudo em dia."
- O motorista não vê planos nem alertas.

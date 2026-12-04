# Contrato: rotas do front

| Rota                      | Layout  | Acesso    | Tela                                                                 |
| ------------------------- | ------- | --------- | -------------------------------------------------------------------- |
| `/aceitar-convite?token=` | público | todos     | Nome e frota, nova senha + confirmação; sucesso → `/meus-veiculos`   |
| `/motoristas`             | logado  | dono      | Lista com busca, situação, CNH com estado, placas, estado vazio      |
| `/motoristas/novo`        | logado  | dono      | Convite: nome, e-mail, CNH, validade, veículos (caixas)              |
| `/motoristas/:id/editar`  | logado  | dono      | Edição (e-mail só leitura), reenviar convite se pendente, remover    |
| `/meus-veiculos`          | logado  | motorista | Veículos atribuídos (placa, modelo, km) ou aviso de nenhum atribuído |
| `/meus-veiculos/:id`      | logado  | motorista | Detalhe do veículo sem ações do dono, com registro de leitura        |
| `/painel`, `/veiculos/**` | logado  | dono      | Como na 003; painel ganha o cartão de motoristas                     |

- `papelGuard('OWNER')` redireciona o motorista para `/meus-veiculos`; `papelGuard('DRIVER')` leva o dono
  para `/painel`.
- Rota inicial após login, aceite ou `''`: dono → `/painel`, motorista → `/meus-veiculos`.
- Menu: dono vê Painel, Veículos, Motoristas; motorista vê Meus veículos. Ambos têm Alterar senha e Sair.
- Detalhe do veículo do dono mostra "Motoristas" com os nomes atribuídos.

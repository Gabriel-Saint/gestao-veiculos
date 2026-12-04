# Contrato de rotas da interface

| Rota                      | Tela              | Acesso  | Comportamento                                                                                      |
| ------------------------- | ----------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `/login?returnUrl=`       | Login             | público | após entrar vai para `returnUrl` ou `/painel`; 403 mostra "confirme seu e-mail" com botão reenviar |
| `/cadastro`               | Cadastro          | público | nome, e-mail, senha, confirmação; ao enviar mostra a mensagem fixa                                 |
| `/confirmar-email?token=` | Confirmação       | público | botão "Confirmar e-mail" chama a API; sucesso → link para login; erro → reenviar                   |
| `/esqueci-senha`          | Esqueci a senha   | público | e-mail; mostra a mensagem fixa                                                                     |
| `/redefinir-senha?token=` | Redefinir senha   | público | senha + confirmação; sucesso → login                                                               |
| `/status`                 | Estado da API     | público | tela da 001                                                                                        |
| `/painel`                 | Painel provisório | logado  | "Olá, {nome}" e nome da frota                                                                      |
| `/alterar-senha`          | Alterar senha     | logado  | atual, nova, confirmação; sucesso → snackbar e volta ao painel                                     |
| `/`                       | —                 | —       | redireciona para `/painel`                                                                         |

Layout público: toolbar simples. Layout logado: toolbar com nome da frota e menu do usuário (Alterar senha, Sair).

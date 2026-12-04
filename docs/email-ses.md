# Envio real pelo Amazon SES

Mudou o `.env`? Reinicie a API: ele só é lido na subida.

## Ligar o envio real (Amazon SES)

Por padrão os e-mails vão só para o Mailpit. Para mandar de verdade pelo SES (região `us-east-2`):

1. **Domínio**: no console do SES (`us-east-2`), em _Identities_, verifique `gwcdigital.com.br` (registros DKIM
   no DNS). A conta precisa estar fora do sandbox para enviar a qualquer destinatário.
2. **Usuário IAM só para enviar**: crie um usuário sem acesso ao console, com esta política, e gere uma chave
   de acesso:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{ "Effect": "Allow", "Action": "ses:SendEmail", "Resource": "*" }]
   }
   ```

3. **`.env`** (`apps/api/.env`, ignorado pelo Git; nunca no `.env.example`):

   ```bash
   MAIL_DRIVER=ses
   MAIL_FROM=frota@gwcdigital.com.br
   AWS_REGION=us-east-2
   AWS_ACCESS_KEY_ID=<chave>
   AWS_SECRET_ACCESS_KEY=<segredo>
   ```

   Faltando a chave ou o segredo, a API não sobe e lista o que falta.

4. **Teste com o simulador** (não afeta a reputação da conta) e depois com o seu e-mail:

   ```bash
   for to in success bounce complaint; do
     curl -X POST http://localhost:3000/api/dev/test-mail \
       -H "Content-Type: application/json" -d "{\"to\":\"$to@simulator.amazonses.com\"}"
   done
   curl -X POST http://localhost:3000/api/dev/test-mail \
     -H "Content-Type: application/json" -d '{"to":"<seu-email>"}'
   ```

   O log da API mostra `Enviado "E-mail de teste" para …` em cada um.

5. **Pronto quando**: em http://localhost:4200/esqueci-senha, peça com o seu e-mail; "Redefinir senha" chega na
   caixa de entrada vindo de `frota@gwcdigital.com.br` e o link troca a senha.

Se o SES recusar (credencial errada, remetente fora do domínio), a tela responde normal, o sistema tenta mais uma
vez e o log mostra `Falha ao enviar "<assunto>" para <destinatário>: <motivo>`, sem a chave. O resumo de alertas
que falhou é enviado de novo na próxima verificação. Para voltar ao Mailpit, `MAIL_DRIVER=smtp`.

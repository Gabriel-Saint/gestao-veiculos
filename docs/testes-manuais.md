# Roteiros de teste à mão

Com `npm run dev` e o Mailpit no ar. Os e-mails aparecem em http://localhost:8025.

## Testar a identidade à mão

Com `npm run dev` e o Mailpit no ar:

1. Em http://localhost:4200/cadastro, crie uma conta. O e-mail "Confirme seu e-mail" chega em
   http://localhost:8025; abra o link e clique em **Confirmar e-mail**.
2. Entre em `/login`: o painel mostra "Olá, {nome}" e a frota. Recarregue a página: a sessão continua.
3. Em **Sair**, a sessão acaba; `/painel` volta a pedir login.
4. Em `/esqueci-senha`, peça o link. Abra "Redefinir senha" no Mailpit, defina a nova senha e entre com
   ela. Chega também "Sua senha foi alterada".
5. Logado, use o menu **Alterar senha**: outras abas/navegadores perdem a sessão, esta continua.

O mesmo fluxo de redefinição roda automático em `npm run test:e2e:db -w api`, que lê o link pela API do
Mailpit.

## Testar os veículos à mão

1. Logado como dono, abra **Veículos** → **Novo veículo**. Digite `abc1d23`: o campo mostra `ABC1D23`;
   `abc1234` vira `ABC-1234`. Salve com km inicial 45.000 e IPVA vencido ontem.
2. Na lista, o veículo aparece com "IPVA venceu há 1 dia" em vermelho; a busca acha por placa ou modelo.
3. No detalhe, registre 45.350: o histórico mostra a leitura com seu nome. Tente 45.000: o formulário barra.
4. Repita o cadastro com a mesma placa: "Já existe um veículo com esta placa na sua frota".
5. Crie outra conta (outra frota) e abra a URL do veículo: "Veículo não encontrado".
6. Exclua o veículo: pede confirmação e volta para a lista.

## Testar os motoristas à mão

1. Como dono, cadastre a Strada e o Gol. Em **Motoristas → Convidar motorista**, preencha Carlos, um
   e-mail de teste, CNH `123.456.789-01`, validade daqui a 10 dias, e marque só a Strada.
2. A lista mostra Carlos "Pendente", "CNH · vence em 10 dias" e a placa da Strada.
3. No Mailpit, abra "Convite de motorista": o link leva a `/aceitar-convite` com o nome de Carlos e da frota.
   Defina a senha: "Meus veículos" abre já conectado, só com a Strada.
4. Abra a Strada e registre uma leitura maior que a atual. Saia, entre como dono e abra a Strada: a leitura
   aparece com o autor "Carlos" e Carlos está em "Motoristas".
5. Como Carlos, `/veiculos` e `/motoristas` voltam para "Meus veículos"; a URL do Gol dá "Veículo não
   encontrado".
6. Como dono, remova Carlos: a leitura fica com "usuário removido" e Carlos perde o acesso.

O fluxo convite → aceite → leitura também roda automático em `npm run test:e2e:db -w api`.

## Testar manutenção e alertas à mão

1. Como dono, cadastre a Strada com km 49.600 e seguro daqui a 10 dias. No detalhe, em **Manutenção →
   Novo plano**, crie "Troca de óleo" a cada 10.000 km, última aos 40.000: aparece "faltam 400 km".
2. Registre uma leitura de 50.100: o plano passa a "atrasada há 100 km".
3. No painel, o cartão **Alertas** mostra o óleo atrasado e o seguro vencendo, com link para o veículo.
4. Rode `curl -X POST http://localhost:3000/api/dev/run-alerts`: chega no Mailpit um "Resumo de alertas"
   com os dois itens. Rode de novo: a resposta traz `emails: 0` e nada novo chega.
5. Em **Registrar execução**, informe 50.100: a próxima vira 60.100 e o alerta de óleo some do painel.

O passo 4 também roda automático em `npm run test:e2e:db -w api`.

# Quickstart: Motoristas

## Pré-requisitos

Ambiente da 002/003 no ar: Postgres, Mailpit (`npm run mailpit`), `npm run db:migrate -w api`, `npm run dev`.

## Automático

```bash
npm test                       # unitários e e2e com dublês (API) + front
npm run test:e2e:db -w api     # banco _test + Mailpit: convite → aceite → leitura com autor
```

## Manual (critério de pronto)

1. Como dono, cadastre a Strada e o Gol (003).
2. Em **Motoristas → Convidar motorista**, preencha Carlos, um e-mail de teste, CNH `123.456.789-01` e
   validade daqui a 10 dias; marque só a Strada. A lista mostra Carlos "Pendente", "vence em 10 dias" e a
   placa da Strada.
3. No Mailpit, abra "Convite de motorista"; o link leva a `/aceitar-convite` com o nome de Carlos e da frota.
4. Defina a senha: a tela "Meus veículos" abre já conectado, só com a Strada.
5. Abra a Strada e registre uma leitura maior que a atual.
6. Saia, entre como dono e abra a Strada: a leitura aparece com o autor "Carlos" e Carlos está em
   "Motoristas" do veículo.
7. Como Carlos, tente `/veiculos/novo` e `/motoristas`: volta para "Meus veículos". Pela URL, abra o Gol:
   "Veículo não encontrado".
8. Como dono, remova Carlos: a leitura continua com "usuário removido"; Carlos perde o acesso.

## Validação

_A preencher na tarefa de validação manual._

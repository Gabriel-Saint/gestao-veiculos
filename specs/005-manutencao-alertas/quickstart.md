# Quickstart: Manutenção e alertas

## Pré-requisitos

Ambiente das features anteriores no ar: Postgres, Mailpit, `npm run db:migrate -w api`, `npm run dev`.

## Automático

```bash
npm test                       # unitários e e2e com dublês (API) + front
npm run test:e2e:db -w api     # banco _test + Mailpit: verificação duas vezes → um e-mail
```

## Manual (critério de pronto)

1. Como dono, com a Strada em 49.600 km, abra o veículo e crie "Troca de óleo", a cada 10.000 km, última aos
   40.000: aparece "faltam 400 km" em atenção.
2. Edite o seguro da Strada para daqui a 10 dias e convide um motorista com CNH vencida ontem.
3. O painel mostra três alertas, a CNH vencida primeiro.
4. `curl -X POST http://localhost:3000/api/dev/run-alerts` → `{ "emails": 1, ... }`; o Mailpit tem um
   "Resumo de alertas" com os três itens.
5. Rode de novo: `{ "emails": 0 }` e nada novo no Mailpit.
6. Registre a troca de óleo aos 49.600 km: o alerta de manutenção some do painel.

## Validação

_A preencher na tarefa de validação manual._

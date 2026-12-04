# Quickstart: Veículos

Roteiro para provar a feature de ponta a ponta. Pré-requisitos: os da 002 (Postgres com `setup-db.sh`,
Mailpit, `.env` e `.env.test`), e duas contas de dono confirmadas (A e B).

## Automático

```bash
npm run db:migrate            # aplica a migration veiculos
npm test                      # unitários + e2e HTTP (sem Docker), inclui isolamento entre frotas
npm run test:e2e:db -w api    # banco _test: placa única e leituras concorrentes
```

## À mão (`npm run dev`, http://localhost:4200)

1. Entre como **A**. Em **Veículos**, a lista vazia convida a cadastrar.
2. **Novo veículo**: placa `abc1d23`, modelo "Fiat Strada", ano 2022, km 45000, seguro vencendo daqui a
   10 dias. O campo mostra `ABC1D23`; ao salvar abre o detalhe, com a leitura inicial no histórico.
3. Cadastre outro com placa `abc-1234` e IPVA de ontem. A lista mostra `ABC-1234` com "venceu há 1 dia"
   e o primeiro com "vence em 10 dias". Tente cadastrar `ABC1234` de novo → "Já existe um veículo com esta
   placa na sua frota".
4. No detalhe do primeiro, **Registrar leitura** 45350 → km atual 45.350 e leitura no topo. Tente 45000
   → "A quilometragem deve ser maior que a atual (45.350 km)".
5. **Editar**: o km aparece só para leitura; troque o modelo e salve.
6. Copie o endereço do detalhe. Saia, entre como **B**: a lista não mostra os veículos de A, e o endereço
   copiado mostra "Veículo não encontrado".
7. Volte como **A**, **Excluir** o segundo veículo e confirme: some da lista.
8. O painel mostra o total de veículos e quantos têm documento vencido ou vencendo.

## Validação

_A preencher na execução (T-final de `tasks.md`)._

# Implementation Plan: Motoristas

**Branch**: `004-motoristas` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-motoristas/spec.md`

## Summary

Adicionar ao contexto `fleet` o agregado `Driver` (perfil do motorista: CNH e validade) e as atribuições
veículo–motorista (N:N). O convite cria, numa transação, o usuário `DRIVER`/`PENDING` da frota, o perfil e
as atribuições; depois a porta `DriverInvitations` (implementada pela identidade) emite o token `INVITE` de
72 h e envia o e-mail "Convite de motorista". O aceite fica na identidade: consome o token, define a senha,
ativa e abre a sessão igual ao login. As rotas de veículos passam a aceitar o motorista em listar, ver e
registrar leitura, sempre restritas aos veículos atribuídos a ele; criar, editar e excluir continuam só do
dono. O estado da CNH reusa a regra de vencimento da 003. No front entram lista e formulário de motoristas,
a página pública `/aceitar-convite`, a tela "Meus veículos" e a navegação por papel.

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js 22+ (ESM na API)

**Primary Dependencies**: herdadas da 003. Nenhuma dependência nova. No front: `MatCheckboxModule` para a
seleção de veículos.

**Storage**: PostgreSQL; 2 tabelas novas (`drivers`, `vehicle_drivers`) via Prisma Migrate.

**Testing**: Vitest. Domínio (`Driver`, `CnhNumber`, `dueStatus`) e casos de uso com repositórios em
memória e `FixedClock`; e2e HTTP com dublês (dono A, dono B, motorista); integração `drivers.db-e2e-spec.ts`
no banco `_test` com o fluxo convite → aceite → leitura lendo o link no Mailpit (critério de pronto). Front
com `HttpTestingController`.

**Target Platform**: máquina local; navegador moderno.

**Project Type**: web application (API + SPA) em monorepo.

**Performance Goals**: lista de motoristas numa consulta por frota; sem paginação (dezenas por frota).

**Constraints**: frota e papel sempre do token; motorista restrito aos veículos atribuídos (404 igual);
convite atômico (usuário + perfil + atribuições); e-mail fora da transação e sem derrubar o caso de uso.

**Scale/Scope**: 6 rotas `/api/drivers`, 2 rotas públicas de convite, 3 rotas de veículos abertas ao
motorista; 4 telas novas + painel, detalhe de veículo e navegação ajustados.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio                | Como o plano atende                                                                                                                             | Status |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Hexagonal             | `Driver` no domínio da frota; portas `DriverRepository` e `DriverInvitations`; identidade implementa o convite; Prisma só nos adaptadores       | ✅     |
| II. Front moderno        | Páginas standalone `OnPush`, `httpResource`, signals, guard funcional por papel, Material                                                       | ✅     |
| III. Dados por frota     | `drivers.fleet_id`; atribuição só entre veículo e motorista da mesma frota (checada no caso de uso e no adaptador); outra frota → 404           | ✅     |
| IV. E-mail só pela porta | Convite enviado pela `MailSender` via identidade; falha vira log e o dono reenvia                                                               | ✅     |
| V. Testes                | Unitários de domínio e casos de uso; e2e HTTP; integração no banco `_test`                                                                      | ✅     |
| VI. Segurança            | Token de convite só como hash, 72 h, uso único, substituído no reenvio; motorista pendente não entra; motorista removido perde sessão e refresh | ✅     |
| VII. Simplicidade        | Sem tabela de convites (reusa `auth_tokens` tipo `INVITE`); atribuição salva como conjunto inteiro; sem paginação                               | ✅     |

**Pós-design (Phase 1)**: reavaliado após `data-model.md` e `contracts/`. A porta `DriverInvitations` é a
única ponte frota → identidade, para o caso de uso de convite não importar código da identidade.

## Project Structure

### Documentation (this feature)

```text
specs/004-motoristas/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── drivers-api.md
│   └── web-routes.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/
├── prisma/
│   ├── schema.prisma                         # + Driver, VehicleDriver
│   └── migrations/<ts>_motoristas/migration.sql
├── src/modules/
│   ├── fleet/
│   │   ├── domain/{due-status.ts, cnh-number.ts, driver.ts, errors.ts}   # document-status usa due-status
│   │   ├── application/
│   │   │   ├── ports/{driver-repository.ts, driver-invitations.ts, vehicle-repository.ts (escopo)}
│   │   │   ├── vehicle-access.ts             # escopo por papel: dono = frota, motorista = atribuídos
│   │   │   ├── driver-view.ts
│   │   │   └── use-cases/{invite-driver, resend-invite, list-drivers, get-driver, update-driver,
│   │   │                  remove-driver}.ts  # + list/get vehicle e leituras com escopo por papel
│   │   ├── infrastructure/
│   │   │   ├── http/{drivers.controller.ts, drivers.schemas.ts, vehicles.controller.ts}
│   │   │   └── persistence/{prisma-driver.repository.ts, prisma-vehicle.repository.ts}
│   │   └── testing/{in-memory-driver.repository.ts, fake-driver-invitations.ts}
│   ├── identity/
│   │   ├── application/use-cases/{send-driver-invite, get-invite, accept-invite}.ts
│   │   └── infrastructure/{http/auth.controller.ts, identity-driver-invitations.ts}
│   └── mail/application/templates/auth-emails.ts  # + driverInviteMail
└── test/{drivers.e2e-spec.ts, drivers.db-e2e-spec.ts}

apps/web/src/app/
├── models/motorista.model.ts
├── services/motoristas.service.ts
├── guards/papel.guard.ts
├── components/estado-vencimento/            # generaliza estado-documento para a CNH
└── pages/{motoristas, motorista-form, aceitar-convite, meus-veiculos}/
    # + veiculo-detalhe (ações por papel e motoristas atribuídos), painel, layout, login
```

**Structure Decision**: motoristas ficam no contexto `fleet`, como prevê o plano do projeto; a conta e o
convite ficam na `identity`. A frota pede o envio do convite pela porta `DriverInvitations`, exportada pelo
`IdentityModule`. O usuário e o perfil nascem juntos no adaptador Prisma da frota, que é o único ponto que
escreve nas duas tabelas numa transação.

## Complexity Tracking

Nenhuma violação da constituição a justificar.

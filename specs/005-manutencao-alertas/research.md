# Research: Manutenção e alertas

## R1. Situação do plano

- **Decision**: `nextKm = lastDoneKm + intervalKm`; `remaining = nextKm - currentKm`; `OVERDUE` se
  `remaining < 0`, `DUE_SOON` se `0 ≤ remaining ≤ 500`, `OK` acima. Calculada no domínio, nunca guardada.
- **Rationale**: muda com cada leitura do hodômetro; guardar exigiria sincronizar.

## R2. Marcos

- **Decision**: documento e CNH: `D30` (16–30 dias), `D15` (8–15), `D7` (0–7), `OVERDUE` (< 0), sempre com
  a data do vencimento: `D15@2026-12-14`. Manutenção: `SOON@<nextKm>` e `LATE@<nextKm>`.
- **Rationale**: a data/próxima no marco faz um novo ciclo (renovação, execução registrada) gerar avisos
  novos sem apagar o histórico; marcos perdidos não são reenviados porque só o atual é calculado.
- **Alternatives**: apagar logs ao renovar (precisaria de gatilho em cada caso de uso).

## R3. Alvo

- **Decision**: `target_id` texto: `vehicleId:LICENSING|IPVA|INSURANCE`, `driverId`, `planId`; `kind`
  `DOCUMENT|CNH|MAINTENANCE`. Unique `(kind, target_id, milestone)`.
- **Rationale**: um veículo tem três documentos; texto evita tabela extra.

## R4. Leitura da frota

- **Decision**: `alerts` recebe as portas `VehicleRepository`, `DriverRepository`,
  `MaintenancePlanRepository` (exportadas pelo `FleetModule`) e `UserRepository.listActiveOwners()`
  (exportada pelo `IdentityModule`). `openAlerts(snapshot, now)` é pura.
- **Rationale**: nenhum SQL novo de leitura; os dublês em memória já servem aos testes e2e.
- **Alternatives**: consulta Prisma dedicada (mais rápida, mas duplica mapeamentos).

## R5. Registro só após envio aceito

- **Decision**: `MailSender.send` passa a devolver `Promise<boolean | void>`; o `SafeMailSender` devolve
  `false` quando esgota as tentativas. `RunDailyAlerts` grava os avisos só se o retorno não for `false` e não
  houver exceção. Gravação com `createMany({ skipDuplicates: true })`.
- **Rationale**: FR-010 sem mudar quem já chama `send`.

## R6. Agendamento

- **Decision**: `ScheduleModule.forRoot()` no `AppModule`; `DailyAlertsJob` com
  `@Cron('0 7 * * *', { timeZone: 'America/Sao_Paulo' })` chama `RunDailyAlerts` e loga o resumo.
  `POST /api/dev/run-alerts` com `@Public()` e `DevOnlyGuard`, igual ao `/dev/test-mail`.
- **Rationale**: plano do projeto; sem infraestrutura extra.

## R7. Alertas abertos

- **Decision**: `GET /api/alerts` devolve `openAlerts` da frota do token, ordenado por gravidade
  (`OVERDUE` antes de `DUE_SOON`) e depois pela urgência (dias ou km restantes).
- **Rationale**: FR-012; não depende do que já foi avisado.

## R8. Rotas de planos

- **Decision**: `GET/POST /api/vehicles/:id/maintenance-plans`, `PATCH/DELETE /api/maintenance-plans/:id`,
  `POST /api/maintenance-plans/:id/done`, todas `@Roles('OWNER')`. O plano só é achado pelo veículo da frota
  do token (join), 404 `PLAN_NOT_FOUND` caso contrário.
- **Rationale**: rotas do plano do projeto; editar só o intervalo (tipo fixo; corrigir a última execução é
  registrar uma execução).

## R9. E-mail

- **Decision**: `alertsSummaryMail({ to, name, fleetName, groups, link })` com tabela HTML simples por
  grupo (Documentos, CNH, Manutenção) e versão texto; assunto "Resumo de alertas".

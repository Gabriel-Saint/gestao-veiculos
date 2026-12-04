# Research: Veículos

Decisões técnicas da 003. Nenhum item ficou como NEEDS CLARIFICATION.

## R1. Placa como value object

- **Decision**: `Plate.create(raw)` remove espaços e hífens, passa para maiúsculas e aceita
  `^[A-Z]{3}\d[A-Z]\d{2}$` (Mercosul) ou `^[A-Z]{3}\d{4}$` (antigo). Guarda a forma normalizada
  (`ABC1D23`, `ABC1234`); `plate.display` devolve `ABC1D23` ou `ABC-1234`. Erro `INVALID_PLATE` (400).
- **Rationale**: normalizar antes de validar e comparar resolve "abc-1234" vs "ABC1234" (FR-002, FR-003)
  e deixa a unicidade a cargo de um índice simples.
- **Alternatives considered**: guardar como digitado e comparar com `lower()` (índice funcional, mais
  frágil); aceitar Mercosul só (descarta frotas antigas).

## R2. Unicidade da placa por frota

- **Decision**: índice único `(fleet_id, plate)`. O caso de uso consulta antes (`existsPlate`) para dar a
  mensagem certa; o adaptador também traduz a violação do índice (Prisma `P2002`) em `PLATE_TAKEN` (409),
  cobrindo dois cadastros simultâneos.
- **Rationale**: a checagem prévia dá erro claro no caso comum; o índice garante a regra sob concorrência.
- **Alternatives considered**: só o índice (mensagem genérica); lock de frota (desnecessário).

## R3. Hodômetro estritamente crescente sob concorrência

- **Decision**: o domínio `vehicle.recordReading(km, authorId, now)` recusa `km <= currentKm` com
  `KM_NOT_INCREASING` (422, mensagem com o km atual). O adaptador grava numa transação:
  `UPDATE vehicles SET current_km = :km WHERE id = :id AND fleet_id = :fleet AND current_km < :km` e só
  insere a leitura se uma linha foi alterada; se nenhuma, relê o veículo e lança `KM_NOT_INCREASING` com o
  km atual.
- **Rationale**: a condição no `UPDATE` é atômica no Postgres e impede que duas leituras simultâneas deixem
  o histórico fora de ordem (FR-011), sem lock explícito.
- **Alternatives considered**: `SELECT ... FOR UPDATE` (funciona, mais código); versão otimista com coluna
  `version` (mesmo efeito, coluna extra).

## R4. Isolamento e 404 uniforme

- **Decision**: todo método do `VehicleRepository` recebe `fleetId` e filtra por `(id, fleet_id)`. Veículo
  não achado → `VEHICLE_NOT_FOUND` (404) com "Veículo não encontrado". O `:id` passa por `UuidParamPipe`,
  que responde o mesmo 404 para id malformado (FR-016), em vez de 400.
- **Rationale**: a resposta não distingue "de outra frota", "excluído" e "não existe" (SC-004).
- **Alternatives considered**: buscar por id e comparar a frota no caso de uso (fácil esquecer em uma rota).

## R5. Papel do usuário

- **Decision**: decorator `@Roles('OWNER')` no controller e `RolesGuard` global em `shared` que lê o `Actor`
  já validado pelo `JwtAuthGuard`; sem a role → 403 `FORBIDDEN_ROLE` "Acesso permitido só ao dono da frota".
- **Rationale**: FR-017; a 004 reaproveita o mesmo guard para liberar `GET` e leituras ao motorista.
- **Alternatives considered**: checar o papel dentro de cada caso de uso (repetitivo).

## R6. Estado dos documentos

- **Decision**: função pura `documentStatus(dueDate, today)` em `fleet/domain` devolve
  `{ status: 'NOT_SET' | 'OK' | 'DUE_SOON' | 'OVERDUE', days }`, com `days` = diferença em dias entre as
  datas (positivo no futuro). `DUE_SOON` de 0 a 30 dias; `OVERDUE` abaixo de 0. `today` vem de
  `localDate(clock.now(), 'America/Sao_Paulo')` (via `Intl.DateTimeFormat`, sem biblioteca). O veículo expõe
  o pior estado (`OVERDUE` > `DUE_SOON` > `OK` > `NOT_SET`) e o documento que o causou (o de menor `days`).
- **Rationale**: a regra fica testável com `FixedClock` (constituição V) e vai pronta para o front e para a
  005; o fuso fixo evita virar o dia às 21h (UTC).
- **Alternatives considered**: calcular no front (duplicaria a regra na 005); `date-fns-tz` (dependência
  para uma conta simples).

## R7. Datas de vencimento

- **Decision**: colunas `DATE` (`@db.Date`), trafegadas como `"YYYY-MM-DD"`; no domínio ficam como string
  ISO de data. Faixa aceita 2000-01-01 a 2100-12-31; `null` = não informado.
- **Rationale**: vencimento é um dia, não um instante; string evita deslocamento de fuso.
- **Alternatives considered**: `timestamptz` à meia-noite (bugs de fuso clássicos).

## R8. Autor e histórico paginado

- **Decision**: `odometer_readings.read_by` referencia `users.id` (`ON DELETE SET NULL`). A listagem devolve
  `{ km, readAt, author: { id, name } | null }`, da mais recente para a mais antiga, 50 por vez, com cursor
  `beforeKm` (o km é estritamente crescente, então serve de cursor estável). O detalhe do veículo já traz a
  primeira página.
- **Rationale**: FR-012 sem offset; o km monotônico dá ordenação e cursor de graça.
- **Alternatives considered**: offset (instável com inserções); cursor por `read_at` (empates possíveis).

## R9. Exclusão

- **Decision**: `DELETE` definitivo com `ON DELETE CASCADE` em `odometer_readings`. 204; segunda chamada 404.
- **Rationale**: Assumptions da spec (sem lixeira). A 004/005 adicionarão suas próprias regras.
- **Alternatives considered**: soft delete (`deleted_at`) — complicaria todas as consultas sem pedido.

## R10. Limites de campo

- **Decision**: modelo 1–100 caracteres (trim); ano inteiro de 1950 a `anoAtual(Brasília) + 1`; km inteiro
  0–9.999.999. Zod valida tipo e forma no controller; o domínio valida as regras (com `Clock` para o ano),
  com erros `INVALID_MODEL`, `INVALID_YEAR`, `INVALID_KM`, `INVALID_DUE_DATE` (400).
- **Rationale**: mesmo padrão da 002 (formato no Zod, regra no domínio).

## R11. Edição

- **Decision**: `PATCH /vehicles/:id` aceita `plate`, `model`, `year`, `licensingDue`, `ipvaDue`,
  `insuranceDue` (parciais; `null` limpa a data). `currentKm` não é aceito (Zod `strict` → 400).
- **Rationale**: FR-005; km só muda por leitura.

## R12. Front

- **Decision**: `VeiculosService` com `httpResource` para lista e detalhe e métodos `Promise` para criar,
  editar, excluir e registrar leitura. Lista com `MatTable`, busca por `signal` + `computed` (placa sem
  hífen ou modelo, sem acento), ordenada por placa. `CampoPlaca` formata enquanto digita (maiúsculas, hífen
  automático no formato antigo) e usa `placaValidator`. `PlacaPipe` formata para exibição.
  `EstadoDocumento` mostra chip com cor do estado e texto ("vence em 10 dias", "venceu há 1 dia",
  "vence hoje"). Exclusão por `MatDialog` de confirmação. Locale `pt` registrado para `number` e `date`.
- **Rationale**: princípio II; 200 veículos cabem na memória, então busca local é instantânea (SC-005).
- **Alternatives considered**: busca no servidor (latência sem ganho nessa escala).

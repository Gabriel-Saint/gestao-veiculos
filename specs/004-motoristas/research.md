# Research: Motoristas

## R1. Onde mora o motorista

- **Decision**: perfil `Driver` (CNH, validade, atribuições) no contexto `fleet`; conta (`users`, senha,
  convite, sessão) na `identity`.
- **Rationale**: o plano do projeto põe motoristas em `fleet` e convites em `identity`; a regra de CNH e a
  atribuição são da frota, a senha e o token são da conta.
- **Alternatives**: tudo na identidade (misturaria CNH e veículos com autenticação); módulo `drivers`
  próprio (mais um módulo sem ganho).

## R2. Criar usuário e perfil juntos

- **Decision**: `DriverRepository.create(account, driver)` grava `users` (DRIVER/PENDING, sem senha),
  `drivers` e `vehicle_drivers` numa transação Prisma. `P2002` em `users.email` vira `EMAIL_TAKEN`; em
  `drivers(fleet_id, cnh_number)` vira `CNH_TAKEN`.
- **Rationale**: convite sem perfil, ou perfil sem conta, deixaria lixo; o índice único resolve a corrida
  de dois convites iguais.
- **Alternatives**: chamar a identidade para criar o usuário e depois o perfil (sem atomicidade).

## R3. Envio do convite

- **Decision**: porta `DriverInvitations.send({ userId })` na frota, implementada no `IdentityModule` pelo
  caso de uso `SendDriverInvite`: emite token `INVITE` (72 h, já em `TOKEN_TTL_MS`) com `issueEmailToken`
  (invalida os anteriores) e envia `driverInviteMail` com nome da frota e link `/aceitar-convite?token=`.
  O convite chama a porta depois da transação; erro de envio é logado e não falha a requisição
  (constituição IV). Reenvio reusa a mesma porta.
- **Rationale**: reaproveita tokens e templates da 002; reenvio invalida os links antigos de graça.
- **Alternatives**: tabela `invitations` própria (duplicaria `auth_tokens`).

## R4. Aceite

- **Decision**: `POST /api/auth/invite-info { token }` (público) devolve `{ name, fleetName }` sem consumir;
  `POST /api/auth/accept-invite { token, password }` checa a política de senha, consome o token, grava o
  hash, ativa e abre a sessão com `startSession` (mesma resposta e cookie do login).
- **Rationale**: token no corpo (não na URL da API) evita vazar em log; a página mostra o nome antes de
  pedir a senha (FR-005); aceite já conectado cumpre SC-002.
- **Alternatives**: aceitar e mandar para o login (uma interação a mais).

## R5. Escopo do motorista nos veículos

- **Decision**: `VehicleScope = { fleetId, assignedTo?: userId }` derivado do `Actor` (`scopeOf(actor)`).
  `list`, `findById`, `recordReading` e `listReadings` do `VehicleRepository` recebem o escopo; com
  `assignedTo`, o Prisma filtra `assignments: { some: { driver: { userId } } }`. Controller: `@Roles('OWNER')`
  sai da classe e vai para criar, editar e excluir.
- **Rationale**: uma regra só, aplicada na consulta, dá o 404 igual para veículo não atribuído (FR-017).
- **Alternatives**: checar atribuição no controller (fácil esquecer em rota nova).

## R6. Motorista removido com token ainda válido

- **Decision**: remover apaga o usuário (cascade: perfil, atribuições, tokens, sessões; leituras ficam com
  `read_by` nulo). Nos casos de uso de veículos, se o ator é `DRIVER` e não tem mais perfil, responde 401
  `SESSION_ENDED`; o refresh já falha porque a sessão sumiu, e o front volta ao login.
- **Rationale**: o access token é stateless (15 min); uma consulta barata por requisição do motorista fecha
  a janela sem mexer no guard global.
- **Alternatives**: lista de tokens revogados (mais infraestrutura).

## R7. Estado da CNH

- **Decision**: extrair `dueStatus(dueDate, today)` (OK/DUE_SOON/OVERDUE + dias, janela 30) de
  `document-status.ts`; `documentStatus` passa a usá-lo; o `Driver` expõe `cnhState(now)`.
- **Rationale**: mesma regra e mesmo "hoje" em São Paulo; a 005 vai usar o mesmo cálculo.

## R8. Número da CNH

- **Decision**: value object `CnhNumber`: tira tudo que não é dígito e exige 11 dígitos. Sem dígito
  verificador.
- **Rationale**: a spec pede só formato; DV seria regra extra sem pedido.

## R9. Atribuição

- **Decision**: `vehicleIds` (conjunto) no convite e no `PATCH`; o caso de uso remove duplicados e confere
  com `VehicleRepository.countInFleet(fleetId, ids)`; se faltar algum, 404 `VEHICLE_NOT_FOUND` e nada
  muda. O adaptador troca o conjunto numa transação (`deleteMany` + `createMany`).
- **Rationale**: o formulário mostra caixas marcadas; salvar o conjunto é simples e idempotente.

## R10. Visão do dono no veículo

- **Decision**: `GET /api/vehicles/:id` inclui `drivers: [{ id, name }]` só para o dono; o motorista recebe
  o mesmo detalhe sem esse campo.
- **Rationale**: FR-012 e "motorista não vê motoristas".

## R11. Front por papel

- **Decision**: `papelGuard('OWNER')` nas rotas do dono redireciona o motorista para `/meus-veiculos`;
  depois do login e do aceite, a rota inicial depende do papel. "Meus veículos" reusa o serviço de
  veículos; o detalhe é o mesmo componente, que esconde editar/excluir/motoristas para o motorista e
  volta para `/meus-veiculos`.
- **Rationale**: nenhum componente duplicado; a API continua sendo quem garante o acesso.

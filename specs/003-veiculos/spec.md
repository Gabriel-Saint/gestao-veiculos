# Feature Specification: Veículos

**Feature Branch**: `003-veiculos`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Veículos (etapa 3 do roadmap em docs/plano-do-projeto.md). O dono da frota cadastra, lista, vê, edita e exclui veículos da sua frota: placa (única por frota, formato Mercosul ABC1D23 ou antigo ABC1234), modelo, ano, hodômetro atual e vencimentos de documentos (licenciamento, IPVA, seguro). Hodômetro só pode aumentar; cada leitura gera um registro no histórico com data e autor; a tela do veículo mostra o histórico. Tudo isolado por frota: veículo de outra frota responde como inexistente. Nesta etapa só o dono acessa (motoristas e atribuição chegam na 004; alertas de vencimento na 005). Telas Angular: lista de veículos (com destaque para documento vencido ou vencendo em 30 dias), formulário de criar/editar com campo de placa formatado, e detalhe com histórico do hodômetro e ação de registrar nova leitura. Pronto quando: o dono cadastra um veículo, registra leituras do hodômetro e vê o histórico, e outro dono não enxerga esse veículo."

## User Scenarios & Testing _(mandatory)_

Ator principal: o **dono da frota**, já conectado (feature 002). Motoristas, atribuição de veículos e
avisos por e-mail ficam para as features 004 e 005.

### User Story 1 - Cadastrar e listar os veículos da frota (Priority: P1)

O dono cadastra um veículo com placa, modelo, ano e quilometragem atual e o vê na lista da frota.

**Why this priority**: o veículo é a base de tudo que vem depois (hodômetro, motoristas, manutenção,
alertas); sem cadastro e lista não há o que gerir.

**Independent Test**: entrar como dono, cadastrar um veículo e vê-lo na lista com placa, modelo, ano e km.

**Acceptance Scenarios**:

1. **Given** um dono conectado, **When** ele informa placa "ABC1D23", modelo "Fiat Strada", ano 2022 e
   45.000 km, **Then** o veículo aparece na lista da frota com esses dados e a placa exibida como "ABC1D23".
2. **Given** uma placa no formato antigo digitada como "abc-1234", **When** o dono salva, **Then** a placa é
   aceita, guardada como "ABC1234" e exibida como "ABC-1234".
3. **Given** uma placa fora dos dois formatos (por exemplo "AB12345" ou "ABCD123"), **When** o dono tenta
   salvar, **Then** o cadastro é recusado explicando os formatos aceitos.
4. **Given** um veículo com placa "ABC1D23" já cadastrado na frota, **When** o dono tenta cadastrar outro com
   a mesma placa (com ou sem hífen, maiúsculas ou minúsculas), **Then** o cadastro é recusado com a mensagem
   "Já existe um veículo com esta placa na sua frota".
5. **Given** a mesma placa cadastrada na frota de outro dono, **When** o dono a cadastra na própria frota,
   **Then** o cadastro é aceito (a placa é única só dentro de cada frota).
6. **Given** uma frota sem veículos, **When** o dono abre a lista, **Then** vê um aviso de lista vazia com a
   ação de cadastrar o primeiro veículo.

---

### User Story 2 - Registrar leituras do hodômetro e ver o histórico (Priority: P1)

O dono abre um veículo, registra a quilometragem atual e acompanha o histórico de leituras, com data e
quem registrou.

**Why this priority**: é o critério de pronto da feature e a base da manutenção por km (005); com a US1
forma o MVP.

**Independent Test**: abrir um veículo cadastrado, registrar uma leitura maior que a atual e ver a nova
quilometragem e a leitura no topo do histórico, com data e nome do autor.

**Acceptance Scenarios**:

1. **Given** um veículo recém-cadastrado com 45.000 km, **When** o dono abre o detalhe, **Then** o histórico
   já mostra a leitura inicial de 45.000 km, com a data do cadastro e o nome do dono.
2. **Given** um veículo com 45.000 km, **When** o dono registra 45.350 km, **Then** a quilometragem atual
   passa a 45.350 km e o histórico mostra a nova leitura primeiro, com data/hora e autor.
3. **Given** um veículo com 45.350 km, **When** o dono tenta registrar 45.350 km ou menos, **Then** a leitura
   é recusada com a mensagem "A quilometragem deve ser maior que a atual (45.350 km)" e nada muda.
4. **Given** duas leituras enviadas quase ao mesmo tempo para o mesmo veículo, **When** ambas são
   processadas, **Then** só ficam no histórico leituras em ordem crescente de km e a quilometragem atual é
   a maior delas.

---

### User Story 3 - Acompanhar os vencimentos de documentos (Priority: P2)

O dono informa as datas de vencimento de licenciamento, IPVA e seguro de cada veículo e, na lista, vê de
relance o que está vencido ou vencendo nos próximos 30 dias.

**Why this priority**: dá valor imediato ao dono antes mesmo dos avisos por e-mail (005), mas o MVP
funciona sem ela.

**Independent Test**: cadastrar um veículo com o seguro vencendo daqui a 10 dias e outro com o IPVA vencido
ontem e ver os dois destacados na lista, cada um com seu estado.

**Acceptance Scenarios**:

1. **Given** um veículo com seguro vencendo em 10 dias, **When** o dono abre a lista, **Then** o veículo
   aparece com o destaque "vence em breve" indicando "Seguro · vence em 10 dias".
2. **Given** um veículo com IPVA vencido ontem, **When** o dono abre a lista, **Then** o veículo aparece
   com o destaque "vencido" indicando "IPVA · venceu há 1 dia", com prioridade visual sobre "vence em breve".
3. **Given** um veículo com todos os vencimentos a mais de 30 dias ou sem datas informadas, **When** o dono
   abre a lista, **Then** nenhum destaque aparece para ele.
4. **Given** um documento que vence hoje, **When** o dono abre a lista, **Then** ele aparece como
   "vence hoje" com o destaque "vence em breve" (ainda não vencido).
5. **Given** o detalhe de um veículo, **When** o dono o abre, **Then** vê as três datas de vencimento, cada
   uma com seu estado (em dia, vence em breve, vencido ou não informado).

---

### User Story 4 - Editar e excluir veículos (Priority: P2)

O dono corrige os dados de um veículo e exclui veículos que saíram da frota.

**Why this priority**: necessária para manter os dados corretos, mas não bloqueia o uso inicial.

**Independent Test**: editar o modelo e o vencimento do seguro de um veículo e ver a mudança na lista;
excluir outro veículo, confirmando, e vê-lo sumir da lista.

**Acceptance Scenarios**:

1. **Given** um veículo cadastrado, **When** o dono altera placa, modelo, ano ou vencimentos e salva,
   **Then** as mudanças aparecem na lista e no detalhe, mantendo a regra de placa única na frota.
2. **Given** o formulário de edição, **When** o dono o abre, **Then** a quilometragem aparece só para
   leitura, com a indicação de que muda por meio de uma nova leitura do hodômetro.
3. **Given** um veículo, **When** o dono pede para excluí-lo, **Then** o sistema pede confirmação mostrando
   a placa e, confirmando, o veículo e seu histórico de leituras deixam de existir.
4. **Given** um veículo excluído, **When** alguém abre o endereço antigo dele, **Then** vê "Veículo não
   encontrado".

---

### User Story 5 - Isolamento entre frotas (Priority: P1)

Cada dono só enxerga e altera os veículos da própria frota.

**Why this priority**: é princípio do projeto (dados isolados por frota) e parte do critério de pronto.

**Independent Test**: com dois donos, A cadastra um veículo; B não o vê na lista e, ao tentar abrir,
editar, excluir ou registrar leitura pelo endereço do veículo de A, recebe "Veículo não encontrado".

**Acceptance Scenarios**:

1. **Given** o veículo V da frota do dono A, **When** o dono B lista os veículos, **Then** V não aparece.
2. **Given** o veículo V da frota do dono A, **When** o dono B tenta ver, editar, excluir ou registrar
   leitura em V, **Then** recebe a mesma resposta de veículo inexistente, sem nenhuma alteração em V.
3. **Given** um usuário não conectado, **When** tenta qualquer operação de veículos, **Then** é recusado e,
   na interface, levado ao login.

---

### Edge Cases

- Placa com espaços, hífen ou minúsculas: é normalizada (maiúsculas, sem hífen nem espaços) antes de
  validar e comparar.
- Ano: aceito entre 1950 e o ano seguinte ao atual (modelos lançados antes da virada do ano).
- Quilometragem: número inteiro de 0 a 9.999.999; valores negativos, fracionados ou acima do limite são
  recusados.
- Modelo: obrigatório, de 1 a 100 caracteres depois de remover espaços das pontas.
- Vencimentos são opcionais; ao editar, apagar uma data volta o documento para "não informado".
- Uma data de vencimento muito antiga ou distante (antes de 2000 ou depois de 2100) é recusada como
  provável erro de digitação.
- O "hoje" usado para vencidos e "vence em breve" é o dia no fuso de Brasília, não o do servidor.
- Excluir um veículo enquanto outra aba mostra o detalhe dele: a próxima ação nessa aba recebe "Veículo não
  encontrado".
- Dois cadastros simultâneos com a mesma placa na mesma frota: só um é aceito.
- Identificador de veículo malformado no endereço é tratado como veículo inexistente.

## Requirements _(mandatory)_

### Functional Requirements

**Cadastro e manutenção dos dados**

- **FR-001**: O dono MUST poder cadastrar um veículo com placa, modelo, ano e quilometragem inicial, e
  opcionalmente os vencimentos de licenciamento, IPVA e seguro.
- **FR-002**: A placa MUST ser normalizada (maiúsculas, sem hífen nem espaços) e aceita só nos formatos
  Mercosul (3 letras, 1 número, 1 letra, 2 números) ou antigo (3 letras, 4 números).
- **FR-003**: A placa MUST ser única dentro da frota; a mesma placa MAY existir em frotas diferentes.
- **FR-004**: A placa MUST ser exibida como "ABC1D23" no formato Mercosul e "ABC-1234" no formato antigo.
- **FR-005**: O dono MUST poder editar placa, modelo, ano e vencimentos; a quilometragem MUST NOT ser
  editada pelo formulário, só por uma nova leitura do hodômetro.
- **FR-006**: O dono MUST poder excluir um veículo após confirmar; a exclusão remove também o histórico de
  leituras dele.
- **FR-007**: As regras de campo dos edge cases (ano, quilometragem, modelo, datas) MUST valer no cadastro e
  na edição, com mensagens que indiquem o campo e o motivo.

**Hodômetro**

- **FR-008**: O cadastro MUST gerar a primeira leitura do histórico com a quilometragem inicial, a data do
  cadastro e o dono como autor.
- **FR-009**: Uma nova leitura MUST ser estritamente maior que a quilometragem atual; caso contrário é
  recusada informando a quilometragem atual.
- **FR-010**: Cada leitura aceita MUST registrar quilometragem, data/hora definida pelo sistema e autor, e
  atualizar a quilometragem atual do veículo de forma atômica.
- **FR-011**: Leituras concorrentes no mesmo veículo MUST NOT deixar o histórico fora de ordem nem a
  quilometragem atual menor que a maior leitura aceita.
- **FR-012**: O detalhe do veículo MUST mostrar o histórico de leituras da mais recente para a mais antiga,
  com quilometragem, data/hora e nome do autor; as 50 mais recentes aparecem de início, com opção de ver
  mais.

**Vencimentos**

- **FR-013**: Cada documento (licenciamento, IPVA, seguro) MUST ter um estado calculado a partir da data de
  vencimento e do dia atual no fuso de Brasília: "não informado", "em dia" (vence em mais de 30 dias),
  "vence em breve" (de hoje até 30 dias) ou "vencido" (antes de hoje).
- **FR-014**: A lista MUST destacar cada veículo pelo pior estado entre seus documentos (vencido >
  vence em breve) e indicar qual documento e em quantos dias vence ou há quantos dias venceu.

**Isolamento e acesso**

- **FR-015**: Toda operação de veículos MUST exigir login de dono e agir só sobre a frota da sessão.
- **FR-016**: Veículo de outra frota, excluído ou com identificador inválido MUST receber a mesma resposta
  de inexistente, em todas as operações.
- **FR-017**: Nesta feature, usuários com papel de motorista MUST ser recusados nas operações de veículos
  (o acesso deles chega na 004).

**Interface**

- **FR-018**: A interface MUST ter a lista de veículos (placa, modelo, ano, km atual e destaque de
  vencimentos), com busca por placa ou modelo e ordenação por placa.
- **FR-019**: A interface MUST ter um formulário de cadastro e edição com campo de placa que formata enquanto
  o dono digita e valida os dois formatos antes do envio.
- **FR-020**: A interface MUST ter o detalhe do veículo com os dados, os vencimentos com estado, o histórico
  do hodômetro e a ação de registrar nova leitura, que já sugere o mínimo aceito.
- **FR-021**: O painel da área logada MUST dar acesso à lista de veículos e mostrar quantos veículos a frota
  tem e quantos têm documento vencido ou vencendo.

### Key Entities

- **Veículo**: frota a que pertence, placa (normalizada, única na frota), modelo, ano, quilometragem atual,
  vencimentos de licenciamento, IPVA e seguro (cada um opcional).
- **Leitura de hodômetro**: veículo, quilometragem, data/hora da leitura, autor (usuário). Só cresce; serve
  de base para a manutenção por km na 005.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Um dono cadastra um veículo novo, do clique em "Novo veículo" até vê-lo na lista, em menos de
  1 minuto.
- **SC-002**: Registrar uma leitura do hodômetro leva no máximo 3 interações a partir do detalhe do veículo
  (abrir, digitar, confirmar).
- **SC-003**: 100% das leituras menores ou iguais à quilometragem atual são recusadas, e o histórico de
  qualquer veículo é sempre crescente em km.
- **SC-004**: Em 100% das tentativas, um dono não consegue ver, alterar, excluir ou registrar leitura em
  veículo de outra frota, e a resposta não revela que o veículo existe.
- **SC-005**: Em uma frota com 200 veículos, a lista abre e a busca filtra em menos de 1 segundo na percepção
  do usuário.
- **SC-006**: Ao abrir a lista, o dono identifica todos os veículos com documento vencido ou vencendo em 30
  dias sem abrir nenhum detalhe.

## Assumptions

- Depende da feature 002: dono conectado, frota vinda da sessão e área logada.
- Um dono tem uma frota; o volume esperado é pequeno (até algumas centenas de veículos), sem paginação na
  lista.
- Leituras são registradas com a data/hora do momento; leituras retroativas e correção ou exclusão de uma
  leitura errada ficam fora desta feature (pode virar ajuste futuro).
- A exclusão é definitiva (sem lixeira); veículos com histórico de manutenção ou motoristas atribuídos
  ganharão regras próprias nas features 004 e 005.
- Renavam, chassi, cor, foto e documentos anexados ficam fora do MVP.
- Avisos por e-mail sobre vencimentos são da feature 005; aqui só o destaque visual.
- A janela de "vence em breve" é de 30 dias, a mesma do maior marco de aviso da 005.

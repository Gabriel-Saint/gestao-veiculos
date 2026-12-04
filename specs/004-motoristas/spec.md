# Feature Specification: Motoristas

**Feature Branch**: `004-motoristas`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Motoristas (etapa 4 do roadmap em docs/plano-do-projeto.md). O dono convida motoristas por e-mail (nome, e-mail, número e validade da CNH); o convite cria o motorista pendente na frota e manda o e-mail "Convite de motorista" com link para definir senha, válido por 72 h e de uso único; o dono pode reenviar o convite enquanto pendente. Ao aceitar, o motorista define a senha, a conta fica ativa e ele entra. O dono lista, vê, edita (nome, CNH) e remove motoristas, e atribui cada motorista a um ou mais veículos da frota (N:N). Motorista vê só os veículos atribuídos a ele e registra leituras do hodômetro neles (autor = motorista); não cria, edita nem exclui veículos, nem vê motoristas; rota de outro papel responde 403 e veículo não atribuído responde 404. Destaque de CNH vencida ou vencendo em 30 dias na lista de motoristas. Isolamento por frota como na 003. Telas Angular: lista de motoristas, formulário de convite/edição com atribuição de veículos, página pública /aceitar-convite, e para o motorista uma tela "Meus veículos" com registro de leitura. Pronto quando: o dono convida, o motorista aceita, entra, vê só o veículo atribuído e registra uma leitura que aparece no histórico com o nome dele."

## User Scenarios & Testing _(mandatory)_

Atores: o **dono da frota** (features 002 e 003) e o **motorista**, que só existe a partir de um convite
do dono. Avisos de CNH vencendo por e-mail ficam para a feature 005.

### User Story 1 - Convidar um motorista (Priority: P1)

O dono informa nome, e-mail, número e validade da CNH; o motorista aparece na lista como pendente e
recebe o e-mail "Convite de motorista" com um link para definir a senha.

**Why this priority**: sem convite não há motorista; é o primeiro passo do critério de pronto.

**Independent Test**: como dono, convidar "Carlos" e ver o e-mail com o link na caixa de teste e o
motorista "Pendente" na lista.

**Acceptance Scenarios**:

1. **Given** um dono conectado, **When** ele convida Carlos (carlos@exemplo.com, CNH 12345678901, validade
   10/05/2028), **Then** Carlos aparece na lista com situação "Pendente" e recebe o e-mail "Convite de
   motorista" com o nome da frota e um link válido por 72 horas.
2. **Given** um e-mail já usado por qualquer conta do sistema, **When** o dono convida com esse e-mail,
   **Then** o convite é recusado com "Já existe uma conta com este e-mail".
3. **Given** uma CNH já cadastrada para outro motorista da mesma frota, **When** o dono convida com o mesmo
   número, **Then** o convite é recusado com "Já existe um motorista com esta CNH na sua frota".
4. **Given** um número de CNH que não tem 11 dígitos, **When** o dono tenta salvar, **Then** o convite é
   recusado explicando o formato.
5. **Given** Carlos pendente, **When** o dono pede "Reenviar convite", **Then** um novo e-mail chega com um
   novo link de 72 horas e o link anterior deixa de valer.
6. **Given** Carlos já ativo, **When** o dono tenta reenviar o convite, **Then** a ação não aparece e, se
   pedida mesmo assim, é recusada com "Este motorista já aceitou o convite".
7. **Given** falha no envio do e-mail, **When** o dono convida, **Then** o motorista é criado mesmo assim e
   o dono pode reenviar o convite depois.

---

### User Story 2 - Aceitar o convite e entrar (Priority: P1)

O motorista abre o link do e-mail, define a senha e entra direto na sua área.

**Why this priority**: completa o ciclo de acesso do motorista; com a US1 e a US4 forma o MVP.

**Independent Test**: abrir o link do convite, definir uma senha válida e cair em "Meus veículos" já
conectado; depois sair e entrar de novo com e-mail e a nova senha.

**Acceptance Scenarios**:

1. **Given** um link de convite válido, **When** o motorista abre a página, **Then** vê o próprio nome, o
   nome da frota e o campo para definir a senha.
2. **Given** uma senha que segue a política da feature 002, **When** o motorista confirma, **Then** a conta
   fica ativa, ele entra direto em "Meus veículos" e o link não pode ser usado de novo.
3. **Given** um link expirado (mais de 72 horas), já usado, substituído por um reenvio ou inválido, **When**
   o motorista o abre ou confirma, **Then** vê "Link inválido ou expirado. Peça um novo ao dono da frota."
4. **Given** um motorista pendente, **When** ele tenta entrar com e-mail e qualquer senha, **Then** é recusado
   com a mesma resposta de credenciais inválidas.
5. **Given** um motorista removido pelo dono antes de aceitar, **When** ele abre o link, **Then** vê a mesma
   mensagem de link inválido.

---

### User Story 3 - Gerir motoristas e atribuir veículos (Priority: P1)

O dono vê a lista de motoristas, edita nome e CNH, escolhe a quais veículos cada um tem acesso e remove
quem saiu da frota.

**Why this priority**: a atribuição define o que o motorista enxerga; sem ela o critério de pronto não
fecha.

**Independent Test**: atribuir a Strada a Carlos e ver "Strada" na linha dele; abrir a Strada e ver Carlos
entre os motoristas; remover a atribuição e ver que some dos dois lados.

**Acceptance Scenarios**:

1. **Given** motoristas na frota, **When** o dono abre a lista, **Then** vê nome, e-mail, situação (Pendente
   ou Ativo), validade da CNH com destaque e as placas dos veículos atribuídos.
2. **Given** Carlos sem veículos, **When** o dono marca a Strada e o Gol no formulário e salva, **Then** os
   dois aparecem na linha de Carlos e Carlos aparece no detalhe de cada veículo.
3. **Given** um motorista atribuído a vários veículos e um veículo com vários motoristas, **When** o dono
   salva, **Then** ambas as relações valem ao mesmo tempo (muitos para muitos).
4. **Given** Carlos, **When** o dono muda nome, número ou validade da CNH e salva, **Then** a lista mostra os
   novos dados; o e-mail não é editável.
5. **Given** Carlos, **When** o dono confirma "Remover", **Then** Carlos sai da lista, perde o acesso na
   hora (inclusive sessões abertas), suas atribuições somem e as leituras que ele registrou continuam no
   histórico com o autor "usuário removido".
6. **Given** um veículo atribuído a Carlos, **When** o dono exclui o veículo, **Then** a atribuição some junto
   e Carlos continua na frota.
7. **Given** uma frota sem motoristas, **When** o dono abre a lista, **Then** vê o aviso de lista vazia com a
   ação "Convidar motorista".

---

### User Story 4 - Motorista vê seus veículos e registra o hodômetro (Priority: P1)

O motorista conectado vê só os veículos atribuídos a ele e registra novas leituras, que entram no
histórico com o nome dele.

**Why this priority**: é o critério de pronto da feature e o motivo de existir o papel de motorista.

**Independent Test**: com Carlos atribuído só à Strada, entrar como Carlos, ver só a Strada em "Meus
veículos", registrar 46.000 km e, como dono, ver a leitura com o nome "Carlos" no histórico.

**Acceptance Scenarios**:

1. **Given** Carlos atribuído à Strada, numa frota com Strada e Gol, **When** ele entra, **Then** "Meus
   veículos" mostra só a Strada, com placa, modelo e km atual.
2. **Given** a Strada com 45.350 km, **When** Carlos registra 46.000 km, **Then** a km atual vira 46.000 e o
   histórico mostra a leitura com autor "Carlos"; leituras menores ou iguais seguem a regra da 003.
3. **Given** o Gol não atribuído a Carlos, **When** ele tenta abrir o Gol ou registrar leitura nele pelo
   endereço, **Then** recebe a mesma resposta de "Veículo não encontrado".
4. **Given** Carlos conectado, **When** ele tenta cadastrar, editar ou excluir veículo
   ou listar/convidar motoristas, **Then** é recusado com "Acesso permitido só ao dono da frota" e a
   interface não mostra essas ações.
5. **Given** Carlos sem veículos atribuídos, **When** ele entra, **Then** vê "Nenhum veículo atribuído a
   você. Fale com o dono da frota."
6. **Given** o dono retira a atribuição da Strada, **When** Carlos atualiza a tela, **Then** a Strada some e
   o acesso a ela é recusado.

---

### User Story 5 - Acompanhar a validade da CNH (Priority: P2)

A lista de motoristas destaca CNH vencida ou vencendo nos próximos 30 dias.

**Why this priority**: valor imediato antes dos avisos por e-mail da 005, mas não bloqueia o uso.

**Independent Test**: cadastrar um motorista com CNH vencida ontem e outro vencendo em 10 dias e ver os
destaques "venceu há 1 dia" e "vence em 10 dias".

**Acceptance Scenarios**:

1. **Given** a CNH vencida ontem, **When** o dono abre a lista, **Then** vê "CNH venceu há 1 dia" em
   destaque de vencido.
2. **Given** a CNH vencendo em 10 dias (ou hoje), **When** o dono abre a lista, **Then** vê "vence em 10
   dias" ("vence hoje") em destaque de atenção.
3. **Given** a CNH vencendo em mais de 30 dias, **When** o dono abre a lista, **Then** a data aparece sem
   destaque.
4. **Given** motoristas na frota, **When** o dono abre o painel, **Then** vê o total de motoristas e quantos
   têm CNH vencida ou vencendo.

---

### User Story 6 - Isolamento entre frotas (Priority: P1)

Motoristas, convites e atribuições de uma frota nunca aparecem nem são alterados a partir de outra.

**Why this priority**: princípio do projeto e continuação direta da US5 da 003.

**Independent Test**: com dois donos, A convida Carlos; B não o vê e, ao tentar abrir, editar, reenviar
convite ou remover Carlos pelo endereço, recebe "Motorista não encontrado"; B não consegue atribuir um
veículo seu a Carlos nem um veículo de A a um motorista seu.

**Acceptance Scenarios**:

1. **Given** Carlos na frota A, **When** o dono B abre, edita, reenvia ou remove Carlos pelo endereço,
   **Then** recebe "Motorista não encontrado", igual a um motorista que não existe.
2. **Given** o dono B, **When** ele tenta atribuir um veículo da frota A a um motorista da frota B, **Then** a
   operação é recusada como veículo inexistente e nada muda.
3. **Given** Carlos da frota A, **When** ele tenta abrir um veículo da frota B, **Then** recebe "Veículo não
   encontrado".

---

### Edge Cases

- **Nome**: de 1 a 100 caracteres depois de tirar espaços das pontas.
- **E-mail**: mesmas regras de formato e normalização (minúsculas, sem espaços) da feature 002; único no
  sistema todo, porque o e-mail é o login.
- **CNH**: número com exatamente 11 dígitos (pontos, hífens e espaços digitados são ignorados), único na
  frota; validade obrigatória entre 01/01/2000 e 31/12/2100. Uma CNH já vencida pode ser cadastrada (o
  destaque mostra o problema).
- **Dia de referência** da validade: o dia corrente no fuso de São Paulo, igual aos vencimentos da 003.
- **Convite aceito duas vezes** em abas diferentes: só o primeiro vale; o segundo vê "link inválido".
- **Reenvio repetido**: cada reenvio invalida os links anteriores; só o último vale.
- **Motorista removido com sessão aberta**: a próxima ação dele é recusada como sessão inválida e a
  interface volta ao login.
- **Atribuição com lista de veículos**: o formulário salva o conjunto completo de veículos marcados;
  veículos repetidos contam uma vez; um veículo inexistente ou de outra frota recusa a operação inteira.
- **Motorista pede "esqueci a senha"** depois de ativo: segue o fluxo normal da 002. Se ainda pendente, o
  link de redefinição também ativa a conta, como já acontece com o dono (prova a posse do e-mail).
- **Motorista altera a própria senha**: segue o fluxo da 002.
- **Dono acessa "Meus veículos"**: o dono continua usando a lista completa de veículos; "Meus veículos" é a
  tela inicial do motorista.

## Requirements _(mandatory)_

### Functional Requirements

**Convite e aceite**

- **FR-001**: O dono MUST poder convidar um motorista com nome, e-mail, número e validade da CNH e, de forma
  opcional, os veículos atribuídos; o motorista nasce pendente na frota do dono.
- **FR-002**: O convite MUST enviar o e-mail "Convite de motorista" com o nome da frota e um link para
  definir a senha, válido por 72 horas e de uso único; o segredo do link MUST NOT ser guardado em claro.
- **FR-003**: Falha no envio do e-mail MUST NOT desfazer o convite; o dono MUST poder reenviar o convite
  de motorista pendente, o que invalida os links anteriores.
- **FR-004**: E-mail já usado por qualquer conta MUST recusar o convite com "Já existe uma conta com este
  e-mail"; CNH repetida na frota MUST recusar com "Já existe um motorista com esta CNH na sua frota".
- **FR-005**: A página pública de aceite MUST mostrar nome do motorista e da frota para um link válido e
  pedir a senha segundo a política da 002; ao confirmar, a conta MUST ficar ativa e o motorista MUST
  entrar já conectado.
- **FR-006**: Link expirado, usado, substituído, de motorista removido ou inválido MUST receber a mesma
  resposta "Link inválido ou expirado. Peça um novo ao dono da frota."
- **FR-007**: Motorista pendente MUST NOT conseguir entrar; a resposta MUST ser a mesma de credenciais
  inválidas.

**Gestão pelo dono**

- **FR-008**: O dono MUST poder listar os motoristas da frota com nome, e-mail, situação, validade da CNH
  com estado e as placas atribuídas, e ver o detalhe de cada um.
- **FR-009**: O dono MUST poder editar nome, número e validade da CNH e o conjunto de veículos atribuídos;
  o e-mail MUST NOT ser editável.
- **FR-010**: A atribuição MUST ser muitos-para-muitos e só entre veículo e motorista da mesma frota; salvar
  substitui o conjunto inteiro de uma vez.
- **FR-011**: O dono MUST poder remover um motorista após confirmar; a remoção apaga atribuições e convites,
  encerra todas as sessões dele e preserva as leituras já registradas, com autor "usuário removido".
- **FR-012**: O detalhe do veículo (visão do dono) MUST mostrar os motoristas atribuídos.
- **FR-013**: Excluir um veículo MUST remover as atribuições dele, sem afetar os motoristas.

**Validade da CNH**

- **FR-014**: A CNH MUST ter estado calculado como na 003: vencida (data antes de hoje), vence em breve (de
  hoje até 30 dias) ou em dia; a lista MUST destacar vencida e vence em breve com o número de dias.
- **FR-015**: O painel do dono MUST mostrar o total de motoristas e quantos têm CNH vencida ou vencendo.

**Acesso do motorista**

- **FR-016**: O motorista MUST ver só os veículos atribuídos a ele: lista, detalhe (dados, km atual e
  histórico) e registro de leitura com as mesmas regras de hodômetro da 003, com ele como autor.
- **FR-017**: Veículo não atribuído ao motorista MUST receber a mesma resposta de veículo inexistente.
- **FR-018**: Cadastro, edição e exclusão de veículos e toda a gestão de motoristas MUST ser recusados para o
  motorista com "Acesso permitido só ao dono da frota".
- **FR-019**: Após entrar, o motorista MUST cair em "Meus veículos" e a navegação MUST mostrar só o que o
  papel permite; o dono continua caindo no painel.

**Isolamento**

- **FR-020**: Toda operação de motoristas e atribuições MUST agir só sobre a frota da sessão; motorista de
  outra frota, removido ou com identificador inválido MUST receber "Motorista não encontrado".

**Interface**

- **FR-021**: A interface MUST ter a lista de motoristas (com estado vazio, busca por nome ou e-mail e
  destaque da CNH), o formulário de convite e edição com seleção dos veículos, a ação de reenviar convite e
  a de remover com confirmação.
- **FR-022**: A interface MUST ter a página pública "Aceitar convite" e a tela "Meus veículos" do motorista
  com o detalhe do veículo e o registro de leitura.

### Key Entities

- **Motorista**: usuário com papel de motorista na frota (nome, e-mail, situação pendente/ativo) mais o
  perfil de condutor: número da CNH (único na frota) e validade.
- **Convite**: link de uso único, ligado ao motorista, com validade de 72 horas; só o mais recente vale.
- **Atribuição**: par veículo–motorista da mesma frota; um motorista pode ter vários veículos e um veículo
  vários motoristas.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Do clique em "Convidar motorista" até o e-mail aparecer na caixa de teste, o dono leva menos
  de 1 minuto.
- **SC-002**: Um motorista convidado define a senha e chega a "Meus veículos" em até 3 interações a partir
  do link do e-mail.
- **SC-003**: Em 100% das tentativas, o motorista não vê nem altera veículos não atribuídos a ele e não
  acessa nenhuma ação exclusiva do dono.
- **SC-004**: Em 100% das tentativas, nenhum dono vê ou altera motoristas, convites ou atribuições de outra
  frota.
- **SC-005**: 100% dos links de convite usados, substituídos ou com mais de 72 horas são recusados.
- **SC-006**: Toda leitura registrada por um motorista aparece no histórico do veículo com o nome dele.
- **SC-007**: Ao abrir a lista, o dono identifica todos os motoristas com CNH vencida ou vencendo em 30
  dias sem abrir nenhum detalhe.

## Assumptions

- Depende das features 002 (contas, sessões, política de senha, e-mail) e 003 (veículos e hodômetro).
- Um motorista pertence a uma única frota; mudar de frota exige remover e convidar de novo.
- O e-mail é único no sistema porque é o login; o dono descobre que um e-mail já tem conta ao convidar, o
  que é aceitável para um cadastro feito pelo próprio dono.
- Só o número e a validade da CNH são guardados; categoria, foto e documento anexado ficam fora do MVP.
- Motorista não vê vencimentos editáveis nem motoristas; ele vê os dados do veículo, a km atual e o
  histórico, o que basta para registrar o hodômetro.
- Avisos por e-mail de CNH vencendo são da feature 005; aqui só o destaque visual.
- A remoção é definitiva (sem lixeira), como a exclusão de veículos na 003.

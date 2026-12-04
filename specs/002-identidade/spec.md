# Feature Specification: Identidade

**Feature Branch**: `002-identidade`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Identidade (etapa 2 do roadmap em docs/plano-do-projeto.md). Cadastro do dono da frota com nome, e-mail e senha; a conta nasce PENDENTE e só ativa depois do link de confirmação por e-mail (24 h); uma frota é criada junto com o dono. Login só para conta ativa, com resposta igual para "e-mail não existe" e "senha errada"; sessão com acesso curto e renovação por cookie httpOnly; logout. Esqueci a senha: sempre responde "se o e-mail existir, enviamos um link"; token aleatório de uso único, válido por 30 minutos, guardado só como hash. Troca/redefinição de senha invalida as sessões antigas e dispara e-mail de aviso "Senha alterada". Toda rota fora de /auth exige login, e a frota vem do token. Telas Angular de login, cadastro, confirmar e-mail, esqueci a senha e redefinir senha. Pronto quando: o fluxo completo de reset funciona lendo o link no Mailpit."

## User Scenarios & Testing _(mandatory)_

Ator principal: o **dono da frota**, que cria a própria conta. O papel de motorista existe no sistema, mas
convite e aceite ficam para a feature 004.

### User Story 1 - Criar conta e confirmar o e-mail (Priority: P1)

O dono informa nome, e-mail e senha, recebe um e-mail com um link e, ao abrir o link, a conta fica ativa e
uma frota em nome dele passa a existir.

**Why this priority**: sem conta ativa nada mais no sistema é utilizável; é a porta de entrada.

**Independent Test**: cadastrar com um e-mail novo, abrir o link recebido na caixa de captura e ver a
mensagem de conta confirmada; a conta passa a poder entrar.

**Acceptance Scenarios**:

1. **Given** um e-mail ainda não cadastrado, **When** o dono envia nome, e-mail e uma senha válida,
   **Then** vê "Enviamos um link de confirmação para o seu e-mail" e recebe o e-mail "Confirme seu e-mail".
2. **Given** um link de confirmação recebido há menos de 24 h e nunca usado, **When** o dono o abre,
   **Then** a conta fica ativa, a frota "Frota de {nome}" é criada e o dono é convidado a entrar.
3. **Given** um link de confirmação com mais de 24 h, já usado ou adulterado, **When** o dono o abre,
   **Then** vê que o link é inválido ou expirou, com a opção de pedir um novo.
4. **Given** uma senha com menos de 8 caracteres ou sem letra ou sem número, **When** o dono tenta se
   cadastrar, **Then** o cadastro é recusado explicando a regra da senha.
5. **Given** um e-mail já cadastrado, **When** alguém tenta se cadastrar com ele, **Then** a tela mostra a
   mesma mensagem de sucesso do cenário 1 (sem revelar que o e-mail existe); se a conta ainda estiver
   pendente, um novo link de confirmação é enviado; se já estiver ativa, o dono recebe um e-mail avisando
   que já tem conta, com o caminho para entrar ou redefinir a senha.
6. **Given** uma conta pendente, **When** o dono pede um novo link de confirmação informando o e-mail,
   **Then** recebe um novo link e os anteriores deixam de valer; a resposta na tela é a mesma exista ou
   não a conta.

---

### User Story 2 - Entrar, permanecer conectado e sair (Priority: P1)

O dono entra com e-mail e senha, continua conectado enquanto usa o sistema sem digitar a senha de novo e
sai quando quiser.

**Why this priority**: junto com a US1 forma o mínimo para alguém usar o sistema; sem login as próximas
features (veículos, motoristas) não têm a quem pertencer.

**Independent Test**: entrar com uma conta ativa, recarregar a página e continuar dentro; sair e confirmar
que a área logada não abre mais.

**Acceptance Scenarios**:

1. **Given** uma conta ativa, **When** o dono entra com e-mail e senha corretos, **Then** é levado à área
   logada, que mostra o nome dele e o nome da frota.
2. **Given** um e-mail inexistente ou uma senha errada, **When** alguém tenta entrar, **Then** vê sempre a
   mesma mensagem "E-mail ou senha inválidos", no mesmo formato e status.
3. **Given** uma conta pendente com a senha correta, **When** o dono tenta entrar, **Then** vê que precisa
   confirmar o e-mail, com a opção de reenviar o link.
4. **Given** um dono conectado, **When** o acesso curto expira durante o uso, **Then** a sessão é renovada
   sem pedir a senha e a ação em andamento é concluída.
5. **Given** um dono conectado, **When** ele fecha e reabre o navegador dentro de 7 dias, **Then** continua
   conectado.
6. **Given** um dono conectado, **When** ele sai, **Then** a sessão daquele navegador deixa de valer e a
   área logada passa a exigir login.
7. **Given** um visitante sem login, **When** tenta abrir a área logada ou qualquer dado da frota, **Then** é
   levado ao login (tela) ou recebe "não autenticado" (chamada direta).

---

### User Story 3 - Recuperar o acesso pelo e-mail (Priority: P2)

Quem esqueceu a senha pede um link, define uma senha nova e todas as sessões antigas caem; um aviso de
segurança chega por e-mail.

**Why this priority**: é o critério de pronto da etapa e protege a conta, mas o sistema já é usável sem ele
nas primeiras sessões.

**Independent Test**: pedir a redefinição, abrir o link recebido, definir uma senha nova, entrar com ela e
verificar que a senha antiga e as sessões anteriores não funcionam mais e que o aviso "Senha alterada" chegou.

**Acceptance Scenarios**:

1. **Given** qualquer e-mail, **When** alguém pede a redefinição, **Then** vê sempre "Se o e-mail existir,
   enviamos um link", e só contas existentes recebem o e-mail "Redefinir senha".
2. **Given** um link de redefinição com menos de 30 minutos e nunca usado, **When** o usuário define uma
   senha nova válida, **Then** a senha muda, o link deixa de valer, todas as sessões anteriores deixam de
   renovar e chega o e-mail "Sua senha foi alterada".
3. **Given** um link de redefinição expirado, já usado, adulterado ou substituído por um pedido mais novo,
   **When** o usuário tenta usá-lo, **Then** a redefinição é recusada com a opção de pedir outro link.
4. **Given** uma conta ainda pendente, **When** o dono redefine a senha pelo link, **Then** a conta também
   fica ativa (o link prova que o e-mail é dele).
5. **Given** a senha redefinida, **When** o usuário entra com a senha antiga, **Then** recebe "E-mail ou
   senha inválidos"; com a nova, entra.

---

### User Story 4 - Alterar a senha estando conectado (Priority: P3)

O usuário conectado altera a própria senha informando a atual e a nova; as outras sessões caem e chega o
aviso "Sua senha foi alterada".

**Why this priority**: cobre quem lembra a senha e quer trocá-la, sem passar pelo e-mail; não bloqueia as
demais histórias.

**Independent Test**: conectado em dois navegadores, alterar a senha em um; o outro deixa de renovar a sessão,
o atual continua conectado e o aviso chega por e-mail.

**Acceptance Scenarios**:

1. **Given** um usuário conectado, **When** informa a senha atual correta e uma nova senha válida, **Then** a
   senha muda, ele continua conectado neste navegador, as outras sessões deixam de renovar e chega o e-mail
   "Sua senha foi alterada".
2. **Given** um usuário conectado, **When** informa a senha atual errada, **Then** a alteração é recusada com
   "Senha atual incorreta" e nada muda.
3. **Given** um usuário conectado, **When** a nova senha não segue a regra ou é igual à atual, **Then** a
   alteração é recusada explicando o motivo.

---

### Edge Cases

- E-mail digitado com maiúsculas ou espaços: é tratado como o mesmo e-mail (sem diferenciar maiúsculas e sem
  espaços nas pontas).
- Pedidos repetidos de redefinição: só o link mais recente vale; os anteriores são invalidados.
- Link aberto duas vezes (por exemplo, pré-visualização do cliente de e-mail): a confirmação de e-mail só se
  consome ao confirmar na tela, não ao apenas carregar a página.
- Falha no envio de e-mail: a operação termina normalmente e a tela mostra a mesma mensagem; a falha fica
  registrada.
- Renovação com uma sessão já revogada ou expirada: o usuário é levado ao login sem mensagem de erro técnica.
- Dois pedidos de renovação simultâneos do mesmo navegador (duas abas): o usuário não é desconectado.
- Nome com espaços extras: é guardado sem espaços nas pontas; nome vazio é recusado.

## Requirements _(mandatory)_

### Functional Requirements

**Cadastro e confirmação**

- **FR-001**: O sistema MUST permitir o cadastro do dono com nome (1 a 100 caracteres), e-mail válido e senha.
- **FR-002**: A senha MUST ter no mínimo 8 caracteres, com pelo menos uma letra e um número; a regra vale para
  cadastro, redefinição e alteração.
- **FR-003**: A conta MUST nascer pendente e uma frota "Frota de {nome}" MUST ser criada para o dono no
  mesmo momento, de forma atômica.
- **FR-004**: O sistema MUST enviar o e-mail "Confirme seu e-mail" com um link válido por 24 horas e de uso
  único; confirmar ativa a conta.
- **FR-005**: O cadastro com e-mail já existente MUST responder exatamente como o cadastro novo; para conta
  pendente reenvia a confirmação, para conta ativa envia um aviso de conta existente.
- **FR-006**: O sistema MUST permitir pedir um novo link de confirmação, com resposta idêntica exista ou não a
  conta; um novo link invalida os anteriores do mesmo tipo.

**Sessão**

- **FR-007**: O login MUST aceitar só contas ativas e responder com a mesma mensagem e o mesmo status para
  e-mail inexistente e senha errada.
- **FR-008**: Conta pendente com senha correta MUST receber a indicação de que precisa confirmar o e-mail.
- **FR-009**: A sessão MUST usar uma credencial de acesso de curta duração (15 minutos) e uma credencial de
  renovação de 7 dias guardada pelo navegador de forma inacessível a scripts da página.
- **FR-010**: Cada renovação MUST trocar a credencial de renovação por uma nova e invalidar a anterior.
- **FR-011**: Sair MUST invalidar a credencial de renovação daquele navegador.
- **FR-012**: Toda operação fora do grupo de autenticação MUST exigir login, exceto a verificação de saúde e
  as operações de desenvolvimento da feature 001.
- **FR-013**: A frota e o papel do usuário MUST vir da sessão, nunca de dados enviados pelo cliente.
- **FR-014**: O sistema MUST expor os dados do usuário conectado (nome, e-mail, papel, frota) para a interface.

**Recuperação de senha**

- **FR-015**: "Esqueci a senha" MUST sempre responder "Se o e-mail existir, enviamos um link" e enviar o
  e-mail "Redefinir senha" só para contas existentes.
- **FR-016**: O link de redefinição MUST valer 30 minutos, ser de uso único, e só o mais recente MUST valer.
- **FR-017**: Todo link enviado por e-mail MUST conter um valor aleatório imprevisível, e o sistema MUST
  guardar apenas uma impressão irreversível desse valor.
- **FR-018**: Redefinir a senha MUST invalidar todas as sessões do usuário, ativar a conta se estiver pendente
  e enviar o e-mail "Sua senha foi alterada" (sem link de ação).

- **FR-022**: O usuário conectado MUST poder alterar a senha informando a atual e a nova; a alteração MUST
  manter a sessão atual, invalidar as demais e enviar o e-mail "Sua senha foi alterada". A nova senha MUST ser
  diferente da atual.

**Interface**

- **FR-019**: A interface MUST ter as telas de login, cadastro, confirmação de e-mail, esqueci a senha,
  redefinir senha e alterar senha (na área logada), com validação dos campos antes do envio e mensagens claras de erro.
- **FR-020**: A interface MUST ter uma área logada mínima que mostra o nome do usuário e da frota e permite
  sair; quem não está logado e tenta abri-la vai para o login e, depois de entrar, volta para onde queria ir.
- **FR-021**: A interface MUST renovar a sessão automaticamente quando o acesso expira e levar ao login quando
  a renovação falhar.

### Key Entities

- **Usuário**: nome, e-mail (único, normalizado), senha guardada de forma irreversível, papel (dono ou
  motorista), situação (pendente ou ativa), frota a que pertence.
- **Frota**: nome e dono; um dono tem exatamente uma frota nesta versão.
- **Token de e-mail**: usuário, finalidade (confirmar e-mail, redefinir senha; convite na 004), impressão do
  valor, validade, momento de uso.
- **Sessão**: usuário, impressão da credencial de renovação, validade, momento de revogação.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Um dono novo vai do formulário de cadastro à conta ativa e logada em menos de 3 minutos.
- **SC-002**: O fluxo de redefinição (pedir, abrir o link, definir a senha, entrar) é concluído em menos de 2
  minutos, e o e-mail aparece na caixa em até 5 segundos.
- **SC-003**: 100% dos links expirados, já usados, substituídos ou adulterados são recusados.
- **SC-004**: Para um e-mail existente e um inexistente, as respostas de login falho, de "esqueci a senha", de
  reenvio de confirmação e de cadastro são indistinguíveis (mesma mensagem e mesmo status).
- **SC-005**: Depois de uma redefinição de senha, 100% das sessões anteriores deixam de renovar.
- **SC-006**: Um dono que usa o sistema ao menos uma vez a cada 7 dias não precisa digitar a senha de novo.
- **SC-007**: 100% das operações protegidas recusam chamadas sem login.

## Clarifications

### Session 2026-12-04

- Q: A troca de senha inclui uma tela para o usuário conectado alterar a senha? → A: Sim (opção B), com senha
  atual + nova; mantém a sessão atual, derruba as outras e envia o aviso (US4, FR-022).

## Assumptions

- Stack e regras de segurança seguem a constituição (v1.0.1): argon2, tokens guardados como hash, JWT de
  acesso curto + refresh em cookie httpOnly, Zod, Angular Material, e-mail só pela porta da 001.
- O link de e-mail aponta para a interface (`APP_URL`), que envia o token ao servidor; a confirmação acontece
  quando a tela de confirmação carrega e chama o servidor (não há pré-visualização que consuma tokens, porque
  a abertura do link só carrega a interface).
- Limitação de tentativas (rate limiting) e bloqueio de conta ficam fora desta etapa; o projeto roda local.
- Convite e aceite de motorista, e o papel motorista em uso, ficam para a 004; a tabela de usuários já
  comporta os dois papéis.
- A área logada desta etapa é um esqueleto (cabeçalho com nome, frota e sair); o painel de alertas é da 005.
- "Sair" encerra só a sessão do navegador atual; encerrar todas as sessões acontece na redefinição de senha.

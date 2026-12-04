# Feature Specification: Fundação do projeto

**Feature Branch**: `001-fundacao`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Fundação do projeto Gestão de Veículos (etapa 1 do roadmap em docs/plano-do-projeto.md). Monorepo com API e front rodando localmente com um comando; banco e usuário próprios no Postgres do container que já existe; container do Mailpit para capturar e-mails; padrão de commits garantido por ferramenta (Conventional Commits em português, recusando trailer de coautoria); API com a abstração única de envio de e-mail e adaptador para o Mailpit; front Angular 22 zoneless com tema Material. Pronto quando: uma rota de desenvolvimento de e-mail de teste (POST /dev/test-mail) gera uma mensagem visível no painel do Mailpit."

## User Scenarios & Testing _(mandatory)_

O ator desta feature é o **desenvolvedor do projeto** (o próprio dono do repositório). A fundação não entrega
nada ao dono da frota ainda; ela entrega um ambiente em que as próximas features podem ser construídas e
verificadas de ponta a ponta.

### User Story 1 - E-mail de teste capturado localmente (Priority: P1)

O desenvolvedor dispara um e-mail de teste pelo sistema e o encontra na caixa de captura local, sem que
nenhuma mensagem saia da máquina.

**Why this priority**: é o critério de pronto da etapa. Todos os fluxos futuros (confirmação de conta,
redefinição de senha, convite, resumo de alertas) dependem de e-mail; provar o caminho completo agora
elimina o maior risco técnico das próximas etapas.

**Independent Test**: com o ambiente local no ar, chamar a operação de e-mail de teste e abrir o painel da
caixa de captura: a mensagem aparece com assunto, remetente, destinatário, versão HTML e versão texto.

**Acceptance Scenarios**:

1. **Given** o sistema rodando em modo de desenvolvimento e a caixa de captura no ar, **When** o desenvolvedor
   dispara o e-mail de teste informando um destinatário, **Then** o sistema confirma o envio e a mensagem
   aparece na caixa de captura para aquele destinatário.
2. **Given** o sistema rodando em modo de desenvolvimento, **When** o desenvolvedor dispara o e-mail de teste
   sem informar destinatário, **Then** a mensagem vai para um destinatário padrão de desenvolvimento.
3. **Given** o sistema rodando fora do modo de desenvolvimento, **When** alguém tenta disparar o e-mail de
   teste, **Then** a operação responde como inexistente e nada é enviado.
4. **Given** a caixa de captura fora do ar, **When** o desenvolvedor dispara o e-mail de teste, **Then** o
   sistema não cai: a falha é registrada no log e a operação termina normalmente.

---

### User Story 2 - Ambiente local com um comando (Priority: P2)

O desenvolvedor clona o repositório, instala as dependências uma vez, prepara o banco no servidor de banco
que já existe na máquina e sobe servidor e interface com um único comando.

**Why this priority**: sem isso nenhuma outra história pode ser exercitada, mas sozinho não prova nada de
negócio; por isso vem logo depois do e-mail.

**Independent Test**: seguir o README do zero numa máquina com o servidor de banco já existente; ao final,
a interface abre no navegador mostrando a tela inicial com o tema visual do projeto, e o servidor responde a
uma verificação de saúde que inclui o estado da conexão com o banco.

**Acceptance Scenarios**:

1. **Given** um clone limpo e o servidor de banco existente em execução, **When** o desenvolvedor executa a
   instalação e o script de preparo do banco, **Then** existem um usuário e dois bancos próprios do projeto
   (desenvolvimento e testes), sem alterar outros bancos do servidor.
2. **Given** o preparo do banco já executado uma vez, **When** o script é executado de novo, **Then** ele
   termina sem erro e sem duplicar nada.
3. **Given** dependências instaladas e configuração local preenchida, **When** o desenvolvedor executa o
   comando único de desenvolvimento, **Then** servidor e interface sobem juntos e a interface consegue falar
   com o servidor sem configuração extra de origem cruzada.
4. **Given** uma variável de configuração obrigatória ausente ou inválida, **When** o servidor inicia,
   **Then** ele recusa a subir e informa exatamente qual variável está errada.

---

### User Story 3 - Padrão de commits garantido (Priority: P3)

O desenvolvedor só consegue registrar commits no padrão combinado do projeto; mensagens fora do padrão ou com
linha de coautoria são recusadas antes de entrar no histórico.

**Why this priority**: protege a qualidade do histórico desde o primeiro commit, mas não bloqueia o
funcionamento do sistema.

**Independent Test**: tentar commitar com mensagens válidas e inválidas e observar aceite ou recusa.

**Acceptance Scenarios**:

1. **Given** o repositório instalado, **When** o desenvolvedor commita `feat(mail): adiciona e-mail de teste`,
   **Then** o commit é aceito.
2. **Given** o repositório instalado, **When** o desenvolvedor commita `adicionei coisas`, **Then** o commit é
   recusado com explicação do formato esperado.
3. **Given** o repositório instalado, **When** a mensagem tem uma linha `Co-Authored-By:`, **Then** o commit é
   recusado.
4. **Given** o repositório instalado, **When** a primeira linha passa de 72 caracteres ou o escopo não é um
   dos escopos do projeto, **Then** o commit é recusado.
5. **Given** arquivos alterados prontos para commit, **When** o desenvolvedor commita, **Then** apenas os
   arquivos alterados são formatados automaticamente antes do registro.

---

### Edge Cases

- O superusuário do servidor de banco existente não se chama `postgres`: o script de preparo aceita o nome do
  superusuário como parâmetro.
- A porta de envio ou a porta do painel da caixa de captura já estão ocupadas: o README indica como verificar
  e liberar.
- O destinatário informado no e-mail de teste não é um endereço válido: a operação responde com erro de
  validação claro e não envia nada.
- O banco está inacessível ao subir o servidor: a verificação de saúde informa o banco como indisponível em vez
  de o servidor travar silenciosamente.
- A configuração local de segredos não pode ir para o repositório: arquivos de configuração reais ficam fora do
  controle de versão, e só um exemplo é versionado.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O repositório MUST conter o servidor e a interface como dois aplicativos de um mesmo repositório,
  instaláveis com um único comando na raiz.
- **FR-002**: O desenvolvedor MUST conseguir subir servidor e interface juntos com um único comando.
- **FR-003**: O projeto MUST fornecer um script idempotente que crie, no servidor de banco já existente, um
  usuário próprio e dois bancos (desenvolvimento e testes), recebendo o nome do servidor e, opcionalmente, o
  superusuário.
- **FR-004**: O projeto MUST fornecer a definição de um serviço local de captura de e-mails, com caixa de envio
  e painel web, que reinicia sozinho sempre que o Docker estiver em execução.
- **FR-005**: Todo envio de e-mail do servidor MUST passar por um único ponto de abstração, cuja implementação
  concreta é escolhida por configuração; nesta feature existem a implementação para a caixa de captura local e
  uma implementação em memória para testes.
- **FR-006**: Uma falha de envio de e-mail MUST NOT interromper a operação que pediu o envio; a falha é
  registrada em log após uma nova tentativa.
- **FR-007**: O servidor MUST expor, só em modo de desenvolvimento, uma operação que envia um e-mail de teste
  (com versão HTML e versão texto) para o destinatário informado ou para um padrão.
- **FR-008**: Fora do modo de desenvolvimento, a operação de e-mail de teste MUST responder como inexistente.
- **FR-009**: O servidor MUST validar a configuração na inicialização e recusar subir com mensagem que nomeie
  cada variável inválida ou ausente.
- **FR-010**: O servidor MUST expor uma verificação de saúde pública que informe se o banco está acessível.
- **FR-011**: A interface MUST abrir com o tema visual próprio do projeto e já estar preparada para falar com o
  servidor pelo mesmo endereço de origem no desenvolvimento.
- **FR-012**: O repositório MUST recusar commits fora do padrão Conventional Commits em português, com escopos
  restritos à lista do projeto, primeira linha de até 72 caracteres, sem ponto final e sem trailer de coautoria.
- **FR-013**: Antes de cada commit, os arquivos alterados MUST ser formatados automaticamente.
- **FR-014**: O repositório MUST versionar um exemplo de configuração local e MUST NOT versionar a configuração
  real.
- **FR-015**: O README MUST descrever o passo a passo do zero até ver o e-mail de teste na caixa de captura.

### Key Entities

- **Mensagem de e-mail**: destinatário, assunto, corpo HTML e corpo texto. É o único formato que o ponto de
  abstração de envio aceita.
- **Configuração do ambiente**: modo de execução, endereço do banco, segredo de sessão, endereço da interface,
  meio de envio de e-mail, remetente e dados de conexão do meio escolhido.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Em até 5 segundos após disparar o e-mail de teste, a mensagem está visível no painel da caixa de
  captura.
- **SC-002**: Partindo de um clone limpo e seguindo só o README, o desenvolvedor chega ao e-mail de teste
  visível em menos de 15 minutos.
- **SC-003**: 100% das mensagens de commit fora do padrão (incluindo as com linha de coautoria) são recusadas;
  100% das mensagens no padrão são aceitas.
- **SC-004**: Executar o preparo do banco duas vezes seguidas termina sem erro nas duas vezes.
- **SC-005**: Com a caixa de captura desligada, disparar o e-mail de teste não derruba o servidor: a operação
  responde e o servidor continua atendendo.
- **SC-006**: Os testes unitários e de rotas (com dublês) rodam sem depender de banco nem de caixa de
  e-mail; os testes de integração rodam contra o banco de testes, sem tocar no banco de desenvolvimento.

## Assumptions

- O ator é um único desenvolvedor trabalhando em Windows com Docker Desktop, Node 22+ e Git; o servidor de banco
  PostgreSQL já roda num container e não é recriado por este projeto.
- A stack segue a constituição (v1.0.0): NestJS 12 hexagonal, Angular 22 zoneless com Angular Material, Prisma,
  Mailpit (SMTP 1025, painel 8025), npm workspaces, commitlint + husky + lint-staged. Os detalhes ficam no
  `plan.md`.
- O envio real (Amazon SES) não faz parte desta feature; fica para a `006-email-ses`. Nesta feature o meio de
  envio configurável já existe, mas só o meio local está disponível.
- As tabelas de negócio entram nas features que as usam (002 em diante); a fundação só garante a conexão com o
  banco.
- O e-mail de teste não exige autenticação, porque só existe em desenvolvimento e ainda não há contas.
- Telas de negócio da interface ficam para as próximas features; aqui basta a casca com o tema aplicado.

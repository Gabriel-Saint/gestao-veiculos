# Feature Specification: E-mail real pelo Amazon SES

**Feature Branch**: `006-email-ses`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "E-mail real (etapa 6 do roadmap em docs/plano-do-projeto.md). SesMailSender com SendEmailCommand do SESv2 na região us-east-2, ligado por MAIL_DRIVER=ses; remetente no domínio verificado no SES; usuário IAM só com ses:SendEmail e chave no .env fora do Git; testar com o próprio e-mail e com o simulador do SES (success@, bounce@, complaint@simulator.amazonses.com); envio não derruba o caso de uso. Pronto quando: um reset de senha chega na sua caixa via SES."

## User Scenarios & Testing _(mandatory)_

Atores: o **responsável pela instalação** (quem roda o sistema e configura o envio) e os **usuários** que
recebem os e-mails (dono e motoristas). Nenhuma tela nova: o que muda é por onde os e-mails saem.

### User Story 1 - E-mails chegam na caixa de verdade (Priority: P1) 🎯 Critério de pronto

O responsável liga o envio real na configuração e todos os e-mails do sistema (confirmação, redefinição de
senha, convite, resumo de alertas) passam a chegar na caixa de entrada dos destinatários, saindo do endereço do
domínio verificado.

**Why this priority**: é o objetivo da etapa; sem ele os avisos só existem na caixa de testes local.

**Independent Test**: com o envio real ligado, pedir "Esqueci minha senha" para o próprio e-mail; a mensagem
"Redefinir senha" chega na caixa de entrada, vinda de `frota@gwcdigital.com.br`, e o link funciona.

**Acceptance Scenarios**:

1. **Given** o envio real ligado e configurado, **When** um usuário pede a redefinição de senha, **Then** o
   e-mail "Redefinir senha" chega na caixa dele com remetente do domínio verificado, versão HTML e texto, e o
   link redefine a senha.
2. **Given** o envio real ligado, **When** qualquer outro e-mail do sistema é disparado (confirmação, convite,
   senha alterada, resumo de alertas), **Then** ele sai pelo mesmo caminho, com o mesmo conteúdo que já tinha.
3. **Given** a configuração padrão (sem ligar o envio real), **When** o sistema manda e-mails, **Then** eles
   continuam indo só para a caixa de testes local e nada sai da máquina.

---

### User Story 2 - Configuração segura e à prova de erro (Priority: P1)

O responsável informa remetente, região e credenciais; o sistema se recusa a subir com o envio real ligado e
configuração incompleta, e as credenciais nunca vão para o repositório.

**Why this priority**: credencial vazada ou configuração errada em silêncio são os riscos reais desta etapa.

**Independent Test**: ligar o envio real sem informar a chave de acesso e tentar subir a API: ela não sobe e
lista a variável que falta.

**Acceptance Scenarios**:

1. **Given** o envio real ligado sem chave de acesso, segredo ou região, **When** a API sobe, **Then** ela
   recusa iniciar e lista cada variável que falta.
2. **Given** o envio desligado (padrão), **When** as credenciais não estão preenchidas, **Then** a API sobe
   normalmente.
3. **Given** o repositório, **When** alguém procura credenciais, **Then** só encontra o exemplo de
   configuração com os campos vazios; o arquivo real está ignorado pelo controle de versão.
4. **Given** o README, **When** o responsável segue o roteiro, **Then** consegue criar um usuário de acesso com
   permissão apenas de enviar e-mail, verificar o domínio e ligar o envio.

---

### User Story 3 - Falha de envio não derruba nada (Priority: P2)

Se o serviço de e-mail recusar ou estiver fora do ar, a ação do usuário (cadastro, pedido de redefinição,
convite) termina normalmente; a falha fica registrada no log com o motivo, sem expor credenciais, e o resumo
de alertas não é marcado como avisado.

**Why this priority**: já é garantia do sistema com a caixa de testes; precisa continuar valendo com o serviço
real.

**Independent Test**: com credencial inválida, pedir redefinição de senha: a tela responde como sempre e o log
mostra "Falha ao enviar" com o motivo do serviço.

**Acceptance Scenarios**:

1. **Given** credenciais inválidas ou serviço fora do ar, **When** um e-mail é disparado, **Then** o sistema
   tenta mais uma vez, registra a falha com o motivo e a ação do usuário conclui com a resposta normal.
2. **Given** o envio do resumo de alertas falhou, **When** a verificação termina, **Then** os alertas não são
   registrados como avisados e serão enviados na próxima verificação.
3. **Given** o envio para o endereço de rejeição do simulador, **When** o serviço aceita a mensagem, **Then**
   o sistema trata como enviada (rejeições posteriores são do serviço, fora do escopo).

---

### Edge Cases

- Destinatário com nome e acentos no assunto ou no corpo: o e-mail chega com os caracteres corretos (UTF-8).
- Remetente fora do domínio verificado: o serviço recusa; a falha vira log como em US3.
- Conta ainda limitada ao ambiente de testes do serviço: envios para destinatários não verificados falham e
  viram log (a conta do projeto já está fora desse modo).
- Muitos e-mails seguidos (ex.: resumo para várias frotas): cada envio é independente; falha de um não impede
  os outros.
- Credenciais com espaços ou quebras de linha no arquivo de configuração: rejeitadas na subida.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST permitir escolher, por configuração, entre a caixa de testes local (padrão) e o
  serviço de e-mail real.
- **FR-002**: Com o envio real ligado, todo e-mail do sistema MUST sair pelo serviço real, com remetente do
  domínio verificado, assunto, HTML e texto iguais aos atuais, em UTF-8.
- **FR-003**: Com o envio real ligado, a API MUST recusar iniciar se faltar região, chave de acesso ou segredo,
  listando cada item faltante; com o envio desligado esses campos MUST ser opcionais.
- **FR-004**: Credenciais MUST ficar só no arquivo de configuração local, ignorado pelo controle de versão; o
  exemplo versionado MUST trazer os campos vazios.
- **FR-005**: Falha do serviço (recusa, credencial inválida, rede) MUST seguir a política atual: uma nova
  tentativa, depois registro no log com o motivo e sem interromper a ação do usuário.
- **FR-006**: O log de falha MUST NOT conter credenciais nem o conteúdo do e-mail; pode conter destinatário,
  assunto e o motivo informado pelo serviço.
- **FR-007**: O resumo de alertas MUST continuar só registrando os avisos quando o serviço aceitar o envio.
- **FR-008**: A rota de desenvolvimento de e-mail de teste MUST funcionar também com o envio real, para
  conferir a configuração com o próprio e-mail ou com o simulador.
- **FR-009**: O README MUST documentar: criar o usuário de acesso só com permissão de enviar e-mail,
  verificar o domínio, preencher a configuração, testar com o simulador (`success@`, `bounce@`, `complaint@`)
  e com o próprio e-mail, e voltar para a caixa de testes.

### Key Entities

- **Configuração de envio**: modo (caixa de testes ou serviço real), remetente, região e credenciais do serviço.
- **Mensagem**: destinatário, assunto, HTML e texto (já existente; não muda).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Com o envio real ligado, um pedido de redefinição de senha para o e-mail do responsável chega na
  caixa de entrada em até 1 minuto, com link funcionando.
- **SC-002**: 100% dos tipos de e-mail do sistema saem pelo mesmo caminho quando o envio real está ligado,
  sem mudar o conteúdo.
- **SC-003**: Com configuração incompleta e envio real ligado, a API não sobe e aponta 100% das variáveis
  faltantes numa única mensagem.
- **SC-004**: Com o serviço indisponível, 100% das ações que mandam e-mail respondem normalmente ao usuário.
- **SC-005**: Nenhuma credencial aparece no histórico do repositório nem nos logs.

## Assumptions

- A conta do serviço já está fora do modo restrito e o domínio `gwcdigital.com.br` já pode ser verificado pelo
  responsável (registro DNS fora do sistema).
- Região fixa `us-east-2`, configurável por variável, padrão `us-east-2`.
- Rejeições e reclamações posteriores ao aceite (bounce, complaint) não são tratadas nesta etapa; só o aceite
  do envio conta.
- Os testes automáticos não chamam o serviço real; o envio real é verificado à mão pelo responsável.
- A política de retentativa (uma nova tentativa) e o formato dos e-mails já existem e não mudam.

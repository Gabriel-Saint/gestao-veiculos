# Feature Specification: Visual profissional

**Feature Branch**: `007-visual-profissional`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "O front está feio e não parece sistema de verdade. Revisão da tela /cadastro: dica da senha sobreposta ao campo de baixo; nomes de ícones lidos por leitor de tela; dois botões de olho com o mesmo rótulo; sem h1; barra azul saturada sobre fundo quase preto (dois temas misturados); botão principal azul pastel que parece desabilitado; barra superior sem função nas telas públicas; cartão preso no topo e estreito (~260px); hierarquia de textos invertida; 'Já tenho conta' e 'Criar conta' disputando atenção; sem estado de carregamento; dica de senha estática. Pedidos: tema claro com uma cor de marca forte, layout dividido (marca à esquerda, formulário centralizado à direita; só o formulário no celular), título 24–28px semibold e subtítulo 14px cinza, formulário de 380–420px, botão principal de largura total com 'Já tem uma conta? Entrar' embaixo, spinner ao enviar, checklist de senha ao vivo, 'Nome completo', 'Comece a gerenciar sua frota', nome da empresa no cadastro, sem 'Confirme a senha'. A tela de login e as demais têm os mesmos problemas."

## User Scenarios & Testing _(mandatory)_

Atores: **visitante** (telas públicas: entrar, criar conta, esqueci/redefinir senha, confirmar e-mail, aceitar
convite) e **usuário logado** (dono ou motorista).

### User Story 1 - Telas públicas com cara de produto (Priority: P1) 🎯 MVP

O visitante abre o login ou o cadastro e vê uma tela clara, com a marca à esquerda (logo, frase de valor e
benefícios) e o formulário centralizado à direita, título forte, botão principal destacado e um link discreto
para a outra ação. No celular aparece só o formulário, com o logo acima.

**Why this priority**: é a primeira impressão; hoje ela afasta o usuário antes do cadastro.

**Independent Test**: abrir `/cadastro` em 1440px e em 390px de largura: no largo, painel da marca + formulário
centralizado na vertical; no estreito, só o formulário; nenhum texto sobreposto.

**Acceptance Scenarios**:

1. **Given** qualquer tela pública, **When** abre em tela larga, **Then** não há barra superior; há o painel da
   marca e o formulário de 380 a 420px centralizado.
2. **Given** a tela de cadastro, **When** abre, **Then** o título "Criar conta" é o maior texto do formulário,
   o subtítulo "Comece a gerenciar sua frota" é menor e cinza, e há um único título de página (nível 1).
3. **Given** um formulário público, **When** o visitante olha as ações, **Then** o botão principal ocupa a
   largura toda e a ação secundária é um link de texto abaixo ("Já tem uma conta? Entrar").
4. **Given** o envio do formulário, **When** aguarda a resposta, **Then** o botão mostra um indicador de
   carregamento e fica desabilitado até a resposta.
5. **Given** tela com menos de 900px, **When** abre, **Then** o painel da marca some e o logo aparece acima do
   formulário.

---

### User Story 2 - Senha sem atrito e acessível (Priority: P1)

Ao criar ou trocar a senha, o visitante vê uma checklist ao vivo (8 caracteres, letra, número) que marca cada
item cumprido; não precisa digitar a senha duas vezes porque pode mostrá-la. Leitores de tela anunciam rótulos
certos e não leem nomes de ícones.

**Why this priority**: é o erro visível da revisão (dica sobreposta) e o maior atrito do cadastro.

**Independent Test**: digitar "abc" e depois "abcdefg1" no cadastro: a checklist mostra 0/1/1 e depois 3/3; o
texto não invade o campo seguinte; o botão do olho diz "Mostrar senha" e depois "Ocultar senha".

**Acceptance Scenarios**:

1. **Given** um campo de senha nova, **When** o visitante digita, **Then** a checklist marca cada regra
   cumprida e as mensagens abaixo dos campos nunca se sobrepõem ao campo seguinte.
2. **Given** dois campos de senha na mesma tela (senha atual e nova), **When** o leitor de tela lê os botões de
   mostrar, **Then** cada um cita o próprio campo ("Mostrar senha atual", "Mostrar nova senha") e muda para
   "Ocultar …" quando visível.
3. **Given** qualquer tela, **When** lida por leitor de tela, **Then** ícones decorativos não são anunciados.
4. **Given** cadastro, redefinição, aceite de convite e troca de senha, **When** o usuário define a senha,
   **Then** há um único campo de senha nova (sem "Confirme a senha").

---

### User Story 3 - Cadastro de empresa (Priority: P2)

O dono informa "Nome completo", e-mail, senha e "Nome da empresa"; a frota é criada com esse nome, que aparece
no topo do sistema e nos e-mails.

**Why this priority**: faz o produto parecer um sistema B2B; hoje a frota vira "Frota de {nome}".

**Independent Test**: criar conta com empresa "Transportes Silva": após entrar, o topo mostra "Transportes
Silva".

**Acceptance Scenarios**:

1. **Given** o cadastro com empresa preenchida, **When** a conta é ativada, **Then** a frota tem o nome da
   empresa.
2. **Given** um cliente antigo que não envia a empresa, **When** cadastra, **Then** a frota continua "Frota de
   {nome}".
3. **Given** empresa com mais de 100 caracteres ou só espaços, **When** envia, **Then** é recusado com
   mensagem clara.

---

### User Story 4 - Área logada no mesmo padrão (Priority: P2)

Depois de entrar, o dono e o motorista veem o mesmo tema claro: barra superior branca com a marca, navegação com
destaque na cor da marca na página atual, cartões brancos sobre fundo cinza claro e botões principais fortes.

**Why this priority**: sem isso a troca do público para o logado parece outro sistema.

**Independent Test**: entrar e navegar Painel → Veículos → Motoristas: mesmo fundo, barra branca, item atual
destacado; nada escuro.

**Acceptance Scenarios**:

1. **Given** o usuário logado, **When** abre qualquer página, **Then** o fundo é cinza claro, os cartões são
   brancos e só existe tema claro (mesmo com o sistema operacional em modo escuro).
2. **Given** a barra superior, **When** o usuário está em "Veículos", **Then** esse item aparece destacado na
   cor da marca.

### Edge Cases

- Mensagens de erro longas em campos: a área abaixo do campo cresce, sem sobrepor.
- Sistema operacional em modo escuro: o sistema continua claro (sem mistura de temas).
- Tela muito baixa (notebook 768px de altura) no cadastro: o formulário rola sem cortar o botão.
- Cadastro com e-mail já existente: a resposta continua igual à de um e-mail novo ("Enviamos um link…"),
  porque revelar contas existentes é proibido (constituição VI); o dono da conta recebe o aviso por e-mail.
- Fonte da web indisponível: o sistema cai para a fonte sem serifa do sistema.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST usar um único tema claro (fundo cinza claro, superfícies brancas) com uma cor de
  marca forte usada nos botões principais e no item de navegação ativo.
- **FR-002**: As telas públicas MUST ter layout dividido em telas de 900px ou mais (painel da marca com logo,
  frase de valor e benefícios; formulário de 380–420px centralizado na vertical) e só o formulário, com logo
  acima, em telas menores; sem barra superior.
- **FR-003**: Cada tela pública MUST ter um título de nível 1 (24–28px, semibold) e subtítulo (14px, cinza,
  peso normal).
- **FR-004**: O botão principal dos formulários públicos MUST ocupar a largura toda e mostrar indicador de
  carregamento, desabilitado, enquanto envia; a ação secundária MUST ser um link de texto abaixo.
- **FR-005**: A área de dicas e erros dos campos MUST crescer com o texto, sem sobrepor o campo seguinte.
- **FR-006**: Campos de senha nova MUST mostrar checklist ao vivo das regras (8 caracteres, letra, número),
  anunciada a leitores de tela, e MUST NOT pedir confirmação da senha.
- **FR-007**: O botão de mostrar/ocultar senha MUST ter rótulo com o nome do campo e refletir o estado.
- **FR-008**: Ícones decorativos MUST ficar ocultos para leitores de tela.
- **FR-009**: O cadastro MUST pedir "Nome completo", "Nome da empresa", e-mail e senha; a frota MUST receber o
  nome da empresa (1–100 caracteres); sem empresa (clientes antigos), "Frota de {nome}".
- **FR-010**: A área logada MUST usar o mesmo tema: barra superior branca com a marca e o item atual destacado.
- **FR-011**: A resposta do cadastro MUST continuar igual para e-mail novo ou existente.

### Key Entities

- **Frota**: ganha o nome dado pelo dono no cadastro (antes, sempre "Frota de {nome}").

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Em 1440px e 390px de largura, nenhuma tela pública tem texto sobreposto ou cortado.
- **SC-002**: 100% das telas públicas têm exatamente um título de nível 1 e nenhum nome de ícone na árvore de
  acessibilidade.
- **SC-003**: O cadastro tem 4 campos (antes 4 com confirmação e sem empresa) e o visitante vê a regra da senha
  cumprida antes de enviar.
- **SC-004**: Telas públicas e logadas usam o mesmo fundo e a mesma cor de marca; nenhuma superfície escura.

## Assumptions

- Cor de marca azul (paleta azure do Material); fonte Inter, com fonte do sistema como alternativa.
- Ilustração/foto no painel da marca fica de fora; usa-se ícone, frase e lista de benefícios.
- CNPJ fica para depois; nome da empresa é texto livre.
- Telas internas (listas, formulários de veículo e motorista) só herdam o tema; redesenho delas fica para outra
  feature.

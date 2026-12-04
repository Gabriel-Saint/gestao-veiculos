---
description: 'Lista de tarefas da feature 007-visual-profissional'
---

# Tasks: Visual profissional

**Input**: Design documents from `specs/007-visual-profissional/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos (constituição, princípio V).

**Organization**: US1 = telas públicas, US2 = senha acessível, US3 = nome da empresa, US4 = área logada.

## Format: `[ID] [P?] [Story] Description`

- Caminhos: `apps/web/src/app/...` abreviado como `web/...`, `apps/api/src/...` como `api/...`

---

## Phase 1: Setup

- [x] T001 Trocar a fonte para Inter (400, 500, 600, 700) em `apps/web/src/index.html`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T002 Tema único claro em `apps/web/src/styles.scss` (`color-scheme: light`, `theme-type: light`,
      `primary: mat.$azure-palette`, tipografia Inter, densidade -1, `body` `#f4f6f9`, cartões brancos) e
      classes globais do padrão de autenticação (`.auth`, `.auth-titulo` 26px/600, `.auth-sub` 14px cinza,
      `.auth-form`, `.auth-botao` 100% × 44px, `.auth-rodape`), conforme `contracts/ui-padroes.md`
- [x] T003 `MAT_FORM_FIELD_DEFAULT_OPTIONS` `{ appearance: 'outline', subscriptSizing: 'dynamic' }` em
      `web/app.config.ts`

**Checkpoint**: `ng test` passa; o sistema inteiro já está claro.

---

## Phase 3: User Story 2 - Senha sem atrito e acessível (Priority: P1)

(antes da US1 porque as telas públicas usam os componentes)

- [x] T004 [P] [US2] Criar `web/components/requisitos-senha/` (entrada `senha`; itens "Pelo menos 8
      caracteres", "Uma letra", "Um número" com ✓ quando cumprido; `aria-live="polite"`) com
      `requisitos-senha.spec.ts` ("abc" → só letra; "abcdefg1" → três)
- [x] T005 [US2] Em `web/components/campo-senha/`: rótulo do botão `Mostrar {rótulo}`/`Ocultar {rótulo}`,
      ícone `aria-hidden`, entrada `novaSenha` que mostra `app-requisitos-senha` no lugar da dica estática; spec
      novo `campo-senha.spec.ts` (rótulos e checklist)

---

## Phase 4: User Story 1 - Telas públicas com cara de produto (Priority: P1) 🎯 MVP

- [x] T006 [US1] Reescrever `web/layouts/layout-publico/` sem barra: painel da marca (logo, "Gestão de
      Veículos", frase de valor, três benefícios com ícone) e coluna do formulário centralizada; abaixo de 900px
      só o formulário com logo acima; spec `layout-publico.spec.ts` (sem `mat-toolbar`, marca presente)
- [x] T007 [US1] `web/pages/login/`: `h1` "Entrar", subtítulo "Acesse a sua frota", "Esqueci a senha" acima
      do botão, botão "Entrar" de largura total com spinner, rodapé "Ainda não tem conta? Criar conta";
      ajustar `login.spec.ts`
- [x] T008 [US1] `web/pages/cadastro/`: `h1` "Criar conta", subtítulo "Comece a gerenciar sua frota", campos
      "Nome completo", "Nome da empresa", "E-mail", senha nova com checklist (sem confirmação), botão de
      largura total com spinner, rodapé "Já tem uma conta? Entrar"; envia `fleetName`; spec novo
      `cadastro.spec.ts` (corpo enviado, spinner, mensagem de link enviado)
- [x] T009 [US1] `web/pages/{esqueci-senha, redefinir-senha, confirmar-email, aceitar-convite}/` no padrão
      (`h1`, subtítulo, botão de largura total com spinner, link "Voltar ao login" no rodapé; redefinir e
      aceitar sem confirmação, com checklist); ajustar `aceitar-convite.spec.ts`

---

## Phase 5: User Story 3 - Nome da empresa (Priority: P2)

- [ ] T010 [P] [US3] Testar em `api/modules/identity/...` (`register-owner.spec.ts` ou equivalente): com
      `fleetName` " Transportes Silva " → frota "Transportes Silva"; sem → "Frota de {nome}"; vazio ou 101
      caracteres → `INVALID_FLEET_NAME`
- [ ] T011 [US3] `Fleet.forOwner(id, owner, name?)` e erro `INVALID_FLEET_NAME` (400) no domínio,
      `RegisterOwner` repassando `fleetName`, `RegisterBody.fleetName` opcional (máx. 200 na forma) até T010
      passar; caso em `apps/api/test/auth.e2e-spec.ts`
- [ ] T012 [US3] `AuthService.cadastrar` aceita `fleetName` em `web/services/auth.service.ts`

---

## Phase 6: User Story 4 - Área logada no mesmo padrão (Priority: P2)

- [ ] T013 [US4] `web/layouts/layout-logado/`: barra branca com borda, logo na cor da marca, item ativo com
      texto da marca e fundo a 10%; `web/pages/alterar-senha/` no padrão (`h1`, sem confirmação, checklist);
      `layout-logado.spec.ts` verde

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T014 [P] Varredura: todo `span.material-symbols-outlined` decorativo com `aria-hidden="true"` em `web/`
- [ ] T015 [P] Rodar `npm run lint -w api` e `npx prettier --check .`
- [ ] T016 Rodar `npm test` na raiz e `ng build`, tudo verde
- [ ] T017 Roteiro manual de `quickstart.md` (1440px e 390px), anotando em "Validação"
- [ ] T018 Mudar o status para `Implemented` em `spec.md` depois da T017

---

## Dependencies & Execution Order

- T001 → T002 → T003 → US2 (T004 → T005) → US1 (T006 → T007–T009) → US3 (T010 → T011 → T012; T008 usa T012)
  → US4 (T013) → Polish. T017–T018 ficam com o usuário.

## Implementation Strategy

Tema + componentes de senha + telas públicas primeiro (primeira impressão); depois empresa no cadastro e área
logada.

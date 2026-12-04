# Implementation Plan: Visual profissional

**Branch**: `007-visual-profissional` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-visual-profissional/spec.md`

## Summary

Tema único claro (`color-scheme: light`, `theme-type: light`, paleta azure, Inter, densidade -1, fundo
`#f4f6f9`) e padrões globais de campo (`appearance: outline`, `subscriptSizing: dynamic`). O layout público vira
uma tela dividida (painel da marca + formulário) sem barra; as sete telas públicas e "Alterar senha" passam a
um padrão comum (`h1`, subtítulo, botão de largura total com spinner, link secundário embaixo). Um componente
`requisitos-senha` mostra a checklist ao vivo; `campo-senha` ganha rótulo de acessibilidade por campo. O
cadastro pede "Nome da empresa", e a API aceita `fleetName` opcional. A barra logada fica branca com o item
ativo na cor da marca.

## Technical Context

**Language/Version**: TypeScript 6.0; Angular 22 (zoneless, standalone, signals); NestJS 12 (ESM)

**Primary Dependencies**: Angular Material (já instalado); fonte Inter via Google Fonts. Nenhuma nova.

**Storage**: sem mudança de schema (`fleets.name` já existe).

**Testing**: Vitest. Front: specs dos componentes (checklist, campo de senha, cadastro, login, layout
público); API: `RegisterOwner` com e sem `fleetName` e e2e do cadastro.

**Target Platform**: navegador moderno, 390px a 1440px+.

**Project Type**: web application (API + SPA) em monorepo.

**Constraints**: sem tema escuro; sem revelar e-mail existente; acessibilidade (h1 único, ícones ocultos,
rótulos).

**Scale/Scope**: tema global, 2 layouts, 8 telas, 2 componentes, 1 campo novo na API.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio             | Como o plano atende                                                             | Status |
| --------------------- | ------------------------------------------------------------------------------- | ------ |
| I. Hexagonal          | Nome da frota validado no domínio (`Fleet.forOwner`); controller só repassa     | ✅     |
| II. Front moderno     | Componentes standalone `OnPush` com signals; padrões globais via DI do Material | ✅     |
| III. Dados por frota  | Sem mudança                                                                     | ✅     |
| IV. E-mail pela porta | Sem mudança                                                                     | ✅     |
| V. Testes             | Regra do nome da frota e checklist testadas; specs de tela atualizadas          | ✅     |
| VI. Segurança         | Cadastro continua sem revelar contas; regra de senha igual à da API             | ✅     |
| VII. Simplicidade     | Sem biblioteca de UI nova; ilustração fora                                      | ✅     |

**Pós-design (Phase 1)**: reavaliado após `contracts/`; nenhuma violação.

## Project Structure

### Documentation (this feature)

```text
specs/007-visual-profissional/
├── plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/{auth-register.md, ui-padroes.md}
└── checklists/requirements.md
```

### Source Code (repository root)

```text
apps/api/src/modules/identity/
├── domain/fleet.ts                                 # forOwner(id, owner, name?) + INVALID_FLEET_NAME
├── application/use-cases/register-owner.ts         # fleetName opcional
└── infrastructure/http/auth.schemas.ts             # RegisterBody.fleetName?

apps/web/src/
├── index.html                                      # fonte Inter
├── styles.scss                                     # tema claro, fundo, .auth-*
└── app/
    ├── app.config.ts                               # MAT_FORM_FIELD_DEFAULT_OPTIONS
    ├── layouts/layout-publico/                     # painel da marca + formulário
    ├── layouts/layout-logado/                      # barra branca, item ativo
    ├── components/requisitos-senha/                # checklist ao vivo
    ├── components/campo-senha/                     # rótulo por campo, sem dica estática
    └── pages/{login, cadastro, esqueci-senha, redefinir-senha, confirmar-email,
               aceitar-convite, alterar-senha}/      # padrão comum, sem confirmação
```

**Structure Decision**: estilos do padrão de autenticação em classes globais (`.auth-*`) em `styles.scss`,
reaproveitadas pelas oito telas; componentes só para comportamento (checklist, senha).

## Complexity Tracking

Nenhuma violação da constituição a justificar.

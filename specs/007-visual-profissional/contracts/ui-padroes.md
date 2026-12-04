# Contrato: padrões de interface

## Tema

- Só claro. Fundo `#f4f6f9`; superfícies brancas; cor de marca (primária azure) nos botões principais, links e
  item ativo da navegação. Fonte Inter (fallback sem serifa do sistema).

## Telas públicas (`/login`, `/cadastro`, `/esqueci-senha`, `/redefinir-senha`, `/confirmar-email`,

`/aceitar-convite`)

```text
≥ 900px  ┌──────────────────────┬──────────────────────┐
         │ [logo] Gestão de     │                      │
         │ Veículos             │   Criar conta  (h1)  │
         │                      │   Comece a … (14px)  │
         │ Controle documentos, │   [ Nome completo  ] │
         │ manutenção e …       │   [ Nome da empresa] │
         │ ✓ Alertas por e-mail │   [ E-mail         ] │
         │ ✓ Planos por km      │   [ Senha       👁 ] │
         │ ✓ Motoristas         │   ✓ 8 ✓ letra • nº   │
         │                      │   [  Criar conta   ] │
         │                      │ Já tem uma conta? Entrar │
         └──────────────────────┴──────────────────────┘
< 900px  só a coluna da direita, com o logo acima do título
```

- Um `h1` (26px, 600) + subtítulo (14px, 400, cinza).
- Botão principal `mat-flat-button` 100% de largura, 44px, spinner 18px e desabilitado ao enviar.
- Ação secundária: linha de texto com link abaixo do botão.

## Campo de senha

- Rótulo do botão: `Mostrar {rótulo em minúsculas}` / `Ocultar {…}`; ícone com `aria-hidden`.
- Senha nova: checklist "Pelo menos 8 caracteres", "Uma letra", "Um número" com `aria-live="polite"`.

## Área logada

- Barra superior branca com borda inferior; logo na cor da marca; item atual com texto na cor da marca e fundo
  `primary` a 10%.

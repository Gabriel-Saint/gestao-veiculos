# Research: Visual profissional

## R1. Tema

- **Decision**: `mat.theme` com `theme-type: light`, `primary: mat.$azure-palette`, tipografia Inter, densidade
  -1; `color-scheme: light`; fundo do `body` `#f4f6f9`; cartões com `--mat-sys-surface-container-lowest`
  (branco).
- **Rationale**: o `light dark` atual segue o sistema operacional e mistura a barra clara com fundo escuro;
  sistemas de frota usam claro; o primário azure claro é forte (botão sólido com texto branco).
- **Alternatives**: manter os dois modos (dobra o trabalho de contraste; fora do pedido).

## R2. Dicas sobrepostas

- **Decision**: `MAT_FORM_FIELD_DEFAULT_OPTIONS = { appearance: 'outline', subscriptSizing: 'dynamic' }` no
  `app.config.ts`.
- **Rationale**: corrige todos os campos do sistema de uma vez; a área de dica cresce com o texto.

## R3. Layout público

- **Decision**: grid `minmax(0, 1fr) minmax(0, 1fr)` a partir de 900px; painel em degradê azul escuro com logo,
  frase "Controle documentos, manutenção e motoristas da sua frota em um só lugar" e três benefícios;
  formulário `width: min(400px, 100%)` centralizado; abaixo de 900px, só o formulário com logo acima.
- **Rationale**: padrão de login de SaaS; sem imagem externa para manter tudo local.

## R4. Senha

- **Decision**: `requisitos-senha` recebe o valor e lista três regras com ícone ✓/•, `aria-live="polite"`;
  regras reaproveitam `senhaForteValidator`. Confirmação removida dos quatro formulários de senha nova.
- **Rationale**: FR-006; a regra continua a mesma da API.

## R5. Nome da empresa

- **Decision**: `RegisterBody.fleetName?: string` (máx. 200 na forma); domínio aceita 1–100 após `trim`,
  senão `INVALID_FLEET_NAME` (400); ausente → "Frota de {nome}".
- **Rationale**: compatível com clientes e testes atuais; regra no domínio (constituição I).

## R6. E-mail existente

- **Decision**: manter 202 igual; tela mostra "Enviamos um link de confirmação para {e-mail}".
- **Rationale**: FR-011 / constituição VI (sem enumeração de contas).

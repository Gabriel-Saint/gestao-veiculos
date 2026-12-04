# Feature Specification: Manutenção e alertas

**Feature Branch**: `005-manutencao-alertas`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Manutenção e alertas (etapa 5 do roadmap em docs/plano-do-projeto.md). Planos de manutenção por km por veículo (tipo troca de óleo, pneus ou revisão, intervalo em km, km e data da última execução); próxima = última + intervalo; alerta quando faltam 500 km ou menos ou quando passou; registrar execução atualiza a última e zera o alerta. Job diário às 7h que verifica, por frota, documentos vencendo em 30, 15 ou 7 dias e vencidos, CNH vencendo ou vencida e manutenção próxima ou atrasada, e manda ao dono um e-mail consolidado só se houver algo novo; cada aviso enviado fica registrado (tipo, alvo, marco) para não repetir. Painel com os alertas abertos e rota de desenvolvimento para rodar o job na hora."

## User Scenarios & Testing _(mandatory)_

Ator principal: o **dono da frota**. O motorista não vê planos nem alertas nesta feature.

### User Story 1 - Planos de manutenção por km (Priority: P1)

O dono cadastra, no detalhe do veículo, planos como "troca de óleo a cada 10.000 km, última aos 40.000 km"
e vê quanto falta para a próxima.

**Why this priority**: é a regra nova de negócio da feature e a base dos alertas de manutenção.

**Independent Test**: com a Strada em 49.600 km, criar "Troca de óleo a cada 10.000 km, última em 40.000"
e ver "próxima aos 50.000 km — faltam 400 km" em destaque de atenção.

**Acceptance Scenarios**:

1. **Given** a Strada com 49.600 km, **When** o dono cria o plano de troca de óleo com intervalo 10.000 e
   última execução aos 40.000 km, **Then** o plano mostra próxima aos 50.000 km, faltam 400 km e situação
   "manutenção próxima".
2. **Given** o mesmo plano e a Strada com 50.100 km, **When** o dono abre o detalhe, **Then** vê "atrasada
   há 100 km" em destaque de atrasada.
3. **Given** a Strada com 45.000 km, **When** o plano tem próxima aos 50.000, **Then** a situação é "em dia"
   (faltam 5.000 km).
4. **Given** a Strada já tem um plano de troca de óleo, **When** o dono cria outro do mesmo tipo, **Then** é
   recusado com "Este veículo já tem um plano de troca de óleo".
5. **Given** última execução maior que o km atual do veículo, intervalo fora de 500 a 200.000 km ou data da
   última execução no futuro, **When** o dono salva, **Then** o plano é recusado explicando o campo.
6. **Given** um plano, **When** o dono muda o intervalo ou exclui o plano, **Then** a próxima é recalculada
   ou o plano some do veículo.

---

### User Story 2 - Registrar a manutenção feita (Priority: P1)

O dono informa o km (e a data) em que a manutenção foi feita; a próxima é recalculada e o alerta some.

**Why this priority**: sem registrar a execução o alerta nunca se resolve.

**Independent Test**: com o plano atrasado, registrar a troca aos 50.100 km e ver próxima aos 60.100 km,
"em dia", e o alerta sumir do painel.

**Acceptance Scenarios**:

1. **Given** o plano atrasado e a Strada com 50.100 km, **When** o dono registra a execução aos 50.100 km
   hoje, **Then** a última passa a 50.100 km com a data de hoje, a próxima a 60.100 km e a situação a "em
   dia".
2. **Given** uma execução com km menor que a última registrada ou maior que o km atual do veículo, **When**
   o dono registra, **Then** é recusada explicando o limite.
3. **Given** uma execução sem data informada, **When** o dono registra, **Then** vale a data de hoje; data no
   futuro é recusada.

---

### User Story 3 - E-mail diário de alertas (Priority: P1)

Todo dia às 7h o sistema verifica cada frota e manda ao dono um e-mail "Resumo de alertas" com o que há de
novo: documentos vencendo em 30, 15 ou 7 dias ou vencidos, CNH vencendo ou vencida e manutenções próximas
ou atrasadas.

**Why this priority**: é o "sistema avisa por e-mail" da visão do produto e o critério de pronto da feature.

**Independent Test**: com um seguro vencendo em 10 dias e uma troca de óleo atrasada, rodar a verificação e
ver no Mailpit um único e-mail com os dois itens; rodar de novo no mesmo dia e não chegar nada.

**Acceptance Scenarios**:

1. **Given** um seguro vencendo em 10 dias e uma troca de óleo atrasada, **When** a verificação roda,
   **Then** o dono recebe um único e-mail "Resumo de alertas" listando os dois itens, cada um com o veículo e
   a situação.
2. **Given** a verificação já rodou hoje, **When** roda de novo sem mudança, **Then** nenhum e-mail é
   enviado.
3. **Given** o seguro avisado no marco de 15 dias, **When** passa a faltar 7 dias, **Then** o próximo resumo
   traz o seguro de novo, agora no marco de 7 dias; e quando vence, no marco "vencido".
4. **Given** um documento renovado (nova data de vencimento) ou uma manutenção registrada, **When** o novo
   ciclo chegar aos marcos, **Then** os avisos voltam a ser enviados para o novo vencimento ou a nova próxima.
5. **Given** uma frota sem nada novo, **When** a verificação roda, **Then** nenhum e-mail vai para esse dono.
6. **Given** a frota A com alertas e a frota B sem, **When** a verificação roda, **Then** só o dono A recebe,
   e só com itens da frota A.
7. **Given** o ambiente de desenvolvimento, **When** alguém chama a rota de rodar a verificação agora,
   **Then** ela roda na hora e devolve quantas frotas foram verificadas e quantos e-mails saíram; fora do
   desenvolvimento a rota não existe.

---

### User Story 4 - Alertas abertos no painel (Priority: P2)

O painel do dono mostra a lista de alertas abertos da frota, do mais urgente para o menos, com link para o
veículo ou motorista.

**Why this priority**: dá visão imediata sem esperar o e-mail, mas o e-mail já cobre o essencial.

**Independent Test**: com um documento vencido, uma CNH vencendo e uma manutenção próxima, abrir o painel e
ver os três alertas ordenados por urgência.

**Acceptance Scenarios**:

1. **Given** alertas abertos na frota, **When** o dono abre o painel, **Then** vê cada um com o tipo
   (documento, CNH, manutenção), o alvo (placa ou nome), a situação e o link para o detalhe.
2. **Given** vencidos/atrasados e próximos, **When** a lista aparece, **Then** os vencidos e atrasados vêm
   primeiro.
3. **Given** nenhum alerta aberto, **When** o dono abre o painel, **Then** vê "Nenhum alerta. Tudo em dia."
4. **Given** um alerta aberto, **When** o problema é resolvido (documento renovado, CNH atualizada,
   manutenção registrada), **Then** o alerta sai da lista.

---

### Edge Cases

- **Marcos de documento e CNH**: faltando de 16 a 30 dias o marco é "30 dias", de 8 a 15 é "15 dias", de 0 a
  7 é "7 dias" e depois de vencido é "vencido". Se a verificação não rodar por alguns dias, só o marco atual
  é enviado (os anteriores perdidos não são reenviados).
- **Marcos de manutenção**: "próxima" (faltam de 0 a 500 km) e "atrasada" (passou da próxima). Cada ciclo
  (cada próxima) tem os seus marcos.
- **Sem dono confirmado**: frota cujo dono não confirmou o e-mail não recebe resumo.
- **Veículo, plano ou motorista excluído**: deixa de gerar alertas; os registros de avisos enviados não
  impedem nada no futuro.
- **Hodômetro**: a situação dos planos usa o km atual do veículo no momento; uma nova leitura pode mudar a
  situação na hora (painel) e no próximo resumo (e-mail).
- **Falha de envio**: não derruba a verificação das outras frotas; os itens daquele e-mail não ficam
  registrados como avisados, para tentar no próximo dia.
- **Dia de referência**: o "hoje" e as 7h são no fuso de São Paulo.
- **Tipos de plano**: troca de óleo, pneus e revisão; um plano por tipo por veículo.

## Requirements _(mandatory)_

### Functional Requirements

**Planos de manutenção**

- **FR-001**: O dono MUST poder criar, listar, editar o intervalo e excluir planos de manutenção de cada
  veículo da sua frota, com tipo (troca de óleo, pneus, revisão), intervalo em km (500 a 200.000), km da
  última execução (0 até o km atual do veículo) e data da última execução (não futura).
- **FR-002**: Cada veículo MUST ter no máximo um plano por tipo.
- **FR-003**: A próxima execução MUST ser última + intervalo; a situação MUST ser "atrasada" quando o km
  atual passou da próxima, "próxima" quando faltam 500 km ou menos, e "em dia" acima disso.
- **FR-004**: O dono MUST poder registrar a execução de um plano com km (entre a última execução e o km
  atual do veículo) e data (padrão hoje, não futura); isso atualiza a última execução e recalcula a
  situação.
- **FR-005**: O detalhe do veículo (visão do dono) MUST mostrar os planos com próxima, quanto falta ou
  quanto passou e a situação destacada.

**Verificação diária e e-mail**

- **FR-006**: O sistema MUST rodar a verificação todo dia às 7h (São Paulo), percorrendo cada frota com dono
  ativo.
- **FR-007**: A verificação MUST gerar alertas para documentos de veículo e CNH de motorista nos marcos de
  30, 15 e 7 dias e vencido, e para planos de manutenção nos marcos "próxima" e "atrasada".
- **FR-008**: Cada alerta MUST ser identificado por tipo, alvo e marco (incluindo o vencimento ou a próxima
  do ciclo); um alerta já avisado MUST NOT ser enviado de novo.
- **FR-009**: Por frota, todos os alertas novos MUST ir num único e-mail "Resumo de alertas" ao dono, com
  versão em texto, agrupados por documentos, CNH e manutenção, cada item com o alvo e a situação, e um link
  para o painel; sem alertas novos, nenhum e-mail.
- **FR-010**: Os alertas de um resumo MUST ser registrados como avisados só depois do envio aceito; falha de
  envio de uma frota MUST NOT impedir as demais.
- **FR-011**: Em desenvolvimento MUST existir uma rota para rodar a verificação na hora, que devolve o
  número de frotas verificadas, de e-mails enviados e de alertas avisados; fora de desenvolvimento ela MUST
  responder como inexistente.

**Alertas abertos**

- **FR-012**: O dono MUST poder consultar os alertas abertos da frota (documentos e CNH vencendo em até 30
  dias ou vencidos, manutenções próximas ou atrasadas), independentemente de já terem sido avisados,
  ordenados por urgência (vencidos/atrasados primeiro).
- **FR-013**: O painel do dono MUST mostrar os alertas abertos com tipo, alvo, situação e link, ou "Nenhum
  alerta. Tudo em dia."

**Isolamento e acesso**

- **FR-014**: Planos, execuções e alertas MUST ficar restritos à frota da sessão; plano ou veículo de outra
  frota MUST responder como inexistente; o motorista MUST ser recusado com "Acesso permitido só ao dono da
  frota".

### Key Entities

- **Plano de manutenção**: veículo, tipo, intervalo em km, km e data da última execução; próxima e
  situação são calculadas.
- **Alerta**: algo que pede atenção agora — tipo (documento, CNH, manutenção), alvo (veículo/documento,
  motorista ou plano), marco e situação. Não é guardado: é calculado a partir dos dados atuais.
- **Registro de aviso**: frota, tipo, alvo, marco e quando foi enviado; único por tipo + alvo + marco.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Rodando a verificação duas vezes no mesmo dia, o dono recebe no máximo 1 e-mail.
- **SC-002**: 100% dos documentos, CNH e manutenções que entram num marco novo aparecem no resumo seguinte.
- **SC-003**: Nenhum resumo traz item de outra frota (verificado com duas frotas).
- **SC-004**: Criar um plano e registrar uma execução leva no máximo 3 interações cada a partir do detalhe
  do veículo.
- **SC-005**: Ao abrir o painel, o dono vê todos os alertas abertos sem abrir nenhum veículo ou motorista.

## Assumptions

- Depende das features 003 (veículos, hodômetro, vencimentos) e 004 (motoristas e CNH).
- Os três tipos de plano bastam para o MVP; tipos livres ficam para depois.
- O resumo vai só para o dono; o motorista não recebe alertas nesta feature.
- O agendamento roda dentro da própria API local (sem fila nem serviço externo); se a API estiver desligada
  às 7h, o resumo sai na próxima vez que a verificação rodar (inclusive pela rota de desenvolvimento).
- O envio real pelo provedor de e-mail de produção é da feature 006; aqui o e-mail vai para a caixa de teste.

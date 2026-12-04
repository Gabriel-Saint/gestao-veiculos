# Contrato da API: veículos

Base `/api/vehicles`. Todas exigem `Authorization: Bearer <accessToken>` (401 sem) e papel `OWNER`
(403 `FORBIDDEN_ROLE`). A frota vem do token. `:id` que não é UUID, de outra frota ou excluído → 404
`VEHICLE_NOT_FOUND`. Erros seguem `{ statusCode, code, message }` (validação Zod: 400 com `message` lista).

| Método | Rota                   | Corpo / query                                | Sucesso                | Erros                                                    |
| ------ | ---------------------- | -------------------------------------------- | ---------------------- | -------------------------------------------------------- |
| GET    | /vehicles              | —                                            | 200 `VehicleSummary[]` | —                                                        |
| POST   | /vehicles              | `VehicleInput` + `currentKm`                 | 201 `VehicleDetail`    | 400 `INVALID_*`, 409 `PLATE_TAKEN`                       |
| GET    | /vehicles/:id          | —                                            | 200 `VehicleDetail`    | 404                                                      |
| PATCH  | /vehicles/:id          | `Partial<VehicleInput>`                      | 200 `VehicleDetail`    | 400 (inclui `currentKm` enviado), 404, 409 `PLATE_TAKEN` |
| DELETE | /vehicles/:id          | —                                            | 204                    | 404                                                      |
| POST   | /vehicles/:id/odometer | `{ km: int }`                                | 201 `OdometerReading`  | 400 `INVALID_KM`, 404, 422 `KM_NOT_INCREASING`           |
| GET    | /vehicles/:id/odometer | `?beforeKm=<int>&limit=<1..100>` (padrão 50) | 200 `OdometerPage`     | 404                                                      |

```ts
type DocumentType = 'LICENSING' | 'IPVA' | 'INSURANCE';
type DocumentStatus = 'NOT_SET' | 'OK' | 'DUE_SOON' | 'OVERDUE';

type VehicleInput = {
  plate: string; // aceita com hífen/minúsculas; volta normalizada
  model: string;
  year: number;
  licensingDue?: string | null; // "YYYY-MM-DD"
  ipvaDue?: string | null;
  insuranceDue?: string | null;
};

type DocumentState = {
  type: DocumentType;
  dueDate: string | null;
  status: DocumentStatus;
  days: number | null; // > 0 faltam, 0 hoje, < 0 venceu há |days|
};

type VehicleSummary = {
  id: string;
  plate: string; // normalizada: "ABC1D23" | "ABC1234"
  plateDisplay: string; // "ABC1D23" | "ABC-1234"
  model: string;
  year: number;
  currentKm: number;
  documents: DocumentState[]; // sempre os 3, nessa ordem
  attention: DocumentState | null; // pior DUE_SOON/OVERDUE, ou null
};

type VehicleDetail = VehicleSummary & {
  createdAt: string;
  updatedAt: string;
  readings: OdometerPage; // primeira página
};

type OdometerReading = {
  km: number;
  readAt: string; // ISO
  author: { id: string; name: string } | null;
};

type OdometerPage = {
  items: OdometerReading[]; // km decrescente
  nextBeforeKm: number | null; // passe em ?beforeKm para a próxima página
};
```

Exemplo de erro de leitura:

```json
{
  "statusCode": 422,
  "code": "KM_NOT_INCREASING",
  "message": "A quilometragem deve ser maior que a atual (45.350 km)"
}
```

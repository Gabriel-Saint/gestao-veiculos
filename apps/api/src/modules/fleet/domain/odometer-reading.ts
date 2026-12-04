/** Uma leitura do hodômetro. Só existe em ordem estritamente crescente de km por veículo. */
export interface OdometerReading {
  id: string;
  vehicleId: string;
  km: number;
  readBy: string | null;
  readAt: Date;
}

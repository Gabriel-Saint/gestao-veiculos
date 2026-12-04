import { httpResource } from '@angular/common/http';
import { Injectable } from '@angular/core';
import type { Alerta } from '../models/alerta.model';

@Injectable({ providedIn: 'root' })
export class AlertasService {
  /** Alertas abertos da frota, do mais urgente para o menos. Chame no contexto de injeção. */
  abertos() {
    return httpResource<Alerta[]>(() => '/api/alerts');
  }
}

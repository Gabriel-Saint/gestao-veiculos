import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { ListaAlertas } from '../../components/lista-alertas/lista-alertas';
import { AlertasService } from '../../services/alertas.service';
import { AuthService } from '../../services/auth.service';
import { MotoristasService } from '../../services/motoristas.service';
import { VeiculosService } from '../../services/veiculos.service';

/** Painel do dono: alertas abertos e resumo dos veículos e dos motoristas. */
@Component({
  selector: 'app-painel',
  imports: [MatCardModule, MatButtonModule, RouterLink, ListaAlertas],
  templateUrl: './painel.html',
  styleUrl: './painel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Painel {
  protected readonly auth = inject(AuthService);
  protected readonly alertas = inject(AlertasService).abertos();
  private readonly veiculos = inject(VeiculosService).lista();
  private readonly motoristas = inject(MotoristasService).lista();

  protected readonly resumoMotoristas = computed(() => {
    if (!this.motoristas.hasValue()) return null;
    const lista = this.motoristas.value();
    return {
      total: lista.length,
      vencidas: lista.filter((m) => m.cnh.status === 'OVERDUE').length,
      vencendo: lista.filter((m) => m.cnh.status === 'DUE_SOON').length,
    };
  });

  protected readonly resumo = computed(() => {
    if (!this.veiculos.hasValue()) return null;
    const lista = this.veiculos.value();
    return {
      total: lista.length,
      vencidos: lista.filter((v) => v.attention?.status === 'OVERDUE').length,
      vencendo: lista.filter((v) => v.attention?.status === 'DUE_SOON').length,
    };
  });
}

import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { VeiculosService } from '../../services/veiculos.service';

/** Tela inicial do motorista: só os veículos atribuídos a ele (a API já filtra). */
@Component({
  selector: 'app-meus-veiculos',
  imports: [DecimalPipe, RouterLink, MatCardModule, MatProgressBarModule],
  templateUrl: './meus-veiculos.html',
  styleUrl: './meus-veiculos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeusVeiculos {
  protected readonly auth = inject(AuthService);
  protected readonly veiculos = inject(VeiculosService).lista();
  protected readonly erro = computed(() =>
    this.veiculos.error() ? mensagemDoErro(this.veiculos.error()) : null,
  );
}

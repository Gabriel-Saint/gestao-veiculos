import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { EstadoDocumento } from '../../components/estado-documento/estado-documento';
import type { VeiculoResumo } from '../../models/veiculo.model';
import { mensagemDoErro } from '../../services/api-erro';
import { VeiculosService } from '../../services/veiculos.service';

/** Tira acentos, hífen e espaços para comparar a busca com placa e modelo. */
function chave(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').replace(/[\s-]/g, '').toLowerCase();
}

@Component({
  selector: 'app-veiculos',
  imports: [
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatTableModule,
    EstadoDocumento,
  ],
  templateUrl: './veiculos.html',
  styleUrl: './veiculos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Veiculos {
  private readonly router = inject(Router);
  protected readonly veiculos = inject(VeiculosService).lista();

  protected readonly colunas = ['placa', 'modelo', 'ano', 'km', 'vencimentos'];
  protected readonly busca = signal('');
  protected readonly erro = computed(() =>
    this.veiculos.error() ? mensagemDoErro(this.veiculos.error()) : null,
  );
  protected readonly todos = computed<VeiculoResumo[]>(() =>
    this.veiculos.hasValue() ? this.veiculos.value() : [],
  );
  protected readonly filtrados = computed(() => {
    const termo = chave(this.busca());
    if (!termo) return this.todos();
    return this.todos().filter(
      (v) => chave(v.plate).includes(termo) || chave(v.model).includes(termo),
    );
  });

  protected abrir(v: VeiculoResumo): void {
    void this.router.navigate(['/veiculos', v.id]);
  }
}

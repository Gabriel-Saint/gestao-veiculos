import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { EstadoVencimento } from '../../components/estado-vencimento/estado-vencimento';
import type { Motorista } from '../../models/motorista.model';
import { mensagemDoErro } from '../../services/api-erro';
import { MotoristasService } from '../../services/motoristas.service';

/** Tira acentos e caixa para comparar a busca com nome e e-mail. */
function chave(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

@Component({
  selector: 'app-motoristas',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatTableModule,
    EstadoVencimento,
  ],
  templateUrl: './motoristas.html',
  styleUrl: './motoristas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Motoristas {
  private readonly router = inject(Router);
  protected readonly motoristas = inject(MotoristasService).lista();

  protected readonly colunas = ['nome', 'situacao', 'cnh', 'veiculos'];
  protected readonly busca = signal('');
  protected readonly erro = computed(() =>
    this.motoristas.error() ? mensagemDoErro(this.motoristas.error()) : null,
  );
  protected readonly todos = computed<Motorista[]>(() =>
    this.motoristas.hasValue() ? this.motoristas.value() : [],
  );
  protected readonly filtrados = computed(() => {
    const termo = chave(this.busca());
    if (!termo) return this.todos();
    return this.todos().filter(
      (m) => chave(m.name).includes(termo) || chave(m.email).includes(termo),
    );
  });

  protected placas(m: Motorista): string {
    return m.vehicles.map((v) => v.plateDisplay).join(', ') || '—';
  }

  protected abrir(m: Motorista): void {
    void this.router.navigate(['/motoristas', m.id, 'editar']);
  }
}

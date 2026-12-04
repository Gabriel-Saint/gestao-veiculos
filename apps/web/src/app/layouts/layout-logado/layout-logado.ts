import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-layout-logado',
  imports: [
    MatToolbarModule,
    MatButtonModule,
    MatMenuModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './layout-logado.html',
  styleUrl: './layout-logado.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutLogado {
  protected readonly auth = inject(AuthService);
  /** Primeira letra do nome, para o avatar. */
  protected readonly inicial = computed(
    () => this.auth.usuario()?.name?.trim().charAt(0).toUpperCase() ?? '?',
  );
}

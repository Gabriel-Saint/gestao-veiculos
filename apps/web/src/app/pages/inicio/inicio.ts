import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SaudeService } from '../../services/saude.service';

@Component({
  selector: 'app-inicio',
  imports: [MatCardModule, MatProgressSpinnerModule],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {
  protected readonly saude = inject(SaudeService);
}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-layout-publico',
  imports: [MatToolbarModule, RouterOutlet],
  templateUrl: './layout-publico.html',
  styleUrl: './layout-publico.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutPublico {}

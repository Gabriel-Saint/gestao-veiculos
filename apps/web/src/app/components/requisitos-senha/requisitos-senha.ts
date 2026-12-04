import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Mesmas regras do `senhaForteValidator` (e da API), item a item. */
export function regrasDaSenha(senha: string) {
  return [
    { texto: 'Pelo menos 8 caracteres', ok: senha.length >= 8 },
    { texto: 'Uma letra', ok: /\p{L}/u.test(senha) },
    { texto: 'Um número', ok: /\d/.test(senha) },
  ];
}

/** Checklist ao vivo das regras de senha. */
@Component({
  selector: 'app-requisitos-senha',
  template: `
    <ul class="regras" aria-live="polite" aria-label="Requisitos da senha">
      @for (r of regras(); track r.texto) {
        <li [class.ok]="r.ok">
          <span class="material-symbols-outlined" aria-hidden="true">{{
            r.ok ? 'check_circle' : 'radio_button_unchecked'
          }}</span>
          {{ r.texto }}<span class="sr-only">{{ r.ok ? ': cumprido' : ': pendente' }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    .regras {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      list-style: none;
      margin: 4px 0 0;
      padding: 0;
      font-size: 13px;
      color: #6b7280;
    }
    li {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: color 120ms;
    }
    .material-symbols-outlined {
      font-size: 16px;
    }
    .ok {
      color: #15803d;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequisitosSenha {
  readonly senha = input('');
  protected readonly regras = computed(() => regrasDaSenha(this.senha() ?? ''));
}

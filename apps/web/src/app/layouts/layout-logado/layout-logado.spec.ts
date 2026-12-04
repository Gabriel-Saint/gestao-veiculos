import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Papel, Usuario } from '../../models/usuario.model';
import { AuthService, rotaInicial } from '../../services/auth.service';
import { LayoutLogado } from './layout-logado';

async function menu(papel: Papel): Promise<string[]> {
  const usuario = signal<Usuario>({
    id: 'u',
    name: 'Fulano',
    email: 'f@x.com',
    role: papel,
    fleet: { id: 'f', name: 'Frota' },
  });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          usuario,
          papel: computed(() => usuario().role),
          inicio: computed(() => rotaInicial(usuario().role)),
          sair: vi.fn(),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(LayoutLogado);
  await fixture.whenStable();
  return [...fixture.nativeElement.querySelectorAll('nav a')].map(
    (a: Element) => a.textContent?.trim() ?? '',
  );
}

describe('LayoutLogado', () => {
  it('dono vê Painel, Veículos e Motoristas', async () => {
    const links = await menu('OWNER');
    expect(links.map((l) => l.replace(/^\w+\s+/, ''))).toEqual([
      'Painel',
      'Veículos',
      'Motoristas',
    ]);
  });

  it('motorista vê só Meus veículos', async () => {
    const links = await menu('DRIVER');
    expect(links).toHaveLength(1);
    expect(links[0]).toContain('Meus veículos');
  });
});

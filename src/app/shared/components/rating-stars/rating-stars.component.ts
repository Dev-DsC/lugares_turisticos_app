import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { star, starHalf, starOutline } from 'ionicons/icons';

type TipoEstrella = 'llena' | 'media' | 'vacia';

/**
 * Estrellas de valoración.
 * - Modo lectura: admite medias estrellas.
 * - Modo input (`editable`): radiogroup accesible, navegable con flechas.
 */
@Component({
  selector: 'app-rating-stars',
  standalone: true,
  imports: [IonIcon],
  templateUrl: './rating-stars.component.html',
  styleUrl: './rating-stars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingStarsComponent {
  readonly valor = model(0);
  readonly editable = input(false);
  readonly tamano = input(18);
  readonly max = input(5);

  readonly posiciones = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));

  readonly tipos = computed<TipoEstrella[]>(() => {
    const v = this.valor();
    return this.posiciones().map((n) => {
      if (v >= n - 0.25) {
        return 'llena';
      }
      return v >= n - 0.75 ? 'media' : 'vacia';
    });
  });

  readonly etiqueta = computed(() => `Valoración: ${this.valor()} de ${this.max()}`);

  constructor() {
    addIcons({ star, starHalf, starOutline });
  }

  icono(tipo: TipoEstrella): string {
    return tipo === 'llena' ? 'star' : tipo === 'media' ? 'star-half' : 'star-outline';
  }

  elegir(n: number): void {
    if (this.editable()) {
      this.valor.set(n);
    }
  }

  tecla(evento: KeyboardEvent): void {
    if (!this.editable()) {
      return;
    }
    const actual = Math.round(this.valor());
    let nuevo: number | null = null;
    switch (evento.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        nuevo = Math.min(this.max(), actual + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        nuevo = Math.max(1, actual - 1);
        break;
      case 'Home':
        nuevo = 1;
        break;
      case 'End':
        nuevo = this.max();
        break;
    }
    if (nuevo !== null) {
      evento.preventDefault();
      this.valor.set(nuevo);
      const botones = (evento.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button');
      botones[nuevo - 1]?.focus();
    }
  }

  /** Solo la estrella seleccionada (o la primera si no hay valor) entra en el orden de tabulación. */
  tabindex(n: number): number {
    const actual = Math.round(this.valor());
    return n === (actual >= 1 ? actual : 1) ? 0 : -1;
  }
}

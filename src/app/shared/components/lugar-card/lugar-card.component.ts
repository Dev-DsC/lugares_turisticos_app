import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { heart, heartOutline, locationOutline, star } from 'ionicons/icons';
import { infoCategoria } from '../../../core/models/categorias';
import { LugarResumen } from '../../../core/models/lugar';
import { ImgFallbackDirective } from '../../directives/img-fallback.directive';
import { registrarIconosCategorias } from '../../icons';

@Component({
  selector: 'app-lugar-card',
  standalone: true,
  imports: [RouterLink, IonIcon, ImgFallbackDirective],
  templateUrl: './lugar-card.component.html',
  styleUrl: './lugar-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LugarCardComponent {
  readonly lugar = input.required<LugarResumen>();
  readonly favorito = input(false);
  readonly favoritoToggle = output<LugarResumen>();

  readonly categoria = computed(() => infoCategoria(this.lugar().categoria));

  constructor() {
    addIcons({ heart, heartOutline, locationOutline, star });
    registrarIconosCategorias();
  }

  alternarFavorito(evento: Event): void {
    evento.preventDefault();
    evento.stopPropagation();
    this.favoritoToggle.emit(this.lugar());
  }
}

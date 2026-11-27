import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, heartDislikeOutline, heartOutline, lockClosedOutline, star } from 'ionicons/icons';
import { LugarResumen } from '../../core/models/lugar';
import { AuthService } from '../../core/services/auth.service';
import { FavoritosService } from '../../core/services/favoritos.service';
import { mensajeDeError } from '../../core/utils/http-error';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ImgFallbackDirective } from '../../shared/directives/img-fallback.directive';

@Component({
  selector: 'app-favoritos',
  standalone: true,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonLabel,
    IonIcon,
    IonButton,
    IonSpinner,
    IonRefresher,
    IonRefresherContent,
    EmptyStateComponent,
    ImgFallbackDirective,
  ],
  templateUrl: './favoritos.page.html',
  styleUrl: './favoritos.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritosPage {
  private readonly favoritosSrv = inject(FavoritosService);
  readonly auth = inject(AuthService);

  private readonly lista = signal<LugarResumen[]>([]);
  readonly cargando = signal(false);
  readonly error = signal('');

  /** La lista visible depende de los ids: quitar un favorito es optimista y se revierte si falla. */
  readonly items = computed(() => {
    const ids = this.favoritosSrv.ids();
    return this.lista().filter((l) => ids.has(l._id));
  });

  constructor() {
    addIcons({ alertCircleOutline, heartDislikeOutline, heartOutline, lockClosedOutline, star });
  }

  ionViewWillEnter(): void {
    this.cargar();
  }

  cargar(alTerminar?: () => void): void {
    if (!this.auth.isLoggedIn()) {
      this.lista.set([]);
      alTerminar?.();
      return;
    }
    if (this.lista().length === 0) {
      this.cargando.set(true);
    }
    this.error.set('');
    this.favoritosSrv.listar().subscribe({
      next: (lista) => {
        this.lista.set(lista);
        this.cargando.set(false);
        alTerminar?.();
      },
      error: (err: unknown) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
        alTerminar?.();
      },
    });
  }

  refrescar(evento: RefresherCustomEvent): void {
    this.cargar(() => void evento.target.complete());
  }

  async quitar(lugar: LugarResumen, deslizable: { close(): Promise<unknown> }): Promise<void> {
    await deslizable.close();
    await this.favoritosSrv.toggle(lugar._id);
  }
}

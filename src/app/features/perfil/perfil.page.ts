import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToggleCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { heartOutline, informationCircleOutline, logOutOutline, moonOutline, personCircleOutline } from 'ionicons/icons';
import { APP_NOMBRE, APP_VERSION } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmarService } from '../../core/services/confirmar.service';
import { FavoritosService } from '../../core/services/favoritos.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { iniciales } from '../../core/utils/fecha';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonIcon,
    IonToggle,
    IonButton,
    EmptyStateComponent,
  ],
  templateUrl: './perfil.page.html',
  styleUrl: './perfil.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PerfilPage {
  private readonly confirmarSrv = inject(ConfirmarService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly favoritos = inject(FavoritosService);

  readonly version = APP_VERSION;
  readonly nombreApp = APP_NOMBRE;
  readonly iniciales = iniciales;

  constructor() {
    addIcons({ heartOutline, informationCircleOutline, logOutOutline, moonOutline, personCircleOutline });
  }

  cambiarTema(evento: ToggleCustomEvent): void {
    this.theme.set(evento.detail.checked);
  }

  async cerrarSesion(): Promise<void> {
    const ok = await this.confirmarSrv.confirmar('Cerrar sesión', '¿Quieres cerrar tu sesión?', 'Cerrar sesión', true);
    if (ok) {
      this.auth.logout();
      void this.toast.info('Sesión cerrada');
    }
  }
}

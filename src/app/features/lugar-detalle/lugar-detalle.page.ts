import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  chatbubbleOutline,
  createOutline,
  heart,
  heartOutline,
  locationOutline,
  navigateOutline,
  shareSocialOutline,
  star,
  trashOutline,
} from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';
import { infoCategoria } from '../../core/models/categorias';
import { Comentario, ComentarioInput, Lugar } from '../../core/models/lugar';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmarService } from '../../core/services/confirmar.service';
import { FavoritosService } from '../../core/services/favoritos.service';
import { LoginPromptService } from '../../core/services/login-prompt.service';
import { LugaresService } from '../../core/services/lugares.service';
import { ToastService } from '../../core/services/toast.service';
import { fechaRelativa, iniciales } from '../../core/utils/fecha';
import { mensajeDeError } from '../../core/utils/http-error';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { MapaComponent, MarcadorMapa } from '../../shared/components/mapa/mapa.component';
import { RatingStarsComponent } from '../../shared/components/rating-stars/rating-stars.component';
import { ImgFallbackDirective } from '../../shared/directives/img-fallback.directive';
import { registrarIconosCategorias } from '../../shared/icons';
import { ResenaModalComponent } from './resena-modal.component';

type Estado = 'cargando' | 'ok' | 'error';

@Component({
  selector: 'app-lugar-detalle',
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonContent,
    IonIcon,
    IonSpinner,
    RatingStarsComponent,
    MapaComponent,
    EmptyStateComponent,
    ImgFallbackDirective,
  ],
  templateUrl: './lugar-detalle.page.html',
  styleUrl: './lugar-detalle.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LugarDetallePage implements OnInit {
  private readonly lugaresSrv = inject(LugaresService);
  private readonly favoritosSrv = inject(FavoritosService);
  private readonly loginPrompt = inject(LoginPromptService);
  private readonly confirmarSrv = inject(ConfirmarService);
  private readonly toast = inject(ToastService);
  private readonly modalCtrl = inject(ModalController);
  private readonly alertCtrl = inject(AlertController);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  /** Parámetro de ruta `:id` (withComponentInputBinding). */
  readonly id = input.required<string>();

  readonly lugar = signal<Lugar | null>(null);
  readonly estado = signal<Estado>('cargando');
  readonly error = signal('');
  readonly ocupado = signal(false);

  readonly categoria = computed(() => infoCategoria(this.lugar()?.categoria ?? ''));
  readonly esFavorito = computed(() => this.favoritosSrv.ids().has(this.id()));
  readonly miResena = computed<Comentario | null>(() => {
    const yo = this.auth.user()?._id;
    return yo ? (this.lugar()?.comentarios.find((c) => c.autor?._id === yo) ?? null) : null;
  });
  readonly marcador = computed<MarcadorMapa[]>(() => {
    const l = this.lugar();
    return l?.ubicacion ? [{ id: l._id, nombre: l.nombre, lat: l.ubicacion.lat, lng: l.ubicacion.lng }] : [];
  });
  readonly urlComoLlegar = computed(() => {
    const u = this.lugar()?.ubicacion;
    return u ? `https://www.google.com/maps/search/?api=1&query=${u.lat},${u.lng}` : '';
  });

  readonly iniciales = iniciales;
  readonly fechaRelativa = fechaRelativa;

  constructor() {
    addIcons({
      alertCircleOutline,
      chatbubbleOutline,
      createOutline,
      heart,
      heartOutline,
      locationOutline,
      navigateOutline,
      shareSocialOutline,
      star,
      trashOutline,
    });
    registrarIconosCategorias();
  }

  ngOnInit(): void {
    this.cargar();
  }

  /** Al volver (p. ej. desde la edición) se refrescan los datos sin mostrar el spinner. */
  ionViewWillEnter(): void {
    if (this.estado() === 'ok') {
      this.cargar(true);
    }
  }

  cargar(silencioso = false): void {
    if (!silencioso) {
      this.estado.set('cargando');
    }
    this.lugaresSrv.obtener(this.id()).subscribe({
      next: (lugar) => {
        this.lugar.set(lugar);
        this.estado.set('ok');
      },
      error: (err: unknown) => {
        if (!silencioso) {
          this.error.set(err instanceof HttpErrorResponse && err.status === 404 ? 'Este lugar ya no existe.' : mensajeDeError(err));
          this.estado.set('error');
        }
      },
    });
  }

  puedeGestionar(c: Comentario): boolean {
    const user = this.auth.user();
    return !!user && (user.role === 'admin' || c.autor?._id === user._id);
  }

  esMia(c: Comentario): boolean {
    return !!c.autor && c.autor._id === this.auth.user()?._id;
  }

  async alternarFavorito(): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      await this.loginPrompt.pedirLogin('Inicia sesión para guardar este lugar en tus favoritos.', `/lugar/${this.id()}`);
      return;
    }
    await this.favoritosSrv.toggle(this.id());
  }

  async compartir(): Promise<void> {
    const lugar = this.lugar();
    if (!lugar) {
      return;
    }
    const url = window.location.href;
    if ('share' in navigator) {
      try {
        await navigator.share({ title: lugar.nombre, text: `Mira ${lugar.nombre} (${lugar.ciudad}, ${lugar.pais})`, url });
      } catch (err) {
        if ((err as DOMException).name !== 'AbortError') {
          await this.copiarEnlace(url);
        }
      }
      return;
    }
    await this.copiarEnlace(url);
  }

  async escribirResena(): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      await this.loginPrompt.pedirLogin('Inicia sesión para escribir una reseña.', `/lugar/${this.id()}`);
      return;
    }
    const mia = this.miResena();
    if (mia) {
      void this.toast.info('Ya reseñaste este lugar. Puedes editar tu reseña.');
      await this.editarResena(mia);
      return;
    }
    const datos = await this.abrirModalResena();
    if (!datos) {
      return;
    }
    await this.guardarResena(() => this.lugaresSrv.crearComentario(this.id(), datos), '¡Gracias por tu reseña!', true);
  }

  async editarResena(comentario: Comentario): Promise<void> {
    const datos = await this.abrirModalResena(comentario);
    if (!datos) {
      return;
    }
    await this.guardarResena(
      () => this.lugaresSrv.actualizarComentario(this.id(), comentario._id, datos),
      'Reseña actualizada',
    );
  }

  async borrarResena(comentario: Comentario): Promise<void> {
    const ok = await this.confirmarSrv.confirmar(
      'Eliminar reseña',
      '¿Seguro que quieres eliminar esta reseña? No se puede deshacer.',
      'Eliminar',
      true,
    );
    if (!ok) {
      return;
    }
    await this.guardarResena(() => this.lugaresSrv.eliminarComentario(this.id(), comentario._id), 'Reseña eliminada');
  }

  irAExplorar(): void {
    void this.router.navigate(['/tabs/explorar'], { replaceUrl: true });
  }

  editarLugar(): void {
    void this.router.navigate(['/admin/lugares', this.id(), 'editar']);
  }

  async eliminarLugar(): Promise<void> {
    const lugar = this.lugar();
    if (!lugar) {
      return;
    }
    const ok = await this.confirmarSrv.confirmar(
      'Eliminar lugar',
      `Se eliminará "${lugar.nombre}" con todas sus reseñas. Esta acción no se puede deshacer.`,
      'Eliminar',
      true,
    );
    if (!ok) {
      return;
    }
    this.ocupado.set(true);
    try {
      await firstValueFrom(this.lugaresSrv.eliminar(lugar._id));
      void this.toast.exito('Lugar eliminado');
      void this.favoritosSrv.cargar();
      await this.router.navigate(['/tabs/explorar'], { replaceUrl: true });
    } catch (err) {
      void this.toast.error(mensajeDeError(err));
    } finally {
      this.ocupado.set(false);
    }
  }

  private async abrirModalResena(existente?: Comentario): Promise<ComentarioInput | null> {
    const modal = await this.modalCtrl.create({
      component: ResenaModalComponent,
      componentProps: {
        nombreLugar: this.lugar()?.nombre ?? '',
        texto: existente?.texto ?? '',
        puntuacion: existente?.puntuacion ?? 0,
        edicion: !!existente,
      },
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    await modal.present();
    const { data, role } = await modal.onWillDismiss<ComentarioInput>();
    return role === 'confirm' && data ? data : null;
  }

  private async guardarResena(peticion: () => ReturnType<LugaresService['obtener']>, exito: string, crear = false): Promise<void> {
    this.ocupado.set(true);
    try {
      this.lugar.set(await firstValueFrom(peticion()));
      void this.toast.exito(exito);
    } catch (err) {
      if (crear && err instanceof HttpErrorResponse && err.status === 409) {
        await this.ofrecerEditarMia(mensajeDeError(err));
      } else {
        void this.toast.error(mensajeDeError(err));
      }
    } finally {
      this.ocupado.set(false);
    }
  }

  private async ofrecerEditarMia(mensaje: string): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Ya reseñaste este lugar',
      message: mensaje,
      buttons: [
        { text: 'Cerrar', role: 'cancel' },
        {
          text: 'Editar mi reseña',
          role: 'confirm',
          handler: () => {
            const mia = this.miResena();
            if (mia) {
              void this.editarResena(mia);
            } else {
              this.cargar(true);
            }
          },
        },
      ],
    });
    await alert.present();
  }

  private async copiarEnlace(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      void this.toast.exito('Enlace copiado al portapapeles');
    } catch {
      void this.toast.error('No se pudo copiar el enlace');
    }
  }
}

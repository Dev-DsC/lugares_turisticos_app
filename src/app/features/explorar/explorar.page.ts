import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  InfiniteScrollCustomEvent,
  IonButton,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonLabel,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
  SearchbarCustomEvent,
  SelectCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, refreshOutline, searchOutline } from 'ionicons/icons';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { CATEGORIAS, Categoria } from '../../core/models/categorias';
import { LugarResumen, OrdenLugares } from '../../core/models/lugar';
import { AuthService } from '../../core/services/auth.service';
import { FavoritosService } from '../../core/services/favoritos.service';
import { LoginPromptService } from '../../core/services/login-prompt.service';
import { LugaresService } from '../../core/services/lugares.service';
import { mensajeDeError } from '../../core/utils/http-error';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LugarCardComponent } from '../../shared/components/lugar-card/lugar-card.component';
import { SkeletonCardComponent } from '../../shared/components/skeleton-card/skeleton-card.component';
import { registrarIconosCategorias } from '../../shared/icons';

const LIMITE = 10;
type Estado = 'cargando' | 'ok' | 'error';

@Component({
  selector: 'app-explorar',
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonChip,
    IonLabel,
    IonIcon,
    IonSelect,
    IonSelectOption,
    IonRefresher,
    IonRefresherContent,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonFab,
    IonFabButton,
    IonButton,
    LugarCardComponent,
    SkeletonCardComponent,
    EmptyStateComponent,
  ],
  templateUrl: './explorar.page.html',
  styleUrl: './explorar.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExplorarPage implements OnInit {
  private readonly lugaresSrv = inject(LugaresService);
  private readonly favoritosSrv = inject(FavoritosService);
  private readonly loginPrompt = inject(LoginPromptService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);

  readonly categorias = CATEGORIAS;
  readonly items = signal<LugarResumen[]>([]);
  readonly estado = signal<Estado>('cargando');
  readonly error = signal('');
  readonly total = signal(0);
  readonly pagina = signal(1);
  readonly totalPaginas = signal(1);
  readonly busqueda = signal('');
  readonly categoria = signal<Categoria | ''>('');
  readonly orden = signal<OrdenLugares>('nombre');

  readonly hayMas = computed(() => this.pagina() < this.totalPaginas());
  readonly hayFiltros = computed(() => !!this.busqueda() || !!this.categoria());
  readonly favoritos = this.favoritosSrv.ids;
  readonly esqueletos = [1, 2, 3];

  private readonly entrada$ = new Subject<string>();
  private peticion?: Subscription;

  constructor() {
    addIcons({ add, refreshOutline, searchOutline });
    registrarIconosCategorias();
    this.entrada$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => {
        this.busqueda.set(valor);
        this.recargar();
      });
  }

  ngOnInit(): void {
    this.recargar();
  }

  onBuscar(evento: SearchbarCustomEvent): void {
    this.entrada$.next((evento.detail.value ?? '').trim());
  }

  elegirCategoria(slug: Categoria | ''): void {
    if (this.categoria() === slug) {
      return;
    }
    this.categoria.set(slug);
    this.recargar();
  }

  cambiarOrden(evento: SelectCustomEvent): void {
    this.orden.set(evento.detail.value as OrdenLugares);
    this.recargar();
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.categoria.set('');
    this.recargar();
  }

  recargar(): void {
    this.estado.set('cargando');
    this.items.set([]);
    this.pagina.set(1);
    this.cargarPagina(1, false);
  }

  reintentar(): void {
    this.recargar();
  }

  refrescar(evento: RefresherCustomEvent): void {
    this.cargarPagina(1, false, () => void evento.target.complete());
  }

  cargarMas(evento: InfiniteScrollCustomEvent): void {
    if (!this.hayMas()) {
      void evento.target.complete();
      return;
    }
    this.cargarPagina(this.pagina() + 1, true, () => void evento.target.complete());
  }

  async alternarFavorito(lugar: LugarResumen): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      await this.loginPrompt.pedirLogin('Inicia sesión para guardar tus lugares favoritos.', '/tabs/explorar');
      return;
    }
    await this.favoritosSrv.toggle(lugar._id);
  }

  irANuevo(): void {
    void this.router.navigate(['/admin/lugares/nuevo']);
  }

  private cargarPagina(pagina: number, acumular: boolean, alTerminar?: () => void): void {
    this.peticion?.unsubscribe();
    this.peticion = this.lugaresSrv
      .listar({
        q: this.busqueda(),
        categoria: this.categoria(),
        orden: this.orden(),
        page: pagina,
        limit: LIMITE,
      })
      .subscribe({
        next: ({ data, meta }) => {
          this.items.update((previos) => (acumular ? [...previos, ...data] : data));
          this.pagina.set(meta.page);
          this.totalPaginas.set(meta.totalPages);
          this.total.set(meta.total);
          this.estado.set('ok');
          alTerminar?.();
        },
        error: (err: unknown) => {
          this.error.set(mensajeDeError(err));
          if (!acumular) {
            this.estado.set('error');
          }
          alTerminar?.();
        },
      });
  }
}

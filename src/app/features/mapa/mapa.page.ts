import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, mapOutline, refreshOutline } from 'ionicons/icons';
import { LugarResumen } from '../../core/models/lugar';
import { LugaresService } from '../../core/services/lugares.service';
import { mensajeDeError } from '../../core/utils/http-error';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { MapaComponent, MarcadorMapa } from '../../shared/components/mapa/mapa.component';

@Component({
  selector: 'app-mapa-page',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon, MapaComponent, EmptyStateComponent],
  templateUrl: './mapa.page.html',
  styleUrl: './mapa.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapaPage implements OnInit {
  private readonly lugaresSrv = inject(LugaresService);
  private readonly router = inject(Router);
  private readonly mapa = viewChild(MapaComponent);

  readonly lugares = signal<LugarResumen[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');

  readonly marcadores = computed<MarcadorMapa[]>(() =>
    this.lugares().flatMap((l) =>
      l.ubicacion
        ? [
            {
              id: l._id,
              nombre: l.nombre,
              lat: l.ubicacion.lat,
              lng: l.ubicacion.lng,
              valoracion: l.valoracionPromedio,
              totalValoraciones: l.totalValoraciones,
            },
          ]
        : [],
    ),
  );

  constructor() {
    addIcons({ alertCircleOutline, mapOutline, refreshOutline });
  }

  ngOnInit(): void {
    this.cargar();
  }

  /** Leaflet necesita recalcular el tamaño cuando la pestaña pasa a ser visible. */
  ionViewDidEnter(): void {
    this.mapa()?.invalidarTamano();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.lugaresSrv.mapa().subscribe({
      next: (lugares) => {
        this.lugares.set(lugares);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  verDetalle(id: string): void {
    void this.router.navigate(['/lugar', id]);
  }
}

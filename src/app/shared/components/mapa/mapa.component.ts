import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  AfterViewInit,
  ViewEncapsulation,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type * as Leaflet from 'leaflet';

export interface MarcadorMapa {
  id: string;
  nombre: string;
  lat: number;
  lng: number;
  valoracion?: number;
  totalValoraciones?: number;
}

const TESELAS = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUCION = '&copy; OpenStreetMap contributors';
const ZOOM_MINIMO = 2;

/** Mapa Leaflet reutilizable (Leaflet se carga con import dinámico). */
@Component({
  selector: 'app-mapa',
  standalone: true,
  templateUrl: './mapa.component.html',
  styleUrl: './mapa.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapaComponent implements AfterViewInit, OnDestroy {
  readonly marcadores = input<MarcadorMapa[]>([]);
  readonly interactivo = input(true);
  readonly popups = input(true);
  readonly zoom = input(13);
  readonly verDetalle = output<string>();

  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
  private readonly listo = signal(false);
  private L?: typeof Leaflet;
  private mapa?: Leaflet.Map;
  private capa?: Leaflet.LayerGroup;
  private destruido = false;

  constructor() {
    effect(() => {
      const marcadores = this.marcadores();
      if (this.listo()) {
        this.pintar(marcadores);
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    const modulo = await import('leaflet');
    if (this.destruido) {
      return;
    }
    const L = ((modulo as unknown as { default?: typeof Leaflet }).default ?? modulo) as typeof Leaflet;
    this.L = L;
    const interactivo = this.interactivo();
    this.mapa = L.map(this.contenedor().nativeElement, {
      zoomControl: interactivo,
      dragging: interactivo,
      touchZoom: interactivo,
      scrollWheelZoom: interactivo,
      doubleClickZoom: interactivo,
      boxZoom: interactivo,
      keyboard: interactivo,
      attributionControl: true,
      // Con zoom < 2 el mundo no llena una pantalla vertical de móvil y aparecen franjas grises
      minZoom: ZOOM_MINIMO,
      worldCopyJump: true,
    }).setView([20, 0], ZOOM_MINIMO);
    L.tileLayer(TESELAS, { attribution: ATRIBUCION, maxZoom: 19 }).addTo(this.mapa);
    this.capa = L.layerGroup().addTo(this.mapa);
    this.listo.set(true);
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.mapa?.remove();
  }

  /** Recalcula el tamaño (llamar al entrar en una pestaña o abrir un modal). */
  invalidarTamano(): void {
    this.mapa?.invalidateSize();
  }

  private pintar(marcadores: MarcadorMapa[]): void {
    const L = this.L;
    const mapa = this.mapa;
    const capa = this.capa;
    if (!L || !mapa || !capa) {
      return;
    }
    capa.clearLayers();
    const puntos: Leaflet.LatLngTuple[] = [];
    for (const m of marcadores) {
      const marker = L.marker([m.lat, m.lng], {
        icon: this.crearIcono(L),
        title: m.nombre,
        keyboard: this.popups(),
        interactive: this.popups(),
      });
      if (this.popups()) {
        marker.bindPopup(this.crearPopup(m), { closeButton: true, minWidth: 160 });
      }
      marker.addTo(capa);
      puntos.push([m.lat, m.lng]);
    }
    if (puntos.length === 1) {
      mapa.setView(puntos[0], this.zoom());
    } else if (puntos.length > 1) {
      const limites = L.latLngBounds(puntos);
      // getBoundsZoom ya viene limitado por minZoom: se comprueba en píxeles si caben al zoom mínimo
      const noroeste = mapa.project(limites.getNorthWest(), ZOOM_MINIMO);
      const sureste = mapa.project(limites.getSouthEast(), ZOOM_MINIMO);
      const tamano = mapa.getSize();
      const caben = sureste.x - noroeste.x <= tamano.x - 80 && sureste.y - noroeste.y <= tamano.y - 80;
      if (caben) {
        mapa.fitBounds(limites, { padding: [40, 40], maxZoom: 14 });
      } else {
        // Los lugares están repartidos por el mundo: centrar en su centroide (donde hay más densidad)
        const lat = puntos.reduce((suma, p) => suma + p[0], 0) / puntos.length;
        const lng = puntos.reduce((suma, p) => suma + p[1], 0) / puntos.length;
        mapa.setView([lat, lng], ZOOM_MINIMO);
      }
    }
    this.invalidarTamano();
  }

  private crearIcono(L: typeof Leaflet): Leaflet.DivIcon {
    return L.divIcon({
      className: 'lt-marcador',
      html: '<span class="lt-marcador-pin"><span class="lt-marcador-punto"></span></span>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -32],
    });
  }

  private crearPopup(m: MarcadorMapa): HTMLElement {
    const raiz = document.createElement('div');
    raiz.className = 'lt-popup';

    const titulo = document.createElement('strong');
    titulo.textContent = m.nombre;
    raiz.appendChild(titulo);

    const valoracion = document.createElement('span');
    valoracion.className = 'lt-popup-valoracion';
    valoracion.textContent =
      m.totalValoraciones && m.valoracion !== undefined
        ? `★ ${m.valoracion.toFixed(1)} (${m.totalValoraciones})`
        : 'Sin valoraciones';
    raiz.appendChild(valoracion);

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'lt-popup-boton';
    boton.textContent = 'Ver detalle';
    boton.addEventListener('click', () => this.verDetalle.emit(m.id));
    raiz.appendChild(boton);
    return raiz;
  }
}

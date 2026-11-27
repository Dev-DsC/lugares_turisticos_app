import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, locateOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';
import { CATEGORIAS, Categoria } from '../../core/models/categorias';
import { Lugar, LugarInput } from '../../core/models/lugar';
import { LugaresService } from '../../core/services/lugares.service';
import { ToastService } from '../../core/services/toast.service';
import { mensajeDeError } from '../../core/utils/http-error';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ImgFallbackDirective } from '../../shared/directives/img-fallback.directive';

const URL_HTTPS = /^https:\/\/\S+$/i;

function aNumero(valor: string): number {
  return Number(valor.trim().replace(',', '.'));
}

/** Coordenada opcional: vacía o número dentro de [min, max]. */
export function coordenada(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = String(control.value ?? '').trim();
    if (!valor) {
      return null;
    }
    const n = aNumero(valor);
    return Number.isFinite(n) && n >= min && n <= max ? null : { rango: true };
  };
}

/** lat y lng deben informarse juntas o ninguna. */
export function ambasOninguna(grupo: AbstractControl): ValidationErrors | null {
  const lat = String(grupo.get('lat')?.value ?? '').trim();
  const lng = String(grupo.get('lng')?.value ?? '').trim();
  return !!lat === !!lng ? null : { ubicacionIncompleta: true };
}

@Component({
  selector: 'app-lugar-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonInput,
    IonTextarea,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonIcon,
    IonSpinner,
    EmptyStateComponent,
    ImgFallbackDirective,
  ],
  templateUrl: './lugar-form.page.html',
  styleUrl: './lugar-form.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LugarFormPage implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly lugaresSrv = inject(LugaresService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** `:id` solo existe en la ruta de edición. */
  readonly id = input<string>();

  readonly categorias = CATEGORIAS;
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly localizando = signal(false);
  readonly errorCarga = signal('');
  readonly errorEnvio = signal('');

  readonly form = this.fb.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
      descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
      ciudad: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
      pais: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
      categoria: ['' as Categoria | '', [Validators.required]],
      imagen: ['', [Validators.required, Validators.maxLength(500), Validators.pattern(URL_HTTPS)]],
      lat: ['', [coordenada(-90, 90)]],
      lng: ['', [coordenada(-180, 180)]],
    },
    { validators: ambasOninguna },
  );

  readonly esEdicion = computed(() => !!this.id());
  readonly titulo = computed(() => (this.esEdicion() ? 'Editar lugar' : 'Nuevo lugar'));

  private readonly imagenValor = toSignal(this.form.controls.imagen.valueChanges, { initialValue: '' });
  readonly imagenPrevia = computed(() => {
    const url = this.imagenValor().trim();
    return URL_HTTPS.test(url) ? url : '';
  });

  constructor() {
    addIcons({ alertCircleOutline, locateOutline });
  }

  ngOnInit(): void {
    this.cargarLugar();
  }

  get ubicacionIncompleta(): boolean {
    const { lat, lng } = this.form.controls;
    return this.form.hasError('ubicacionIncompleta') && (lat.touched || lng.touched);
  }

  cargarLugar(): void {
    const id = this.id();
    if (!id) {
      return;
    }
    this.cargando.set(true);
    this.errorCarga.set('');
    this.lugaresSrv.obtener(id).subscribe({
      next: (lugar) => {
        this.rellenar(lugar);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.errorCarga.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  usarMiUbicacion(): void {
    if (!('geolocation' in navigator)) {
      void this.toast.error('Tu dispositivo no permite obtener la ubicación');
      return;
    }
    this.localizando.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.form.patchValue({ lat: coords.latitude.toFixed(6), lng: coords.longitude.toFixed(6) });
        this.form.markAsDirty();
        this.localizando.set(false);
      },
      () => {
        this.localizando.set(false);
        void this.toast.error('No se pudo obtener tu ubicación. Revisa los permisos.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async guardar(): Promise<void> {
    if (this.form.invalid || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.errorEnvio.set('');
    const datos = this.construirInput();
    const id = this.id();
    try {
      const lugar = await firstValueFrom(id ? this.lugaresSrv.actualizar(id, datos) : this.lugaresSrv.crear(datos));
      void this.toast.exito(id ? 'Lugar actualizado' : 'Lugar creado');
      await this.router.navigate(['/lugar', lugar._id], { replaceUrl: true });
    } catch (err) {
      const mensaje = mensajeDeError(err);
      this.errorEnvio.set(mensaje);
      void this.toast.error(mensaje);
    } finally {
      this.guardando.set(false);
    }
  }

  private rellenar(lugar: Lugar): void {
    this.form.patchValue({
      nombre: lugar.nombre,
      descripcion: lugar.descripcion,
      ciudad: lugar.ciudad,
      pais: lugar.pais,
      categoria: lugar.categoria,
      imagen: lugar.imagen,
      lat: lugar.ubicacion ? String(lugar.ubicacion.lat) : '',
      lng: lugar.ubicacion ? String(lugar.ubicacion.lng) : '',
    });
  }

  private construirInput(): LugarInput {
    const v = this.form.getRawValue();
    const datos: LugarInput = {
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim(),
      ciudad: v.ciudad.trim(),
      pais: v.pais.trim(),
      categoria: v.categoria as Categoria,
      imagen: v.imagen.trim(),
    };
    if (v.lat.trim() && v.lng.trim()) {
      datos.ubicacion = { lat: aNumero(v.lat), lng: aNumero(v.lng) };
    }
    return datos;
  }
}

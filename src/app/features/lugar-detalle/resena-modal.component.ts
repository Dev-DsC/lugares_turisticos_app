import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';
import { ComentarioInput } from '../../core/models/lugar';
import { RatingStarsComponent } from '../../shared/components/rating-stars/rating-stars.component';

export const MAX_TEXTO_RESENA = 500;

/** Modal para escribir o editar una reseña. Se cierra con `{ texto, puntuacion }` al confirmar. */
@Component({
  selector: 'app-resena-modal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonTextarea,
    RatingStarsComponent,
  ],
  templateUrl: './resena-modal.component.html',
  styleUrl: './resena-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResenaModalComponent implements OnInit {
  private readonly modalCtrl = inject(ModalController);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly nombreLugar = input('');
  readonly texto = input('');
  readonly puntuacion = input(0);
  readonly edicion = input(false);

  readonly max = MAX_TEXTO_RESENA;
  readonly form = this.fb.group({
    puntuacion: [0, [Validators.min(1), Validators.max(5)]],
    texto: ['', [Validators.required, Validators.maxLength(MAX_TEXTO_RESENA)]],
  });

  ngOnInit(): void {
    this.form.setValue({ puntuacion: this.puntuacion(), texto: this.texto() });
  }

  cambiarPuntuacion(valor: number): void {
    this.form.controls.puntuacion.setValue(valor);
    this.form.controls.puntuacion.markAsTouched();
  }

  cancelar(): void {
    void this.modalCtrl.dismiss(null, 'cancel');
  }

  enviar(): void {
    const { puntuacion, texto } = this.form.getRawValue();
    if (this.form.invalid || !texto.trim()) {
      this.form.markAllAsTouched();
      return;
    }
    const datos: ComentarioInput = { puntuacion, texto: texto.trim() };
    void this.modalCtrl.dismiss(datos, 'confirm');
  }
}

import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, mailOutline, lockClosedOutline, personOutline } from 'ionicons/icons';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { returnUrlSegura } from '../../../core/utils/return-url';

/** Valida que `password` y `confirmar` coincidan. */
export function coincidenContrasenas(grupo: AbstractControl): ValidationErrors | null {
  const password = grupo.get('password')?.value as string | undefined;
  const confirmar = grupo.get('confirmar')?.value as string | undefined;
  return password === confirmar ? null : { noCoinciden: true };
}

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonSpinner, IonIcon],
  templateUrl: './registro.page.html',
  styleUrl: './registro.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly returnUrl = input<string>();

  readonly enviando = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmar: ['', [Validators.required]],
    },
    { validators: coincidenContrasenas },
  );

  constructor() {
    addIcons({ alertCircleOutline, mailOutline, lockClosedOutline, personOutline });
  }

  get noCoinciden(): boolean {
    const confirmar = this.form.controls.confirmar;
    return this.form.hasError('noCoinciden') && confirmar.touched && confirmar.dirty;
  }

  enviar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    const { nombre, email, password } = this.form.getRawValue();
    this.auth.registro({ nombre: nombre.trim(), email: email.trim(), password }).subscribe({
      next: ({ usuario }) => {
        this.enviando.set(false);
        void this.toast.exito(`¡Cuenta creada! Bienvenido, ${usuario.nombre}`);
        void this.router.navigateByUrl(returnUrlSegura(this.returnUrl()) ?? '/tabs/explorar');
      },
      error: (err: unknown) => {
        this.enviando.set(false);
        this.error.set(mensajeDeError(err));
      },
    });
  }
}

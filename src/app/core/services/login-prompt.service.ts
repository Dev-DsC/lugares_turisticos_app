import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular/standalone';

/** Invita al invitado a iniciar sesión para una acción que lo requiere. */
@Injectable({ providedIn: 'root' })
export class LoginPromptService {
  private readonly alertCtrl = inject(AlertController);
  private readonly router = inject(Router);

  async pedirLogin(mensaje: string, returnUrl: string = this.router.url): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Inicia sesión',
      message: mensaje,
      buttons: [
        { text: 'Ahora no', role: 'cancel' },
        {
          text: 'Iniciar sesión',
          role: 'confirm',
          handler: () => {
            void this.router.navigate(['/login'], { queryParams: { returnUrl } });
          },
        },
      ],
    });
    await alert.present();
  }
}

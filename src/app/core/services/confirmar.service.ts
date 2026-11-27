import { Injectable, inject } from '@angular/core';
import { AlertController } from '@ionic/angular/standalone';

@Injectable({ providedIn: 'root' })
export class ConfirmarService {
  private readonly alertCtrl = inject(AlertController);

  /** Muestra un diálogo de confirmación. Resuelve true si el usuario acepta. */
  async confirmar(header: string, message: string, textoOk = 'Aceptar', destructivo = false): Promise<boolean> {
    const alert = await this.alertCtrl.create({
      header,
      message,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: textoOk, role: 'confirm', cssClass: destructivo ? 'alert-destructivo' : '' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }
}

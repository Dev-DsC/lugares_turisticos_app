import { Injectable, inject } from '@angular/core';
import { ToastController } from '@ionic/angular/standalone';

type TipoToast = 'success' | 'danger' | 'medium' | 'warning';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly toastCtrl = inject(ToastController);

  async mostrar(mensaje: string, tipo: TipoToast = 'medium', duracion = 2500): Promise<void> {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: duracion,
      color: tipo,
      position: 'bottom',
      buttons: [{ text: 'OK', role: 'cancel' }],
    });
    await toast.present();
  }

  exito(mensaje: string): Promise<void> {
    return this.mostrar(mensaje, 'success');
  }

  error(mensaje: string): Promise<void> {
    return this.mostrar(mensaje, 'danger', 3500);
  }

  info(mensaje: string): Promise<void> {
    return this.mostrar(mensaje, 'medium');
  }
}

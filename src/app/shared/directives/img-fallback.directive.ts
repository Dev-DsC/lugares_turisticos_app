import { Directive, HostListener, input } from '@angular/core';

export const IMAGEN_PLACEHOLDER = 'assets/img/placeholder.svg';

/** Sustituye la imagen por un placeholder si la URL original falla al cargar. */
@Directive({
  selector: 'img[appImgFallback]',
  standalone: true,
})
export class ImgFallbackDirective {
  readonly appImgFallback = input<string>(IMAGEN_PLACEHOLDER);

  @HostListener('error', ['$event'])
  alFallar(evento: Event): void {
    const img = evento.target as HTMLImageElement;
    const alternativa = this.appImgFallback() || IMAGEN_PLACEHOLDER;
    if (!img.src.endsWith(alternativa)) {
      img.src = alternativa;
    }
  }
}

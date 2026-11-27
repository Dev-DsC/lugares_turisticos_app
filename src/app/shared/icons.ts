import { addIcons } from 'ionicons';
import {
  businessOutline,
  colorPaletteOutline,
  leafOutline,
  libraryOutline,
  locationOutline,
  sunnyOutline,
  trailSignOutline,
} from 'ionicons/icons';

/** Registra los iconos usados por las categorías (nombres dinámicos en las plantillas). */
export function registrarIconosCategorias(): void {
  addIcons({
    businessOutline,
    colorPaletteOutline,
    leafOutline,
    libraryOutline,
    locationOutline,
    sunnyOutline,
    trailSignOutline,
  });
}

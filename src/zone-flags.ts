/**
 * Evita que la detección de cambios de Angular se dispare con ciertos
 * callbacks de Web Components (Ionic usa custom elements).
 */
(window as unknown as Record<string, unknown>)['__Zone_disable_customElements'] = true;

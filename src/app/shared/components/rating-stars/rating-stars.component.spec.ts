import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RatingStarsComponent } from './rating-stars.component';

describe('RatingStarsComponent', () => {
  let fixture: ComponentFixture<RatingStarsComponent>;
  let component: RatingStarsComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [RatingStarsComponent] }).compileComponents();
    fixture = TestBed.createComponent(RatingStarsComponent);
    component = fixture.componentInstance;
  });

  function establecer(entradas: Record<string, unknown>): void {
    for (const [clave, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(clave, valor);
    }
    fixture.detectChanges();
  }

  describe('modo lectura', () => {
    it('muestra estrellas llenas, medias y vacías', () => {
      establecer({ valor: 3.5 });
      expect(component.tipos()).toEqual(['llena', 'llena', 'llena', 'media', 'vacia']);
      expect(fixture.nativeElement.querySelectorAll('ion-icon').length).toBe(5);
    });

    it('redondea al cuarto más cercano', () => {
      establecer({ valor: 4.8 });
      expect(component.tipos()).toEqual(['llena', 'llena', 'llena', 'llena', 'llena']);
      establecer({ valor: 0 });
      expect(component.tipos()).toEqual(['vacia', 'vacia', 'vacia', 'vacia', 'vacia']);
    });

    it('expone la valoración con role="img" y aria-label', () => {
      establecer({ valor: 4 });
      const raiz = fixture.nativeElement.querySelector('[role="img"]') as HTMLElement;
      expect(raiz.getAttribute('aria-label')).toBe('Valoración: 4 de 5');
    });

    it('no es interactivo', () => {
      establecer({ valor: 2 });
      expect(fixture.nativeElement.querySelector('button')).toBeNull();
    });
  });

  describe('modo input', () => {
    const botones = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button'));

    it('renderiza un radiogroup con 5 radios accesibles', () => {
      establecer({ editable: true, valor: 0 });
      expect(fixture.nativeElement.querySelector('[role="radiogroup"]')).not.toBeNull();
      expect(botones().length).toBe(5);
      expect(botones()[0].getAttribute('aria-label')).toBe('1 estrella');
      expect(botones()[2].getAttribute('aria-label')).toBe('3 estrellas');
    });

    it('selecciona la puntuación al hacer clic', () => {
      establecer({ editable: true, valor: 0 });
      botones()[2].click();
      fixture.detectChanges();
      expect(component.valor()).toBe(3);
      expect(botones()[2].getAttribute('aria-checked')).toBe('true');
      expect(botones()[1].getAttribute('aria-checked')).toBe('false');
    });

    it('se puede manejar con el teclado', () => {
      establecer({ editable: true, valor: 2 });
      const grupo = fixture.nativeElement.querySelector('[role="radiogroup"]') as HTMLElement;
      const pulsar = (key: string): void => {
        grupo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      };
      pulsar('ArrowRight');
      expect(component.valor()).toBe(3);
      pulsar('ArrowLeft');
      pulsar('ArrowLeft');
      expect(component.valor()).toBe(1);
      pulsar('ArrowLeft');
      expect(component.valor()).toBe(1); // mínimo 1
      pulsar('End');
      expect(component.valor()).toBe(5);
    });

    it('solo una estrella entra en el orden de tabulación', () => {
      establecer({ editable: true, valor: 4 });
      const tabindexes = botones().map((b) => b.getAttribute('tabindex'));
      expect(tabindexes).toEqual(['-1', '-1', '-1', '0', '-1']);
    });
  });
});

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, bookmarkOutline, compassOutline, heartOutline, lockClosedOutline, mapOutline, searchOutline } from 'ionicons/icons';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IonIcon],
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly icono = input('compass-outline');
  readonly titulo = input.required<string>();
  readonly mensaje = input('');
  readonly tono = input<'normal' | 'error'>('normal');

  constructor() {
    addIcons({ alertCircleOutline, bookmarkOutline, compassOutline, heartOutline, lockClosedOutline, mapOutline, searchOutline });
  }
}

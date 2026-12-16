import { Component, inject, OnInit, signal} from '@angular/core';
import { Api } from '../../../../core/services/api';

@Component({
  imports: [],
  selector: 'app-home-page',
  styleUrl: './home-page.scss',
  templateUrl: './home-page.html',
})
// export class HomePage {}

export class HomePage implements OnInit {
  private readonly api: Api = inject(Api);

  protected readonly backendStatus = signal(
    'Comprobando conexión con el backend...'
  );

  ngOnInit(): void {
    this.api.getHealth().subscribe({
      next: (response) => {
        this.backendStatus.set(response.message);
      },
      error: () => {
        this.backendStatus.set('Error de conexión con el backend');
      },
    });
  }
}

import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../../../../app.routes';

describe('NotFoundPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    });
  });

  it.each(['/pagina-inexistente', '/tasks/inexistente'])(
    'should display the 404 page for an unknown route: %s',
    async (url) => {
      const harness = await RouterTestingHarness.create(url);

      expect(harness.routeNativeElement?.textContent).toContain('Página no encontrada');

      expect(TestBed.inject(Router).url).toBe(url);
    },
  );

  it('should provide a link to return to the application entry point', async () => {
    const harness = await RouterTestingHarness.create('/unknown');

    const link = harness.routeNativeElement?.querySelector('a');

    expect(link?.textContent).toContain('Volver al inicio');
    expect(link?.getAttribute('href')).toBe('/');
  });
});

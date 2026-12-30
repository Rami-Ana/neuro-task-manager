import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCalendar, MatCalendarHeader } from '@angular/material/datepicker';

@Component({
  selector: 'app-calendar-header',
  imports: [],
  templateUrl: './calendar-header.html',
  styleUrl: './calendar-header.scss',
})
export class CalendarHeader extends MatCalendarHeader<Date> {
  private readonly matCalendar = inject<MatCalendar<Date>>(MatCalendar);

  private readonly calendarChanges = toSignal(this.matCalendar.stateChanges, {
    equal: () => false,
  });

  readonly monthLabel = computed(() => {
    this.calendarChanges();

    const active = this.matCalendar.activeDate;

    if (this.matCalendar.currentView === 'multi-year') {
      return this.periodButtonText;
    }

    if (this.matCalendar.currentView === 'year') {
      return String(active.getFullYear());
    }

    const label = new Intl.DateTimeFormat('es-ES', {
      month: 'long',
      year: 'numeric',
    }).format(active);

    const formatted = label.replace(' de ', ' ');

    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  });
}

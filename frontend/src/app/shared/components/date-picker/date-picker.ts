import { Component, computed, forwardRef, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatCalendar, MatDatepickerModule } from '@angular/material/datepicker';
import { getTodayDate, parseDate, formatDate } from '../../utils/date-utils';
import { CalendarHeader } from '../calendar-header/calendar-header';

@Component({
  selector: 'app-date-picker',
  imports: [MatDatepickerModule],
  templateUrl: './date-picker.html',
  styleUrl: './date-picker.scss',
  providers: [
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'es-ES' },
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePicker),
      multi: true,
    },
  ],
})
export class DatePicker implements ControlValueAccessor {
  private readonly calendar = viewChild<MatCalendar<Date>>(MatCalendar);
  readonly minDate = input<string | null>(null);
  readonly calendarHeader = CalendarHeader;

  readonly calendarMinDate = computed(() => {
    const min = this.minDate();

    return min ? parseDate(min) : null;
  });

  readonly selectedDate = signal<Date | null>(null);
  readonly disabled = signal(false);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.selectedDate.set(value ? parseDate(value) : null);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  selectDate(date: Date | null): void {
    if (this.disabled() || !date) return;

    const min = this.minDate();

    if (min && formatDate(date) < min) {
      return;
    }

    this.selectedDate.set(date);

    const calendar = this.calendar();

    if (calendar) {
      calendar.activeDate = date;
      calendar.currentView = 'month';
    }

    this.onChange(formatDate(date));
    this.onTouched();
  }

  selectToday(): void {
    this.selectDate(parseDate(getTodayDate()));
  }

  selectTomorrow(): void {
    const tomorrow = parseDate(getTodayDate());
    tomorrow.setDate(tomorrow.getDate() + 1);

    this.selectDate(tomorrow);
  }
}

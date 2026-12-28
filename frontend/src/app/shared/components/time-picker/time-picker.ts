import { Component, computed, ElementRef, forwardRef, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-time-picker',
  imports: [],
  templateUrl: './time-picker.html',
  styleUrl: './time-picker.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimePicker),
      multi: true,
    },
  ],
})
export class TimePicker implements ControlValueAccessor {
  readonly hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'));

  readonly minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));

  private readonly hoursWheel = viewChild<ElementRef<HTMLDivElement>>('hoursWheel');

  private readonly minutesWheel = viewChild<ElementRef<HTMLDivElement>>('minutesWheel');

  readonly timePresets = ['09:00', '12:00', '17:00', '18:00', '20:00'];

  readonly selectedHour = signal('00');
  readonly selectedMinute = signal('00');
  readonly disabled = signal(false);
  readonly hasTime = signal(false);

  readonly selectedTime = computed(() =>
    this.hasTime() ? `${this.selectedHour()}:${this.selectedMinute()}` : '',
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  private scrollToOption(wheel: HTMLDivElement | undefined, index: number): void {
    if (!wheel) return;

    const option = wheel.children.item(index) as HTMLElement | null;

    if (!option) return;

    const wheelRect = wheel.getBoundingClientRect();
    const optionRect = option.getBoundingClientRect();

    wheel.scrollTo({
      top:
        wheel.scrollTop +
        optionRect.top -
        wheelRect.top -
        (wheel.clientHeight - option.offsetHeight) / 2,
      behavior: 'instant',
    });
  }

  writeValue(value: string | null): void {
    if (!value) {
      this.selectedHour.set('00');
      this.selectedMinute.set('00');
      this.hasTime.set(false);
      return;
    }

    const [hour, minute] = value.split(':');

    this.selectedHour.set(hour);
    this.selectedMinute.set(minute);
    this.hasTime.set(true);
  }

  selectPreset(time: string): void {
    if (this.disabled()) return;

    this.writeValue(time);
    this.updateTime();
    this.scrollToSelectedTime();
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

  selectHour(hour: string): void {
    if (this.disabled() || !this.hours.includes(hour)) return;

    this.selectedHour.set(hour);
    this.updateTime();
  }

  selectMinute(minute: string): void {
    if (this.disabled() || !this.minutes.includes(minute)) return;

    this.selectedMinute.set(minute);
    this.updateTime();
  }

  clearTime(): void {
    if (this.disabled()) return;

    this.writeValue('');
    this.onChange('');
    this.onTouched();
    this.scrollToSelectedTime();
  }

  private updateTime(): void {
    this.hasTime.set(true);
    this.onChange(this.selectedTime());
    this.onTouched();
  }

  private scrollToSelectedTime(): void {
    this.scrollToOption(this.hoursWheel()?.nativeElement, Number(this.selectedHour()));

    this.scrollToOption(this.minutesWheel()?.nativeElement, Number(this.selectedMinute()));
  }
}

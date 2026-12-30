import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { TimePicker } from './time-picker';

describe('TimePicker', () => {
  let fixture: ComponentFixture<TimePicker>;
  let component: TimePicker;

  const onChange = vi.fn();
  const onTouched = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    await TestBed.configureTestingModule({
      imports: [TimePicker],
    }).compileComponents();

    fixture = TestBed.createComponent(TimePicker);
    component = fixture.componentInstance;

    component.registerOnChange(onChange);
    component.registerOnTouched(onTouched);

    await fixture.whenStable();

    const wheels: NodeListOf<HTMLDivElement> =
      fixture.nativeElement.querySelectorAll('.time-wheel');

    wheels.forEach((wheel) => {
      wheel.scrollTo = vi.fn();
    });
  });

  it('should initially have no selected time', () => {
    expect(component.hasTime()).toBe(false);
    expect(component.selectedTime()).toBe('');
  });

  it('should provide all valid hours and minutes', () => {
    expect(component.hours).toHaveLength(24);
    expect(component.hours[0]).toBe('00');
    expect(component.hours[23]).toBe('23');

    expect(component.minutes).toHaveLength(60);
    expect(component.minutes[0]).toBe('00');
    expect(component.minutes[59]).toBe('59');
  });

  it('should accept a form value without emitting changes', () => {
    component.writeValue('17:35');

    expect(component.selectedHour()).toBe('17');
    expect(component.selectedMinute()).toBe('35');
    expect(component.selectedTime()).toBe('17:35');

    expect(onChange).not.toHaveBeenCalled();
    expect(onTouched).not.toHaveBeenCalled();
  });

  it('should reset when the form value is cleared', () => {
    component.writeValue('17:35');
    component.writeValue(null);

    expect(component.hasTime()).toBe(false);
    expect(component.selectedTime()).toBe('');
    expect(component.selectedHour()).toBe('00');
    expect(component.selectedMinute()).toBe('00');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should propagate manually selected hours and minutes', () => {
    component.selectHour('17');
    component.selectMinute('35');

    expect(component.selectedTime()).toBe('17:35');
    expect(onChange).toHaveBeenNthCalledWith(1, '17:00');
    expect(onChange).toHaveBeenNthCalledWith(2, '17:35');
    expect(onTouched).toHaveBeenCalledTimes(2);
  });

  it('should ignore invalid hours and minutes', () => {
    component.selectHour('24');
    component.selectMinute('60');

    expect(component.hasTime()).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should update both hour and minute when selecting a preset', () => {
    component.writeValue('17:35');
    component.selectPreset('09:00');

    expect(component.selectedHour()).toBe('09');
    expect(component.selectedMinute()).toBe('00');
    expect(component.selectedTime()).toBe('09:00');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('09:00');
    expect(onTouched).toHaveBeenCalledOnce();
  });

  it('should clear the selected time and notify the form', () => {
    component.writeValue('17:35');
    component.clearTime();

    expect(component.hasTime()).toBe(false);
    expect(component.selectedTime()).toBe('');
    expect(component.selectedHour()).toBe('00');
    expect(component.selectedMinute()).toBe('00');

    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    expect(onTouched).toHaveBeenCalledOnce();
  });

  it('should prevent changes when disabled', () => {
    component.writeValue('17:35');
    component.setDisabledState(true);

    component.selectHour('09');
    component.selectMinute('15');
    component.selectPreset('12:00');
    component.clearTime();

    expect(component.selectedTime()).toBe('17:35');
    expect(onChange).not.toHaveBeenCalled();
    expect(onTouched).not.toHaveBeenCalled();
  });
});

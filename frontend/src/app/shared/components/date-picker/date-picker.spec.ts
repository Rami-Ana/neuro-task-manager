import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { DatePicker } from './date-picker';
import { getTodayDate, parseDate, formatDate } from '../../utils/date-utils';

describe('DatePicker', () => {
  let fixture: ComponentFixture<DatePicker>;
  let component: DatePicker;

  const onChange = vi.fn();
  const onTouched = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    await TestBed.configureTestingModule({
      imports: [DatePicker],
    }).compileComponents();

    fixture = TestBed.createComponent(DatePicker);
    component = fixture.componentInstance;

    component.registerOnChange(onChange);
    component.registerOnTouched(onTouched);

    await fixture.whenStable();
  });

  it('should initially have no selected date', () => {
    expect(component.selectedDate()).toBeNull();
  });

  it('should accept and clear a value from the form without emitting changes', () => {
    component.writeValue('2027-01-15');

    expect(component.selectedDate()).toEqual(new Date(2027, 0, 15));

    component.writeValue(null);

    expect(component.selectedDate()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(onTouched).not.toHaveBeenCalled();
  });

  it('should propagate the selected date in YYYY-MM-DD format', () => {
    component.selectDate(new Date(2027, 0, 15));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-01-15');
    expect(onTouched).toHaveBeenCalledOnce();
  });

  it('should select today', () => {
    component.selectToday();

    expect(onChange).toHaveBeenCalledExactlyOnceWith(getTodayDate());
  });

  it('should select tomorrow', () => {
    const tomorrow = parseDate(getTodayDate());
    tomorrow.setDate(tomorrow.getDate() + 1);

    component.selectTomorrow();

    expect(onChange).toHaveBeenCalledExactlyOnceWith(formatDate(tomorrow));
  });

  it('should reject dates before the configured minimum', () => {
    fixture.componentRef.setInput('minDate', '2027-01-15');
    fixture.detectChanges();

    component.selectDate(new Date(2027, 0, 14));

    expect(component.selectedDate()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should accept the configured minimum date', () => {
    fixture.componentRef.setInput('minDate', '2027-01-15');
    fixture.detectChanges();

    component.selectDate(new Date(2027, 0, 15));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-01-15');
  });

  it('should prevent date selection when disabled', () => {
    component.setDisabledState(true);

    component.selectDate(new Date(2027, 0, 15));
    component.selectToday();
    component.selectTomorrow();

    expect(component.selectedDate()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(onTouched).not.toHaveBeenCalled();
  });
});

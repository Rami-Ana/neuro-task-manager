import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatCalendar } from '@angular/material/datepicker';

import { CalendarHeader } from './calendar-header';
import { DatePicker } from '../date-picker/date-picker';

describe('CalendarHeader', () => {
  let fixture: ComponentFixture<DatePicker>;
  let component: CalendarHeader;
  let calendar: MatCalendar<Date>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DatePicker],
    }).compileComponents();

    fixture = TestBed.createComponent(DatePicker);

    await fixture.whenStable();

    calendar = fixture.debugElement.query(By.directive(MatCalendar)).componentInstance;

    component = fixture.debugElement.query(By.directive(CalendarHeader)).componentInstance;

    calendar.activeDate = new Date(2027, 0, 15);
    calendar.currentView = 'month';

    fixture.detectChanges();
  });

  it('should display the current month and year in Spanish', () => {
    expect(component.monthLabel()).toBe('Enero 2027');
  });

  it('should update the label when navigating to the next month', () => {
    component.nextClicked();
    fixture.detectChanges();

    expect(component.monthLabel()).toBe('Febrero 2027');
  });

  it('should update the label when navigating to the previous month', () => {
    component.previousClicked();
    fixture.detectChanges();

    expect(component.monthLabel()).toBe('Diciembre 2026');
  });

  it('should display the year in the year view', () => {
    calendar.currentView = 'year';
    fixture.detectChanges();

    expect(component.monthLabel()).toBe('2027');
  });

  it('should switch to the multi-year view', () => {
    component.currentPeriodClicked();
    fixture.detectChanges();

    expect(calendar.currentView).toBe('multi-year');
    expect(component.monthLabel()).toBe(component.periodButtonText);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { SwitchButton } from './switch-button';

describe('SwitchButton', () => {
  let fixture: ComponentFixture<SwitchButton>;
  let component: SwitchButton;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SwitchButton],
    }).compileComponents();

    fixture = TestBed.createComponent(SwitchButton);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('label', 'Con horario');

    await fixture.whenStable();
  });

  it('should render an unchecked switch with its label', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.getAttribute('role')).toBe('switch');
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(button.textContent).toContain('Con horario');
  });

  it.each([false, true])('should emit the opposite value when checked is %s', (checked) => {
    fixture.componentRef.setInput('checked', checked);
    fixture.detectChanges();

    const listener = vi.fn();

    component.checkedChange.subscribe(listener);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    button.click();

    expect(listener).toHaveBeenCalledExactlyOnceWith(!checked);
  });

  it('should reflect the checked state in its accessible attributes', () => {
    fixture.componentRef.setInput('checked', true);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.getAttribute('aria-checked')).toBe('true');
  });

  it('should prevent changes when disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const listener = vi.fn();

    component.checkedChange.subscribe(listener);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.disabled).toBe(true);

    button.click();
    component.toggle();

    expect(listener).not.toHaveBeenCalled();
  });
});

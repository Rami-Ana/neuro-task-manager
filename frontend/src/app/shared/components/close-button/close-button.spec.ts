import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CloseButton } from './close-button';
import { vi } from 'vitest';

describe('CloseButton', () => {
  let component: CloseButton;
  let fixture: ComponentFixture<CloseButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CloseButton],
    }).compileComponents();

    fixture = TestBed.createComponent(CloseButton);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit closed when clicked', () => {
    const closedSpy = vi.fn();

    component.closed.subscribe(closedSpy);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    button.click();

    expect(closedSpy).toHaveBeenCalledTimes(1);
  });

  it('should not emit closed when disabled', () => {
    const closedSpy = vi.fn();

    component.closed.subscribe(closedSpy);

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.disabled).toBe(true);

    button.click();

    expect(closedSpy).not.toHaveBeenCalled();
  });
});

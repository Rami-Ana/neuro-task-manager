import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskCard } from './task-card';
import { Task } from '../../models/task-model';
import { vi } from 'vitest';

describe('TaskCard', () => {
  let fixture: ComponentFixture<TaskCard>;

  const mockTask: Task = {
    id: 'test-task-001',
    userId: 'test-user-001',
    tagId: null,
    title: 'Test checklist',
    notes: null,
    type: 'CHECKLIST',
    dueDate: null,
    dueTime: null,
    completedAt: null,
    archivedAt: null,
    createdAt: '2026-12-29T10:00:00Z',
    updatedAt: '2026-12-29T10:00:00Z',
    status: 'ACTIVE',
    checklistItems: [
      {
        id: 'item-001',
        taskId: 'test-task-001',
        title: 'First item',
        isDone: true,
        position: 0,
      },
      {
        id: 'item-002',
        taskId: 'test-task-001',
        title: 'Second item',
        isDone: false,
        position: 1,
      },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskCard],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskCard);
    fixture.componentRef.setInput('task', mockTask);
    fixture.detectChanges();
  });

  it('should display checklist progress and completed items', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Test checklist');
    expect(element.textContent).toContain('1 de 2 completados');
    expect(element.querySelectorAll('.item-completed').length).toBe(1);
    expect(element.querySelector('.item-completed')?.textContent).toContain('First item');
  });

  it('should disable completion when checklist items are pending', () => {
    const element: HTMLElement = fixture.nativeElement;
    const checkbox = element.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(true);
  });

  it('should allow completing a checklist when all items are done', () => {
    fixture.componentRef.setInput('task', {
      ...mockTask,
      checklistItems: mockTask.checklistItems.map((item) => ({
        ...item,
        isDone: true,
      })),
    });

    fixture.detectChanges();

    const onCompletion = vi.fn();

    fixture.componentInstance.completionRequested.subscribe(onCompletion);

    const element: HTMLElement = fixture.nativeElement;
    const checkbox = element.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

    expect(checkbox.disabled).toBe(false);

    checkbox.click();

    expect(onCompletion).toHaveBeenCalledOnce();
  });

  it('should allow reopening a completed task', () => {
    fixture.componentRef.setInput('task', {
      ...mockTask,
      status: 'COMPLETED',
      completedAt: '2026-12-30T10:00:00Z',
      checklistItems: mockTask.checklistItems.map((item) => ({
        ...item,
        isDone: true,
      })),
    });

    fixture.detectChanges();

    const onCompletion = vi.fn();

    fixture.componentInstance.completionRequested.subscribe(onCompletion);

    const element: HTMLElement = fixture.nativeElement;
    const checkbox = element.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

    expect(checkbox.checked).toBe(true);
    expect(checkbox.disabled).toBe(false);
    expect(element.querySelector('.task-card--completed')).not.toBeNull();

    checkbox.click();

    expect(onCompletion).toHaveBeenCalledOnce();
  });

  it('should not display a completion checkbox for paused tasks', () => {
    fixture.componentRef.setInput('task', {
      ...mockTask,
      status: 'ARCHIVED',
      archivedAt: '2026-12-30T10:00:00Z',
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('input[type="checkbox"]')).toBeNull();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskCard } from './task-card';
import { Task } from '../../models/task-model';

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
});

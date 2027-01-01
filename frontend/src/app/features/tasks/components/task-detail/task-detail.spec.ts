import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { vi } from 'vitest';

import { TaskDetail } from './task-detail';
import { Task } from '../../models/task-model';

describe('TaskDetail', () => {
  let fixture: ComponentFixture<TaskDetail>;

  const dismiss = vi.fn();

  const mockTask: Task = {
    id: 'test-task-001',
    userId: 'test-user-001',
    tagId: null,
    title: 'Full task title',
    notes: 'Complete task description',
    type: 'SIMPLE',
    dueDate: '2027-01-15',
    dueTime: '17:30',
    completedAt: null,
    archivedAt: null,
    createdAt: '2026-12-29T10:00:00Z',
    updatedAt: '2026-12-29T10:00:00Z',
    status: 'ACTIVE',
    checklistItems: [],
  };

  beforeEach(() => {
    dismiss.mockReset();
  });

  async function createDetail(task: Task = mockTask): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [TaskDetail],
      providers: [
        {
          provide: MAT_BOTTOM_SHEET_DATA,
          useValue: task,
        },
        {
          provide: MatBottomSheetRef,
          useValue: { dismiss },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskDetail);
    fixture.detectChanges();
  }

  it('should display task details and close the bottom sheet', async () => {
    await createDetail();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Full task title');
    expect(element.textContent).toContain('Complete task description');
    expect(element.textContent).toContain('15/01/2027');
    expect(element.textContent).toContain('17:30');

    fixture.componentInstance.close();

    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('should display the task creation date', async () => {
    await createDetail();

    const element: HTMLElement = fixture.nativeElement;
    const creationDate = element.querySelector('.detail-created');

    expect(creationDate?.textContent).toContain('Creada el');
    expect(creationDate?.textContent).toContain('29/12/2026');
  });

  it('should display checklist items as an ordered read-only list', async () => {
    const checklistTask: Task = {
      ...mockTask,
      type: 'CHECKLIST',
      notes: null,
      checklistItems: [
        {
          id: 'item-001',
          taskId: mockTask.id,
          title: 'First item',
          position: 0,
          isDone: true,
        },
        {
          id: 'item-002',
          taskId: mockTask.id,
          title: 'Second item',
          position: 1,
          isDone: false,
        },
      ],
    };

    await createDetail(checklistTask);

    const element: HTMLElement = fixture.nativeElement;
    const items = element.querySelectorAll('ol.detail-checklist li');

    expect(items.length).toBe(2);

    expect(items[0].textContent).toContain('First item');
    expect(items[1].textContent).toContain('Second item');

    expect(items[0].classList.contains('item-completed')).toBe(true);
    expect(items[1].classList.contains('item-completed')).toBe(false);

    expect(element.querySelector('input[type="checkbox"]')).toBeNull();
    expect(element.textContent).toContain('1 de 2 completados');
    expect(element.textContent).not.toContain('Sin descripción.');
  });
});

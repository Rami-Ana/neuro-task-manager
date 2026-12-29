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

  beforeEach(async () => {
    dismiss.mockReset();

    await TestBed.configureTestingModule({
      imports: [TaskDetail],
      providers: [
        {
          provide: MAT_BOTTOM_SHEET_DATA,
          useValue: mockTask,
        },
        {
          provide: MatBottomSheetRef,
          useValue: { dismiss },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskDetail);
    fixture.detectChanges();
  });

  it('should display task details and close the bottom sheet', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Full task title');
    expect(element.textContent).toContain('Complete task description');
    expect(element.textContent).toContain('15/01/2027');
    expect(element.textContent).toContain('17:30');

    fixture.componentInstance.close();

    expect(dismiss).toHaveBeenCalledOnce();
  });
});

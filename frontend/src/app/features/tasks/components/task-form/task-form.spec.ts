import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { vi } from 'vitest';
import { of, throwError, Subject } from 'rxjs';

import { TaskForm } from './task-form';
import { Api } from '../../../../core/services/api';
import { Task } from '../../models/task-model';

describe('TaskForm', () => {
  let component: TaskForm;
  let fixture: ComponentFixture<TaskForm>;

  const apiMock = {
    createTask: vi.fn(),
  };

  const bottomSheetMock = {
    dismiss: vi.fn(),
    disableClose: false,
  };

  const mockTask: Task = {
    id: 'test-task-001',
    userId: 'test-user-001',
    tagId: null,
    title: 'Test task',
    notes: null,
    type: 'SIMPLE',
    dueDate: null,
    dueTime: null,
    completedAt: null,
    archivedAt: null,
    createdAt: '2026-12-28T10:00:00.000Z',
    updatedAt: '2026-12-28T10:00:00.000Z',
    status: 'ACTIVE',
    checklistItems: [],
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    bottomSheetMock.disableClose = false;

    await TestBed.configureTestingModule({
      imports: [TaskForm],
      providers: [
        { provide: Api, useValue: apiMock },
        { provide: MatBottomSheetRef, useValue: bottomSheetMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskForm);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  describe('Form validation', () => {
    it('should create with an invalid simple task form', () => {
      expect(component).toBeTruthy();
      expect(component.taskForm.invalid).toBe(true);
      expect(component.taskForm.controls.type.value).toBe('SIMPLE');
      expect(component.checklistItems.disabled).toBe(true);
      expect(component.hasSchedule()).toBe(false);
      expect(component.taskForm.controls.dueDate.disabled).toBe(true);
      expect(component.taskForm.controls.dueTime.disabled).toBe(true);
    });

    it.each(['', '   ', 'a'.repeat(51)])('should reject an invalid title: %j', (title) => {
      component.taskForm.controls.title.setValue(title);

      expect(component.taskForm.invalid).toBe(true);
    });

    it('should accept a title with 50 characters', () => {
      component.taskForm.controls.title.setValue('a'.repeat(50));

      expect(component.taskForm.valid).toBe(true);
    });

    it('should reject notes exceeding 1000 characters', () => {
      component.taskForm.controls.title.setValue('Test task');
      component.taskForm.controls.notes.setValue('a'.repeat(1001));

      expect(component.taskForm.controls.notes.hasError('maxlength')).toBe(true);
      expect(component.taskForm.invalid).toBe(true);
    });

    it('should not submit an invalid form', async () => {
      await component.onSubmit();

      expect(component.taskForm.controls.title.touched).toBe(true);
      expect(apiMock.createTask).not.toHaveBeenCalled();
      expect(bottomSheetMock.dismiss).not.toHaveBeenCalled();
    });
  });

  describe('Schedule', () => {
    beforeEach(() => {
      component.taskForm.controls.title.setValue('Test task');
    });

    it('should require a date when scheduling is enabled', () => {
      component.toggleSchedule(true);

      expect(component.hasSchedule()).toBe(true);
      expect(component.taskForm.controls.dueDate.enabled).toBe(true);
      expect(component.taskForm.controls.dueTime.enabled).toBe(true);
      expect(component.taskForm.controls.dueDate.hasError('required')).toBe(true);
      expect(component.taskForm.invalid).toBe(true);
    });

    it('should reject a past date', () => {
      component.toggleSchedule(true);
      component.taskForm.controls.dueDate.setValue('2020-01-01');

      expect(component.taskForm.controls.dueDate.hasError('pastDate')).toBe(true);
      expect(component.taskForm.invalid).toBe(true);
    });

    it('should accept a scheduled date without a time', () => {
      component.toggleSchedule(true);
      component.taskForm.controls.dueDate.setValue(component.minDate);

      expect(component.taskForm.valid).toBe(true);
    });

    it('should clear and disable scheduling fields when scheduling is removed', () => {
      component.toggleSchedule(true);

      component.taskForm.patchValue({
        dueDate: component.minDate,
        dueTime: '17:30',
      });

      component.toggleSchedule(false);

      expect(component.hasSchedule()).toBe(false);
      expect(component.taskForm.controls.dueDate.value).toBe('');
      expect(component.taskForm.controls.dueTime.value).toBe('');
      expect(component.taskForm.controls.dueDate.disabled).toBe(true);
      expect(component.taskForm.controls.dueTime.disabled).toBe(true);
      expect(component.taskForm.valid).toBe(true);
    });
  });

  describe('Checklist', () => {
    beforeEach(() => {
      component.taskForm.controls.title.setValue('Test checklist');
      component.setTaskType('CHECKLIST');
    });

    it('should require at least one non-empty checklist item', () => {
      expect(component.checklistItems.enabled).toBe(true);
      expect(component.checklistItems.hasError('noValidItems')).toBe(true);

      component.checklistItems.at(0).setValue('   ');

      expect(component.taskForm.invalid).toBe(true);

      component.checklistItems.at(0).setValue('First item');

      expect(component.taskForm.valid).toBe(true);
    });

    it('should reject checklist items exceeding 50 characters', () => {
      component.checklistItems.at(0).setValue('a'.repeat(51));

      expect(component.checklistItems.at(0).hasError('maxlength')).toBe(true);
      expect(component.taskForm.invalid).toBe(true);
    });

    it('should only add an item when existing items are valid and non-empty', () => {
      component.addChecklistItem();

      expect(component.checklistItems.length).toBe(1);

      component.checklistItems.at(0).setValue('First item');
      component.addChecklistItem();

      expect(component.checklistItems.length).toBe(2);

      component.addChecklistItem();

      expect(component.checklistItems.length).toBe(2);
    });

    it('should remove items without removing the last remaining field', () => {
      component.checklistItems.at(0).setValue('First item');
      component.addChecklistItem();

      component.removeChecklistItem(1);

      expect(component.checklistItems.length).toBe(1);

      component.removeChecklistItem(0);

      expect(component.checklistItems.length).toBe(1);
    });

    it('should disable checklist validation when switching to a simple task', () => {
      expect(component.taskForm.invalid).toBe(true);

      component.setTaskType('SIMPLE');

      expect(component.checklistItems.disabled).toBe(true);
      expect(component.taskForm.valid).toBe(true);
    });
  });

  describe('Task submission', () => {
    it('should create a simple task and dismiss the bottom sheet', async () => {
      component.taskForm.patchValue({
        title: '  Test task  ',
        notes: '  Test notes  ',
      });

      const savedTask = {
        ...mockTask,
        notes: 'Test notes',
      };

      apiMock.createTask.mockReturnValue(of(savedTask));

      await component.onSubmit();

      expect(apiMock.createTask).toHaveBeenCalledExactlyOnceWith({
        title: 'Test task',
        type: 'SIMPLE',
        notes: 'Test notes',
        tagId: null,
        dueDate: null,
        dueTime: null,
        checklistItems: [],
      });

      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(savedTask);
      expect(component.isLoading()).toBe(false);
      expect(component.errorMessage()).toBe('');
    });

    it('should submit a scheduled checklist without empty items', async () => {
      component.taskForm.controls.title.setValue('Test checklist');
      component.setTaskType('CHECKLIST');

      component.checklistItems.at(0).setValue('  First item  ');
      component.addChecklistItem();

      component.toggleSchedule(true);

      component.taskForm.patchValue({
        dueDate: component.minDate,
        dueTime: '17:30',
      });

      const savedTask: Task = {
        ...mockTask,
        title: 'Test checklist',
        type: 'CHECKLIST',
        dueDate: component.minDate,
        dueTime: '17:30',
        checklistItems: [
          {
            id: 'item-001',
            taskId: mockTask.id,
            title: 'First item',
            position: 0,
            isDone: false,
          },
        ],
      };

      apiMock.createTask.mockReturnValue(of(savedTask));

      await component.onSubmit();

      expect(apiMock.createTask).toHaveBeenCalledExactlyOnceWith({
        title: 'Test checklist',
        type: 'CHECKLIST',
        notes: null,
        tagId: null,
        dueDate: component.minDate,
        dueTime: '17:30',
        checklistItems: [{ title: 'First item' }],
      });

      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(savedTask);
    });

    it('should preserve form data and allow retrying when creation fails', async () => {
      component.taskForm.controls.title.setValue('Test task');

      apiMock.createTask
        .mockReturnValueOnce(throwError(() => ({ status: 500 })))
        .mockReturnValueOnce(of(mockTask));

      await component.onSubmit();

      expect(component.errorMessage()).toBe(
        'No hemos podido guardar la tarea. Inténtalo de nuevo.',
      );
      expect(component.taskForm.controls.title.value).toBe('Test task');
      expect(component.isLoading()).toBe(false);
      expect(bottomSheetMock.disableClose).toBe(false);
      expect(bottomSheetMock.dismiss).not.toHaveBeenCalled();

      await component.onSubmit();

      expect(apiMock.createTask).toHaveBeenCalledTimes(2);
      expect(component.errorMessage()).toBe('');
      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(mockTask);
    });

    it('should prevent duplicate submissions and closing while saving', async () => {
      component.taskForm.controls.title.setValue('Test task');

      const response = new Subject<Task>();

      apiMock.createTask.mockReturnValue(response);

      const submission = component.onSubmit();

      expect(component.isLoading()).toBe(true);
      expect(bottomSheetMock.disableClose).toBe(true);

      await component.onSubmit();
      component.close();

      expect(apiMock.createTask).toHaveBeenCalledTimes(1);
      expect(bottomSheetMock.dismiss).not.toHaveBeenCalled();

      response.next(mockTask);
      response.complete();

      await submission;

      expect(component.isLoading()).toBe(false);
      expect(bottomSheetMock.disableClose).toBe(false);
      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(mockTask);
    });

    it('should dismiss the form without saving when cancelled', () => {
      component.close();

      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith();
      expect(apiMock.createTask).not.toHaveBeenCalled();
    });
  });
});

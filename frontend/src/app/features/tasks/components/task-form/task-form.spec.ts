import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { vi } from 'vitest';
import { of, throwError, Subject } from 'rxjs';

import { TaskForm } from './task-form';
import { Api } from '../../../../core/services/api';
import { Task } from '../../models/task-model';
import { Tag } from '../../../../core/models/tag-model';

describe('TaskForm', () => {
  let component: TaskForm;
  let fixture: ComponentFixture<TaskForm>;

  const apiMock = {
    createTask: vi.fn(),
    updateTask: vi.fn(),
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

  const mockTags: Tag[] = [
    {
      id: 'tag-001',
      userId: 'test-user-001',
      name: 'Compras',
      normalizedName: 'compras',
      color: '#D4AD55',
      createdAt: '2026-12-31T10:00:00Z',
    },
    {
      id: 'tag-002',
      userId: 'test-user-001',
      name: 'Social',
      normalizedName: 'social',
      color: '#63B5B0',
      createdAt: '2026-12-31T10:00:00Z',
    },
  ];

  async function createForm(
    task: Task | null = null,
    tags: Tag[] | null = mockTags,
  ): Promise<void> {
    vi.resetAllMocks();
    bottomSheetMock.disableClose = false;

    await TestBed.configureTestingModule({
      imports: [TaskForm],
      providers: [
        { provide: Api, useValue: apiMock },
        { provide: MatBottomSheetRef, useValue: bottomSheetMock },
        {
          provide: MAT_BOTTOM_SHEET_DATA,
          useValue: { task, tags },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskForm);
    component = fixture.componentInstance;

    await fixture.whenStable();
  }

  describe('Creation mode', () => {
    beforeEach(async () => {
      await createForm();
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

        component.checklistItems.at(0).controls.title.setValue('   ');

        expect(component.taskForm.invalid).toBe(true);

        component.checklistItems.at(0).controls.title.setValue('First item');

        expect(component.taskForm.valid).toBe(true);
      });

      it('should reject checklist items exceeding 50 characters', () => {
        component.setTaskType('CHECKLIST');

        component.checklistItems.at(0).controls.title.setValue('a'.repeat(51));

        expect(component.checklistItems.at(0).controls.title.hasError('maxlength')).toBe(true);
        expect(component.taskForm.invalid).toBe(true);
      });

      it('should only add an item when existing items are valid and non-empty', () => {
        component.addChecklistItem();

        expect(component.checklistItems.length).toBe(1);

        component.checklistItems.at(0).controls.title.setValue('First item');
        component.addChecklistItem();

        expect(component.checklistItems.length).toBe(2);

        component.addChecklistItem();

        expect(component.checklistItems.length).toBe(2);
      });

      it('should remove items without removing the last remaining field', () => {
        component.checklistItems.at(0).controls.title.setValue('First item');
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

        component.checklistItems.at(0).controls.title.setValue('  First item  ');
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

    describe('Form interaction', () => {
      it('should display the title error and enable saving when corrected', () => {
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;

        const titleInput = element.querySelector<HTMLInputElement>('#task-title')!;

        const submitButton = element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

        expect(submitButton.disabled).toBe(true);
        expect(element.querySelector('#task-title-error')).toBeNull();

        titleInput.dispatchEvent(new Event('blur'));
        fixture.detectChanges();

        expect(element.querySelector('#task-title-error')?.textContent).toContain(
          'Introduce un título válido.',
        );

        expect(titleInput.getAttribute('aria-invalid')).toBe('true');

        expect(titleInput.getAttribute('aria-describedby')).toBe('task-title-error');

        titleInput.value = 'Test task';
        titleInput.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        expect(element.querySelector('#task-title-error')).toBeNull();
        expect(titleInput.getAttribute('aria-invalid')).toBe('false');
        expect(submitButton.disabled).toBe(false);
      });

      it('should display the title hint when reaching the character limit', () => {
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;

        const titleInput = element.querySelector<HTMLInputElement>('#task-title')!;

        titleInput.value = 'a'.repeat(50);
        titleInput.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        expect(element.querySelector('#task-title-hint')?.textContent).toContain(
          'Límite de 50 caracteres alcanzado.',
        );

        expect(titleInput.getAttribute('aria-describedby')).toBe('task-title-hint');

        expect(component.taskForm.valid).toBe(true);

        titleInput.value = 'Short title';
        titleInput.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        expect(element.querySelector('#task-title-hint')).toBeNull();
      });

      it('should integrate the date and time pickers with reactive forms', async () => {
        component.taskForm.controls.title.setValue('Scheduled task');

        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;

        const scheduleSwitch = element.querySelector<HTMLButtonElement>('[role="switch"]')!;

        const submitButton = element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

        expect(submitButton.disabled).toBe(false);

        scheduleSwitch.click();
        fixture.detectChanges();

        await fixture.whenStable();

        expect(component.hasSchedule()).toBe(true);
        expect(submitButton.disabled).toBe(true);

        const todayButton = element.querySelector<HTMLButtonElement>('.date-shortcuts button')!;

        todayButton.click();
        fixture.detectChanges();

        expect(component.taskForm.controls.dueDate.value).toBe(component.minDate);

        expect(component.taskForm.controls.dueDate.touched).toBe(true);
        expect(submitButton.disabled).toBe(false);

        const wheels = element.querySelectorAll<HTMLDivElement>('.time-wheel');

        wheels.forEach((wheel) => {
          wheel.scrollTo = vi.fn();
        });

        const hourButton = element.querySelector<HTMLButtonElement>('[aria-label="17 horas"]')!;

        const minuteButton = element.querySelector<HTMLButtonElement>('[aria-label="35 minutos"]')!;

        hourButton.click();
        minuteButton.click();
        fixture.detectChanges();

        expect(component.taskForm.controls.dueTime.value).toBe('17:35');
        expect(component.taskForm.controls.dueTime.touched).toBe(true);

        expect(element.querySelector('.time-value')?.textContent).toContain('17:35');

        const clearButton = element.querySelector<HTMLButtonElement>('.clear-time')!;

        clearButton.click();
        fixture.detectChanges();

        expect(component.taskForm.controls.dueTime.value).toBe('');
        expect(element.querySelector('.time-value')?.textContent).toContain('Sin hora');

        expect(submitButton.disabled).toBe(false);

        scheduleSwitch.click();
        fixture.detectChanges();

        expect(component.hasSchedule()).toBe(false);
        expect(component.taskForm.controls.dueDate.value).toBe('');
        expect(component.taskForm.controls.dueTime.value).toBe('');
        expect(element.querySelector('app-date-picker')).toBeNull();
        expect(element.querySelector('app-time-picker')).toBeNull();
        expect(submitButton.disabled).toBe(false);
      });

      it('should disable form actions and display feedback while saving', async () => {
        component.taskForm.controls.title.setValue('Test task');

        const response = new Subject<Task>();

        apiMock.createTask.mockReturnValue(response);

        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;

        const submitButton = element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

        const cancelButton = element.querySelector<HTMLButtonElement>(
          '.form-actions .btn-secondary',
        )!;

        submitButton.click();
        fixture.detectChanges();

        expect(submitButton.disabled).toBe(true);
        expect(cancelButton.disabled).toBe(true);
        expect(submitButton.textContent).toContain('Guardando...');

        expect(element.querySelector('fieldset')?.disabled).toBe(true);
        expect(element.querySelector('form')?.getAttribute('aria-busy')).toBe('true');

        response.error({ status: 500 });

        await fixture.whenStable();
        fixture.detectChanges();

        expect(element.querySelector('[role="alert"]')?.textContent).toContain(
          'No hemos podido guardar la tarea.',
        );

        expect(submitButton.disabled).toBe(false);
        expect(cancelButton.disabled).toBe(false);
        expect(submitButton.textContent).toContain('Guardar tarea');

        expect(element.querySelector('form')?.getAttribute('aria-busy')).toBe('false');
      });
    });
  });

  describe('Edit mode', () => {
    const editableTask: Task = {
      ...mockTask,
      title: 'Original task',
      notes: 'Original notes',
      dueDate: '2020-01-01',
      dueTime: '17:30',
      status: 'TO_RESCHEDULE',
    };

    beforeEach(async () => {
      await createForm(editableTask);
    });

    it('should preload the existing task data', () => {
      expect(component.isEditMode).toBe(true);
      expect(component.hasSchedule()).toBe(true);
      expect(component.taskForm.valid).toBe(true);

      expect(component.taskForm.getRawValue()).toMatchObject({
        title: 'Original task',
        notes: 'Original notes',
        dueDate: '2020-01-01',
        dueTime: '17:30',
      });

      const element: HTMLElement = fixture.nativeElement;

      expect(element.querySelector('h2')?.textContent).toContain('Editar tarea');
      expect(element.querySelector('.task-type-selector')).toBeNull();
      expect(element.querySelector('#task-tag')).not.toBeNull();
    });

    it('should update a task without changing its original past date', async () => {
      component.taskForm.controls.title.setValue('Updated task');

      const updatedTask: Task = {
        ...editableTask,
        title: 'Updated task',
      };

      apiMock.updateTask.mockReturnValue(of(updatedTask));

      await component.onSubmit();

      expect(apiMock.updateTask).toHaveBeenCalledExactlyOnceWith(editableTask.id, {
        title: 'Updated task',
        notes: 'Original notes',
        dueDate: '2020-01-01',
        dueTime: '17:30',
      });

      expect(apiMock.createTask).not.toHaveBeenCalled();
      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(updatedTask);
    });

    it('should remove the existing schedule when disabled', async () => {
      component.toggleSchedule(false);

      apiMock.updateTask.mockReturnValue(
        of({
          ...editableTask,
          dueDate: null,
          dueTime: null,
          status: 'ACTIVE',
        }),
      );

      await component.onSubmit();

      expect(apiMock.updateTask).toHaveBeenCalledExactlyOnceWith(editableTask.id, {
        title: 'Original task',
        notes: 'Original notes',
        dueDate: null,
        dueTime: null,
      });
    });

    it('should preserve form data when updating fails', async () => {
      component.taskForm.controls.title.setValue('Updated task');

      apiMock.updateTask.mockReturnValue(throwError(() => ({ status: 500 })));

      await component.onSubmit();

      expect(component.errorMessage()).toContain('No hemos podido guardar la tarea.');
      expect(component.taskForm.controls.title.value).toBe('Updated task');
      expect(component.isLoading()).toBe(false);
      expect(bottomSheetMock.dismiss).not.toHaveBeenCalled();
    });

    it('should cancel editing without updating the task', () => {
      component.close();

      expect(apiMock.updateTask).not.toHaveBeenCalled();
      expect(apiMock.createTask).not.toHaveBeenCalled();
      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith();
    });
  });

  describe('Task tags', () => {
    it('should display available tags and create a tagged task', async () => {
      await createForm();

      component.taskForm.controls.title.setValue('Tagged task');

      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      const select = element.querySelector<HTMLSelectElement>('#task-tag')!;

      expect(Array.from(select.options).map((option) => option.textContent?.trim())).toEqual([
        'Sin etiqueta',
        'Compras',
        'Social',
      ]);

      select.value = 'tag-001';
      select.dispatchEvent(new Event('change'));

      expect(component.taskForm.controls.tagId.value).toBe('tag-001');

      const savedTask: Task = {
        ...mockTask,
        title: 'Tagged task',
        tagId: 'tag-001',
      };

      apiMock.createTask.mockReturnValue(of(savedTask));

      await component.onSubmit();

      expect(apiMock.createTask).toHaveBeenCalledExactlyOnceWith({
        title: 'Tagged task',
        type: 'SIMPLE',
        notes: null,
        dueDate: null,
        dueTime: null,
        tagId: 'tag-001',
        checklistItems: [],
      });

      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(savedTask);
    });

    it.each([
      { originalTagId: null, newTagId: 'tag-001' },
      { originalTagId: 'tag-001', newTagId: 'tag-002' },
      { originalTagId: 'tag-001', newTagId: null },
    ])(
      'should update a task tag from $originalTagId to $newTagId',
      async ({ originalTagId, newTagId }) => {
        const editableTask: Task = {
          ...mockTask,
          tagId: originalTagId,
        };

        await createForm(editableTask);

        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        const select = element.querySelector<HTMLSelectElement>('#task-tag')!;

        expect(select.value).toBe(originalTagId ?? '');

        select.value = newTagId ?? '';
        select.dispatchEvent(new Event('change'));

        const updatedTask: Task = {
          ...editableTask,
          tagId: newTagId,
        };

        apiMock.updateTask.mockReturnValue(of(updatedTask));

        await component.onSubmit();

        expect(apiMock.updateTask).toHaveBeenCalledExactlyOnceWith(editableTask.id, {
          title: editableTask.title,
          notes: null,
          dueDate: null,
          dueTime: null,
          tagId: newTagId,
        });

        expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(updatedTask);
      },
    );

    it('should preserve an existing tag when available tags cannot be loaded', async () => {
      const editableTask: Task = {
        ...mockTask,
        tagId: 'tag-001',
      };

      await createForm(editableTask, null);

      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;

      expect(element.querySelector('#task-tag')).toBeNull();
      expect(element.textContent).toContain('Las etiquetas no están disponibles en este momento.');

      component.taskForm.controls.title.setValue('Updated task');

      const updatedTask: Task = {
        ...editableTask,
        title: 'Updated task',
      };

      apiMock.updateTask.mockReturnValue(of(updatedTask));

      await component.onSubmit();

      expect(apiMock.updateTask).toHaveBeenCalledExactlyOnceWith(editableTask.id, {
        title: 'Updated task',
        notes: null,
        dueDate: null,
        dueTime: null,
      });

      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(updatedTask);
    });
  });

  describe('Checklist edit mode', () => {
    const editableChecklist: Task = {
      ...mockTask,
      title: 'Test checklist',
      type: 'CHECKLIST',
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

    beforeEach(async () => {
      await createForm(editableChecklist);
    });

    it('should preload existing checklist items with their identifiers', () => {
      expect(component.isEditMode).toBe(true);
      expect(component.checklistItems.enabled).toBe(true);
      expect(component.taskForm.valid).toBe(true);

      expect(component.checklistItems.getRawValue()).toEqual([
        { id: 'item-001', title: 'First item' },
        { id: 'item-002', title: 'Second item' },
      ]);

      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;

      expect(element.querySelector('.task-type-selector')).toBeNull();

      const inputs = element.querySelectorAll<HTMLInputElement>('.checklist-item input');

      expect(inputs.length).toBe(2);
      expect(inputs[0].value).toBe('First item');
      expect(inputs[1].value).toBe('Second item');
    });

    it('should edit, remove and add checklist items in a single request', async () => {
      component.checklistItems.at(0).controls.title.setValue('Updated item');

      component.removeChecklistItem(1);

      component.addChecklistItem();

      component.checklistItems.at(1).controls.title.setValue('  New item  ');

      const updatedTask: Task = {
        ...editableChecklist,
        checklistItems: [
          {
            ...editableChecklist.checklistItems[0],
            title: 'Updated item',
          },
          {
            id: 'item-003',
            taskId: mockTask.id,
            title: 'New item',
            position: 1,
            isDone: false,
          },
        ],
      };

      apiMock.updateTask.mockReturnValue(of(updatedTask));

      await component.onSubmit();

      expect(apiMock.updateTask).toHaveBeenCalledExactlyOnceWith(editableChecklist.id, {
        title: 'Test checklist',
        notes: null,
        dueDate: null,
        dueTime: null,
        checklistItems: [{ id: 'item-001', title: 'Updated item' }, { title: 'New item' }],
      });

      expect(apiMock.createTask).not.toHaveBeenCalled();
      expect(bottomSheetMock.dismiss).toHaveBeenCalledExactlyOnceWith(updatedTask);
    });

    it('should not submit checklist items when they have not changed', async () => {
      component.taskForm.controls.title.setValue('Updated checklist');

      const updatedTask: Task = {
        ...editableChecklist,
        title: 'Updated checklist',
      };

      apiMock.updateTask.mockReturnValue(of(updatedTask));

      await component.onSubmit();

      expect(apiMock.updateTask).toHaveBeenCalledExactlyOnceWith(editableChecklist.id, {
        title: 'Updated checklist',
        notes: null,
        dueDate: null,
        dueTime: null,
      });
    });

    it('should reject empty titles in existing checklist items', async () => {
      component.checklistItems.at(0).controls.title.setValue('   ');

      expect(component.taskForm.invalid).toBe(true);

      await component.onSubmit();

      expect(apiMock.updateTask).not.toHaveBeenCalled();
      expect(bottomSheetMock.dismiss).not.toHaveBeenCalled();
    });
  });
});

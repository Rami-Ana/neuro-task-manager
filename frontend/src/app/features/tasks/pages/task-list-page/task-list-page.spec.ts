import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { vi } from 'vitest';
import { Subject } from 'rxjs';

import { TaskListPage } from './task-list-page';
import { TaskForm } from '../../components/task-form/task-form';
import { TaskDetail } from '../../components/task-detail/task-detail';
import { Task } from '../../models/task-model';
import { environment } from '../../../../../environments/environment';
import { MatDialog } from '@angular/material/dialog';

import {
  ConfirmDialog,
  CONFIRM_DIALOG_CONFIG,
} from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { Tag } from '../../../../core/models/tag-model';

describe('TaskListPage', () => {
  let fixture: ComponentFixture<TaskListPage>;
  let component: TaskListPage;
  let httpTesting: HttpTestingController;
  let dismissed: Subject<Task | undefined>;
  let confirmed: Subject<boolean | undefined>;

  const dialogMock = {
    open: vi.fn(),
  };

  const bottomSheetMock = {
    open: vi.fn(),
  };

  const tasksUrl = `${environment.apiUrl}/tasks`;
  const archivedTasksUrl = `${tasksUrl}?archived=true`;

  const tagsUrl = `${environment.apiUrl}/tags`;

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

    dismissed = new Subject<Task | undefined>();
    confirmed = new Subject<boolean | undefined>();

    dialogMock.open.mockReturnValue({
      afterClosed: () => confirmed.asObservable(),
    });

    bottomSheetMock.open.mockReturnValue({
      afterDismissed: () => dismissed.asObservable(),
    });

    await TestBed.configureTestingModule({
      imports: [TaskListPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
      .overrideProvider(MatBottomSheet, {
        useValue: bottomSheetMock,
      })
      .overrideProvider(MatDialog, {
        useValue: dialogMock,
      })
      .compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(TaskListPage);
    component = fixture.componentInstance;

    fixture.detectChanges();
    TestBed.tick();
    const tagsRequest = httpTesting.expectOne(tagsUrl);

    expect(tagsRequest.request.method).toBe('GET');

    tagsRequest.flush(mockTags);
  });

  afterEach(() => {
    httpTesting.verify();
    dismissed.complete();
    confirmed.complete();
  });

  async function respondWithTasks(tasks: Task[], url = tasksUrl): Promise<void> {
    const req = httpTesting.expectOne(url);

    expect(req.request.method).toBe('GET');

    req.flush(tasks);

    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('should show and hide completed tasks without additional requests', async () => {
    const completedTask: Task = {
      ...mockTask,
      id: 'completed-task',
      status: 'COMPLETED',
      completedAt: '2026-12-31T10:00:00Z',
    };

    await respondWithTasks([mockTask, completedTask]);

    const element: HTMLElement = fixture.nativeElement;

    const button = element.querySelector<HTMLButtonElement>('.completed-tasks-button')!;

    expect(button.textContent).toContain('Mostrar hechas');
    expect(component.filteredTasks()).toEqual([mockTask]);
    expect(element.querySelectorAll('app-task-card').length).toBe(1);

    button.click();
    fixture.detectChanges();

    expect(component.statusFilter()).toBe('ALL');
    expect(button.textContent).toContain('Ocultar hechas');
    expect(element.querySelectorAll('app-task-card').length).toBe(2);

    button.click();
    fixture.detectChanges();

    expect(component.statusFilter()).toBe('ACTIVE');
    expect(button.textContent).toContain('Mostrar hechas');
    expect(component.filteredTasks()).toEqual([mockTask]);
    expect(element.querySelectorAll('app-task-card').length).toBe(1);

    httpTesting.expectNone(tasksUrl);
    httpTesting.expectNone(tagsUrl);
  });

  it('should display a loading state while retrieving tasks', async () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(component.tasks.isLoading()).toBe(true);
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Cargando tareas');

    await respondWithTasks([]);

    expect(component.tasks.isLoading()).toBe(false);
    expect(element.querySelector('[role="status"]')).toBeNull();
  });

  it('should display persisted tasks', async () => {
    const scheduledTask: Task = {
      ...mockTask,
      id: 'test-task-002',
      createdAt: '2026-12-27T10:00:00.000Z',
      title: 'Scheduled checklist',
      notes: 'Test notes',
      type: 'CHECKLIST',
      dueDate: '2027-01-15',
      dueTime: '17:30',
      checklistItems: [
        {
          id: 'item-001',
          taskId: 'test-task-002',
          title: 'First item',
          position: 0,
          isDone: false,
        },
      ],
    };

    await respondWithTasks([scheduledTask, mockTask]);

    const element: HTMLElement = fixture.nativeElement;
    const cards = element.querySelectorAll('app-task-card');

    expect(cards.length).toBe(2);

    expect(cards[0].textContent).toContain('Test task');
    expect(cards[0].querySelector('.task-card-checklist')).toBeNull();

    expect(cards[1].textContent).toContain('Scheduled checklist');
    expect(cards[1].textContent).toContain('15/01/2027');
    expect(cards[1].textContent).toContain('17:30h');
    expect(cards[1].textContent).toContain('0 de 1 completados');
    expect(cards[1].textContent).not.toContain('Test notes');
  });

  it('should display an empty state when no tasks exist', async () => {
    await respondWithTasks([]);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Todavía no tienes tareas');
    expect(element.querySelectorAll('app-task-card').length).toBe(0);
  });

  it('should display a controlled error and allow retrying', async () => {
    const req = httpTesting.expectOne(tasksUrl);

    req.flush(
      { code: 'TASK_LIST_FAILED' },
      {
        status: 500,
        statusText: 'Internal Server Error',
      },
    );

    await fixture.whenStable();
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'No hemos podido cargar tus tareas.',
    );

    const retryButton = element.querySelector<HTMLButtonElement>('.card button.btn-secondary')!;

    retryButton.click();

    TestBed.tick();

    await respondWithTasks([mockTask]);

    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('app-task-card')?.textContent).toContain('Test task');
  });

  it('should open the task creation bottom sheet', async () => {
    await respondWithTasks([]);

    const element: HTMLElement = fixture.nativeElement;
    const createButton = element.querySelector<HTMLButtonElement>('.fab')!;

    expect(createButton.getAttribute('aria-label')).toBe('Crear tarea');

    createButton.click();

    expect(bottomSheetMock.open).toHaveBeenCalledExactlyOnceWith(TaskForm, {
      data: {
        task: null,
        tags: mockTags,
      },
      ariaLabel: 'Crear tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });
  });

  it('should reload the task list after successful creation', async () => {
    await respondWithTasks([]);

    component.openCreateTask();

    dismissed.next(mockTask);
    dismissed.complete();

    TestBed.tick();

    await respondWithTasks([mockTask]);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('app-task-card').length).toBe(1);
    expect(element.querySelector('app-task-card')?.textContent).toContain('Test task');
    expect(element.textContent).not.toContain('Todavía no tienes tareas');
  });

  it('should not reload the task list when creation is cancelled', async () => {
    await respondWithTasks([mockTask]);

    component.openCreateTask();

    dismissed.next(undefined);
    dismissed.complete();

    TestBed.tick();

    await fixture.whenStable();
    fixture.detectChanges();

    httpTesting.expectNone(tasksUrl);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('app-task-card').length).toBe(1);
  });

  it('should combine planning and status filters without additional requests', async () => {
    const overdueTask: Task = {
      ...mockTask,
      id: 'overdue-task',
      title: 'Overdue task',
      dueDate: '2020-01-01',
      status: 'TO_RESCHEDULE',
    };

    const completedTask: Task = {
      ...mockTask,
      id: 'completed-task',
      title: 'Completed task',
      dueDate: '2027-01-15',
      completedAt: '2027-01-15T10:00:00Z',
      status: 'COMPLETED',
    };

    await respondWithTasks([mockTask, overdueTask, completedTask]);

    const element: HTMLElement = fixture.nativeElement;

    expect(component.filteredTasks()).toEqual([mockTask, overdueTask]);
    expect(element.textContent).toContain('Por replanificar');

    component.planningFilter.set('SCHEDULED');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([overdueTask]);

    component.setStatusFilter('COMPLETED');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([completedTask]);
    expect(element.querySelector('.task-card--completed')).not.toBeNull();

    component.planningFilter.set('UNSCHEDULED');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([]);
    expect(element.textContent).toContain('No hay tareas que coincidan con los filtros');

    component.clearFilters();
    fixture.detectChanges();

    expect(component.filteredTasks()).toHaveLength(3);

    httpTesting.expectNone(tasksUrl);
  });

  it('should sort tasks according to the selected planning filter', async () => {
    const overdueTask: Task = {
      ...mockTask,
      id: 'overdue-task',
      dueDate: '2020-01-01',
      createdAt: '2019-12-31T10:00:00.000Z',
      status: 'TO_RESCHEDULE',
    };

    const upcomingTask: Task = {
      ...mockTask,
      id: 'upcoming-task',
      dueDate: '2027-01-15',
      createdAt: '2026-12-29T10:00:00.000Z',
      updatedAt: '2026-12-29T10:00:00.000Z',
    };

    const newerTask: Task = {
      ...mockTask,
      id: 'newer-task',
      createdAt: '2026-12-30T10:00:00.000Z',
      updatedAt: '2026-12-30T10:00:00.000Z',
    };

    await respondWithTasks([mockTask, upcomingTask, newerTask, overdueTask]);

    expect(component.filteredTasks()).toEqual([newerTask, upcomingTask, mockTask, overdueTask]);

    component.planningFilter.set('SCHEDULED');

    expect(component.filteredTasks()).toEqual([overdueTask, upcomingTask]);

    component.planningFilter.set('UNSCHEDULED');

    expect(component.filteredTasks()).toEqual([newerTask, mockTask]);

    httpTesting.expectNone(tasksUrl);
  });

  it('should retrieve archived tasks and return to the regular list', async () => {
    await respondWithTasks([mockTask]);

    const archivedTask: Task = {
      ...mockTask,
      id: 'archived-task',
      title: 'Paused task',
      archivedAt: '2026-12-29T10:00:00Z',
      status: 'ARCHIVED',
    };

    const element: HTMLElement = fixture.nativeElement;
    const switchButton = element.querySelector<HTMLButtonElement>('app-switch-button button')!;

    switchButton.click();

    TestBed.tick();

    await respondWithTasks([archivedTask], archivedTasksUrl);

    expect(component.showArchived()).toBe(true);
    expect(component.filteredTasks()).toEqual([archivedTask]);
    expect(element.textContent).toContain('En pausa');
    expect(element.querySelector('.fab')).toBeNull();
    expect(element.querySelector('.completed-tasks-button')).toBeNull();

    component.planningFilter.set('SCHEDULED');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([]);

    component.planningFilter.set('UNSCHEDULED');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([archivedTask]);

    switchButton.click();

    TestBed.tick();

    await respondWithTasks([mockTask]);

    expect(component.showArchived()).toBe(false);
    expect(component.planningFilter()).toBe('UNSCHEDULED');
    expect(component.filteredTasks()).toEqual([mockTask]);
    expect(element.querySelector('.fab')).not.toBeNull();
  });

  it('should open the selected task detail', async () => {
    await respondWithTasks([mockTask]);

    const element: HTMLElement = fixture.nativeElement;
    const taskButton = element.querySelector<HTMLButtonElement>('app-task-card .task-card-open')!;

    taskButton.click();

    expect(bottomSheetMock.open).toHaveBeenCalledExactlyOnceWith(TaskDetail, {
      data: mockTask,
      ariaLabel: 'Detalle de tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });
  });

  it('should open the edit form and reload tasks after saving', async () => {
    await respondWithTasks([mockTask]);

    component.openEditTask(mockTask);

    expect(bottomSheetMock.open).toHaveBeenCalledExactlyOnceWith(TaskForm, {
      data: {
        task: mockTask,
        tags: mockTags,
      },
      ariaLabel: 'Editar tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });

    const updatedTask: Task = {
      ...mockTask,
      title: 'Updated task',
    };

    dismissed.next(updatedTask);
    dismissed.complete();

    TestBed.tick();

    await respondWithTasks([updatedTask]);

    expect(component.filteredTasks()).toEqual([updatedTask]);
  });

  it('should not archive a task when confirmation is cancelled', async () => {
    await respondWithTasks([mockTask]);

    const action = component.changeArchiveState(mockTask, true);

    expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(ConfirmDialog, {
      ...CONFIRM_DIALOG_CONFIG,
      data: {
        title: '¿Quieres poner la tarea en pausa?',
        message: 'No todo tiene que hacerse ahora.\nPodrás retomar esta tarea cuando quieras.',
        confirmLabel: 'Pausar',
      },
    });

    confirmed.next(false);
    confirmed.complete();

    await action;

    httpTesting.expectNone(`${tasksUrl}/${mockTask.id}/archive`);
    httpTesting.expectNone(tasksUrl);

    expect(component.actionPending()).toBe(false);
  });

  it('should archive a task after confirmation and reload the list', async () => {
    await respondWithTasks([mockTask]);

    const action = component.changeArchiveState(mockTask, true);

    confirmed.next(true);
    confirmed.complete();

    await Promise.resolve();

    const req = httpTesting.expectOne(`${tasksUrl}/${mockTask.id}/archive`);

    expect(req.request.method).toBe('PATCH');
    expect(component.actionPending()).toBe(true);

    req.flush({
      ...mockTask,
      archivedAt: '2026-12-29T10:00:00Z',
      status: 'ARCHIVED',
    });

    await action;

    TestBed.tick();

    await respondWithTasks([]);

    expect(component.filteredTasks()).toEqual([]);
    expect(component.actionPending()).toBe(false);
  });

  it('should resume an archived task without confirmation', async () => {
    await respondWithTasks([]);

    component.showArchived.set(true);
    TestBed.tick();

    const archivedTask: Task = {
      ...mockTask,
      archivedAt: '2026-12-29T10:00:00Z',
      status: 'ARCHIVED',
    };

    await respondWithTasks([archivedTask], archivedTasksUrl);

    const action = component.changeArchiveState(archivedTask, false);

    const req = httpTesting.expectOne(`${tasksUrl}/${archivedTask.id}/resume`);

    expect(req.request.method).toBe('PATCH');
    expect(dialogMock.open).not.toHaveBeenCalled();

    req.flush(mockTask);

    await action;

    TestBed.tick();

    await respondWithTasks([], archivedTasksUrl);

    expect(component.filteredTasks()).toEqual([]);
    expect(component.actionPending()).toBe(false);
  });

  it('should complete a task and update the list', async () => {
    await respondWithTasks([mockTask]);

    const completedTask: Task = {
      ...mockTask,
      status: 'COMPLETED',
      completedAt: '2026-12-30T10:00:00Z',
    };

    const element: HTMLElement = fixture.nativeElement;
    const checkbox = element.querySelector<HTMLInputElement>(
      'app-task-card input[type="checkbox"]',
    )!;

    checkbox.click();

    const req = httpTesting.expectOne(`${tasksUrl}/${mockTask.id}/complete`);

    expect(req.request.method).toBe('PATCH');
    expect(component.actionPending()).toBe(true);

    fixture.detectChanges();

    expect(checkbox.disabled).toBe(true);

    req.flush(completedTask);

    await Promise.resolve();

    TestBed.tick();

    await fixture.whenStable();
    fixture.detectChanges();
    httpTesting.expectNone(tasksUrl);

    expect(component.filteredTasks()).toEqual([]);
    expect(component.actionPending()).toBe(false);

    component.setStatusFilter('COMPLETED');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([completedTask]);
    expect(element.querySelector('.task-card--completed')).not.toBeNull();
  });

  it('should reopen a completed task and update the list', async () => {
    const completedTask: Task = {
      ...mockTask,
      status: 'COMPLETED',
      completedAt: '2026-12-30T10:00:00Z',
    };

    await respondWithTasks([completedTask]);

    component.setStatusFilter('COMPLETED');
    fixture.detectChanges();

    const action = component.changeCompletionState(completedTask);

    const req = httpTesting.expectOne(`${tasksUrl}/${mockTask.id}/reopen`);

    expect(req.request.method).toBe('PATCH');
    expect(component.actionPending()).toBe(true);

    req.flush(mockTask);

    await action;

    TestBed.tick();

    await fixture.whenStable();
    fixture.detectChanges();
    httpTesting.expectNone(tasksUrl);

    expect(component.filteredTasks()).toEqual([]);

    component.setStatusFilter('ACTIVE');
    fixture.detectChanges();

    expect(component.filteredTasks()).toEqual([mockTask]);
    expect(component.actionPending()).toBe(false);
  });

  it('should preserve the task state when completion fails', async () => {
    await respondWithTasks([mockTask]);

    const action = component.changeCompletionState(mockTask);

    const req = httpTesting.expectOne(`${tasksUrl}/${mockTask.id}/complete`);

    req.flush(
      { code: 'TASK_COMPLETION_UPDATE_FAILED' },
      {
        status: 500,
        statusText: 'Internal Server Error',
      },
    );

    await action;

    TestBed.tick();
    fixture.detectChanges();

    expect(component.actionError()).toBe('No hemos podido completar la tarea. Inténtalo de nuevo.');

    expect(component.actionPending()).toBe(false);
    expect(component.filteredTasks()).toEqual([mockTask]);

    const element: HTMLElement = fixture.nativeElement;
    const checkbox = element.querySelector<HTMLInputElement>(
      'app-task-card input[type="checkbox"]',
    )!;

    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(false);

    httpTesting.expectNone(tasksUrl);
  });

  describe('Tag filters', () => {
    const shoppingTask: Task = {
      ...mockTask,
      id: 'shopping-task',
      title: 'Shopping task',
      tagId: 'tag-001',
    };

    const socialTask: Task = {
      ...mockTask,
      id: 'social-task',
      title: 'Social task',
      tagId: 'tag-002',
      dueDate: '2027-01-15',
    };

    const completedTask: Task = {
      ...shoppingTask,
      id: 'completed-task',
      status: 'COMPLETED',
      completedAt: '2026-12-31T10:00:00Z',
    };

    it('should display available tag filters and task tags', async () => {
      await respondWithTasks([shoppingTask, mockTask]);

      const element: HTMLElement = fixture.nativeElement;

      const filters = element.querySelectorAll<HTMLButtonElement>('.tag-filters .tag-chip');

      expect(filters.length).toBe(2);

      expect(Array.from(filters).map((filter) => filter.textContent?.trim())).toEqual([
        'Compras',
        'Social',
      ]);

      const cards = element.querySelectorAll('app-task-card');

      const tag = cards[0].querySelector<HTMLElement>('.tag-chip');

      expect(tag?.textContent).toContain('Compras');

      expect(tag?.style.getPropertyValue('--tag-color')).toBe('#D4AD55');

      expect(cards[1].querySelector('.tag-chip')).toBeNull();
    });

    it('should filter tasks by multiple selected tags without additional requests', async () => {
      await respondWithTasks([shoppingTask, socialTask, mockTask]);

      const element: HTMLElement = fixture.nativeElement;

      const filters = element.querySelectorAll<HTMLButtonElement>('.tag-filters .tag-chip');

      filters[0].click();
      fixture.detectChanges();

      expect(component.selectedTagIds()).toEqual(['tag-001']);
      expect(component.filteredTasks()).toEqual([shoppingTask]);
      expect(filters[0].getAttribute('aria-pressed')).toBe('true');

      filters[1].click();
      fixture.detectChanges();

      expect(component.selectedTagIds()).toEqual(['tag-001', 'tag-002']);
      expect(component.filteredTasks()).toEqual([shoppingTask, socialTask]);

      filters[0].click();
      fixture.detectChanges();

      expect(component.selectedTagIds()).toEqual(['tag-002']);
      expect(component.filteredTasks()).toEqual([socialTask]);
      expect(filters[0].getAttribute('aria-pressed')).toBe('false');

      httpTesting.expectNone(tasksUrl);
      httpTesting.expectNone(tagsUrl);
    });

    it('should combine tag filters with planning and status filters', async () => {
      await respondWithTasks([shoppingTask, socialTask, completedTask, mockTask]);

      component.toggleTagFilter('tag-001');
      component.toggleTagFilter('tag-002');

      expect(component.filteredTasks()).toEqual([shoppingTask, socialTask]);

      component.planningFilter.set('SCHEDULED');

      expect(component.filteredTasks()).toEqual([socialTask]);

      component.planningFilter.set('UNSCHEDULED');
      component.setStatusFilter('COMPLETED');

      expect(component.filteredTasks()).toEqual([completedTask]);

      httpTesting.expectNone(tasksUrl);
      httpTesting.expectNone(tagsUrl);
    });

    it('should reset selected tags when clearing filters', async () => {
      await respondWithTasks([shoppingTask, socialTask, mockTask]);

      component.toggleTagFilter('tag-001');

      expect(component.filteredTasks()).toEqual([shoppingTask]);

      component.clearFilters();
      fixture.detectChanges();

      expect(component.selectedTagIds()).toEqual([]);
      expect(component.planningFilter()).toBe('ALL');
      expect(component.statusFilter()).toBe('ALL');
      expect(component.filteredTasks()).toHaveLength(3);

      const element: HTMLElement = fixture.nativeElement;

      expect(element.querySelectorAll('.tag-filters [aria-pressed="true"]').length).toBe(0);
    });
  });

  describe('Checklist item updates', () => {
    const checklistTask: Task = {
      ...mockTask,
      title: 'Test checklist',
      type: 'CHECKLIST',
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

    const checkboxUrl = `${tasksUrl}/${checklistTask.id}/checklist-items/item-001`;

    it('should update a checklist item without reloading or closing the checklist', async () => {
      await respondWithTasks([checklistTask]);

      const element: HTMLElement = fixture.nativeElement;

      const details = element.querySelector<HTMLDetailsElement>('.task-card-checklist')!;

      details.open = true;

      const checkbox = details.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

      checkbox.click();

      const req = httpTesting.expectOne(checkboxUrl);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ isDone: true });
      expect(component.actionPending()).toBe(true);

      const updatedTask: Task = {
        ...checklistTask,
        checklistItems: [
          {
            ...checklistTask.checklistItems[0],
            isDone: true,
          },
        ],
      };

      req.flush(updatedTask);

      await Promise.resolve();
      TestBed.tick();
      await fixture.whenStable();
      fixture.detectChanges();

      httpTesting.expectNone(tasksUrl);

      expect(component.filteredTasks()).toEqual([updatedTask]);
      expect(component.actionPending()).toBe(false);

      expect(element.querySelector('.task-card-checklist')).toBe(details);
      expect(details.open).toBe(true);
      expect(checkbox.checked).toBe(true);
      expect(checkbox.disabled).toBe(false);
      expect(element.textContent).toContain('1 de 1 completados');
    });

    it('should move a reopened checklist to the active tasks filter', async () => {
      const completedTask: Task = {
        ...checklistTask,
        status: 'COMPLETED',
        completedAt: '2026-12-30T10:00:00Z',
        checklistItems: [
          {
            ...checklistTask.checklistItems[0],
            isDone: true,
          },
        ],
      };

      await respondWithTasks([completedTask]);

      component.setStatusFilter('COMPLETED');
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;

      const details = element.querySelector<HTMLDetailsElement>('.task-card-checklist')!;

      details.open = true;

      const checkbox = details.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

      checkbox.click();

      const req = httpTesting.expectOne(checkboxUrl);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ isDone: false });

      req.flush(checklistTask);

      await Promise.resolve();
      TestBed.tick();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(component.filteredTasks()).toEqual([]);

      component.setStatusFilter('ACTIVE');
      fixture.detectChanges();

      expect(component.filteredTasks()).toEqual([checklistTask]);
      expect(component.actionPending()).toBe(false);

      httpTesting.expectNone(tasksUrl);
    });

    it('should preserve the checklist state when an item update fails', async () => {
      await respondWithTasks([checklistTask]);

      const element: HTMLElement = fixture.nativeElement;

      const details = element.querySelector<HTMLDetailsElement>('.task-card-checklist')!;

      details.open = true;

      const checkbox = details.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

      checkbox.click();

      const req = httpTesting.expectOne(checkboxUrl);

      req.flush(
        { code: 'CHECKLIST_ITEM_UPDATE_FAILED' },
        {
          status: 500,
          statusText: 'Internal Server Error',
        },
      );

      await Promise.resolve();
      TestBed.tick();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(component.actionError()).toBeTruthy();
      expect(component.actionPending()).toBe(false);
      expect(component.filteredTasks()).toEqual([checklistTask]);
      expect(checkbox.checked).toBe(false);
      expect(checkbox.disabled).toBe(false);
      expect(details.open).toBe(true);

      httpTesting.expectNone(tasksUrl);
    });
  });
});

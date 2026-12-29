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

describe('TaskListPage', () => {
  let fixture: ComponentFixture<TaskListPage>;
  let component: TaskListPage;
  let httpTesting: HttpTestingController;
  let dismissed: Subject<Task | undefined>;

  const bottomSheetMock = {
    open: vi.fn(),
  };

  const tasksUrl = `${environment.apiUrl}/tasks`;
  const archivedTasksUrl = `${tasksUrl}?archived=true`;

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
      .compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(TaskListPage);
    component = fixture.componentInstance;

    fixture.detectChanges();
    TestBed.tick();
  });

  afterEach(() => {
    httpTesting.verify();
    dismissed.complete();
  });

  async function respondWithTasks(tasks: Task[], url = tasksUrl): Promise<void> {
    const req = httpTesting.expectOne(url);

    expect(req.request.method).toBe('GET');

    req.flush(tasks);

    await fixture.whenStable();
    fixture.detectChanges();
  }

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

    expect(cards[0].textContent).toContain('Scheduled checklist');
    expect(cards[0].textContent).toContain('15/01/2027');
    expect(cards[0].textContent).toContain('17:30h');
    expect(cards[0].textContent).toContain('0 de 1 completados');
    expect(cards[0].textContent).not.toContain('Test notes');

    expect(cards[1].textContent).toContain('Test task');
    expect(cards[1].querySelector('.task-card-checklist')).toBeNull();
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
    expect(element.querySelector('mat-select')).toBeNull();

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
});

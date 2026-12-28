import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { vi } from 'vitest';
import { Subject } from 'rxjs';

import { TaskListPage } from './task-list-page';
import { TaskForm } from '../../components/task-form/task-form';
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

  async function respondWithTasks(tasks: Task[]): Promise<void> {
    const req = httpTesting.expectOne(tasksUrl);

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
    const cards = element.querySelectorAll('.task-preview');

    expect(cards.length).toBe(2);

    expect(cards[0].textContent).toContain('Scheduled checklist');
    expect(cards[0].textContent).toContain('Test notes');
    expect(cards[0].textContent).toContain('2027-01-15');
    expect(cards[0].textContent).toContain('17:30');
    expect(cards[0].textContent).toContain('1 ítems');

    expect(cards[1].textContent).toContain('Test task');
    expect(cards[1].textContent).toContain('Sin planificación');
  });

  it('should display an empty state when no tasks exist', async () => {
    await respondWithTasks([]);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Todavía no tienes tareas');
    expect(element.querySelectorAll('.task-preview').length).toBe(0);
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

    const retryButton = element.querySelector<HTMLButtonElement>('.btn-secondary')!;

    retryButton.click();

    TestBed.tick();

    await respondWithTasks([mockTask]);

    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('.task-preview')?.textContent).toContain('Test task');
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

    expect(element.querySelectorAll('.task-preview').length).toBe(1);
    expect(element.querySelector('.task-preview')?.textContent).toContain('Test task');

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

    expect(element.querySelectorAll('.task-preview').length).toBe(1);
  });
});

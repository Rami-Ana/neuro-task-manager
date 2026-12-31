import { Component, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
} from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';

import { CloseButton } from '../../../../shared/components/close-button/close-button';
import { SwitchButton } from '../../../../shared/components/switch-button/switch-button';
import { Api } from '../../../../core/services/api';

import { Task, TaskType } from '../../models/task-model';
import { CreateTaskDto, UpdateTaskDto } from '../../models/task-dto';
import { getTodayDate } from '../../../../shared/utils/date-utils';
import { DatePicker } from '../../../../shared/components/date-picker/date-picker';
import { TimePicker } from '../../../../shared/components/time-picker/time-picker';
import { Tag } from '../../../../core/models/tag-model';

const atLeastOneChecklistItem: ValidatorFn = (control) => {
  const items = control.value as { id: string; title: string }[];

  return items.some((item) => item.title.trim().length > 0) ? null : { noValidItems: true };
};

function noPastDate(originalDate: string | null = null): ValidatorFn {
  return (control) => {
    const date = control.value;

    if (!date || date === originalDate) {
      return null;
    }

    return date < getTodayDate() ? { pastDate: true } : null;
  };
}

export interface TaskFormData {
  task: Task | null;
  tags: Tag[] | null;
}

@Component({
  imports: [CloseButton, ReactiveFormsModule, SwitchButton, DatePicker, TimePicker],
  selector: 'app-task-form',
  templateUrl: './task-form.html',
  styleUrl: './task-form.scss',
})
export class TaskForm {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly bottomSheetRef = inject(MatBottomSheetRef);
  private readonly api = inject(Api);

  private readonly formData =
    inject<TaskFormData | null>(MAT_BOTTOM_SHEET_DATA, { optional: true }) ?? null;

  private readonly taskToEdit = this.formData?.task ?? null;

  readonly tags = this.formData?.tags ?? null;

  readonly isEditMode = this.taskToEdit !== null;

  readonly hasSchedule = signal(false);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly maxTitleLength = 50;
  readonly maxChecklistItemLength = 50;

  get minDate(): string {
    return getTodayDate();
  }

  readonly taskForm = this.fb.group({
    title: [
      '',
      [Validators.required, Validators.pattern(/\S/), Validators.maxLength(this.maxTitleLength)],
    ],
    notes: ['', Validators.maxLength(1000)],
    type: this.fb.control<TaskType>('SIMPLE'),
    dueDate: [
      { value: '', disabled: true },
      [Validators.required, noPastDate(this.taskToEdit?.dueDate)],
    ],
    dueTime: [{ value: '', disabled: true }],
    tagId: [''],
    checklistItems: this.fb.array([this.createChecklistItem()], atLeastOneChecklistItem),
  });

  constructor() {
    this.checklistItems.disable();

    if (this.taskToEdit) {
      this.toggleSchedule(this.taskToEdit.dueDate !== null);

      this.taskForm.patchValue({
        title: this.taskToEdit.title,
        notes: this.taskToEdit.notes ?? '',
        type: this.taskToEdit.type,
        tagId: this.taskToEdit.tagId ?? '',
        dueDate: this.taskToEdit.dueDate ?? '',
        dueTime: this.taskToEdit.dueTime ?? '',
      });

      if (this.taskToEdit.type === 'CHECKLIST') {
        this.checklistItems.clear();

        for (const item of this.taskToEdit.checklistItems) {
          this.checklistItems.push(this.createChecklistItem(item));
        }

        if (this.checklistItems.length === 0) {
          this.checklistItems.push(this.createChecklistItem());
        }

        this.checklistItems.enable();
      }
    }
  }

  async onSubmit(): Promise<void> {
    if (this.isLoading()) {
      return;
    }

    this.errorMessage.set('');

    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const values = this.taskForm.getRawValue();

    const checklistItems = values.checklistItems
      .map((item) => ({
        id: item.id,
        title: item.title.trim(),
      }))
      .filter((item) => item.title.length > 0);

    const commonData = {
      title: values.title.trim(),
      notes: values.notes.trim() || null,
      dueDate: this.hasSchedule() ? values.dueDate : null,
      dueTime: this.hasSchedule() ? values.dueTime || null : null,
    };

    this.isLoading.set(true);
    this.bottomSheetRef.disableClose = true;

    try {
      if (this.taskToEdit) {
        const originalItems = this.taskToEdit.checklistItems;

        const checklistChanged =
          this.taskToEdit.type === 'CHECKLIST' &&
          (checklistItems.length !== originalItems.length ||
            checklistItems.some(
              (item, index) =>
                item.id !== originalItems[index]?.id || item.title !== originalItems[index]?.title,
            ));

        const data: UpdateTaskDto = {
          ...commonData,
          ...(values.tagId !== (this.taskToEdit.tagId ?? '')
            ? { tagId: values.tagId || null }
            : {}),
          ...(checklistChanged
            ? {
                checklistItems: checklistItems.map((item) =>
                  item.id ? { id: item.id, title: item.title } : { title: item.title },
                ),
              }
            : {}),
        };

        const task = await firstValueFrom(this.api.updateTask(this.taskToEdit.id, data));

        this.bottomSheetRef.dismiss(task);
      } else {
        const data: CreateTaskDto = {
          ...commonData,
          type: values.type,
          tagId: values.tagId || null,
          checklistItems:
            values.type === 'CHECKLIST'
              ? checklistItems.map((item) => ({ title: item.title }))
              : [],
        };

        const task = await firstValueFrom(this.api.createTask(data));

        this.bottomSheetRef.dismiss(task);
      }
    } catch {
      this.errorMessage.set('No hemos podido guardar la tarea. Inténtalo de nuevo.');
    } finally {
      this.isLoading.set(false);
      this.bottomSheetRef.disableClose = false;
    }
  }

  get checklistItems() {
    return this.taskForm.controls.checklistItems;
  }

  get hasEmptyChecklistItems(): boolean {
    return this.checklistItems.controls.some((item) => !item.controls.title.value.trim());
  }

  private createChecklistItem(item?: { id: string; title: string }) {
    return this.fb.group({
      id: [item?.id ?? ''],
      title: [
        item?.title ?? '',
        [
          Validators.maxLength(this.maxChecklistItemLength),
          ...(item ? [Validators.required, Validators.pattern(/\S/)] : []),
        ],
      ],
    });
  }

  setTaskType(type: TaskType): void {
    this.taskForm.controls.type.setValue(type);

    if (type === 'SIMPLE') {
      this.checklistItems.disable();
    } else {
      this.checklistItems.enable();
    }
  }

  addChecklistItem(): void {
    if (this.checklistItems.invalid || this.hasEmptyChecklistItems) {
      this.checklistItems.markAllAsTouched();
      return;
    }

    this.checklistItems.push(this.createChecklistItem());
  }

  removeChecklistItem(index: number): void {
    if (this.checklistItems.length > 1) {
      this.checklistItems.removeAt(index);
    }
  }

  close(): void {
    if (this.isLoading()) {
      return;
    }

    this.bottomSheetRef.dismiss();
  }

  toggleSchedule(checked: boolean): void {
    this.hasSchedule.set(checked);

    const { dueDate, dueTime } = this.taskForm.controls;

    if (checked) {
      dueDate.enable();
      dueTime.enable();
    } else {
      dueDate.reset();
      dueTime.reset();

      dueDate.disable();
      dueTime.disable();
    }
  }
}

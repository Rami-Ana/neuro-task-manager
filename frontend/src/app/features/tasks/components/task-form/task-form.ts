import { Component, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
} from '@angular/forms';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';

import { CloseButton } from '../../../../shared/components/close-button/close-button';
import { SwitchButton } from '../../../../shared/components/switch-button/switch-button';
import { Api } from '../../../../core/services/api';

import { TaskType } from '../../models/task-model';
import { CreateTaskDto } from '../../models/task-dto';
import { getTodayDate } from '../../../../shared/utils/date-utils';
import { DatePicker } from '../../../../shared/components/date-picker/date-picker';
import { TimePicker } from '../../../../shared/components/time-picker/time-picker';

const atLeastOneChecklistItem: ValidatorFn = (control) => {
  const items = control.value as string[];

  return items.some((item) => item.trim().length > 0) ? null : { noValidItems: true };
};

const noPastDate: ValidatorFn = (control) => {
  const date = control.value;

  if (!date) {
    return null;
  }

  return date < getTodayDate() ? { pastDate: true } : null;
};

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
    dueDate: [{ value: '', disabled: true }, [Validators.required, noPastDate]],
    dueTime: [{ value: '', disabled: true }],
    tagId: [''],
    checklistItems: this.fb.array([this.createChecklistItem()], atLeastOneChecklistItem),
  });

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

    const data: CreateTaskDto = {
      title: values.title.trim(),
      type: values.type,
      notes: values.notes.trim() || null,
      tagId: values.tagId || null,
      dueDate: this.hasSchedule() ? values.dueDate : null,
      dueTime: this.hasSchedule() ? values.dueTime || null : null,
      checklistItems:
        values.type === 'CHECKLIST'
          ? values.checklistItems
              .map((title) => title.trim())
              .filter((title) => title.length > 0)
              .map((title) => ({ title }))
          : [],
    };

    this.isLoading.set(true);
    this.bottomSheetRef.disableClose = true;

    try {
      const task = await firstValueFrom(this.api.createTask(data));

      this.bottomSheetRef.dismiss(task);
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
    return this.checklistItems.controls.some((item) => !item.value.trim());
  }

  private createChecklistItem() {
    return this.fb.control('', [Validators.maxLength(this.maxChecklistItemLength)]);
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

  constructor() {
    this.checklistItems.disable();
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

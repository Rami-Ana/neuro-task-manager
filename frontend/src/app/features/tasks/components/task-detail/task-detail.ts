import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { Task } from '../../models/task-model';
import { CloseButton } from '../../../../shared/components/close-button/close-button';
import { parseDate } from '../../../../shared/utils/date-utils';

@Component({
  selector: 'app-task-detail',
  imports: [CloseButton, DatePipe],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.scss',
})
export class TaskDetail {
  private readonly bottomSheetRef = inject(MatBottomSheetRef);

  readonly task = inject<Task>(MAT_BOTTOM_SHEET_DATA);
  readonly dueDate = this.task.dueDate ? parseDate(this.task.dueDate) : null;
  readonly completedItems = this.task.checklistItems.filter((item) => item.isDone).length;

  close(): void {
    this.bottomSheetRef.dismiss();
  }
}

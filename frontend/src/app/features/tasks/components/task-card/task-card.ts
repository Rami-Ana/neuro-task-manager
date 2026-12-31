import { Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';

import { Task } from '../../models/task-model';
import { parseDate } from '../../../../shared/utils/date-utils';
import { Tag } from '../../../../core/models/tag-model';

@Component({
  selector: 'app-task-card',
  imports: [DatePipe],
  templateUrl: './task-card.html',
  styleUrl: './task-card.scss',
})
export class TaskCard {
  readonly task = input.required<Task>();
  readonly tag = input<Tag | null>(null);

  readonly actionPending = input(false);

  readonly editRequested = output<void>();
  readonly archiveRequested = output<void>();
  readonly resumeRequested = output<void>();
  readonly detailsRequested = output<void>();
  readonly completionRequested = output<void>();
  readonly checklistItemCompletionRequested = output<{
    itemId: string;
    isDone: boolean;
  }>();

  readonly dueDate = computed(() => {
    const date = this.task().dueDate;
    return date ? parseDate(date) : null;
  });

  readonly completedItems = computed(
    () => this.task().checklistItems.filter((item) => item.isDone).length,
  );

  readonly canChangeCompletion = computed(() => {
    const task = this.task();

    if (task.status === 'ARCHIVED') {
      return false;
    }

    if (task.status === 'COMPLETED' || task.type === 'SIMPLE') {
      return true;
    }

    return task.checklistItems.length > 0 && this.completedItems() === task.checklistItems.length;
  });
}

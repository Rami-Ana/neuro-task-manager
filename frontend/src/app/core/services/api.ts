import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { UserProfile } from '../models/user-model';
import { CreateTaskDto, UpdateTaskDto } from '../../features/tasks/models/task-dto';
import { Task } from '../../features/tasks/models/task-model';

@Service()
export class Api {
  private readonly http = inject(HttpClient);

  getHealth() {
    return this.http.get<{ status: string; message: string }>(`${environment.apiUrl}/health`);
  }

  getMe() {
    return this.http.get<{ userId: string }>(`${environment.apiUrl}/auth/me`);
  }

  getUserProfile() {
    return this.http.get<UserProfile>(`${environment.apiUrl}/auth/profile`);
  }

  updateUserProfile(displayName: string) {
    return this.http.patch<UserProfile>(`${environment.apiUrl}/auth/profile`, { displayName });
  }

  createTask(data: CreateTaskDto) {
    return this.http.post<Task>(`${environment.apiUrl}/tasks`, data);
  }

  updateTask(taskId: string, data: UpdateTaskDto) {
    return this.http.patch<Task>(`${environment.apiUrl}/tasks/${taskId}`, data);
  }

  archiveTask(taskId: string) {
    return this.http.patch<Task>(`${environment.apiUrl}/tasks/${taskId}/archive`, {});
  }

  resumeTask(taskId: string) {
    return this.http.patch<Task>(`${environment.apiUrl}/tasks/${taskId}/resume`, {});
  }

  completeTask(taskId: string) {
    return this.http.patch<Task>(`${environment.apiUrl}/tasks/${taskId}/complete`, {});
  }

  reopenTask(taskId: string) {
    return this.http.patch<Task>(`${environment.apiUrl}/tasks/${taskId}/reopen`, {});
  }

  syncUser(displayName?: string) {
    return this.http.post<UserProfile>(`${environment.apiUrl}/auth/sync`, { displayName });
  }
}

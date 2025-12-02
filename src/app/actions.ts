'use server';

import { suggestNewTask } from '@/ai/flows/automated-task-suggestion';
import { sendIntelligentPushNotification } from '@/ai/flows/intelligent-push-notifications';
import type { Task } from '@/types';

export async function getAISuggestedTask(pastTasks: string[]) {
  try {
    const result = await suggestNewTask({ pastTasks });
    return result.suggestedTask;
  } catch (error) {
    console.error('Error suggesting new task:', error);
    // Return a graceful fallback or handle error
    return "Revisar el informe trimestral";
  }
}

export async function shouldSendNotificationForTask(task: Pick<Task, 'id' | 'title' | 'description'>) {
  try {
    const result = await sendIntelligentPushNotification({
      taskId: task.id,
      taskTitle: task.title,
      taskDescription: task.description || '',
      // This history would be dynamically generated in a real app
      userEngagementHistory: 'El usuario completa las tareas con regularidad. Responde bien a los recordatorios por la mañana.',
    });
    return result.shouldSendNotification;
  } catch (error) {
    console.error('Error with intelligent notification:', error);
    // Failsafe: don't send notification on error
    return false;
  }
}

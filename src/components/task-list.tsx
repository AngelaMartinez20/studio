"use client";

import type { Task } from '@/types';
import TaskItem from './task-item';
import { Card, CardContent } from './ui/card';
import { FileQuestion } from 'lucide-react';

interface TaskListProps {
  tasks: Task[];
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onAddLocation: (task: Task) => void;
}

export default function TaskList({ tasks, onToggleComplete, onEdit, onDelete, onAddLocation }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center p-10 border-dashed">
        <FileQuestion className="w-16 h-16 text-muted-foreground mb-4" />
        <h3 className="text-xl font-semibold text-muted-foreground">No hay tareas todavía</h3>
        <p className="text-muted-foreground">¡Añade una nueva tarea para empezar!</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {tasks.map(task => (
        <TaskItem
          key={task.id}
          task={task}
          onToggleComplete={onToggleComplete}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddLocation={onAddLocation}
        />
      ))}
    </div>
  );
}

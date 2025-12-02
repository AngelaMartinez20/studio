"use client";

import type { Task } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Checkbox } from './ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { MoreVertical, Edit, Trash2, MapPin, AlertCircle } from 'lucide-react';
import { Badge } from './ui/badge';

interface TaskItemProps {
  task: Task;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onAddLocation: (task: Task) => void;
}

export default function TaskItem({ task, onToggleComplete, onEdit, onDelete, onAddLocation }: TaskItemProps) {
  return (
    <Card className={`transition-all ${task.completed ? 'bg-muted/50' : 'bg-card'}`}>
      <CardHeader className="p-4">
        <div className="flex items-start gap-4">
          <Checkbox
            id={`task-${task.id}`}
            checked={task.completed}
            onCheckedChange={() => onToggleComplete(task)}
            className="mt-1.5 h-5 w-5"
            aria-label={`Marcar como ${task.completed ? 'incompleta' : 'completa'} la tarea ${task.title}`}
          />
          <div className="flex-1">
            <CardTitle className={`text-lg ${task.completed ? 'line-through text-muted-foreground' : ''}`}>
              {task.title}
            </CardTitle>
            <CardDescription className="text-sm">
              Creado {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true, locale: es })}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {task.isPendingSync && <Badge variant="outline" className="text-accent-foreground border-accent"><AlertCircle className="w-3 h-3 mr-1"/>Pendiente</Badge>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                  <span className="sr-only">Más opciones</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(task)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAddLocation(task)}>
                  <MapPin className="mr-2 h-4 w-4" />
                  Añadir Ubicación
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(task.id)} className="text-destructive focus:text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      {(task.description || task.latitude) && (
        <CardContent className="p-4 pt-0 pl-12">
            {task.description && <p className="text-muted-foreground">{task.description}</p>}
            {task.latitude && task.longitude && (
              <a 
                href={`https://www.google.com/maps/search/?api=1&query=${task.latitude},${task.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline mt-2 flex items-center gap-1"
              >
                <MapPin className="h-3 w-3"/> Ver ubicación en el mapa
              </a>
            )}
        </CardContent>
      )}
    </Card>
  );
}

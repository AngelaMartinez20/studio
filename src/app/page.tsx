"use client";

import { useState, useEffect, useCallback } from 'react';
import { Plus, BrainCircuit } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useOnlineStatus } from '@/hooks/use-online-status';
import { initDB, getTasks, addTask, updateTask, deleteTask, syncPendingTasks } from '@/lib/store';
import { getAISuggestedTask, shouldSendNotificationForTask } from './actions';
import type { Task } from '@/types';

import SplashScreen from '@/components/splash-screen';
import Header from '@/components/header';
import TaskList from '@/components/task-list';
import { TaskDialog } from '@/components/task-dialog';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isAISuggesting, setIsAISuggesting] = useState(false);
  
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  const loadTasks = useCallback(async (isOnline: boolean) => {
    try {
      await getTasks(isOnline, (loadedTasks) => {
        setTasks(loadedTasks.sort((a, b) => b.createdAt - a.createdAt));
      });
    } catch (error) {
      console.error("Error loading tasks:", error);
      toast({
        variant: "destructive",
        title: "Error al cargar tareas",
        description: "No se pudieron cargar las tareas. Inténtalo de nuevo.",
      });
    }
  }, [toast]);
  
  useEffect(() => {
    const init = async () => {
      await initDB();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(err => {
          console.error('Service Worker registration failed:', err);
        });
      }
      await loadTasks(isOnline);
      setLoading(false);
    };
    init();
  }, [isOnline, loadTasks]);

  useEffect(() => {
    if (isOnline) {
      syncPendingTasks().then(synced => {
        if(synced) {
          loadTasks(true);
          toast({
            title: "Sincronización completa",
            description: "Tus tareas sin conexión se han sincronizado.",
          });
        }
      });
    }
  }, [isOnline, loadTasks, toast]);


  const handleRequestNotificationPermission = useCallback(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          toast({ title: "¡Gracias!", description: "Recibirás notificaciones." });
        } else {
          toast({ title: "Aviso", description: "No se han habilitado las notificaciones." });
        }
      });
    }
  }, [toast]);
  
  useEffect(() => {
    const timer = setTimeout(handleRequestNotificationPermission, 5000);
    return () => clearTimeout(timer);
  }, [handleRequestNotificationPermission]);


  const handleSaveTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'completed'> & { id?: string }) => {
    try {
      if (editingTask) {
        const updatedTask: Task = { ...editingTask, ...taskData };
        await updateTask(updatedTask, isOnline);
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
        toast({ title: "Tarea actualizada", description: `"${updatedTask.title}" ha sido guardada.` });
      } else {
        const newTask: Omit<Task, 'id'> = {
          ...taskData,
          completed: false,
          createdAt: Date.now(),
        };
        const addedTask = await addTask(newTask, isOnline);
        setTasks(prev => [addedTask, ...prev]);
        toast({ title: "Tarea añadida", description: `"${addedTask.title}" ha sido creada.` });
      }
      setEditingTask(null);
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error saving task:", error);
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: "No se pudo guardar la tarea.",
      });
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await deleteTask(id, isOnline);
      setTasks(prev => prev.filter(t => t.id !== id));
      toast({ title: "Tarea eliminada" });
    } catch (error) {
      console.error("Error deleting task:", error);
      toast({
        variant: "destructive",
        title: "Error al eliminar",
        description: "No se pudo eliminar la tarea.",
      });
    }
  };

  const handleToggleComplete = async (task: Task) => {
    const updatedTask = { ...task, completed: !task.completed };
    try {
      await updateTask(updatedTask, isOnline);
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    } catch (error) {
      console.error("Error updating task status:", error);
      toast({
        variant: "destructive",
        title: "Error al actualizar",
        description: "No se pudo cambiar el estado de la tarea.",
      });
    }
  };

  const handleUpdateTaskLocation = async (task: Task) => {
    if (!('geolocation' in navigator)) {
      toast({ variant: "destructive", title: "Geolocalización no soportada" });
      return;
    }
    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      const updatedTask = { ...task, latitude, longitude };
      await handleSaveTask(updatedTask);
      toast({ title: "Ubicación añadida", description: "Se ha guardado la ubicación de la tarea." });
    }, () => {
      toast({ variant: "destructive", title: "Error de ubicación", description: "No se pudo obtener la ubicación." });
    });
  };

  const handleAddTaskClick = () => {
    setEditingTask(null);
    setIsDialogOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsDialogOpen(true);
  };

  const handleSuggestTask = async () => {
    setIsAISuggesting(true);
    try {
      const pastTaskTitles = tasks.slice(0, 5).map(t => t.title);
      const suggestedTitle = await getAISuggestedTask(pastTaskTitles);

      if (suggestedTitle) {
        const newTaskData: Omit<Task, 'id' | 'createdAt' | 'completed'> = { title: suggestedTitle, description: "Sugerida por la IA." };
        const newTask: Omit<Task, 'id'> & {id: string} = {
            ...newTaskData,
            id: `ai-${Date.now()}`,
            completed: false,
            createdAt: Date.now()
        };

        const shouldNotify = await shouldSendNotificationForTask(newTask);

        if (shouldNotify && 'Notification' in window && Notification.permission === 'granted') {
          new Notification("Nueva tarea sugerida", {
            body: newTask.title,
            icon: '/logo.svg',
          });
        }
        
        const addedTask = await addTask(newTask, isOnline);
        setTasks(prev => [addedTask, ...prev]);
        toast({ title: "Tarea sugerida por IA añadida", description: addedTask.title });
      } else {
        toast({ variant: "destructive", title: "Error de IA", description: "No se pudo sugerir una tarea." });
      }
    } catch (error) {
      console.error("AI suggestion failed:", error);
      toast({ variant: "destructive", title: "Error de IA", description: "Ocurrió un error al generar la sugerencia." });
    } finally {
      setIsAISuggesting(false);
    }
  };

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow p-4 md:p-6 container mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Mis Tareas</h1>
          <div className="flex gap-2">
            <Button onClick={handleSuggestTask} variant="outline" disabled={isAISuggesting}>
              <BrainCircuit className={`mr-2 h-4 w-4 ${isAISuggesting ? 'animate-spin' : ''}`} />
              Sugerir Tarea
            </Button>
            <Button onClick={handleAddTaskClick}>
              <Plus className="mr-2 h-4 w-4" />
              Agregar Tarea
            </Button>
          </div>
        </div>
        <TaskList
          tasks={tasks}
          onToggleComplete={handleToggleComplete}
          onEdit={handleEditTask}
          onDelete={handleDeleteTask}
          onAddLocation={handleUpdateTaskLocation}
        />
      </main>
      <TaskDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSave={handleSaveTask}
        task={editingTask}
      />
    </div>
  );
}

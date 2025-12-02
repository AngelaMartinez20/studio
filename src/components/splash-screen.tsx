import { ListChecks } from 'lucide-react';

export default function SplashScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-background text-primary">
      <div className="flex flex-col items-center animate-pulse">
        <ListChecks className="w-24 h-24 mb-4" />
        <h1 className="text-4xl font-bold tracking-tight">Tareas PWA</h1>
        <p className="text-lg text-muted-foreground mt-2">Cargando tus tareas...</p>
      </div>
    </div>
  );
}

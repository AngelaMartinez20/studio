import OnlineStatusIndicator from './online-status-indicator';
import { ListChecks } from 'lucide-react';

export default function Header() {
  return (
    <header className="sticky top-0 z-10 w-full bg-background/80 backdrop-blur-sm border-b">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-2">
          <ListChecks className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Tareas PWA</h1>
        </div>
        <OnlineStatusIndicator />
      </div>
    </header>
  );
}

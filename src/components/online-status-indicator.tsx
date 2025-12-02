"use client";

import { useOnlineStatus } from '@/hooks/use-online-status';
import { cn } from '@/lib/utils';
import { Wifi, WifiOff } from 'lucide-react';

export default function OnlineStatusIndicator() {
  const isOnline = useOnlineStatus();

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
      <span
        className={cn(
          'h-3 w-3 rounded-full animate-pulse',
          isOnline ? 'bg-green-500' : 'bg-gray-400'
        )}
      />
      <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
      {isOnline ? <Wifi className="h-4 w-4"/> : <WifiOff className="h-4 w-4"/>}
    </div>
  );
}

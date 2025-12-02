export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: number;
  latitude?: number;
  longitude?: number;
  isPendingSync?: boolean;
}

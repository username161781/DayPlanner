import { TaskDoc } from './models/task.model';

// Strategy: взаимозаменяемые алгоритмы сортировки задач
type SortStrategy = (a: TaskDoc, b: TaskDoc) => number;
const weight: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export const strategies: Record<string, SortStrategy> = {
  time: (a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'),
  priority: (a, b) => weight[a.priority] - weight[b.priority],
};

export function sortTasks(tasks: TaskDoc[], by = 'time'): TaskDoc[] {
  return [...tasks].sort(strategies[by] ?? strategies.time);
}

import { GraphQLError } from 'graphql';
import { services } from './service-client';

export interface Context {
  userId: string | null;
}

interface Task {
  status: string;
}

function requireAuth(ctx: Context): string {
  if (!ctx.userId) {
    throw new GraphQLError('Требуется вход в систему', { extensions: { code: 'UNAUTHENTICATED' } });
  }
  return ctx.userId;
}

const q = (params: Record<string, string | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const str = s.toString();
  return str ? `?${str}` : '';
};

// Резолверы — Facade над тремя внутренними REST-сервисами
export const resolvers = {
  Query: {
    me: (_: unknown, __: unknown, ctx: Context) => services.auth.request('GET', '/auth/me', requireAuth(ctx)),

    tasks: (_: unknown, a: { date: string; sort?: string }, ctx: Context) =>
      services.task.request('GET', `/tasks${q({ date: a.date, sort: a.sort })}`, requireAuth(ctx)),

    diaryEntries: (_: unknown, a: { date?: string; tag?: string }, ctx: Context) =>
      services.diary.request('GET', `/entries${q({ date: a.date, tag: a.tag })}`, requireAuth(ctx)),

    // Aggregator: параллельные запросы в два сервиса и сборка сводки
    daySummary: async (_: unknown, a: { date: string }, ctx: Context) => {
      const userId = requireAuth(ctx);
      const [tasks, entries] = await Promise.all([
        services.task.request<Task[]>('GET', `/tasks${q({ date: a.date })}`, userId),
        services.diary.request<unknown[]>('GET', `/entries${q({ date: a.date })}`, userId),
      ]);
      const count = (s: string) => tasks.filter((t) => t.status === s).length;
      const active = tasks.length - count('CANCELLED');
      return {
        date: a.date,
        total: tasks.length,
        done: count('DONE'),
        planned: count('PLANNED'),
        inProgress: count('IN_PROGRESS'),
        cancelled: count('CANCELLED'),
        completionPercent: active ? Math.round((count('DONE') / active) * 100) : 0,
        tasks,
        entries,
      };
    },
  },

  Mutation: {
    register: (_: unknown, a: object) => services.auth.request('POST', '/auth/register', undefined, a),
    login: (_: unknown, a: object) => services.auth.request('POST', '/auth/login', undefined, a),

    createTask: (_: unknown, a: { input: object }, ctx: Context) =>
      services.task.request('POST', '/tasks', requireAuth(ctx), a.input),
    updateTask: (_: unknown, a: { id: string; input: object }, ctx: Context) =>
      services.task.request('PATCH', `/tasks/${encodeURIComponent(a.id)}`, requireAuth(ctx), a.input),
    moveTask: (_: unknown, a: { id: string; date: string }, ctx: Context) =>
      services.task.request('PATCH', `/tasks/${encodeURIComponent(a.id)}`, requireAuth(ctx), {
        date: a.date,
        status: 'PLANNED',
      }),
    deleteTask: async (_: unknown, a: { id: string }, ctx: Context) =>
      (await services.task.request<{ deleted: boolean }>('DELETE', `/tasks/${encodeURIComponent(a.id)}`, requireAuth(ctx)))
        .deleted,

    createDiaryEntry: (_: unknown, a: { input: object }, ctx: Context) =>
      services.diary.request('POST', '/entries', requireAuth(ctx), a.input),
    updateDiaryEntry: (_: unknown, a: { id: string; input: object }, ctx: Context) =>
      services.diary.request('PATCH', `/entries/${encodeURIComponent(a.id)}`, requireAuth(ctx), a.input),
    deleteDiaryEntry: async (_: unknown, a: { id: string }, ctx: Context) =>
      (await services.diary.request<{ deleted: boolean }>('DELETE', `/entries/${encodeURIComponent(a.id)}`, requireAuth(ctx)))
        .deleted,
  },
};

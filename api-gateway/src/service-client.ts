import { GraphQLError } from 'graphql';

// HTTP-клиент внутреннего сервиса. Экземпляры создаются один раз (Singleton на сервис)
export class ServiceClient {
  constructor(private readonly baseUrl: string) {}

  async request<T>(method: string, path: string, userId?: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(this.baseUrl + path, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new GraphQLError('Сервис временно недоступен', { extensions: { code: 'SERVICE_UNAVAILABLE' } });
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      const code = res.status === 401 ? 'UNAUTHENTICATED' : res.status === 404 ? 'NOT_FOUND' : 'BAD_REQUEST';
      throw new GraphQLError(data.error || `Ошибка ${res.status}`, { extensions: { code } });
    }
    return data as T;
  }
}

export const services = {
  auth: new ServiceClient(process.env.AUTH_URL || 'http://localhost:4001'),
  task: new ServiceClient(process.env.TASK_URL || 'http://localhost:4002'),
  diary: new ServiceClient(process.env.DIARY_URL || 'http://localhost:4003'),
};

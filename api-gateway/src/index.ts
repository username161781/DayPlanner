import { readFileSync } from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { resolvers, Context } from './resolvers';

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const typeDefs = readFileSync(path.join(__dirname, 'schema.graphql'), 'utf8');

// Проверка JWT: из заголовка Authorization извлекается id пользователя
function userFromAuthHeader(header?: string): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as { sub: string };
    return payload.sub;
  } catch {
    return null;
  }
}

async function main() {
  const server = new ApolloServer<Context>({ typeDefs, resolvers });
  await server.start();

  const app = express();
  app.get('/health', (_req, res) => res.json({ service: 'api-gateway', status: 'up' }));
  app.use(
    '/graphql',
    cors(),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => ({ userId: userFromAuthHeader(req.headers.authorization) }),
    })
  );
  app.listen(PORT, () => console.log(`api-gateway: http://localhost:${PORT}/graphql`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { Router } from 'express';
import { list, create, update, remove } from '../controllers/entry.controller';
import { requireUser } from '../middleware/require-user';

export const entryRouter = Router();
entryRouter.use(requireUser);
entryRouter.get('/', list);
entryRouter.post('/', create);
entryRouter.patch('/:id', update);
entryRouter.delete('/:id', remove);

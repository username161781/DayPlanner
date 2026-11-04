import { Router } from 'express';
import { list, create, update, remove } from '../controllers/task.controller';
import { requireUser } from '../middleware/require-user';

export const taskRouter = Router();
taskRouter.use(requireUser);
taskRouter.get('/', list);
taskRouter.post('/', create);
taskRouter.patch('/:id', update);
taskRouter.delete('/:id', remove);

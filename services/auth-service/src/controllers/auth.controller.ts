import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model';
import { userView } from '../views/user.view';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function issueToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' });
}

// Controller (MVC): регистрация, вход, профиль
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password, name } = req.body ?? {};
    if (!EMAIL_RE.test(email ?? '') || (password ?? '').length < 6 || !name) {
      return res.status(400).json({ error: 'Некорректные данные: e-mail, имя и пароль от 6 символов' });
    }
    if (await User.exists({ email: email.toLowerCase() })) {
      return res.status(409).json({ error: 'Пользователь с таким e-mail уже существует' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, name, passwordHash });
    res.status(201).json({ token: issueToken(String(user._id)), user: userView(user) });
  } catch (e) {
    next(e);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body ?? {};
    const user = await User.findOne({ email: String(email ?? '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password ?? '', user.passwordHash))) {
      return res.status(401).json({ error: 'Неверный e-mail или пароль' });
    }
    res.json({ token: issueToken(String(user._id)), user: userView(user) });
  } catch (e) {
    next(e);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.header('x-user-id'));
    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(userView(user));
  } catch (e) {
    next(e);
  }
}

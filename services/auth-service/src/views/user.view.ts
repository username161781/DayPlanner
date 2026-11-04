import { UserDoc } from '../models/user.model';

// View (MVC) / DTO: что уходит наружу — без passwordHash
export function userView(u: UserDoc) {
  return {
    id: String(u._id),
    email: u.email,
    name: u.name,
    createdAt: u.createdAt?.toISOString(),
  };
}

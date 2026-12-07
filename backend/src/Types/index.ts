export type Role = 'admin' | 'editor';
export type ContentStatus = 'draft' | 'review' | 'published' | 'archived';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

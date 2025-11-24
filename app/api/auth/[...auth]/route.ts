import { auth } from '@/lib/auth/better-auth.config';

// Better Auth expects standard fetch Request/Response
export const GET = (req: Request) => auth.handler(req);
export const POST = (req: Request) => auth.handler(req);
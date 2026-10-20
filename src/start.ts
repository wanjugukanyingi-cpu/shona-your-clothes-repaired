import { createStart } from '@tanstack/react-start';
import { attachToken } from '@/lib/auth-token';
export const startInstance = createStart(() => ({ functionMiddleware: [attachToken] }));
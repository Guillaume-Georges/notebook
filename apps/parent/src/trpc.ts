import type { AppRouter } from '@liaison/api';
import type { inferRouterOutputs } from '@trpc/server';
import { createTRPCReact } from '@trpc/react-query';

export const trpc = createTRPCReact<AppRouter>();

type RouterOutputs = inferRouterOutputs<AppRouter>;
export type ParentMe = RouterOutputs['parent']['me'];
export type FamilyPreview = RouterOutputs['onboarding']['verifyOtp'];

import { QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { Router } from "../server/router";

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });

export const trpc = createTRPCOptionsProxy<Router>({ client: createTRPCClient({ links: [httpBatchLink({ url: "/api/trpc" })] }), queryClient });

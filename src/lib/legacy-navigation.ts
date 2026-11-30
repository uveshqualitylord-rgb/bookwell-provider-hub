import { useMemo } from "react";
import {
  notFound,
  useLocation,
  useNavigate,
  useRouterState,
  useRouter as useTanStackRouter,
} from "@tanstack/react-router";

export { notFound };

export function useRouter() {
  const navigate = useNavigate({ from: "/" });
  const router = useTanStackRouter();

  return {
    push: (to: string) => navigate({ to: to as never }),
    replace: (to: string) => navigate({ to: to as never, replace: true }),
    refresh: () => router.invalidate(),
  };
}

export function useSearchParams() {
  const { searchStr } = useLocation();
  return useMemo(() => new URLSearchParams(searchStr), [searchStr]);
}

export function usePathname() {
  return useLocation().pathname;
}

export function useParams<T extends Record<string, unknown>>() {
  const params = useRouterState({ select: (state) => state.matches.at(-1)?.params ?? {} });
  return params as T;
}
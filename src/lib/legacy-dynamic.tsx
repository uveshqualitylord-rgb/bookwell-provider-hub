import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";

interface DynamicOptions {
  ssr?: boolean;
  loading?: () => ReactNode;
}

export default function dynamic<P extends object>(
  loader: () => Promise<{ default: ComponentType<P> }>,
  options: DynamicOptions = {},
): ComponentType<P> {
  const LazyComponent = lazy(loader);

  return function DynamicComponent(props: P) {
    const fallback = options.loading?.() ?? null;
    const content = (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    );

    return options.ssr === false ? <ClientOnly fallback={fallback}>{content}</ClientOnly> : content;
  };
}
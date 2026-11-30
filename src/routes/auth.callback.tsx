import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/auth/callback")({
  head: () => routeMetadata(
    "Confirm your BookNest account",
    "Finish confirming your BookNest account securely."
  ),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Finishing account confirmation…");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    const finish = async () => {
      const currentUrl = new URL(window.location.href);
      const providerError = currentUrl.searchParams.get("error_description") ?? currentUrl.searchParams.get("error");
      if (providerError) {
        if (active) {
          setFailed(true);
          setMessage("This confirmation link is invalid or has expired. Sign in or request a new link.");
        }
        return;
      }

      const code = currentUrl.searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          const { data } = await supabase.auth.getSession();
          if (!data.session) {
            if (active) {
              setFailed(true);
              setMessage("This confirmation link is invalid or has expired. Sign in or request a new link.");
            }
            return;
          }
        }
      }

      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        if (active) {
          setFailed(true);
          setMessage("Your account is confirmed. Sign in to continue.");
        }
        return;
      }

      if (!active) return;
      const requestedPath = currentUrl.searchParams.get("next");
      const nextUrl = requestedPath ? new URL(requestedPath, currentUrl.origin) : null;
      const destination = nextUrl?.origin === currentUrl.origin && requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/";
      await navigate({ to: destination as never, replace: true });
    };

    void finish().catch(() => {
      if (active) {
        setFailed(true);
        setMessage("We could not confirm this account. Please try signing in again.");
      }
    });

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-foreground">{failed ? "Confirmation needed" : "BookNest"}</h1>
        <p className="mt-3 text-sm text-muted-foreground" role={failed ? "alert" : undefined}>{message}</p>
        {failed && (
          <Link to="/sign-up-login-screen" className="mt-6 inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            Go to sign in
          </Link>
        )}
      </section>
    </main>
  );
}
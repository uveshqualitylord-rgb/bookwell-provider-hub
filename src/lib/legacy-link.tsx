import type { AnchorHTMLAttributes } from "react";
import { Link } from "@tanstack/react-router";

type LegacyLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  prefetch?: boolean;
  scroll?: boolean;
};

export default function LegacyLink({ href, prefetch, scroll: _scroll, target, ...props }: LegacyLinkProps) {
  return (
    <Link
      to={href as never}
      {...(prefetch ? { preload: "intent" as const } : {})}
      {...(target ? { target } : {})}
      {...props}
    />
  );
}
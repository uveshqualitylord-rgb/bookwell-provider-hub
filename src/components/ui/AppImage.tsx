import { useEffect, useState } from "react";
import noImageAsset from "@/assets/no_image.png.asset.json";

interface AppImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  width?: number;
  height?: number;
  priority?: boolean;
  quality?: number;
  placeholder?: "blur" | "empty";
  blurDataURL?: string;
  fill?: boolean;
  sizes?: string;
  fallbackSrc?: string;
  unoptimized?: boolean;
}

function safeSource(source: string | undefined, fallback: string) {
  if (!source) return fallback;
  if (source.startsWith("/") || source.startsWith("blob:") || source.startsWith("data:image/")) {
    return source;
  }

  try {
    const url = new URL(source);
    const allowed =
      url.protocol === "https:" &&
      (url.hostname.endsWith(".supabase.co") ||
        url.hostname.endsWith(".lovable.app") ||
        url.hostname.endsWith(".lovable.dev"));
    return allowed ? source : fallback;
  } catch {
    return fallback;
  }
}

export default function AppImage({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
  loading = "lazy",
  fill = false,
  fallbackSrc = noImageAsset.url,
  onError,
  ...props
}: AppImageProps) {
  const [imageSrc, setImageSrc] = useState(() => safeSource(src, fallbackSrc));

  useEffect(() => {
    setImageSrc(safeSource(src, fallbackSrc));
  }, [src, fallbackSrc]);

  const image = (
    <img
      {...props}
      src={imageSrc}
      alt={alt ?? ""}
      width={fill ? undefined : width ?? 400}
      height={fill ? undefined : height ?? 300}
      loading={priority ? "eager" : loading}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={fill ? `absolute inset-0 h-full w-full ${className ?? ""}` : className}
      onError={(event) => {
        onError?.(event);
        if (imageSrc !== fallbackSrc) setImageSrc(fallbackSrc);
      }}
    />
  );

  return fill ? <div className="relative h-full w-full">{image}</div> : image;
}
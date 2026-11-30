import appLogoAsset from "@/assets/app_logo.png.asset.json";
import AppImage from "./AppImage";

interface AppLogoProps {
  src?: string;
  size?: number;
  className?: string;
  onClick?: () => void;
}

export default function AppLogo({ src = appLogoAsset.url, size = 40, className, onClick }: AppLogoProps) {
  return (
    <span className={className} onClick={onClick}>
      <AppImage
        src={src}
        alt="BookNest"
        width={size}
        height={size}
        className="block shrink-0 object-contain"
        priority
      />
    </span>
  );
}
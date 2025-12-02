import { cn } from "@/lib/utils";

interface DexxterLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export function DexxterLogo({ className, size = "md", showText = true }: DexxterLogoProps) {
  const sizes = {
    sm: { svg: "w-8 h-8", text: "text-xl" },
    md: { svg: "w-10 h-10", text: "text-2xl" },
    lg: { svg: "w-14 h-14", text: "text-3xl" },
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className={cn("relative", sizes[size].svg)}>
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="logoGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(270, 95%, 60%)" />
              <stop offset="50%" stopColor="hsl(280, 90%, 50%)" />
              <stop offset="100%" stopColor="hsl(290, 85%, 40%)" />
            </linearGradient>
            <linearGradient id="logoGradient2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="hsl(270, 100%, 70%)" />
              <stop offset="100%" stopColor="hsl(300, 90%, 55%)" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          <rect
            x="4"
            y="4"
            width="40"
            height="40"
            rx="10"
            fill="url(#logoGradient1)"
            filter="url(#glow)"
          />
          
          <rect
            x="6"
            y="6"
            width="36"
            height="36"
            rx="8"
            fill="none"
            stroke="url(#logoGradient2)"
            strokeWidth="1.5"
            opacity="0.6"
          />
          
          <path
            d="M14 14 L14 34 L22 34 C28 34 32 30 32 24 C32 18 28 14 22 14 Z"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          <circle cx="34" cy="14" r="3" fill="white" opacity="0.9" />
          
          <path
            d="M30 30 L36 36"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M36 30 L30 36"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />
        </svg>
      </div>
      {showText && (
        <span className={cn(
          "font-bold tracking-tight bg-gradient-to-r from-primary via-purple-400 to-primary bg-clip-text text-transparent",
          sizes[size].text
        )}>
          XZOD MOD
        </span>
      )}
    </div>
  );
}

import { Flame } from "lucide-react";

interface StreakCounterProps {
  streak: number;
  size?: "sm" | "md" | "lg";
}

export function StreakCounter({ streak, size = "md" }: StreakCounterProps) {
  const sizeClasses = {
    sm: { container: "gap-1", icon: "h-4 w-4", text: "text-sm" },
    md: { container: "gap-1.5", icon: "h-5 w-5", text: "text-base" },
    lg: { container: "gap-2", icon: "h-6 w-6", text: "text-lg" },
  };

  const config = sizeClasses[size];
  const isActive = streak > 0;

  return (
    <div 
      className={`flex items-center ${config.container}`}
      data-testid="streak-counter"
    >
      <div className={`relative ${isActive ? "animate-pulse" : ""}`}>
        <Flame
          className={`${config.icon} ${
            isActive
              ? "text-orange-500 drop-shadow-[0_0_6px_rgba(249,115,22,0.5)]"
              : "text-muted-foreground"
          }`}
        />
      </div>
      <span className={`font-bold ${config.text} ${isActive ? "text-orange-500" : "text-muted-foreground"}`}>
        {streak}
      </span>
      <span className={`${config.text} text-muted-foreground hidden sm:inline`}>
        day{streak !== 1 ? "s" : ""}
      </span>
    </div>
  );
}

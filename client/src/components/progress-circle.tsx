interface ProgressCircleProps {
  progress: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  strokeWidth?: number;
  className?: string;
}

const sizeMap = {
  sm: { size: 48, stroke: 4, fontSize: "text-xs" },
  md: { size: 80, stroke: 6, fontSize: "text-base" },
  lg: { size: 120, stroke: 8, fontSize: "text-xl" },
};

export function ProgressCircle({
  progress,
  size = "md",
  showLabel = true,
  strokeWidth,
  className = "",
}: ProgressCircleProps) {
  const config = sizeMap[size];
  const actualStroke = strokeWidth ?? config.stroke;
  const radius = (config.size - actualStroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg
        width={config.size}
        height={config.size}
        className="transform -rotate-90"
      >
        <circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={actualStroke}
          className="text-muted/30"
        />
        <circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={actualStroke}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="text-primary transition-all duration-500 ease-out"
        />
      </svg>
      {showLabel && (
        <span className={`absolute ${config.fontSize} font-semibold`}>
          {Math.round(progress)}%
        </span>
      )}
    </div>
  );
}

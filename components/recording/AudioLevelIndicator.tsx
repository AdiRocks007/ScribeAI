'use client';

/**
 * AudioLevelIndicator Component
 * Visual feedback for microphone audio level
 */

interface AudioLevelIndicatorProps {
  level: number; // 0-100
  isRecording?: boolean;
}

export function AudioLevelIndicator({
  level,
  isRecording = true,
}: AudioLevelIndicatorProps) {
  if (!isRecording) {
    return null;
  }

  // Calculate number of active bars (out of 10)
  const totalBars = 10;
  const activeBars = Math.ceil((level / 100) * totalBars);

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 dark:text-gray-400">Level:</span>
      <div className="flex items-center gap-1">
        {Array.from({ length: totalBars }).map((_, index) => {
          const isActive = index < activeBars;
          const isHigh = index >= totalBars * 0.7;
          
          return (
            <div
              key={index}
              className={`
                w-1 h-4 rounded-full transition-all
                ${isActive
                  ? isHigh
                    ? 'bg-red-500'
                    : 'bg-green-500'
                  : 'bg-gray-300 dark:bg-gray-700'
                }
              `}
            />
          );
        })}
      </div>
      <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums w-8">
        {Math.round(level)}%
      </span>
    </div>
  );
}


import { MinusIcon, PlusIcon } from "lucide-react";
import React from "react";

interface IncDecRatingProps {
  value: number | null;
  readOnly?: boolean;
  isLoading?: boolean;
  onChange?: ((value: number | null) => void) | undefined;
}

const IncDecRating: React.FC<IncDecRatingProps> = ({
  value,
  readOnly = true,
  isLoading = false,
  onChange,
}) => {
  const handleClick = (increment: boolean) => {
    if (readOnly || !onChange || isLoading) return;
    onChange((value ?? 0) + (increment ? 1 : -1));
  };

  const getValueColor = () => {
    if (value === null) return "text-content-faint";
    if (value > 0) return "text-green-500";
    if (value < 0) return "text-red-500";
    return "text-content-faint";
  };

  return (
    <div className="flex items-center">
      <button
        onClick={() => handleClick(false)}
        className={`relative size-4 shrink-0 ${readOnly || isLoading ? "" : "transition-transform hover:scale-110"} ${readOnly ? "cursor-default" : ""} ${isLoading ? "opacity-50" : ""} ${value === null || value >= 0 ? "text-content-faint" : "text-red-500"}`}
        disabled={readOnly || isLoading}
        aria-label="Decrement rating"
      >
        <MinusIcon className="size-full" />
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="loading size-3 loading-spinner"></div>
          </div>
        )}
      </button>
      <span
        className={`text-sm font-medium ${getValueColor()} ${isLoading ? "opacity-50" : ""}`}
      >
        {value === null ? "—" : value}
      </span>
      <button
        onClick={() => handleClick(true)}
        className={`relative size-4 shrink-0 ${readOnly || isLoading ? "" : "transition-transform hover:scale-110"} ${readOnly ? "cursor-default" : ""} ${isLoading ? "opacity-50" : ""} ${value === null || value <= 0 ? "text-content-faint" : "text-green-500"}`}
        disabled={readOnly || isLoading}
        aria-label="Increment rating"
      >
        <PlusIcon className="size-full" />
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="loading size-3 loading-spinner"></div>
          </div>
        )}
      </button>
    </div>
  );
};

export default IncDecRating;

import { CirclePlusIcon, StarIcon } from "lucide-react";
import React, { useState } from "react";

interface StarRatingProps {
  value: number | null;
  maxStars: number;
  starShape?: "circle" | "fat star" | undefined;
  readOnly?: boolean;
  isLoading?: boolean;
  onChange?: ((value: number | null) => void) | undefined;
}

const StarRating: React.FC<StarRatingProps> = ({
  value,
  maxStars,
  starShape = "fat star",
  readOnly = true,
  isLoading = false,
  onChange,
}) => {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const [loadingValue, setLoadingValue] = useState<number | null>(null);

  const handleStarClick = (rating: number) => {
    if (readOnly || !onChange || isLoading) return;
    setHoverValue(null);
    setLoadingValue(rating);
    // If clicking the same rating, clear it
    onChange(rating === value ? null : rating);
  };

  const handleStarHover = (rating: number | null) => {
    if (readOnly || isLoading) return;
    setHoverValue(rating);
  };

  const displayValue = isLoading
    ? (loadingValue ?? 0)
    : (hoverValue ?? value ?? 0);

  const RatingIcon = starShape === "circle" ? CirclePlusIcon : StarIcon;

  return (
    <div className="flex items-center">
      {Array.from({ length: maxStars }, (_, i) => i + 1).map((rating) => (
        <button
          key={rating}
          onClick={() => handleStarClick(rating)}
          onMouseEnter={() => handleStarHover(rating)}
          onMouseLeave={() => handleStarHover(null)}
          className={`relative h-5 w-6 shrink-0 pr-1 ${hoverValue !== null ? "opacity-50" : ""} ${readOnly || isLoading ? "" : "transition-transform hover:scale-110"} ${readOnly ? "cursor-default" : ""} ${isLoading ? "opacity-50" : ""} ${rating <= displayValue ? "text-yellow-400" : "text-content-faint"}`}
          disabled={readOnly || isLoading}
          aria-label={`Rate ${rating} out of ${maxStars} stars`}
        >
          <RatingIcon
            className="size-full"
            fill={
              rating <= displayValue && starShape !== "circle"
                ? "currentColor"
                : "none"
            }
          />
          {isLoading && rating === value && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="loading size-3 loading-spinner"></div>
            </div>
          )}
        </button>
      ))}
      <span className="ml-1 w-7 text-right text-sm text-content-muted">
        {displayValue || "—"}/{maxStars}
      </span>
    </div>
  );
};

export default StarRating;

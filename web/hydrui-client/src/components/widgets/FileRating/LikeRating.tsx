import { HeartIcon } from "lucide-react";
import React from "react";

interface LikeRatingProps {
  value: boolean | null;
  readOnly?: boolean;
  isLoading?: boolean;
  onChange?: ((value: boolean | null) => void) | undefined;
}

const LikeRating: React.FC<LikeRatingProps> = ({
  value,
  readOnly = true,
  isLoading = false,
  onChange,
}) => {
  const handleClick = () => {
    if (readOnly || !onChange || isLoading) return;
    // Toggle between true/false/null
    if (value === null) {
      onChange(true);
    } else if (value === true) {
      onChange(false);
    } else {
      onChange(null);
    }
  };

  const getLikeColor = () => {
    if (value === null) return "text-content-faint";
    if (value === true) return "text-red-500";
    return "text-info";
  };

  return (
    <button
      onClick={handleClick}
      className={`relative size-5 shrink-0 ${getLikeColor()} ${readOnly || isLoading ? "" : "transition-transform hover:scale-110"} ${readOnly ? "cursor-default" : ""} ${isLoading ? "opacity-50" : ""}`}
      disabled={readOnly || isLoading}
      aria-label={value === null ? "Not rated" : value ? "Liked" : "Disliked"}
    >
      {value === null ? (
        <HeartIcon className="size-full" />
      ) : (
        <HeartIcon fill="currentColor" className="size-full" />
      )}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="loading size-3 loading-spinner"></div>
        </div>
      )}
    </button>
  );
};

export default LikeRating;

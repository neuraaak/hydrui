import React, { useMemo } from "react";

import { usePreferencesStore } from "@/store/preferencesStore";
import { defaultUnnamespacedColor, namespaceColor } from "@/utils/tagColors";

interface TagLabelProps {
  tag: string;
  selected?: boolean;
  className?: string;
}

// A selected tag is on a solid accent background.
const SELECTED_COLOR = "var(--color-on-accent)";

const TagLabel: React.FC<TagLabelProps> = React.memo(function TagLabel({
  tag,
  selected = false,
  className = "",
}: TagLabelProps) {
  const { tagColors } = usePreferencesStore();

  const { displayText, color } = useMemo(() => {
    // Handle empty tag case
    if (!tag) {
      return {
        displayText: "",
        color: defaultUnnamespacedColor(tagColors),
      };
    }

    // Check for colon to determine if namespaced
    const colonIndex = tag.indexOf(":");

    // If no colon, it's an unnamespaced tag
    if (colonIndex === -1) {
      const baseColor = defaultUnnamespacedColor(tagColors);
      return {
        displayText: tag,
        color: selected ? SELECTED_COLOR : baseColor,
      };
    }

    // Get the namespace (part before the colon)
    const namespace = tag.substring(tag.startsWith("-") ? 1 : 0, colonIndex);

    // If empty namespace (tag starts with colon), remove the colon and treat as unnamespaced
    if (namespace === "") {
      const baseColor = defaultUnnamespacedColor(tagColors);
      return {
        displayText: tag.substring(1), // Remove the leading colon
        color: selected ? SELECTED_COLOR : baseColor,
      };
    }

    // Otherwise, it's a namespaced tag
    const baseColor = namespaceColor(namespace, tagColors);
    return {
      displayText: tag,
      color: selected ? SELECTED_COLOR : baseColor,
    };
  }, [tag, tagColors, selected]);

  // Don't render anything for empty tags
  if (!displayText) {
    return null;
  }

  return (
    <span className={className} style={{ color }}>
      {displayText}
    </span>
  );
});

export default TagLabel;

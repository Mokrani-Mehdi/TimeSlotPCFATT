import React from "react";
import { Clock, X } from "lucide-react";

// Moved above the component so it's in scope before the function body executes
const baseStyle: React.CSSProperties = {
  width: "40px",
  height: "40px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid #e0e0e0",
  borderRadius: "4px",
  transition: "all 0.2s",
};

const COLOR_MAP: Record<string, string> = {
  green: "#10b981",
  gray:  "#9ca3af",
  red:   "#dc2626",
};

interface DayCellProps {
  status: "green" | "gray" | "red";
  isOperational: boolean;
  onClick: () => void;
  disabled?: boolean;
}

const DayCell: React.FC<DayCellProps> = ({
  status,
  isOperational,
  onClick,
  disabled = false,
}) => {
  if (!isOperational) {
    return (
      <div
        className="day-cell inactive"
        style={{
          ...baseStyle,
          backgroundColor: "#f9fafb",
          color: "#9ca3af",
        }}
      >
        <X size={16} />
      </div>
    );
  }

  if (disabled) {
    return (
      <div
        className="day-cell disabled"
        style={{ ...baseStyle, opacity: 0.4 }}
      />
    );
  }

  return (
    <button
      onClick={onClick}
      className={`day-cell day-cell--${status}`}
      style={{
        ...baseStyle,
        backgroundColor: "white",
        cursor: "pointer",
      }}
    >
      <Clock size={16} style={{ color: COLOR_MAP[status] }} />
    </button>
  );
};

export default DayCell;
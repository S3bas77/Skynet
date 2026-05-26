import React, { type JSX } from "react";

type CardPadding = "none" | "sm" | "md" | "lg";

interface CardProps {
  children: React.ReactNode;
  padding?: CardPadding;
  shadow?: boolean;
  border?: boolean;
  rounded?: boolean;
  className?: string;
  onClick?: () => void;
  /** Renders the card as a specific HTML element */
  as?: keyof JSX.IntrinsicElements;
}

const paddingStyles: Record<CardPadding, string> = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-6",
};

export const Card: React.FC<CardProps> = ({
  children,
  padding = "md",
  shadow = true,
  border = true,
  rounded = true,
  className = "",
  onClick,
  as: Tag = "div",
}) => {
  return (
    <Tag
      onClick={onClick}
      className={[
        "bg-white",
        rounded ? "rounded-xl" : "",
        border ? "border border-slate-200" : "",
        shadow ? "shadow-sm" : "",
        paddingStyles[padding],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </Tag>
  );
};
// ── Convenience sub-components ──────────────────────────────────────────────

interface CardHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  subtitle,
  action,
  className = "",
}) => (
  <div className={`flex items-start justify-between gap-4 mb-4 ${className}`}>
    <div>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
}

export const CardFooter: React.FC<CardFooterProps> = ({
  children,
  className = "",
}) => (
  <div
    className={`mt-4 pt-4 border-t border-slate-100 flex items-center justify-end gap-3 ${className}`}
  >
    {children}
  </div>
);

export default Card;
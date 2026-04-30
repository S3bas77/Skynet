import React from "react";

type InputSize = "sm" | "md" | "lg";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: InputSize;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  error?: boolean;
}

const sizeStyles: Record<InputSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-3 py-2 text-sm",
  lg: "px-4 py-3 text-base",
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      inputSize = "md",
      leftAddon,
      rightAddon,
      error = false,
      disabled,
      className = "",
      ...props
    },
    ref
  ) => {
    return (
      <div className="relative flex items-center">
        {leftAddon && (
          <div className="absolute left-3 flex items-center pointer-events-none text-gray-400">
            {leftAddon}
          </div>
        )}
        <input
          ref={ref}
          disabled={disabled}
          className={[
            "w-full rounded-lg border bg-white",
            "text-gray-900 placeholder-gray-400",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-offset-0",
            "disabled:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400",
            error
              ? "border-red-400 focus:ring-red-400 focus:border-red-400"
              : "border-gray-300 focus:ring-indigo-500 focus:border-indigo-500",
            sizeStyles[inputSize],
            leftAddon ? "pl-9" : "",
            rightAddon ? "pr-9" : "",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />
        {rightAddon && (
          <div className="absolute right-3 flex items-center text-gray-400">
            {rightAddon}
          </div>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
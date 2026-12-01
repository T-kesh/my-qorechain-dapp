import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "subtle";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  iconRight,
  disabled,
  className = "",
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-1 focus:ring-qore-blue/50 disabled:opacity-50 disabled:pointer-events-none rounded-md select-none";

  const sizeStyles = {
    sm: "px-2.5 py-1 text-xs gap-1.5 h-7",
    md: "px-3.5 py-1.5 text-xs sm:text-sm gap-2 h-9",
    lg: "px-5 py-2.5 text-sm gap-2.5 h-11",
  };

  const variantStyles = {
    primary:
      "bg-qore-blue hover:bg-blue-600 text-white shadow-sm border border-blue-500/20 active:translate-y-[0.5px]",
    secondary:
      "bg-charcoal-800 hover:bg-charcoal-750 text-zinc-200 border border-charcoal-700 hover:border-charcoal-600 active:bg-charcoal-700",
    ghost:
      "text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-800/60 border border-transparent",
    danger:
      "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30",
    subtle:
      "bg-charcoal-850 hover:bg-charcoal-800 text-zinc-300 border border-charcoal-750",
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin h-3.5 w-3.5 text-current flex-shrink-0"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v8H4z"
          />
        </svg>
      ) : (
        icon && <span className="flex-shrink-0">{icon}</span>
      )}
      <span>{children}</span>
      {!loading && iconRight && <span className="flex-shrink-0">{iconRight}</span>}
    </button>
  );
}

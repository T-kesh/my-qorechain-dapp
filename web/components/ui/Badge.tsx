import React from "react";
import { Severity } from "../types";

interface BadgeProps {
  children: React.ReactNode;
  variant?: Severity | "neutral" | "success" | "warning" | "danger" | "brand";
  size?: "sm" | "md";
  className?: string;
  dot?: boolean;
}

export function Badge({
  children,
  variant = "neutral",
  size = "md",
  className = "",
  dot = false,
}: BadgeProps) {
  const variantStyles: Record<string, { bg: string; text: string; border: string; dotColor: string }> = {
    critical: {
      bg: "bg-red-500/10",
      text: "text-red-400",
      border: "border-red-500/20",
      dotColor: "bg-red-400",
    },
    high: {
      bg: "bg-orange-500/10",
      text: "text-orange-400",
      border: "border-orange-500/20",
      dotColor: "bg-orange-400",
    },
    medium: {
      bg: "bg-amber-500/10",
      text: "text-amber-400",
      border: "border-amber-500/20",
      dotColor: "bg-amber-400",
    },
    low: {
      bg: "bg-sky-500/10",
      text: "text-sky-400",
      border: "border-sky-500/20",
      dotColor: "bg-sky-400",
    },
    info: {
      bg: "bg-zinc-500/10",
      text: "text-zinc-400",
      border: "border-zinc-500/20",
      dotColor: "bg-zinc-400",
    },
    neutral: {
      bg: "bg-charcoal-800",
      text: "text-zinc-300",
      border: "border-charcoal-700",
      dotColor: "bg-zinc-400",
    },
    success: {
      bg: "bg-emerald-500/10",
      text: "text-emerald-400",
      border: "border-emerald-500/20",
      dotColor: "bg-emerald-400",
    },
    warning: {
      bg: "bg-amber-500/10",
      text: "text-amber-400",
      border: "border-amber-500/20",
      dotColor: "bg-amber-400",
    },
    danger: {
      bg: "bg-red-500/10",
      text: "text-red-400",
      border: "border-red-500/20",
      dotColor: "bg-red-400",
    },
    brand: {
      bg: "bg-qore-blue/10",
      text: "text-blue-400",
      border: "border-qore-blue/25",
      dotColor: "bg-blue-400",
    },
  };

  const style = variantStyles[variant] || variantStyles.neutral;
  const sizeClass =
    size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium tracking-wide uppercase rounded-md border ${style.bg} ${style.text} ${style.border} ${sizeClass} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${style.dotColor}`}
        />
      )}
      {children}
    </span>
  );
}

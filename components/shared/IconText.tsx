import React from "react";
import { Check } from "lucide-react";

/*
  IconText: an icon with text next to it. Used for promises, inclusions and trust points.
  - icon: a check by default, or any other icon at ICON_SIZE.sm. Give an icon its own colour class to
    override the tone (e.g. the red cross in the inclusions).
  - tone: 'green' (green icon, body text, default) | 'dark' (homepage hero: green is too faint on the
    sky blue) | 'white' (on photos)
  - size: 'small' (text 14px, default) | 'medium' (text 16px)
  - extra: optional grey text after the main text, which then turns medium weight.
  - as: use 'li' inside a <ul>.
  Icon 16px, 8px between icon and text. Plain bullet lists use list-disc instead.
*/
interface IconTextProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "green" | "dark" | "white";
  size?: "small" | "medium";
  extra?: string;
  as?: "div" | "li";
}
const toneClasses = {
  green: { icon: "text-success", text: "text-body-text" },
  dark: { icon: "text-brand-dark", text: "text-brand-dark" },
  white: { icon: "text-white", text: "text-white" },
};
export function IconText({
  children,
  icon,
  tone = "green",
  size = "small",
  extra,
  as: Tag = "div",
}: IconTextProps) {
  const t = toneClasses[tone];
  return (
    <Tag
      className={`flex items-center gap-2 font-sans ${size === "medium" ? "text-base" : "text-sm"} ${t.text}`}
    >
      <span className={`flex flex-shrink-0 ${t.icon}`}>
        {icon ?? <Check size={16} strokeWidth={2.5} aria-hidden="true" />}
      </span>
      <span className={extra ? "font-medium" : "font-normal"}>
        {children}
        {extra && <span className="font-normal text-text-muted"> {extra}</span>}
      </span>
    </Tag>
  );
}

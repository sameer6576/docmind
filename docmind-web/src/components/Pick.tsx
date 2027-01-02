import type { ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';

/** A select styled as a button, with an icon. */
export function Pick({ icon: Icon, label, value, onChange, children }: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="pick" title={label}>
      <Icon size={16} aria-hidden />
      <span className="sr">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
      <ChevronDown size={14} aria-hidden />
    </label>
  );
}

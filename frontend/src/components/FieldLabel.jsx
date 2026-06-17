import { Label } from './ui/label';

// Terminal-style field label: a `>` prompt followed by a lowercase/snake name.
export default function FieldLabel({ children, htmlFor, className = '' }) {
  return (
    <Label htmlFor={htmlFor} className={`flex items-center gap-1.5 text-muted-foreground ${className}`}>
      <span className="text-primary">&gt;</span>
      <span>{children}</span>
    </Label>
  );
}

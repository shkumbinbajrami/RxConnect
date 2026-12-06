'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = React.ComponentProps<typeof Input> & { label: string; hint?: string };

export function FormField({ label, hint, id, name, type, className, ...props }: Props) {
  const fieldId = id ?? name;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return <div className="space-y-2">
    <Label htmlFor={fieldId}>{label}</Label>
    <div className="relative">
      <Input
        id={fieldId}
        name={name}
        type={isPassword && visible ? 'text' : type}
        aria-describedby={hintId}
        className={`h-11 bg-white px-3 ${isPassword ? 'pr-11' : ''} ${className ?? ''}`}
        {...props}
      />
      {isPassword && <button
        type="button"
        onClick={() => setVisible(!visible)}
        className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>}
    </div>
    {hint && <p id={hintId} className="text-xs text-slate-500">{hint}</p>}
  </div>;
}

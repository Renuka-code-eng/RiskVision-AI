import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap border',
  {
    variants: {
      variant: {
        neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E5EAF1]',
        primary: 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/20',
        cyan: 'bg-[#0891B2]/10 text-[#0891B2] border-[#0891B2]/20',
        positive: 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/20',
        negative: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20',
        warning: 'bg-[#D97706]/10 text-[#D97706] border-[#D97706]/20',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}

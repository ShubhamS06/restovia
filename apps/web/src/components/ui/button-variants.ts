import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva('inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50', {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground hover:opacity-90',
      destructive: 'bg-destructive text-white hover:opacity-90',
      outline: 'border border-border bg-background hover:bg-muted',
      secondary: 'bg-secondary text-secondary-foreground hover:opacity-90',
      ghost: 'hover:bg-muted',
      link: 'text-primary underline-offset-4 hover:underline',
    },
    size: {
      default: 'h-9 rounded-md px-4 text-sm',
      sm: 'h-8 rounded-md px-3 text-xs',
      lg: 'h-10 rounded-lg px-6 text-sm',
      icon: 'size-9 rounded-md',
    },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});

export type ButtonVariants = VariantProps<typeof buttonVariants>;

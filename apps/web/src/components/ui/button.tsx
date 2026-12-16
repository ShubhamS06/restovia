import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { buttonVariants, type ButtonVariants } from './button-variants';
import { cn } from '@/lib/utils';
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonVariants & { asChild?: boolean };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ asChild = false, className, variant, size, ...props }, ref) => {
  const Component = asChild ? Slot : 'button';
  return <Component ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = 'Button';


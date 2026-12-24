import type { SVGProps } from 'react';

/** Restrovia's plate-and-R monogram. Colors stay fixed across tenant themes. */
export function BrandMark({ size = 32, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" {...props}>
    <rect width="40" height="40" rx="12" fill="#10251E" />
    <circle cx="20" cy="20" r="10.1" stroke="#D7B98A" strokeWidth="1.45" />
    <path d="M15.35 28.2V12.15h5.5c3.17 0 4.95 1.72 4.95 4.15 0 2.44-1.78 4.12-4.95 4.12h-5.5m5.13 0 6.1 7.78" stroke="#F7F4ED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M24.65 11.2c.83-2.02 2.67-3.03 4.86-2.87-.32 2.35-1.94 3.78-4.59 4.08" fill="#36D399" />
  </svg>;
}

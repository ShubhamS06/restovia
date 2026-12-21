import type { SVGProps } from 'react';

/** Restrovia's plate-and-flame mark, used consistently in sign-in and workspace navigation. */
export function BrandMark({ size = 32, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" {...props}>
    <rect width="40" height="40" rx="12" fill="currentColor" />
    <path d="M11 25.5h18M14 29h12" stroke="white" strokeWidth="1.7" strokeLinecap="round" opacity=".82" />
    <path d="M13 22a7 7 0 0 1 14 0H13Z" fill="white" />
    <path d="M17 17.5c-1.4-2 .6-3 .1-4.8M21 17c-1.1-2 .8-3.2.5-5M24.5 17.7c-.5-1.5 1-2.7 1.4-3.8" stroke="#F5B74E" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="20" cy="21" r="1.6" fill="#E97A42" />
  </svg>;
}

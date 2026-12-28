import { useEffect, useState } from 'react';
import { apiOrigin } from '@/services/api';
import './user-avatar.css';

type UserAvatarProps = { name: string; imageUrl?: string | null; className?: string; size?: 'small' | 'medium' | 'large' };

export function UserAvatar({ name, imageUrl, className = '', size = 'medium' }: UserAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [imageUrl]);
  const label = name.trim() || 'User';
  const initial = [...label][0]?.toLocaleUpperCase() ?? 'U';
  const src = imageUrl?.startsWith('/') && apiOrigin ? `${apiOrigin}${imageUrl}` : imageUrl;
  const classes = `restro-user-avatar avatar-${size} ${className}`.trim();
  if (src && !imageFailed) return <img className={classes} src={src} alt={`${label} profile`} onError={() => setImageFailed(true)}/>;
  return <span className={classes} role="img" aria-label={`${label} profile`}>{initial}</span>;
}

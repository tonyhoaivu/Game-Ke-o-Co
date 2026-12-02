import { useState } from 'react';
import type { TeamId } from '../types/game';

interface ViewerAvatarProps {
  src?: string;
  name: string;
  team?: TeamId;
  size?: 'sm' | 'md';
}

export function ViewerAvatar({ src, name, team, size = 'sm' }: ViewerAvatarProps) {
  const [failed, setFailed] = useState(false);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?';

  const sizeClass = size === 'md' ? 'w-9 h-9 text-xs' : 'w-7 h-7 text-[11px]';
  const ringClass =
    team === 'blue'
      ? 'ring-1 ring-[#2fd8e6]/70'
      : team === 'pink'
        ? 'ring-1 ring-[#ff4d79]/70'
        : 'ring-1 ring-white/15';

  const fallbackBg =
    team === 'blue'
      ? 'bg-[#2fd8e6]/20 text-[#2fd8e6]'
      : team === 'pink'
        ? 'bg-[#ff4d79]/20 text-[#ff4d79]'
        : 'bg-slate-800 text-slate-200';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`Ảnh đại diện của ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} ${ringClass} rounded-full object-cover shrink-0 bg-slate-900`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} ${ringClass} ${fallbackBg} rounded-full shrink-0 flex items-center justify-center font-display font-bold select-none`}
    >
      {initials}
    </div>
  );
}

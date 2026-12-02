import type { CSSProperties } from 'react';
import type { FloatingParticle } from '../types/game';

interface FloatingParticlesProps {
  particles: FloatingParticle[];
  reducedMotion: boolean;
}

export function FloatingParticles({ particles, reducedMotion }: FloatingParticlesProps) {
  if (reducedMotion || particles.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
      aria-hidden="true"
    >
      {particles.map((particle) => {
        const style: CSSProperties & { '--drift-x'?: string } = {
          left: `${particle.leftPercent}%`,
          bottom: '18%',
          '--drift-x': `${particle.driftX}px`,
        };
        return (
          <span
            key={particle.id}
            style={style}
            className={`animate-float-particle absolute select-none ${
              particle.kind === 'gift' ? 'text-2xl' : 'text-lg'
            }`}
          >
            {particle.emoji}
          </span>
        );
      })}
    </div>
  );
}

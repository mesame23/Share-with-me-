import React from 'react';
import {
  Building2,
  Crown,
  Flame,
  Gamepad2,
  Gem,
  Globe,
  ShieldCheck,
  Star,
} from 'lucide-react';

interface BadgeIconProps {
  icon?: string;
  color?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function renderBadgeGlyph(icon: string | undefined, className: string) {
  switch (icon) {
    case 'crown':
      return <Crown className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
    default:
      return <ShieldCheck className={className} />;
  }
}

export const BadgeIcon: React.FC<BadgeIconProps> = ({
  icon,
  color = '#D4AF37',
  name,
  size = 'sm',
  showLabel = false,
}) => {
  if (!icon) return null;

  const sizeMap = {
    xs: { wrap: 'w-4 h-4', glyph: 'w-2.5 h-2.5' },
    sm: { wrap: 'w-5 h-5', glyph: 'w-3 h-3' },
    md: { wrap: 'w-6 h-6', glyph: 'w-3.5 h-3.5' },
    lg: { wrap: 'w-9 h-9', glyph: 'w-5 h-5' },
  };

  const dims = sizeMap[size];

  return (
    <span
      className="inline-flex items-center gap-1.5 shrink-0 align-middle"
      title={name || 'حساب موثق'}
    >
      <span
        className={`${dims.wrap} rounded-full inline-flex items-center justify-center shrink-0`}
        style={{
          background: `radial-gradient(circle at 30% 30%, ${color}40, ${color}14)`,
          border: `1px solid ${color}99`,
          color,
        }}
      >
        {renderBadgeGlyph(icon, dims.glyph)}
      </span>
      {showLabel && name ? (
        <span className="text-xs font-semibold truncate" style={{ color }}>
          {name}
        </span>
      ) : null}
    </span>
  );
};

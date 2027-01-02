import { useState } from 'react';
import { Crown, Disc3, Flame, Moon } from 'lucide-react';
import { CharacterId } from '../game/types';
import { CHARACTER_PORTRAITS } from '../game/portraits';
import { ROSTER_BY_ID } from '../game/roster';

interface FighterPortraitProps {
  charId: CharacterId;
  className?: string;
  imgClassName?: string;
  showMonogram?: boolean;
}

export function FighterPortrait({
  charId,
  className = '',
  imgClassName = 'object-cover object-top',
  showMonogram = true,
}: FighterPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const info = CHARACTER_PORTRAITS[charId];
  const def = ROSTER_BY_ID[charId];
  const hasImage = Boolean(info.imageUrl) && !imgFailed;

  const MotifIcon =
    info.motif === 'crown'
      ? Crown
      : info.motif === 'disc'
      ? Disc3
      : info.motif === 'moon'
      ? Moon
      : Flame;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(155deg, ${info.gradientFrom} 0%, ${info.gradientTo} 100%)`,
      }}
    >
      {hasImage ? (
        <img
          src={info.imageUrl!}
          alt={`${def.name} portrait`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full ${imgClassName}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center relative">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              background: `radial-gradient(circle at 60% 35%, ${def.accentHex}, transparent 68%)`,
            }}
          />
          <MotifIcon
            className="h-1/2 w-1/2 opacity-30"
            style={{ color: def.accentHex }}
          />
          {showMonogram && (
            <span
              className="font-display absolute font-extrabold tracking-tight text-white/90 drop-shadow-lg"
              style={{ fontSize: 'clamp(1rem, 2.2vw, 2.2rem)' }}
            >
              {info.monogram}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

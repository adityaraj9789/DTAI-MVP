import { useState } from 'react';
import { Coffee, HeartPulse, Pill, Stethoscope, User, Utensils } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
}

function renderFallbackIcon(iconKey: string) {
  switch (iconKey) {
    case 'person':
      return <User className="w-5 h-5" aria-hidden="true" />;
    case 'monitor_heart':
      return <HeartPulse className="w-6 h-6" aria-hidden="true" />;
    case 'local_cafe':
      return <Coffee className="w-6 h-6" aria-hidden="true" />;
    case 'stethoscope':
      return <Stethoscope className="w-6 h-6" aria-hidden="true" />;
    case 'medication':
      return <Pill className="w-6 h-6" aria-hidden="true" />;
    case 'restaurant':
      return <Utensils className="w-6 h-6" aria-hidden="true" />;
    default:
      return <HeartPulse className="w-6 h-6" aria-hidden="true" />;
  }
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'monitor_heart',
  fallbackLabel = 'SwasthyaLink',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-sky-card to-lavender-card text-on-sky-card p-3 text-center ${className}`}
      >
        {renderFallbackIcon(fallbackIcon)}
        <span className="font-label text-label-sm leading-tight">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

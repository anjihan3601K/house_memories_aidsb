import { useState } from 'react';
import { InitialsAvatar } from './InitialsAvatar';

interface ProgressiveImageProps {
  src?: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  fallbackName?: string;
  fallbackSeed?: string;
}

export function ProgressiveImage({
  src,
  alt,
  width = 400,
  height = 500,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  priority = false,
  fallbackName,
  fallbackSeed,
}: ProgressiveImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    if (fallbackName) {
      return (
        <InitialsAvatar
          name={fallbackName}
          seed={fallbackSeed}
          className={`w-full h-full ${className}`}
        />
      );
    }
    return (
      <div
        className={`flex items-center justify-center bg-[#143f4d]/70 text-[#e6d8b9]/70 text-xs font-medium px-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        Photo unavailable
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#133540] ${className}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#194452] via-[#12333e] to-[#234d5b]"
        />
      )}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
        className={`${imgClassName} transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

import * as React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

interface LogoProps {
  width?: number;
  height?: number;
  className?: string;
  variant?: 'default' | 'large' | 'small' | 'hero';
}

export const Logo = ({ 
  width, 
  height, 
  className = "", 
  variant = 'default' 
}: LogoProps) => {
  // Définir les tailles selon la variante
  const sizes = {
    small: { width: 120, height: 48 },
    default: { width: 280, height: 112 },
    large: { width: 350, height: 140 },
    hero: { width: 450, height: 180 }
  };

  const currentSize = sizes[variant];
  const finalWidth = width || currentSize.width;
  const finalHeight = height || currentSize.height;

  return (
    <div className={cn(
      "group relative inline-flex items-center justify-center transition-all duration-500 hover:scale-105",
      variant === 'hero' && "hover:scale-110",
      className
    )}>
      {/* Conteneur principal du logo avec bordure et ombre */}
      <div className={cn(
        "relative z-10 overflow-hidden rounded-2xl bg-white",
        "shadow-lg border border-amber-100/50",
        "transition-all duration-500 ease-out",
        "group-hover:shadow-2xl group-hover:border-amber-200/50"
      )}>
        <Image
          src="/assets/logo-essoukri.jpg"
          alt="ESSOUKRI - Artisans Pâtissiers depuis 1955"
          width={finalWidth}
          height={finalHeight}
          className="object-contain"
          priority
        />
        
        {/* Effet de brillance au survol */}
        <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
        </div>
      </div>
      
      {/* Effet de halo lumineux (en arrière-plan) */}
      <div className={cn(
        "absolute -inset-4 rounded-[3rem] opacity-0 group-hover:opacity-100",
        "bg-amber-400/10",
        "transition-opacity duration-700 ease-out",
        "-z-10 blur-2xl scale-110"
      )} />
    </div>
  );
};

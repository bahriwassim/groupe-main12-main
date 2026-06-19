// hooks/useRenderDebug.ts
'use client';

import { useEffect, useRef } from 'react';

export function useRenderDebug(componentName: string) {
  const renderCount = useRef(0);
  
  useEffect(() => {
    renderCount.current += 1;
    
    if (renderCount.current > 5) {
      console.warn(`⚠️ ${componentName} rendu ${renderCount.current} fois!`);
      
      // Arrêter les rendus excessifs
      if (renderCount.current > 20) {
        console.error(`🚨 ${componentName} rendu trop de fois, vérifiez les dépendances useEffect!`);
        throw new Error(`Too many renders in ${componentName}`);
      }
    }
  });
}
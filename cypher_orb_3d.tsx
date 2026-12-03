/**
 * @file cypher_orb_3d.tsx
 * @description Holographic 3D Kinetic Orb - Powered by the optimized HolographicOrb engine.
 */

import React from 'react';
import { HolographicOrb, HolographicOrbProps, OrbThemeKey } from './holographic_orb';
import { AssistantState } from '../types';

export interface CypherOrb3DProps {
  state: AssistantState;
  onClick?: () => void;
  audioLevel?: number; // 0.0 to 1.0
  gestureEnabled?: boolean;
  theme?: OrbThemeKey;
  onThemeChange?: (theme: OrbThemeKey) => void;
  className?: string;
}

export const CypherOrb3D: React.FC<CypherOrb3DProps> = ({
  state,
  onClick,
  audioLevel = 0,
  theme = 'amber',
  onThemeChange,
  className = '',
}) => {
  return (
    <HolographicOrb
      state={state}
      isSpeaking={state === 'speaking'}
      isListening={state === 'listening'}
      isThinking={state === 'thinking'}
      audioLevel={audioLevel}
      onOrbClick={onClick}
      theme={theme}
      onThemeChange={onThemeChange}
      className={className}
    />
  );
};

export const UltronOrb3D = CypherOrb3D;
export { HolographicOrb };
export default CypherOrb3D;

import { Component, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { TreeEffectEvent, WeatherMood } from '../../types/domain.ts';
import { formatInrMinor } from '../../utils/format.ts';
import { MoneyTreeScene } from './MoneyTreeScene.tsx';

interface TreeViewportProps {
  seed: number;
  stage: number;
  stageName: string;
  balanceMinor: number;
  weatherMood: WeatherMood;
  reducedMotion: boolean;
  lastEffect: TreeEffectEvent | null;
  onTreeTap: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function StaticFallback({ stage, stageName, balanceMinor }: { stage: number; stageName: string; balanceMinor: number }) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center bg-[var(--color-ivory)] px-6 text-center"
      role="img"
      aria-label={`Money Tree at Stage ${stage} ${stageName}, balance ${formatInrMinor(balanceMinor)}`}
    >
      <div className="mb-4 flex h-28 w-28 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-ivory-deep)]">
        <span className="font-display text-3xl text-[var(--color-forest)]">{stage}</span>
      </div>
      <p className="font-display text-xl text-[var(--color-ink)]">{stageName}</p>
      <p className="mt-2 max-w-xs text-xs text-[var(--color-ink-muted)]">
        Interactive 3D view is unavailable on this device. Balance tracking and growth stages continue normally.
      </p>
    </div>
  );
}

export function TreeViewport({
  seed,
  stage,
  stageName,
  balanceMinor,
  weatherMood,
  reducedMotion,
  lastEffect,
  onTreeTap,
}: TreeViewportProps) {
  const [contextLost, setContextLost] = useState(false);

  const fallback = <StaticFallback stage={stage} stageName={stageName} balanceMinor={balanceMinor} />;

  if (contextLost) return fallback;

  return (
    <div
      className="relative h-full w-full touch-none select-none"
      aria-label={`Interactive 3D Golden Ginkgo Money Tree at Stage ${stage} ${stageName}. Drag to rotate, pinch or scroll to zoom.`}
    >
      <CanvasErrorBoundary fallback={fallback}>
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          camera={{ fov: 36, near: 0.1, far: 60, position: [3.2, 2.2, 4.6] }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => setContextLost(false);
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <MoneyTreeScene
            seed={seed}
            stage={stage}
            weatherMood={weatherMood}
            reducedMotion={reducedMotion}
            lastEffect={lastEffect}
            onTreeTap={onTreeTap}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}

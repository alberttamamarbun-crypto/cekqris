export interface TiltAngles {
  x: number;
  y: number;
}

export function isTiltPointer(pointerType: string): boolean {
  return pointerType === 'mouse' || pointerType === 'pen';
}

export function canTilt(hoverHover: boolean, pointerFine: boolean, reducedMotion: boolean): boolean {
  return hoverHover && pointerFine && !reducedMotion;
}

export function tiltFromPoint(relativeX: number, relativeY: number): TiltAngles {
  const x = Math.min(1, Math.max(0, relativeX));
  const y = Math.min(1, Math.max(0, relativeY));
  const round = (value: number): number => {
    const rounded = Math.round(value * 100) / 100;
    return rounded === 0 ? 0 : rounded;
  };
  return {
    x: round(-(y - 0.5) * 5),
    y: round((x - 0.5) * 6),
  };
}

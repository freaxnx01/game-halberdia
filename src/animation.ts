export interface Clip { start: number; end: number; frameMs: number }

export interface FramePair { a: number; b: number; mix: number; done: boolean }

export function clipFrame(clip: Clip, elapsedMs: number, loop: boolean): FramePair {
  const count = clip.end - clip.start + 1;
  if (count === 1 || clip.frameMs <= 0) return { a: clip.start, b: clip.start, mix: 0, done: !loop };
  const position = elapsedMs / clip.frameMs;
  if (!loop && position >= count - 1) return { a: clip.end, b: clip.end, mix: 0, done: true };
  const index = Math.floor(position) % count;
  return {
    a: clip.start + index,
    b: clip.start + ((index + 1) % count),
    mix: position - Math.floor(position),
    done: false,
  };
}

/** Moments (seconds) at which a skeletal animation is turned into frames. */
export function sampleTimes(duration: number, stepMs: number, loop: boolean): number[] {
  const steps = Math.max(1, Math.round((duration * 1000) / stepMs));
  return Array.from({ length: loop ? steps : steps + 1 }, (_, i) => (i * duration) / steps);
}

/** With an orthographic camera every unit has the same size on screen, so zoom alone decides. */
export function lodForZoom(viewHeight: number, levels: number): number {
  const level = viewHeight < 9 ? 0 : viewHeight < 16 ? 1 : viewHeight < 26 ? 2 : 3;
  return Math.min(level, levels - 1);
}

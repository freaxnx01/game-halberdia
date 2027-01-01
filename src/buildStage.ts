export const STAGES = 5;

/** 0 = only the foundation, STAGES = complete. */
export function buildStage(work: number, needed: number): number {
  return Math.floor((Math.min(work, needed) * STAGES) / needed);
}

/** Every other citizen is a woman. She does the same work; the simulation knows no difference. */
export const isWoman = (kind: string, id: number): boolean => kind === 'citizen' && id % 2 === 0;

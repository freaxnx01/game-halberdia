/** A click beside an open dialog closes it, like Escape, as long as `may` allows it. */
export function closeBeside(dialog: HTMLDialogElement, may: () => boolean = () => true): void {
  const isBeside = (e: MouseEvent): boolean => {
    const box = dialog.getBoundingClientRect();
    return e.target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
  };
  // whoever marks a text and lets go outside does not want to close it
  let began = false;
  dialog.addEventListener('pointerdown', (e) => { began = isBeside(e); });
  dialog.addEventListener('click', (e) => { if (began && isBeside(e) && may()) dialog.close(); });
}

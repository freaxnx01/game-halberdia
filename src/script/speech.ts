export interface Line { name: string; picture: string; colour: string; text: string }
/** Seconds to look up, and letters one reads in a second. */
const [LEAST, PACE] = [3.5, 14];
const MOST = 12;
export const readingTime = (text: string): number => LEAST + text.length / PACE;

/** What the leaders say, one after the other. */
export class Speech {
  private readonly waiting: Line[] = [];
  private left = 0;
  private readonly box = document.getElementById('speech')!;

  constructor() {
    this.box.addEventListener('click', () => { this.left = 0; this.update(0); this.box.blur(); });
  }

  say(line: Line): void {
    if (this.waiting.length < MOST) this.waiting.push(line);
  }

  /** The time stands still while the game does. */
  update(dt: number): void {
    if ((this.left -= dt) > 0) return;
    const line = this.waiting.shift();
    this.box.hidden = !line;
    if (!line) { this.left = 0; return; }
    this.left = readingTime(line.text);
    const words = Object.assign(document.createElement('span'), { textContent: line.text });
    const name = Object.assign(document.createElement('b'), { textContent: line.name });
    this.box.style.setProperty('--side', line.colour);
    this.box.replaceChildren(...(line.picture ? [Object.assign(document.createElement('img'), { src: line.picture, alt: '' })] : []), name, words);
  }
}

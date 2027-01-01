import { t } from './i18n';
import { sceneAddress, SCENES } from './demo';

/** What the page around a scene can do with it. */
export interface SceneControls {
  at: number;
  /** Everything stands still until then. */
  begin(): void;
  /** Its sound fades away. */
  hush(): void;
  rest(on: boolean): void;
  /** After a click: browsers allow no sound before. */
  wake(): void;
}
/** What a scene tells the page around it. */
export interface Host { ready(scene: SceneControls): void; over(at: number): void }
declare global { interface Window { stage?: Host } }

/** The page around this one, if this one is a scene of the demonstration. */
export function hostOf(): Host | null {
  try { return window.parent !== window ? window.parent.stage ?? null : null; } catch { return null; } // somebody else's page
}

/** Seconds: how long picture and sound fade, and how long a painting is seen at least. */
const [FADE, PAINTED] = [0.9, 2.2];

/**
 * The demonstration over the main menu. Each scene is a page of its own in a frame; this page stays, so that the sound may go on
 * without another click, the buttons never move, and one scene can fade into the next by way of a painting.
 */
export class Stage {
  private at = 0;
  /** Counts the changes: what belongs to an older one is ignored. */
  private turn = 0;
  private scene: SceneControls | null = null;
  private frame: HTMLIFrameElement | null = null;
  private since = 0;
  private resting = false;
  private readonly veil = Object.assign(document.createElement('div'), { className: 'veil' });
  private readonly small = document.createElement('small');
  private readonly title = document.createElement('b');
  private readonly about = document.createElement('span');
  private readonly words = document.createElement('div');
  private readonly pause: HTMLButtonElement;

  constructor(private readonly dialog: HTMLDialogElement, private readonly pictures: string, private readonly ended: () => void) {
    const button = (text: string, act: () => void) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: act });
    this.pause = button(t('Pause'), () => this.rest());
    const ways = document.createElement('div');
    ways.append(button(t('Zurück'), () => this.go(this.at - 1)), this.pause, button(t('Nächste'), () => this.go(this.at + 1)), button(t('Beenden'), () => this.end()));
    this.words.append(this.small, this.title, this.about);
    const bar = document.createElement('footer');
    bar.append(this.words, ways);
    dialog.replaceChildren(this.veil, bar);
    dialog.setAttribute('aria-label', t('Einblicke'));
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); this.end(); });
    for (const type of ['pointerdown', 'keydown']) dialog.addEventListener(type, () => this.scene?.wake(), { capture: true });
    dialog.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the menu behind it does not listen meanwhile
      const act = ({ ArrowLeft: () => this.go(this.at - 1), ArrowRight: () => this.go(this.at + 1), Space: () => this.rest() } as Record<string, () => void>)[e.code];
      if (!act || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) act();
    });
  }

  open(at: number): void {
    window.stage = { ready: (scene) => this.ready(scene), over: (from) => { if (from === this.at && this.scene?.at === from) this.go(from + 1); } };
    this.dialog.classList.remove('gone');
    this.dialog.showModal();
    this.go(at);
  }

  private later(seconds: number, act: () => void): void {
    const { turn } = this;
    setTimeout(() => { if (turn === this.turn) act(); }, seconds * 1000);
  }

  private go(to: number): void {
    this.turn++;
    this.at = (to + SCENES.length) % SCENES.length;
    this.since = performance.now();
    this.scene?.hush();
    this.scene = null;
    this.resting = false;
    this.pause.textContent = t('Pause');
    const { title, about, picture } = SCENES[this.at]!;
    // the next painting lies down softly over the scene, or over the last painting
    const painting = document.createElement('i');
    painting.style.backgroundImage = `url("${this.pictures}load-${picture}.webp")`;
    this.veil.append(painting);
    void painting.offsetWidth; // else it would be there at once
    painting.classList.add('up');
    this.words.classList.add('gone');
    this.later(FADE / 2, () => {
      this.small.textContent = t`Einblicke · ${this.at + 1} von ${SCENES.length}`;
      this.title.textContent = title;
      this.about.textContent = about;
      this.words.classList.remove('gone');
    });
    this.later(FADE, () => {
      while (this.veil.firstChild !== painting) this.veil.firstChild!.remove();
      // a frame of its own for each, so that the one before is really gone, and with it its memory
      this.frame?.remove();
      this.frame = Object.assign(document.createElement('iframe'), { allow: 'autoplay', tabIndex: -1, title, src: `./${sceneAddress(this.at)}` });
      this.dialog.prepend(this.frame);
    });
  }

  private ready(scene: SceneControls): void {
    if (scene.at !== this.at) return;
    this.scene = scene;
    this.later(Math.max(0, PAINTED - (performance.now() - this.since) / 1000), () => {
      scene.begin();
      if (this.resting) scene.rest(true);
      for (const painting of this.veil.children) painting.classList.remove('up');
      this.later(FADE, () => this.veil.replaceChildren());
    });
  }

  private rest(): void {
    this.resting = !this.resting;
    this.pause.textContent = this.resting ? t('Fortsetzen') : t('Pause');
    if (this.veil.querySelector('.up')) return; // it begins, or does not, once it is there
    this.scene?.rest(this.resting);
  }

  private end(): void {
    if (this.dialog.classList.contains('gone')) return;
    this.turn++;
    this.scene?.hush();
    this.scene = null;
    this.dialog.classList.add('gone');
    this.later(FADE, () => {
      this.frame?.remove();
      this.frame = null;
      this.veil.replaceChildren();
      this.dialog.close();
      delete window.stage;
      this.ended();
    });
  }
}

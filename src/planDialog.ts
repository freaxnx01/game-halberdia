import { warnings, type Plan } from './plan';
import { mapBriefing, planFromText, planToText } from './planText';
import { t } from './i18n';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const made = Object.assign(document.createElement(tag), more);
  made.append(...inside);
  return made;
};

/** What was written stays when the page has to be loaded again, for another size or landscape. */
const KEY = 'rts.words';

/** The map in words: say what it should be like, let an AI write it, and take it. */
export class PlanDialog {
  readonly element = make('dialog', { className: 'words' });
  private readonly wish = make('input', { maxLength: 300, placeholder: t('zum Beispiel: ein Fluss mit zwei Furten, dahinter ein grosser Wald') });
  private readonly text = make('textarea', { ariaLabel: t('Karte als Text'), spellcheck: false, autocapitalize: 'off' });
  private readonly told = make('ul', { role: 'status' });
  private mistakes: string[] = [];

  /** `take`: the map is this one now. */
  constructor(private readonly plan: () => Plan, take: (plan: Plan) => void) {
    const press = (label: string, act: () => void, more: Partial<HTMLButtonElement> = {}) => {
      const made = make('button', { type: 'button', textContent: label, ...more });
      made.addEventListener('click', act);
      return made;
    };
    const copy = press(t('Anleitung für KI kopieren'), () => void this.copy(copy), { title: t('Dein Wunsch, das Format und die Karte, wie sie jetzt ist') });
    this.element.append(
      make('h1', { textContent: t('Karte aus Worten') }),
      make('label', {}, t('1. Was wünschst Du Dir?'), this.wish),
      make('div', { className: 'set' }, make('span', { textContent: t('2. Gib das einer KI, zum Beispiel Claude:') }), copy),
      make('label', {}, t('3. Füge ihre Antwort hier ein. Du kannst den Text auch selbst ändern.'), this.text), this.told,
      make('div', { className: 'set' }, press(t('Übernehmen'), () => {
        const { plan: read, said } = planFromText(this.text.value);
        this.mistakes = [...said, ...(read ? warnings(read) : [])];
        if (read && !this.mistakes.length) this.element.close();
        else this.tell(!!read);
        if (read && this.mistakes.length) this.remember();
        if (read) take(read);
      }, { className: 'main' }), press(t('Schliessen'), () => this.element.close())),
    );
    // the keys of the map stay out of this
    this.element.addEventListener('keydown', (e) => e.stopPropagation());
    this.element.addEventListener('close', () => { try { sessionStorage.removeItem(KEY); } catch { /* was never there */ } });
  }

  open(): void {
    this.text.value = planToText(this.plan());
    this.mistakes = [];
    this.told.replaceChildren();
    this.element.showModal();
    this.wish.focus();
  }

  /** Goes on where the page was before it was loaded again. */
  resume(): void {
    try {
      const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { wish: string; text: string; mistakes: string[] } | null;
      if (!kept) return;
      [this.wish.value, this.text.value, this.mistakes] = [kept.wish, kept.text, kept.mistakes];
      this.tell(true);
      this.element.showModal();
    } catch { /* begins anew */ }
  }
  private remember(): void {
    try { sessionStorage.setItem(KEY, JSON.stringify({ wish: this.wish.value, text: this.text.value, mistakes: this.mistakes })); } catch { /* then it is gone */ }
  }

  private tell(taken: boolean): void {
    const lines = [...this.mistakes, taken ? t('Der Rest ist auf der Karte. Du kannst die Anleitung nochmals kopieren: Die Fehler stehen dann darin.') : t('Die Karte ist noch, wie sie war.')];
    this.told.replaceChildren(...lines.map((textContent) => make('li', { textContent })));
  }

  private async copy(button: HTMLButtonElement): Promise<void> {
    const usual = (button.dataset.usual ??= button.textContent!);
    try { await navigator.clipboard.writeText(mapBriefing(this.plan(), this.wish.value, this.text.value, this.mistakes)); button.textContent = t('Kopiert'); } catch { button.textContent = t('Kopieren geht hier nicht'); }
    window.setTimeout(() => { button.textContent = usual; }, 2500);
  }
}

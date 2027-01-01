import { hand } from './touch';
import { POSTS, ROLES, type BattleOrders, type Post, type Role } from './battleOrder';
import { t } from './i18n';

const clean = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Where one says who stands in front, behind and at the wings. */
export class OrderDesk {
  private readonly desk = document.getElementById('orderdesk')!;

  constructor(private readonly orders: BattleOrders, private readonly on: { arrange(): void; say(text: string): void }) {
    this.desk.addEventListener('click', (e) => this.click(e.target as HTMLElement));
    // while one writes a name, the keys are letters and no orders
    this.desk.addEventListener('keydown', (e) => {
      if (!(e.target instanceof HTMLInputElement)) return;
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); }
    });
    this.desk.addEventListener('change', (e) => {
      const field = e.target as HTMLInputElement;
      if (field.name !== 'ordername') return;
      this.orders.rename(field.value);
      this.draw();
    });
  }

  get isOpen(): boolean { return !this.desk.hidden; }
  toggle(open = this.desk.hidden === true): void {
    this.desk.hidden = !open;
    if (open) this.draw();
  }

  private draw(): void {
    const { all, chosen, now, isOwn, always } = this.orders;
    this.desk.innerHTML = `<header><h2>${t('Schlachtordnung')}</h2><button type="button" data-close aria-label="${t('Schliessen')}">✕</button></header>
      <div class="picks">${all.map((o, i) => `<button type="button" data-pick="${i}" aria-pressed="${i === chosen}">${clean(o.name)}</button>`).join('')}</div>
      <table>${(Object.keys(ROLES) as Role[]).map((role) => `<tr><th>${ROLES[role]}</th>${(Object.keys(POSTS) as Post[]).map((post) =>
        `<td><button type="button" data-role="${role}" data-post="${post}" aria-pressed="${now.posts[role] === post}">${POSTS[post]}</button></td>`).join('')}</tr>`).join('')}</table>
      ${isOwn ? `<p class="own"><input name="ordername" maxlength="24" aria-label="${t('Name')}" value="${clean(now.name)}"><button type="button" data-remove>${t('Löschen')}</button></p>` : ''}
      <button type="button" role="switch" aria-checked="${always}" data-always>${t('Auch beim normalen Laufen')}</button>
      <button type="button" class="go" data-arrange>${t('Jetzt aufstellen')}</button>
      ${hand.on ? '' : t('<p>Rechts ziehen: Truppen so auf der Linie aufstellen.</p>')}`;
  }

  private click(target: HTMLElement): void {
    const button = target.closest('button');
    if (!button) return;
    button.blur();
    const { pick, role, post } = button.dataset;
    if ('close' in button.dataset) return this.toggle(false);
    if ('arrange' in button.dataset) return this.on.arrange();
    if (pick) this.orders.choose(Number(pick));
    else if (role && post) { if (!this.orders.set(role as Role, post as Post)) this.on.say(t`Mehr als ${this.orders.own.length} eigene gehen nicht. Lösche zuerst eine.`); }
    else if ('remove' in button.dataset) this.orders.remove();
    else if ('always' in button.dataset) this.orders.setAlways(!this.orders.always);
    this.draw();
  }
}

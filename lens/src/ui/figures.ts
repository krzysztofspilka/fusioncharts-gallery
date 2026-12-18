/**
 * Key figures: up to four verified values for a view, each a button that opens the answer
 * it comes from. A movement shows its direction by an arrow and a word, not by colour.
 */
import type { FigureView } from '../types';
import { button, el, reconcile, setAttr, setHidden, setText } from './dom';
import { icon } from './icons';

const DIRECTION_WORDS = { up: 'Up', down: 'Down', flat: 'No change' } as const;

export interface FigureTiles {
  readonly element: HTMLElement;
  update(figures: readonly FigureView[]): void;
}

export function createFigureTiles(doc: Document, onRun: (id: string, tile: HTMLElement) => void): FigureTiles {
  const element = el(doc, 'div', 'fl-tiles');
  const list = el(doc, 'ul', 'fl-tile-list');
  list.setAttribute('role', 'list');
  const empty = el(doc, 'p', 'fl-muted', 'No key figures can be checked for this view.');
  element.append(list, empty);

  interface Parts {
    label: HTMLElement;
    value: HTMLElement;
    detail: HTMLElement;
    direction: HTMLElement;
    figure: FigureView;
  }
  const parts = new WeakMap<HTMLElement, Parts>();

  function create(figure: FigureView): HTMLLIElement {
    const item = el(doc, 'li');
    const tile = button(doc, '', 'fl-tile');
    const label = el(doc, 'span', 'fl-tile-label');
    const value = el(doc, 'span', 'fl-tile-value');
    const direction = el(doc, 'span', 'fl-tile-direction');
    const detail = el(doc, 'span', 'fl-tile-detail');
    tile.append(label, value, direction, detail);
    tile.addEventListener('click', () => {
      const current = parts.get(item);
      if (current) onRun(current.figure.id, tile);
    });
    item.append(tile);
    parts.set(item, { label, value, detail, direction, figure });
    return item;
  }

  function update(item: HTMLLIElement, figure: FigureView): void {
    const part = parts.get(item);
    if (!part) return;
    part.figure = figure;
    setText(part.label, figure.label);
    setText(part.value, figure.value);
    setText(part.detail, figure.detail);
    setHidden(part.detail, figure.detail === '');
    const direction = figure.direction;
    setHidden(part.direction, direction === undefined);
    const shown = part.direction.getAttribute('data-direction');
    if (direction !== undefined && shown !== direction) {
      setAttr(part.direction, 'data-direction', direction);
      part.direction.replaceChildren(icon(doc, direction), el(doc, 'span', 'fl-sr', DIRECTION_WORDS[direction]));
    }
  }

  return {
    element,
    update(figures) {
      reconcile(list, figures.slice(0, 4), (figure) => figure.id, create, update);
      setHidden(list, figures.length === 0);
      setHidden(empty, figures.length > 0);
    },
  };
}

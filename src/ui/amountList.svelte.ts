import { amountItems, amountRow, scaledRow, type AmountKind, type AmountRow } from '../domain/amountList';

/** An editor's list of Portions or Ingredients with an amount each, rendered and edited by `AmountList.svelte`. */
export type AmountList<T> = {
  readonly kind: AmountKind<T>;
  /** The rows as entered; `AmountList.svelte` binds their inputs. */
  readonly rows: AmountRow<T>[];
  /** The items with their entered amounts, or `undefined` while a row has no valid amount. */
  readonly items: T[] | undefined;
  add(item: T): void;
  remove(index: number): void;
  /** Scales every row's quantity from one amount to another. */
  scale(fromAmount: number, toAmount: number): void;
};

/** Opens an Amount list over an editor's items; the editor reads `items` back for its Draft. */
export function amountList<T>(items: T[], kind: AmountKind<T>): AmountList<T> {
  const rows = $state(items.map((item) => amountRow(kind, item)));
  const edited = $derived(amountItems(kind, $state.snapshot(rows) as AmountRow<T>[]));

  return {
    kind,
    rows,
    get items() {
      return edited;
    },
    add(item) {
      rows.push(amountRow(kind, item));
    },
    remove(index) {
      rows.splice(index, 1);
    },
    scale(fromAmount, toAmount) {
      rows.forEach((row, index) => {
        rows[index] = scaledRow(row, fromAmount, toAmount);
      });
    },
  };
}

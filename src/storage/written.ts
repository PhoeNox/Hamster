import type { Recipe } from '../domain/recipes';

/** The Recipe would contain itself. */
export type Cycle = { reason: 'cycle' };
/** These Recipes still use the item, so it stays. */
export type UsedBy = { reason: 'usedBy'; recipes: Recipe[] };
/** The Meal names Foods that were deleted since; their names. */
export type DeletedFoods = { reason: 'deletedFoods'; foods: string[] };

/** The item was deleted meanwhile, so there is nothing to update. */
export type Gone = { reason: 'gone' };

/** The imported file is not a Hamster backup this version can read. */
export type NotABackup = { reason: 'notABackup' };

/** Why storage kept a write out; the stored data is unchanged. */
export type Refusal = Cycle | UsedBy | DeletedFoods | Gone | NotABackup;

/**
 * The result of every storage write: either it was stored, with what was stored,
 * or it was refused, with the reason. `R` lists the refusals a write can give; `never` means it always stores.
 */
export type Written<T = void, R extends Refusal = never> = { ok: true; value: T } | { ok: false; refusal: R };

export function stored(): Written;
export function stored<T>(value: T): Written<T>;
export function stored<T>(value?: T): Written<T | undefined> {
  return { ok: true, value };
}

export function refused<R extends Refusal>(refusal: R): Written<never, R> {
  return { ok: false, refusal };
}

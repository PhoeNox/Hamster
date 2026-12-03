# Frozen nutrients with backfill of missing values

Entries and Meals copy the Nutrients of their Food or Recipe at logging time, so later corrections never rewrite the past.
One exception: a value that was missing may be filled in retroactively, because it adds knowledge instead of changing it; a known value never changes retroactively.
The same rule governs reloading from Open Food Facts when a Nutrient becomes tracked: only gaps are filled, local edits are never overwritten.

## Consequences

- Entries keep a reference to their source Food so missing values can be backfilled; deleting the Food ends backfill for those Entries but keeps their frozen values.
- Only Tracked Nutrients are stored, so enabling a new one leaves gaps until they are reloaded or filled by hand.

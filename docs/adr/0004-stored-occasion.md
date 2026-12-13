# Occasion stored on the Entry, independent of its time

Every Entry stores its Occasion (Breakfast, Lunch, Dinner, Snacks) instead of deriving it from its time.
Logging to another day stamps the current clock time, so a lunch logged in the evening would land in Dinner, and logging into a chosen Occasion would have to bend the time to fit.
Time and Occasion are therefore independent and never reconciled: Breakfast logged at 20:00 stays Breakfast, and changing the time does not move the Entry.

## Consequences

- The Occasion is part of the storage schema and the backup format; Entries from before it got theirs once from their clock time (04:00–10:59 Breakfast, 11:00–14:59 Lunch, 17:00–21:59 Dinner, otherwise Snacks), and backups of the older version are migrated the same way on import.
- The time still orders Entries within an Occasion.

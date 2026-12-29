# Hamster

Personal food diary: records what was eaten and sums up energy, macronutrients and other nutrients against daily targets.

## Language

### Foods and nutrients

**Food**:
A single edible product with nutrient values per 100 units of its base unit.
_Avoid_: Product, item, article

**Custom Food**:
A Food created by the user without an external source.
_Avoid_: Manual food, user food

**Imported Food**:
A local copy of an Open Food Facts product, editable and never refreshed automatically.
_Avoid_: Cached food, OFF food

**Base Unit**:
The unit a Food is measured in: grams for solids, millilitres for liquids.
_Avoid_: Measure, unit of measurement

**Serving**:
A named amount of a Food or Recipe, such as "1 slice" of cheese or "1 serving" of a Recipe.
_Avoid_: Portion

**Unit**:
The Base Unit or one of a Food's Servings, in which a quantity is entered; the Portion always stores its amount in the Base Unit.
A Recipe used as an Ingredient has no Base Unit: its quantity is entered in its Servings alone.
_Avoid_: Serving choice, measure

**Nutrient**:
One measurable value of a Food, such as energy, protein or calcium.
_Avoid_: Nutritional value, macro (as umbrella term)

**Tracked Nutrient**:
A Nutrient the user chose to record, display and complete; energy and Macronutrients by default.
_Avoid_: Enabled nutrient, active nutrient

**Macronutrients**:
Protein, fat and carbohydrates.
_Avoid_: Macros

**Nutrient group**:
A heading under which the catalogue of Nutrients is arranged: Energy and Macronutrients, Fats, Sugars and fibre, Minerals, Vitamins.
_Avoid_: Category, section

**Recipe**:
A named list of Ingredients that yields a stated number of Servings; may contain other Recipes.
_Avoid_: Dish, combination

**Ingredient**:
A Food or Recipe with an amount, as part of a Recipe.
_Avoid_: Component, recipe item

### Diary

**Entry**:
Something eaten at a point in time and in one Occasion, either an amount of a Food or a Meal, with its known Nutrients frozen at the time of logging.
_Avoid_: Log item, record

**Occasion**:
One of the fixed parts of a day an Entry belongs to: Breakfast, Lunch, Dinner or Snacks.
_Avoid_: Meal (taken), mealtime, slot, category

**Portion**:
A Food as it was when logged, with the amount eaten; part of an Entry.
_Avoid_: Snapshot, frozen food

**Meal**:
A named Entry holding either the Portions actually eaten or, without any Portions, the Nutrients of everything eaten as entered by the user; never both.
Portions come from a Recipe, by resolving its Ingredients to Foods scaled to the eaten amount, or are put together directly; they are changeable without touching any Recipe.
A Meal counts the Servings eaten: those logged of its Recipe, otherwise one; changing the count scales its Portions or Nutrients alike.
_Avoid_: Recipe instance, dish

**Daily Target**:
A minimum, a maximum or both for one Nutrient per day, valid from the day it was set.
Ending a Daily Target records one with neither minimum nor maximum from that day on; earlier days keep theirs.
A second change on the same day replaces the first.
_Avoid_: Goal, limit

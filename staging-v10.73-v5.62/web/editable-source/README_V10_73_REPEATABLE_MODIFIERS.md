# v10.73 Repeatable modifier quantities

- Administrators can mark an option as repeatable and configure its maximum quantity.
- Agents use explicit minus/quantity/plus controls for repeatable options.
- Group limits count the sum of modifier quantities, not only distinct options.
- Quantity is stored once on the modifier object and shown in cart, review, details, history, and print views.
- Existing modifiers and older orders remain binary with an implicit quantity of 1.

This release requires the matching `20260901125252_repeatable_modifier_quantities.sql` migration and Android v5.62.

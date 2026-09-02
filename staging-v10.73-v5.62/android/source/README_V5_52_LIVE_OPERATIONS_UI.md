# City Center Android v5.52 Live Operations UI

This release is an Android-only reliability and operator-interface update. It does not rewrite menu, area, modifier, customer, or order data.

## Operational behavior

- Original City Center three-pulse order alarm repeats until the waiting order is accepted.
- Urgent note, cancellation, and revision alerts remain persistent until acknowledged.
- Settings show the alarm-volume condition and provide a continuous start/stop sound test.
- A successfully acknowledged note automatically prints the updated receipt once when the order was already accepted or dispatched.
- Every successful copy after the first uses the durable receipt reprint number.

## Operator interface

- Arabic RTL layout with English digits and Baghdad date/time formatting.
- Clearer order cards, details, history, status timeline, totals, delivery type, ETA, and item counts.
- Rejection uses one predefined reason and never opens a text input or keyboard.
- Availability, modifier, and area filters retain a visible selected state.
- Full-catalog unavailable counts, explicit empty states, and disabled no-op bulk actions.
- Modifier controls always show a readable group and option label; raw internal IDs are not displayed.
- Closed/delayed areas remain prominent, `+15` and `+30` render correctly, and unused clear-time actions are hidden.
- Drawer, settings, and navigation use the same shared visual rules.

## Verification

- Gradle unit-test and debug assembly tasks pass.
- Upgrade-in-place tested on SUNMI V2_SE.
- Package signature matches the existing live app, preserving login and local print counters.
- Foreground order receiver remains active after upgrade.

# Decisions

How the app interprets points that [DESIGN.md](DESIGN.md) leaves open.

- **Rep targets are totals**, with both sides of alternating exercises counted together.
- **What counts towards consistency:** any session with reps in at least one of slots 1–4. Cardio-only sessions don't count. Two sessions on one day are two sessions but one streak day.
- **Changing level restarts the counts.** Sessions from an earlier visit to a level don't unlock it again.
- **"Stay at Current Level"** hides the offer until the other kind of trigger (performance or consistency) is met or the level changes.
- **Manual moves:** any level of any chart, at any time.
- **`skip` cardio means skipping rope.** "No cardio" is a separate choice.
- **Cardio has no level of its own.** Its instructions follow the current chart.
- **A finished session saves straight away** and opens the history, with no review step. Ending early offers save, discard or keep going.
- **Fixed reps, measured time.** Each exercise runs until "Done" is tapped. The clock counts down to the limit, then counts up. Pauses are left out of the time.
- **Performance unlock:** all four exercises at target reps, each inside its own limit, in two sessions back to back. This replaces the spec's single session. Being quick on one exercise doesn't make up for another.
- **Target reps are assumed** on "Done" unless another number was entered. Ending early leaves the unfinished exercises blank, with an "Add reps" button in the history.
- **Time between exercises is a setting**, 30 seconds by default instead of the spec's 5, with at most 10 seconds before the first exercise.

## Exercise changes from the original spec

- **Chart 2 core, McGill Curl-Up:** targets are now 5 to 12 instead of 6 to 20. That allows about 5 seconds a rep at Level 8, enough for the 2–3 second hold.
- **Chart 2 glutes:** Marching Glute Bridge replaces Bird-Dog, which is mainly a core exercise. It also bridges the gap between Chart 1's Glute Bridge and Chart 3's Single-Leg Glute Bridge.
- **Chart 3 core:** Straight-Leg Dead Bug replaces Slow Bicycle Crunch, which repeatedly bends and twists the spine. Targets are 5 to 12 to leave time for the 2 second hold.

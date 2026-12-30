# Obsidian Carillon — Levels 1–2

A two-stage platformer in a volcanic glass quarry, built with HTML5 Canvas, CSS, and vanilla JavaScript.

Level 1 is a gentle guided starter stage. Follow the continuous obsidian floor and hop onto a few low glass ledges; the clear route stays safe if you miss a jump.

Level 2, the Echoing Rift, forces a split-lane traversal over lava. Climb the high upper ledges and strike **C5, D5, E5** to open the first full-height acoustic gate. A stable step above the central floor provides a recovery route if you miss the elevated ledges. Cross the shattering glass transfer and use `S` to drop into the lower lane; a broad stable landing leads to the lower bells above the lava basin. Strike **F5, G5, A5** to open the second full-height gate and reach the exit. The rotating spotlight sweeps across both routes, leaving out-of-beam terrain dim but navigable while keeping bells, gates, and the player identifiable. Level 2 notes must be 0.35-1.40 seconds apart; the HUD meter shows the beat window, and mistimed notes reset the chord with red visual and low-tone feedback. On-beat notes pulse brightly, and a completed chord plays a short arpeggio. Fragile cleavage planes crack on landing and collapse after a warning; keep moving or drop through with `S`. In Level 2, touch bells to collect them, then press `E` or click a nearby bell to strike it on beat. Falling into lava returns you to solid ground and restores collapsed glass while preserving bell and gate progress.

An interactive six-page field guide appears before the stage and explains movement, jumping, striking bells, note pitches, the ordered chord, and opening the gate. Use the on-screen buttons or keyboard navigation; `Esc` skips the guide.

The HUD shows the level, score, player position, each bell's status, the last pitch, chord progress, gate state, spotlight heading, platform stability, stage completion progress, and retry count. Its beat / chord timer and colored strike feedback also show timing success or failure. Correct chord strikes award 100 points each, completing the chord awards 500, and finishing the stage awards 1,000.

Complete each chord sequence and reach the doorway to win the stage. In Level 1, an expired chord attempt ends the stage and offers a retry; Level 2 timing misses reset only the current chord so you can try again. Press `Enter` or click the end-screen button to continue or retry; after Level 1, **Continue to Level 2** starts the Echoing Rift. Victory and retry screens also have a **Main Menu** button.

The horror-adventure title screen offers **Play**, **Instructions**, and **Exit**. `Enter` starts the game and `T` opens the field guide. The pause screen offers resume, restart level, or return to the main menu. `M` returns to the main menu from gameplay, pause, or an end screen. Exit closes the tab when the browser permits it; otherwise, the game displays a message explaining how to leave.

Restarting the current level (with `R` or **Restart Level** in the pause menu) resets the player, bells, chord history and progress, gates, spotlight phase, and fragile platform conditions.

## Run

Open `index.html` in a modern browser.

## Controls

- Move: `A` / `D` or the left / right arrow keys
- Jump: `W`, up arrow, space, or click / tap the game
- Mouse / touch: drag left or right to walk; click / tap a nearby bell to strike it
- Drop through glass ledges: `S` or down arrow
- Strike a nearby collected bell: `E`
- Pause / resume: `Esc` or `P`; press `Enter` / `Space` or click **Resume** while paused
- Restart current level: `R` or **Restart Level** while paused
- Main menu: `M`
- Play: `Enter` or click **Play** on the title screen
- Instructions: `T` or click **Instructions** on the title screen
- Exit: click **Exit**; close the browser tab if it cannot be closed automatically
- Tutorial pages: left / right arrows; `Enter` or `Space` advances; `Esc` skips

Open every gate, collect all stage bells, and reach the glowing doorway.

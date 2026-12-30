# Obsidian Carillon — Levels 1–2

A two-stage platformer in a volcanic glass quarry, built with HTML5 Canvas, CSS, and vanilla JavaScript.

Level 1 is a gentle guided starter stage. Follow the continuous obsidian floor and hop onto a few low glass ledges; the clear route stays safe if you miss a jump.

Level 2, the Echoing Rift, has separate elevated and lower routes, lava clefts, and unstable glass ledges that crack and fall after landing. Ring the upper-lane bells **C5, D5, E5** to open its gate, then use `S` to drop through the transfer platform and ring the lower-lane **F5, G5, A5** bells to open the second gate. Level 2 notes must be 0.35-1.40 seconds apart; the HUD meter shows the beat window, and mistimed notes reset the chord with red visual and low-tone feedback. On-beat notes pulse brightly, and a completed chord plays a short arpeggio. Both gates must be open to reach the exit. A rotating spotlight sweeps the quarry; areas outside its cone stay dim, while the bells and gates remain identifiable. Touch a bell to collect and ring it, or press `E` nearby to strike a collected bell again and retry the chord.

An interactive six-page field guide appears before the stage and explains movement, jumping, striking bells, note pitches, the ordered chord, and opening the gate. Use the on-screen buttons or keyboard navigation; `Esc` skips the guide.

The HUD shows level, score, each bell's status, the last pitch, chord progress, gate state, and retry count. Correct chord strikes award 100 points each, completing the chord awards 500, and finishing the stage awards 1,000.

Complete each chord sequence and reach the doorway to win the stage. In Level 1, an expired chord attempt ends the stage and offers a retry; Level 2 timing misses reset only the current chord so you can try again. Press `Enter` or click the end-screen button to continue or retry; after Level 1, **Continue to Level 2** starts the Echoing Rift.

## Run

Open `index.html` in a modern browser.

## Controls

- Move: `A` / `D` or the left / right arrow keys
- Jump: `W`, up arrow, space, or click / tap the game
- Drop through glass ledges: `S` or down arrow
- Re-strike a nearby collected bell: `E`
- Pause / resume: `Esc` or `P`
- Restart: `R`
- Start tutorial: `Enter` or click the title screen
- Tutorial pages: left / right arrows; `Enter` or `Space` advances; `Esc` skips

Open every gate, collect all stage bells, and reach the glowing doorway.

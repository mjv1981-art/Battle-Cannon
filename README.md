# 02. Battle Cannon: Tactical Wars

Open **index.html** directly in your browser or double-click **Play Battle Cannon.cmd** on Windows. The local game runs without a server. For a development preview, run `node preview.mjs` and open `http://127.0.0.1:4173/`.

Start with the original Retro Wave tape screen. Choose a mission and vehicle in Tactical Wars or choose **Flashback** to play the original. On desktop, Up and Down set the cannon angle, Left and Right set shot power, and Space commits the selected action. Press M or click **Drive mode** to use Left and Right for movement. Press M again or click **Finish driving** to return to aiming. Running out of fuel returns to aiming automatically. A and D also drive. Touch controls are available in landscape.

Each mission has a background skirmish. Foreground danger is marked separately on the terrain. If your turn opens with a hazard warning, drive beyond the marked boundary before firing. The hazard strikes after your action resolves. Reduced motion keeps the warning visible and reduces the animation around it.

The game is static. For static hosting, serve the root index, `tactical/`, and `flashback/` together. After editing the Tactical Wars modules, run `node bundle-game.mjs` to regenerate the offline script. The three files under `flashback/` match the original GitHub build at commit `292f0b0fb406970d26a8f5b1c156d7dff5e77b12`.

Tactical Wars uses painted scenery, textured destructible ground, separate vehicle hull and turret sprites, and an animated blast sheet. The menu rotates two ensemble themes. Each location cycles through three original battle pieces. At or below 25% of the human vehicle’s maximum health, the music switches to that location’s urgent fourth cue. Repairs above that threshold resume the regular sequence. Click or tap the opening screen to enable browser audio.

The ensemble arrangements use recordings from Versilian Studios’ CC0 Chamber Orchestra 2 Community Edition, including bowed and plucked strings, horn, flute, marimba and acoustic percussion. The same recordings provide material for new cannon, rocket, impact, and knockout effects. The arrangement and rendering source is in `tools/render-ensemble.py`. [Instrument library and license](https://versilian-studios.com/vsco-community/)

# The character

`head.py` sculpts the head and `body.py` the body, an outfit (`hoodie`, `plaid` or `blazer`) and the phone, all from code (`sculpt.py` is the toolkit). They need [Blender 5.2 LTS](https://download.blender.org/release/Blender5.2/).

```sh
blender --background --python character/head.py -- --render preview.png --glb head.glb
blender --background --python character/body.py -- --outfit hoodie --render preview.png --glb hoodie.glb
npx gltfpack -i head.glb -o app/assets/character/head.glb -cc -kn -km -kv -vtf -vpf -vn 8
blender --background --python character/head.py -- --light --glb head-light.glb
npx gltfpack -i head-light.glb -o app/assets/character/head-light.glb -cc -kn -km -kv -vtf -vpf -vn 8
npx gltfpack -i hoodie.glb -o app/assets/character/hoodie.glb -cc -kn -km -kv -vtf -vpf -vn 8
```

`head-light.glb` is the same head with simpler curls, for phones.

Keep those gltfpack flags: the site needs the node and bone names (`eyeL`, `upperArmL`…), the `smile` and `wow` shapes (in that order), and unscaled positions with float UVs for the curl movement.

The bones match the joints in `app/scene/pose.ts`, and `app/scene/body.ts` moves them.

## Pictures of the room

`app/assets/still/{beside,stacked}-{night,morning}.webp` stand in for the 3D scene on Home. `app/assets/drawers/<slug>-{night,morning}.webp`
show the open drawers in the case studies. Both are pictures of the real scene. After changing the furniture in `app/scene/room.ts`, take
them again on the dev server with `window.lab`:

- stills: 2200 × 846 (beside) and 1720 × 861 (stacked), with him idle at 50% and 30% of the width (`ROOM` in `stage.ts`, and `.room-still` in `app.css`). Set `lab.pizzaIn = Infinity` so the pizza hasn't come yet, wait until the rope hangs still and call `lab.screen.update` a few times, so his laptop shows the room
- drawers: open one (`lab.room.openDrawer(slug, true)`), hide him, render it close up from above and save it at 720 × 480

# The character

`head.py` sculpts the head from code (`sculpt.py` is the toolkit). It needs [Blender 5.2 LTS](https://download.blender.org/release/Blender5.2/).

```sh
blender --background --python character/head.py -- --render preview.png --glb head.glb
npx gltfpack -i head.glb -o app/assets/character/head.glb -cc -kn -km -kv -vtf -vpf -vn 8
```

Keep those gltfpack flags: the site needs the node names (`eyeL`, `lidL`…), the `smile` shape, and unscaled positions with float UVs for the curl movement.

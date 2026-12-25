import * as THREE from 'three';

/** Textures painted in the browser, so the room downloads no images. */
function painted(width: number, height: number, draw: (context: CanvasRenderingContext2D, random: () => number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  // The same picture on every visit
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (context) draw(context, random);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function wood() {
  const texture = painted(1024, 256, (c, random) => {
    c.fillStyle = '#bd8655';
    c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 170; i++) {
      const y = random() * 256;
      const wave = 2 + random() * 5;
      c.strokeStyle = random() > 0.5 ? 'rgb(110 66 34 / 0.16)' : 'rgb(236 190 140 / 0.16)';
      c.lineWidth = 0.6 + random() * 2.4;
      c.beginPath();
      for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin((x / 1024) * Math.PI * 2 + i) * wave);
      c.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** The street across from his window. Invented: it's no real address. */
export function cairo(night: boolean) {
  // Wider than the window: from the side you see more of the street
  return painted(760, 880, (c, random) => {
    const sky = c.createLinearGradient(0, 100, 0, 740);
    for (const [at, color] of night
      ? ([[0, '#0b1a2e'], [0.6, '#25405a'], [1, '#8a5a3c']] as const)
      : ([[0, '#8fcbe0'], [0.65, '#dcebe0'], [1, '#f6dcae']] as const)) sky.addColorStop(at, color);
    c.fillStyle = sky;
    c.fillRect(0, 0, 760, 880);
    c.translate(122, 140);

    if (night) {
      c.fillStyle = '#f4ecd0';
      c.beginPath();
      c.arc(120, 90, 24, 0, 7);
      c.fill();
      for (let i = 0; i < 26; i++) c.fillRect(random() * 516, random() * 230, 2, 2);
    }

    const houses = night ? ['#1b2c3c', '#22364a', '#182633'] : ['#d8b98f', '#c9a37a', '#e2c9a4'];
    let x = -130;
    for (let i = 0; x < 640; i++) {
      const width = 95 + random() * 60;
      const top = 250 + random() * 130;
      c.fillStyle = houses[i % 3];
      c.fillRect(x, top, width, 740);
      // Windows, some of them awake
      for (let wy = top + 24; wy < 730; wy += 42) {
        for (let wx = x + 14; wx < x + width - 22; wx += 32) {
          c.fillStyle = night ? (random() > 0.55 ? '#ffc977' : '#0f1d29') : '#7b6a58';
          c.fillRect(wx, wy, 16, 22);
        }
      }
      // A satellite dish on every roof, like everywhere
      c.strokeStyle = c.fillStyle = night ? '#8fa2ad' : '#f4f0e6';
      c.lineWidth = 3;
      const dish = x + width * (0.3 + random() * 0.4);
      c.beginPath();
      c.moveTo(dish, top);
      c.lineTo(dish, top - 14);
      c.stroke();
      c.beginPath();
      c.ellipse(dish, top - 20, 13, 9, -0.6, 0, 7);
      c.fill();
      x += width + 3;
    }

    // Laundry between two buildings
    c.strokeStyle = night ? '#7a8b95' : '#6d5a48';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(150, 430);
    c.quadraticCurveTo(240, 452, 330, 430);
    c.stroke();
    (night ? ['#94614f', '#8a9ba3', '#4e7f86'] : ['#d96a4c', '#fbf7ec', '#2f8c93']).forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect(182 + i * 42, 440, 28, 38);
    });
  });
}

export function liveBanner() {
  return painted(680, 80, (c) => {
    c.fillStyle = '#e5382a';
    c.fillRect(0, 0, 170, 80);
    c.fillStyle = 'rgb(10 20 20 / 0.75)';
    c.fillRect(170, 0, 510, 80);
    c.fillStyle = '#fff';
    c.textBaseline = 'middle';
    c.font = '700 46px system-ui, sans-serif';
    c.fillText('LIVE', 34, 43);
    c.font = '500 36px system-ui, sans-serif';
    c.fillText('1 watching. It’s you.', 200, 43);
  });
}

/** A name cut into the front of a drawer, `width` by `height` scene units. Everything around the letters is see-through. */
export function engraving(text: string, width: number, height: number) {
  const W = 1024;
  const H = Math.round((W * height) / width);
  const words = text.split(' ');
  const splits = words.map((_, i) => [words.slice(0, i).join(' '), words.slice(i).join(' ')].filter(Boolean));

  const draw = (c: CanvasRenderingContext2D) => {
    // The biggest letters that fit, on one line or on two
    let size = 150;
    let lines = splits[0];
    const fits = (option: string[]) => option.every((line) => c.measureText(line).width < W * 0.95);
    for (; size > 60; size -= 4) {
      c.font = `600 ${size}px 'Rubik Variable', sans-serif`;
      const best = [...splits.filter(fits)].sort((a, b) => a.length - b.length || Math.abs(c.measureText(a[0]).width - c.measureText(a.at(-1)!).width) - Math.abs(c.measureText(b[0]).width - c.measureText(b.at(-1)!).width))[0];
      if (!best) continue;
      lines = best;
      break;
    }
    const write = (context: CanvasRenderingContext2D, color: string, dy = 0) => {
      context.font = c.font;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = context.strokeStyle = color;
      // A round tool leaves round corners
      context.lineWidth = 7;
      context.lineJoin = context.lineCap = 'round';
      lines.forEach((line, i) => {
        const y = H / 2 + (i - (lines.length - 1) / 2) * size * 1.05 + dy;
        context.fillText(line, W / 2, y);
        context.strokeText(line, W / 2, y);
      });
    };
    const layer = () => {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      return canvas.getContext('2d')!;
    };
    // Everything except the letters, which throws its shadow into them
    const front = layer();
    front.fillRect(0, 0, W, H);
    front.globalCompositeOperation = 'destination-out';
    write(front, '#000');
    const groove = layer();
    write(groove, '#4f4737');
    groove.globalCompositeOperation = 'source-atop';
    groove.shadowColor = 'rgb(14 9 3 / 1)';
    groove.shadowBlur = 12;
    groove.shadowOffsetY = 8;
    groove.drawImage(front.canvas, 0, 0);

    c.clearRect(0, 0, W, H);
    // The light comes from above, so it catches the lower edge
    c.filter = 'blur(2px)';
    write(c, '#fff', 5);
    write(c, 'rgb(20 14 6 / 0.35)', -3);
    c.filter = 'none';
    c.drawImage(groove.canvas, 0, 0);
  };

  const texture = painted(W, H, draw);
  texture.anisotropy = 8;
  // The font may still be on its way
  void document.fonts.load("600 100px 'Rubik Variable'", text).then(() => {
    const c = (texture.image as HTMLCanvasElement).getContext('2d');
    if (c) draw(c);
    texture.needsUpdate = true;
  });
  return texture;
}

/** The board in the classroom drawer. */
export function chalkboard() {
  return painted(256, 120, (c) => {
    c.fillStyle = '#26473d';
    c.fillRect(0, 0, 256, 120);
    c.fillStyle = '#edebe2';
    c.font = '96px Lalezar, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', 128, 66);
  });
}

/** The CV from far away: a name and a lot of lines. */
export function cvSheet() {
  return painted(290, 410, (c, random) => {
    c.fillStyle = '#fffaf0';
    c.fillRect(0, 0, 290, 410);
    c.fillStyle = '#0f2527';
    c.font = '30px Lalezar, sans-serif';
    c.fillText('Mohamed Abdulaziz', 24, 50);
    c.fillStyle = '#9aa8a6';
    for (let y = 76; y < 380; y += 14) {
      if (y % 84 < 14) continue;
      c.fillRect(24, y, 120 + random() * 120, 5);
    }
  });
}

/** All that his laptop shows of a project under NDA. */
export function padlock(aspect: number) {
  const height = 512;
  const width = Math.round(height * aspect);
  return painted(width, height, (c) => {
    c.fillStyle = '#10292c';
    c.fillRect(0, 0, width, height);
    c.translate(width / 2, height / 2 + 34);
    c.strokeStyle = '#ede8dc';
    c.lineWidth = 34;
    c.beginPath();
    c.arc(0, -70, 66, Math.PI, 0);
    c.lineTo(66, 0);
    c.moveTo(-66, -70);
    c.lineTo(-66, 0);
    c.stroke();
    c.fillStyle = '#ffb04a';
    c.beginPath();
    c.roundRect(-118, -30, 236, 186, 26);
    c.fill();
    c.fillStyle = '#10292c';
    c.beginPath();
    c.arc(0, 46, 24, 0, Math.PI * 2);
    c.fill();
    c.fillRect(-10, 52, 20, 52);
  });
}

/** Whole pictures next to each other, as large as the screen allows. */
export function screenshots(sources: string[], aspect: number) {
  const height = 512;
  const width = Math.round(height * aspect);
  const texture = painted(width, height, (c) => {
    c.fillStyle = '#10292c';
    c.fillRect(0, 0, width, height);
  });
  const context = (texture.image as HTMLCanvasElement).getContext('2d');
  const images = sources.map((source) => Object.assign(new Image(), { src: source }));
  Promise.all(images.map((image) => image.decode())).then(
    () => {
      const gap = images.length > 1 ? 18 : 0;
      const shapes = images.map((image) => image.naturalWidth / image.naturalHeight);
      const total = shapes.reduce((sum, shape) => sum + shape, 0);
      const tall = Math.min(height - gap * 2, (width - gap * (images.length + 1)) / total);
      let x = (width - total * tall - gap * (images.length - 1)) / 2;
      images.forEach((image, i) => {
        context?.drawImage(image, x, (height - tall) / 2, shapes[i] * tall, tall);
        x += shapes[i] * tall + gap;
      });
      texture.needsUpdate = true;
    },
    // Without the pictures the screen stays dark
    () => {},
  );
  return texture;
}

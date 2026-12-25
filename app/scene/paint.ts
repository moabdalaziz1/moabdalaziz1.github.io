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

/** The Nile from a window on the corniche in Maadi: trees, feluccas, an island and the other bank. Invented: it's no real address. */
export function nile(night: boolean) {
  const color = night
    ? { far: ['#1c3044', '#22384d', '#192b3d'], bank: '#12262c', island: '#0f2226', field: '#17302f', ripple: '#5f86a0', sail: '#a9b4b8', shade: '#7d8a92', hull: '#1a1512', stripe: '#6d4038', wall: '#34424b', road: '#1b2830', leaves: ['#0d2023', '#13292a', '#18322f'], trunk: '#171f20' }
    : { far: ['#d9c3a2', '#cdb391', '#e4d3b6'], bank: '#7fa36b', island: '#5f8f52', field: '#93b765', ripple: '#eafaf6', sail: '#fffaf0', shade: '#e3d6bd', hull: '#7a4a2c', stripe: '#d96a4c', wall: '#eadcc0', road: '#b9ab95', leaves: ['#33693f', '#437d47', '#5c9550'], trunk: '#7b5a3c' };
  const horizon = 290;
  const shore = 606;

  // Wider than the window: from the side you see more of the river
  return painted(760, 880, (c, random) => {
    const fill = (from: number, to: number, stops: readonly (readonly [number, string])[]) => {
      const gradient = c.createLinearGradient(0, from, 0, to);
      for (const [at, stop] of stops) gradient.addColorStop(at, stop);
      c.fillStyle = gradient;
      c.fillRect(-122, from, 760, to - from);
    };
    const blob = (x: number, y: number, rx: number, ry: number) => {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, 7);
      c.fill();
    };
    c.translate(122, 140);

    fill(-140, horizon, night ? [[0, '#0b1a2e'], [0.6, '#1f3a55'], [1, '#6d5347']] : [[0, '#6fbfe0'], [0.6, '#b5e0e6'], [1, '#fbeccb']]);
    if (night) {
      c.fillStyle = '#f4ecd0';
      blob(120, 90, 24, 24);
      for (let i = 0; i < 40; i++) c.fillRect(random() * 760 - 122, random() * 340 - 120, 2, 2);
    } else {
      // Egrets on their way to the island
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      for (const [x, y, size] of [[118, 120, 11], [152, 104, 9], [176, 128, 8], [402, 176, 8]]) {
        c.beginPath();
        c.moveTo(x - size, y - size * 0.5);
        c.quadraticCurveTo(x - size * 0.3, y - size * 0.7, x, y);
        c.quadraticCurveTo(x + size * 0.3, y - size * 0.7, x + size, y - size * 0.5);
        c.stroke();
      }
    }

    fill(horizon, 740, night ? [[0, '#4a4a50'], [0.12, '#22405a'], [1, '#0e2436']] : [[0, '#cfe9e0'], [0.2, '#7cc3cc'], [1, '#2f8f9f']]);

    // The other bank, and its lights on the water
    for (let x = -130, i = 0; x < 640; i++) {
      const width = 22 + random() * 26;
      const height = 26 + random() * 44 + (random() > 0.86 ? 38 : 0);
      c.fillStyle = color.far[i % 3];
      c.fillRect(x, horizon - height, width, height);
      for (let y = horizon - height + 7; y < horizon - 14; y += 11) {
        for (let wx = x + 5; wx < x + width - 6; wx += 8) {
          const lit = random() > 0.5;
          if (night && !lit) continue;
          c.fillStyle = night ? '#ffc977' : 'rgb(120 98 74 / 0.45)';
          c.fillRect(wx, y, 3, 5);
        }
      }
      if (night && random() > 0.35) {
        c.fillStyle = 'rgb(255 196 112 / 0.4)';
        for (let y = horizon + 14; y < horizon + 50 + random() * 60; y += 8) c.fillRect(x + width / 2 - 4 + random() * 5, y, 7, 3);
      }
      x += width + 1;
    }
    c.fillStyle = color.bank;
    c.fillRect(-122, horizon - 5, 760, 11);
    for (let x = -120; x < 640; x += 13 + random() * 16) blob(x, horizon - 5, 9 + random() * 8, 5 + random() * 6);

    // Light on the river: long and thin far away, wider near by
    c.fillStyle = color.ripple;
    for (let i = 0; i < 150; i++) {
      const near = random() ** 1.4;
      c.globalAlpha = (night ? 0.12 : 0.22) + random() * 0.25;
      c.fillRect(random() * 780 - 140, horizon + 14 + near * (shore - horizon - 20), 12 + near * 46 * random(), 1.2 + near * 2.4);
    }
    if (night) {
      c.fillStyle = '#f4ecd0';
      for (let y = horizon + 14; y < shore - 14; y += 9) {
        const width = 10 + ((y - horizon) / 300) * 44 * (0.5 + random());
        c.globalAlpha = 0.5;
        c.fillRect(120 - width / 2 + (random() - 0.5) * 14, y, width, 3);
      }
    }
    c.globalAlpha = 1;

    const palm = (x: number, y: number, size: number, leaf: string) => {
      c.strokeStyle = color.trunk;
      c.lineWidth = Math.max(size * 0.07, 1.5);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + size * 0.1, y - size * 0.6, x + size * 0.04, y - size);
      c.stroke();
      c.fillStyle = leaf;
      const top = y - size;
      for (let i = 0; i < 9; i++) {
        // Fronds go up and out, and hang down at their ends
        const angle = Math.PI * (1.08 - (i / 8) * 1.16);
        const reach = size * (i % 2 ? 0.5 : 0.42);
        const endX = x + size * 0.04 + Math.cos(angle) * reach;
        const endY = top - Math.sin(angle) * reach * 0.62 + reach * 0.24;
        const upX = x + size * 0.04 + Math.cos(angle) * reach * 0.55;
        const upY = top - Math.sin(angle) * reach * 0.75 - reach * 0.12;
        c.beginPath();
        c.moveTo(x + size * 0.04, top);
        c.quadraticCurveTo(upX, upY - reach * 0.13, endX, endY);
        c.quadraticCurveTo(upX, upY + reach * 0.16, x + size * 0.04, top);
        c.fill();
      }
    };

    // Fields and palms on the island
    c.fillStyle = color.island;
    blob(560, 338, 250, 13);
    c.fillStyle = color.field;
    blob(570, 333, 215, 8);
    for (const [x, size] of [[356, 24], [378, 34], [398, 27], [452, 38], [478, 30], [530, 36], [590, 32]]) palm(x, 335, size, color.leaves[0]);

    /** One tall, slanted sail, like every felucca. */
    const felucca = (x: number, y: number, size: number) => {
      const at = (px: number, py: number) => [x + px * size, y + py * size] as const;
      c.globalAlpha = night ? 0.16 : 0.4;
      c.fillStyle = color.sail;
      c.beginPath();
      for (const point of [at(-0.36, 0.1), at(0.4, 0.1), at(0.2, 0.85)]) c.lineTo(...point);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = color.sail;
      c.beginPath();
      c.moveTo(...at(-0.42, -0.2));
      c.quadraticCurveTo(...at(-0.08, -1), ...at(0.4, -1.55));
      c.quadraticCurveTo(...at(0.56, -0.8), ...at(0.42, -0.14));
      c.quadraticCurveTo(...at(0, -0.08), ...at(-0.42, -0.2));
      c.fill();
      // The half of the sail that is turned away from the light
      c.fillStyle = color.shade;
      c.beginPath();
      c.moveTo(...at(0.4, -1.55));
      c.quadraticCurveTo(...at(0.56, -0.8), ...at(0.42, -0.14));
      c.quadraticCurveTo(...at(0.36, -0.12), ...at(0.24, -0.11));
      c.quadraticCurveTo(...at(0.4, -0.8), ...at(0.4, -1.55));
      c.fill();
      c.strokeStyle = color.hull;
      c.lineWidth = Math.max(size * 0.035, 1.2);
      c.beginPath();
      c.moveTo(...at(-0.46, -0.16));
      c.quadraticCurveTo(...at(-0.1, -1), ...at(0.42, -1.6));
      c.moveTo(...at(-0.08, 0));
      c.lineTo(...at(-0.08, -0.86));
      c.stroke();
      c.fillStyle = color.hull;
      c.beginPath();
      c.moveTo(...at(-0.72, -0.1));
      c.quadraticCurveTo(...at(0, 0.02), ...at(0.66, -0.07));
      c.quadraticCurveTo(...at(0.5, 0.15), ...at(0.3, 0.15));
      c.lineTo(...at(-0.4, 0.15));
      c.quadraticCurveTo(...at(-0.6, 0.12), ...at(-0.72, -0.1));
      c.fill();
      c.strokeStyle = color.stripe;
      c.beginPath();
      c.moveTo(...at(-0.62, -0.02));
      c.quadraticCurveTo(...at(0, 0.08), ...at(0.56, 0.01));
      c.stroke();
      if (night) {
        c.fillStyle = '#ffc977';
        blob(...at(-0.3, -0.1), size * 0.05, size * 0.05);
      }
    };
    felucca(196, 356, 34);
    felucca(60, 392, 52);
    felucca(424, 462, 92);

    // The corniche: a road, a low wall and its lamps
    c.fillStyle = color.road;
    c.fillRect(-122, shore, 760, 140);
    c.fillStyle = color.wall;
    c.fillRect(-122, shore - 14, 760, 6);
    for (let x = -118; x < 640; x += 17) c.fillRect(x, shore - 12, 6, 20);
    c.fillRect(-122, shore + 6, 760, 9);
    for (const x of [-60, 116, 292, 468, 620]) {
      c.fillStyle = color.wall;
      c.fillRect(x - 2, shore - 66, 4, 70);
      c.fillStyle = night ? '#ffd58c' : '#fffaf0';
      blob(x, shore - 70, 8, 8);
    }
    // Maadi is mostly trees
    for (let layer = 0; layer < 3; layer++) {
      for (let x = -130 + layer * 18; x < 660; x += 44 + random() * 26) {
        const y = shore + 58 + layer * 26 + random() * 16;
        c.fillStyle = color.leaves[layer];
        blob(x, y, 38 + random() * 16, 30 + random() * 12);
        blob(x + 20, y - 14, 22, 18);
        // Flame trees bloom red
        if (night || layer !== 1 || random() > 0.4) continue;
        c.fillStyle = '#e2603c';
        for (let i = 0; i < 9; i++) blob(x - 24 + random() * 56, y - 22 + random() * 18, 5, 4);
      }
    }
    palm(206, 742, 226, color.leaves[1]);
    palm(560, 742, 170, color.leaves[1]);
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
  // On a phone a drawer is narrower than a hundred pixels
  const W = window.innerWidth < 768 ? 512 : 1024;
  const unit = W / 1024;
  const H = Math.round((W * height) / width);
  const words = text.split(' ');
  const splits = words.map((_, i) => [words.slice(0, i).join(' '), words.slice(i).join(' ')].filter(Boolean));

  const draw = (c: CanvasRenderingContext2D) => {
    // The biggest letters that fit, on one line or on two
    // Measuring is slow, so only once: twice the size is twice as wide.
    c.font = "600 100px 'Rubik Variable', sans-serif";
    const options = splits.map((option) => {
      const widths = option.map((line) => c.measureText(line).width / 100);
      return { lines: option, width: Math.max(...widths), uneven: Math.abs(widths[0] - widths.at(-1)!) };
    });
    options.sort((a, b) => a.lines.length - b.lines.length || a.uneven - b.uneven);
    let size = 150 * unit;
    let best = options[0];
    for (; size > 60 * unit; size -= 4 * unit) {
      const fitting = options.find(({ width }) => width * size < W * 0.95);
      if (!fitting) continue;
      best = fitting;
      break;
    }
    const { lines } = best;
    c.font = `600 ${size}px 'Rubik Variable', sans-serif`;
    const write = (context: CanvasRenderingContext2D, color: string, dy = 0) => {
      context.font = c.font;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = context.strokeStyle = color;
      // A round tool leaves round corners
      context.lineWidth = 7 * unit;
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
    groove.shadowBlur = 12 * unit;
    groove.shadowOffsetY = 8 * unit;
    groove.drawImage(front.canvas, 0, 0);

    c.clearRect(0, 0, W, H);
    // The light comes from above, so it catches the lower edge
    c.filter = `blur(${2 * unit}px)`;
    write(c, '#fff', 5 * unit);
    write(c, 'rgb(20 14 6 / 0.35)', -3 * unit);
    c.filter = 'none';
    c.drawImage(groove.canvas, 0, 0);
  };

  const font = "600 100px 'Rubik Variable'";
  const here = document.fonts.check(font, text);
  const texture = painted(W, H, here ? draw : () => {});
  texture.anisotropy = 8;
  if (here) return texture;
  // The font is still on its way
  void document.fonts.load(font, text).then(() => {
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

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
  return painted(516, 600, (c, random) => {
    const sky = c.createLinearGradient(0, 0, 0, 600);
    for (const [at, color] of night
      ? ([[0, '#0b1a2e'], [0.6, '#25405a'], [1, '#8a5a3c']] as const)
      : ([[0, '#8fcbe0'], [0.65, '#dcebe0'], [1, '#f6dcae']] as const)) sky.addColorStop(at, color);
    c.fillStyle = sky;
    c.fillRect(0, 0, 516, 600);

    if (night) {
      c.fillStyle = '#f4ecd0';
      c.beginPath();
      c.arc(120, 90, 24, 0, 7);
      c.fill();
      for (let i = 0; i < 26; i++) c.fillRect(random() * 516, random() * 230, 2, 2);
    }

    const houses = night ? ['#1b2c3c', '#22364a', '#182633'] : ['#d8b98f', '#c9a37a', '#e2c9a4'];
    let x = -20;
    for (let i = 0; x < 516; i++) {
      const width = 95 + random() * 60;
      const top = 250 + random() * 130;
      c.fillStyle = houses[i % 3];
      c.fillRect(x, top, width, 600);
      // Windows, some of them awake
      for (let wy = top + 24; wy < 590; wy += 42) {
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

/** His phone while somebody rings it. */
export function callScreen() {
  return painted(264, 576, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 576);
    sky.addColorStop(0, '#2f7f86');
    sky.addColorStop(1, '#0f2527');
    c.fillStyle = sky;
    c.fillRect(0, 0, 264, 576);
    c.fillStyle = '#fffaf0';
    c.textAlign = 'center';
    c.font = '54px Lalezar, sans-serif';
    c.fillText('You', 132, 190);
    c.font = '26px "Rubik Variable", sans-serif';
    c.fillText('calling…', 132, 230);
    for (const [x, color] of [[74, '#a82a18'], [190, '#3c8a4e']] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, 480, 38, 0, Math.PI * 2);
      c.fill();
    }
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

import sharp from 'sharp';
import { STARTING_COORDINATES } from './config.js';
import { converter, differenceCiede2000 } from "culori";

export const PALETTE_COLORS = [
    "#000000", "#3C3C3C", "#787878", "#D2D2D2", "#FFFFFF", "#600018", "#ED1C24",
    "#FF7F27", "#F6AA09", "#F9DD3B", "#FFFABC", "#0EB968", "#13E67B", "#87FF5E",
    "#0C816E", "#10AEA6", "#13E1BE", "#28509E", "#4093E4", "#60F7F2", "#6B50F6",
    "#99B1FB", "#780C99", "#AA38B9", "#E09FF9", "#CB007A", "#EC1F80", "#F38DA9",
    "#684634", "#95682A", "#F8B277"
];

export type Pixel = { x: number, y: number, color: number };

export function mapColorToPalette(r: number, g: number, b: number): number {
    const toLab = converter("lab");
    const toRgb = converter("rgb");
    const diffFn = differenceCiede2000();
    const inputLab = toLab({ mode: "rgb", r: r / 255, g: g / 255, b: b / 255 });

    let minDiff = Infinity;
    let closestIndex = 0;

    for (let i = 0; i < PALETTE_COLORS.length; i++) {
        const parsed = toRgb(PALETTE_COLORS[i]);
        if (!parsed) continue;
        const paletteLab = toLab(parsed);
        const diff = diffFn(inputLab, paletteLab);

        if (diff < minDiff) {
            minDiff = diff;
            closestIndex = i;
        }
    }

    return closestIndex + 1;
}

export async function loadImagePixels(path: string): Promise<Pixel[]> {
  const { data, info } = await sharp(path)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels: Pixel[] = [];

  for (let i = 0; i < data.length; i += 4) {
    const idx = i / 4;
    let x = idx % info.width;
    let y = Math.floor(idx / info.width);
    const [r, g, b, a] = [
      data[i],
      data[i + 1],
      data[i + 2],
      data[i + 3]
    ];

    x += STARTING_COORDINATES.x;
    y += STARTING_COORDINATES.y;

    if (a < 128) continue;

    pixels.push({ x, y, color: mapColorToPalette(r, g, b) });
  }

  return pixels;
}

export async function saveImagePreview(pixels: Pixel[], path: string): Promise<void> {
  if (pixels.length === 0) return;

  // Find bounds
  const minX = Math.min(...pixels.map(p => p.x));
  const minY = Math.min(...pixels.map(p => p.y));
  const maxX = Math.max(...pixels.map(p => p.x));
  const maxY = Math.max(...pixels.map(p => p.y));
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;

  // RGBA buffer
  const buffer = Buffer.alloc(width * height * 4, 0);

  for (const pixel of pixels) {
    const px = pixel.x - minX;
    const py = pixel.y - minY;
    const idx = (py * width + px) * 4;
    const hex = PALETTE_COLORS[pixel.color - 1] || "#000000";
    const rgb = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (rgb) {
      buffer[idx] = parseInt(rgb[1], 16);
      buffer[idx + 1] = parseInt(rgb[2], 16);
      buffer[idx + 2] = parseInt(rgb[3], 16);
      buffer[idx + 3] = 255;
    }
  }

  await sharp(buffer, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(path);
}

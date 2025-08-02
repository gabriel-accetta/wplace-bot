// src/downscale.ts
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

const PIXEL_SIZE = 15;

const inputPath = path.resolve('./images/sunny.png');    // Your image with 6x6 blocks
const outputPath = path.resolve('./images/sunnydownscaled.png');  // Output with original pixel resolution

async function downscaleImage() {
  const image = sharp(inputPath);
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Unable to read image dimensions.');
  }

  const originalWidth = Math.floor(metadata.width / PIXEL_SIZE);
  const originalHeight = Math.floor(metadata.height / PIXEL_SIZE);

  await image
    .resize(originalWidth, originalHeight, {
      kernel: sharp.kernel.nearest, // preserve pixel art
    })
    .toFile(outputPath);

  console.log(`Image downscaled to ${originalWidth}x${originalHeight}`);
}

downscaleImage().catch(console.error);

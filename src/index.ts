import { loadImagePixels, saveImagePreview } from './utils.js';
import { sendPixels } from './painter.js';
import { PIXELS_PER_BATCH, COOLDOWN_MS } from './config.js';

const IMAGE_PATH = './images/downscaled.png';

async function run() {
  const allPixels = await loadImagePixels(IMAGE_PATH);
  console.log(`Loaded ${allPixels.length} pixels from image`);

  await saveImagePreview(allPixels, './images/preview.png');

  let index = 0;

  while (index < allPixels.length) {
    const batch = allPixels.slice(index, index + PIXELS_PER_BATCH);
    await sendPixels(batch);
    index += PIXELS_PER_BATCH;

    if (index < allPixels.length) {
      console.log(`Waiting ${COOLDOWN_MS / 60000} minutes before next batch...`);
      await new Promise(res => setTimeout(res, COOLDOWN_MS));
    }
  }

  console.log('All pixels painted.');
}

run().catch(console.error);

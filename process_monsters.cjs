const sharp = require('sharp');
const path = require('path');

async function processWithContrast(inputPath, outputPath, isSlime = false) {
    const image = sharp(inputPath);
    const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
    
    const width = info.width;
    const height = info.height;
    const channels = info.channels;
    const rgbaBuffer = Buffer.alloc(width * height * 4);

    let minX = width, maxX = 0, minY = height, maxY = 0;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * channels;
            let r = data[idx];
            let g = data[idx + 1];
            let b = data[idx + 2];

            const outIdx = (y * width + x) * 4;

            // Fundo branco detection
            const isWhite = r > 240 && g > 240 && b > 240;
            if (isWhite) {
                rgbaBuffer[outIdx] = 0;
                rgbaBuffer[outIdx + 1] = 0;
                rgbaBuffer[outIdx + 2] = 0;
                rgbaBuffer[outIdx + 3] = 0;
            } else {
                let alpha = 255;
                if (r > 218 && g > 218 && b > 218) {
                    const avg = (r + g + b) / 3;
                    alpha = Math.max(0, Math.min(255, Math.round((255 - avg) * 7)));
                }

                // Ajuste de brilho e contraste para saltar no 64x64 sem perder a pegada sombria
                // Aumenta ligeiramente a saturação e clareia ossos / olho do slime
                if (isSlime) {
                    // Realça o brilho amarelo/âmbar e verde tóxico
                    g = Math.min(255, Math.round(g * 1.15));
                } else {
                    // No esqueleto clareia os ossos e os destaques do metal para boa legibilidade
                    r = Math.min(255, Math.round(r * 1.12));
                    g = Math.min(255, Math.round(g * 1.10));
                    b = Math.min(255, Math.round(b * 1.08));
                }

                rgbaBuffer[outIdx] = r;
                rgbaBuffer[outIdx + 1] = g;
                rgbaBuffer[outIdx + 2] = b;
                rgbaBuffer[outIdx + 3] = alpha;

                if (alpha > 35) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
    }

    const bboxWidth = maxX - minX + 1;
    const bboxHeight = maxY - minY + 1;

    const croppedBuffer = await sharp(rgbaBuffer, {
        raw: { width, height, channels: 4 }
    })
    .extract({ left: minX, top: minY, width: bboxWidth, height: bboxHeight })
    .png()
    .toBuffer();

    const maxTargetH = isSlime ? 48 : 54;
    const maxTargetW = isSlime ? 58 : 52;
    
    let targetW, targetH;
    if (bboxWidth / bboxHeight > maxTargetW / maxTargetH) {
        targetW = maxTargetW;
        targetH = Math.round((bboxHeight / bboxWidth) * maxTargetW);
    } else {
        targetH = maxTargetH;
        targetW = Math.round((bboxWidth / bboxHeight) * maxTargetH);
    }

    // Usar sharpen suave no downscale
    const resizedBuffer = await sharp(croppedBuffer)
        .resize(targetW, targetH, { kernel: sharp.kernel.lanczos3 })
        .sharpen({ sigma: 0.8, m1: 0.8, m2: 1.2 })
        .png()
        .toBuffer();

    const left = Math.max(0, Math.round(32 - targetW / 2));
    const top = Math.max(0, Math.round(56 - targetH));

    await sharp({
        create: {
            width: 64,
            height: 64,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0 }
        }
    })
    .composite([{
        input: resizedBuffer,
        left: left,
        top: top
    }])
    .png()
    .toFile(outputPath);

    console.log(`Updated: ${outputPath} | Size: ${targetW}x${targetH} at (${left}, ${top})`);
}

async function run() {
    const dir = 'C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8';
    const skelIn = path.join(dir, 'skeleton_warrior_grimdark_1795631771717.jpg');
    const skelOut = path.join(dir, 'skeleton_warrior_64x64.png');
    
    const slimeIn = path.join(dir, 'moss_acid_slime_grimdark_1795631792802.jpg');
    const slimeOut = path.join(dir, 'moss_slime_64x64.png');

    await processWithContrast(skelIn, skelOut, false);
    await processWithContrast(slimeIn, slimeOut, true);

    for (const name of ['skeleton_warrior_64x64', 'moss_slime_64x64']) {
        const p64 = path.join(dir, `${name}.png`);
        const p256 = path.join(dir, `${name}_preview_4x.png`);
        await sharp(p64)
            .resize(256, 256, { kernel: sharp.kernel.nearest })
            .png()
            .toFile(p256);
    }
}

run().catch(console.error);

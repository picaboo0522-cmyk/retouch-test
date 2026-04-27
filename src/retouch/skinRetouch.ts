import { cloneCanvas } from './canvasUtils';
import { ensureOpenCvForSkinRetouch } from './opencvService';
import type { OpenCvMat } from './opencvService';

const FILTER_DIAMETER = 9;
const SIGMA_COLOR = 42;
const SIGMA_SPACE = 42;

export async function applySkinRetouch(
  sourceCanvas: HTMLCanvasElement,
  skinMaskCanvas: HTMLCanvasElement,
): Promise<HTMLCanvasElement> {
  const cv = await ensureOpenCvForSkinRetouch();
  const sourceMat = cv.imread(sourceCanvas);
  const rgbMat = new cv.Mat();
  const smoothedRgbMat = new cv.Mat();
  const smoothedRgbaMat = new cv.Mat();

  try {
    cv.cvtColor(sourceMat, rgbMat, cv.COLOR_RGBA2RGB);
    cv.bilateralFilter?.(
      rgbMat,
      smoothedRgbMat,
      FILTER_DIAMETER,
      SIGMA_COLOR,
      SIGMA_SPACE,
      cv.BORDER_DEFAULT,
    );
    cv.cvtColor(smoothedRgbMat, smoothedRgbaMat, cv.COLOR_RGB2RGBA);

    const smoothedCanvas = document.createElement('canvas');
    smoothedCanvas.width = sourceCanvas.width;
    smoothedCanvas.height = sourceCanvas.height;
    cv.imshow(smoothedCanvas, smoothedRgbaMat);

    return compositeSkinPixels(sourceCanvas, smoothedCanvas, skinMaskCanvas);
  } finally {
    deleteMats(sourceMat, rgbMat, smoothedRgbMat, smoothedRgbaMat);
  }
}

function compositeSkinPixels(
  sourceCanvas: HTMLCanvasElement,
  smoothedCanvas: HTMLCanvasElement,
  skinMaskCanvas: HTMLCanvasElement,
) {
  const outputCanvas = cloneCanvas(sourceCanvas);
  const outputContext = getCanvasContext(outputCanvas);
  const sourceContext = getCanvasContext(sourceCanvas);
  const smoothedContext = getCanvasContext(smoothedCanvas);
  const maskContext = getCanvasContext(skinMaskCanvas);
  const sourceImageData = sourceContext.getImageData(
    0,
    0,
    sourceCanvas.width,
    sourceCanvas.height,
  );
  const smoothedImageData = smoothedContext.getImageData(
    0,
    0,
    smoothedCanvas.width,
    smoothedCanvas.height,
  );
  const maskImageData = maskContext.getImageData(
    0,
    0,
    skinMaskCanvas.width,
    skinMaskCanvas.height,
  );
  const outputImageData = outputContext.createImageData(
    outputCanvas.width,
    outputCanvas.height,
  );

  for (let index = 0; index < sourceImageData.data.length; index += 4) {
    const maskAlpha = maskImageData.data[index] / 255;
    const smoothingAmount = Math.min(0.72, maskAlpha);

    outputImageData.data[index] = blendChannel(
      sourceImageData.data[index],
      smoothedImageData.data[index],
      smoothingAmount,
    );
    outputImageData.data[index + 1] = blendChannel(
      sourceImageData.data[index + 1],
      smoothedImageData.data[index + 1],
      smoothingAmount,
    );
    outputImageData.data[index + 2] = blendChannel(
      sourceImageData.data[index + 2],
      smoothedImageData.data[index + 2],
      smoothingAmount,
    );
    outputImageData.data[index + 3] = sourceImageData.data[index + 3];
  }

  outputContext.putImageData(outputImageData, 0, 0);

  return outputCanvas;
}

function blendChannel(sourceValue: number, smoothedValue: number, amount: number) {
  return Math.round(sourceValue * (1 - amount) + smoothedValue * amount);
}

function deleteMats(...mats: OpenCvMat[]) {
  for (const mat of mats) {
    mat.delete();
  }
}

function getCanvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('2D Canvas 컨텍스트를 생성하지 못했습니다.');
  }

  return context;
}

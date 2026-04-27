import type { BoundingBox, Point } from './types';

type StrokeOptions = {
  color?: string;
  lineWidth?: number;
};

type PointOptions = StrokeOptions & {
  radius?: number;
};

type OverlayOptions = {
  color?: string;
  alpha?: number;
};

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
    image.src = url;
  });
}

export function imageToCanvas(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;

  const context = getCanvasContext(canvas);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas;
}

export function canvasToBlobUrl(
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality?: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas를 이미지 Blob으로 변환하지 못했습니다.'));
          return;
        }

        resolve(URL.createObjectURL(blob));
      },
      type,
      quality,
    );
  });
}

export function cloneCanvas(sourceCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sourceCanvas.width;
  canvas.height = sourceCanvas.height;

  const context = getCanvasContext(canvas);
  context.drawImage(sourceCanvas, 0, 0);

  return canvas;
}

export function drawDebugPoint(
  canvas: HTMLCanvasElement,
  point: Point,
  options: PointOptions = {},
) {
  const context = getCanvasContext(canvas);
  const { color = '#e94b5d', radius = 3 } = options;

  context.save();
  context.fillStyle = color;
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function drawDebugLine(
  canvas: HTMLCanvasElement,
  points: Point[],
  options: StrokeOptions = {},
) {
  if (points.length < 2) {
    return;
  }

  const context = getCanvasContext(canvas);
  const { color = '#26a69a', lineWidth = 2 } = options;

  context.save();
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);

  for (const point of points.slice(1)) {
    context.lineTo(point.x, point.y);
  }

  context.stroke();
  context.restore();
}

export function drawDebugBoundingBox(
  canvas: HTMLCanvasElement,
  boundingBox: BoundingBox,
  options: StrokeOptions = {},
) {
  const context = getCanvasContext(canvas);
  const { color = '#f6a623', lineWidth = 2 } = options;

  context.save();
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.strokeRect(
    boundingBox.x,
    boundingBox.y,
    boundingBox.width,
    boundingBox.height,
  );
  context.restore();
}

export function compositeOverlay(
  sourceCanvas: HTMLCanvasElement,
  overlayCanvas: HTMLCanvasElement,
  options: OverlayOptions = {},
): HTMLCanvasElement {
  const canvas = cloneCanvas(sourceCanvas);
  const context = getCanvasContext(canvas);
  const { color, alpha = 0.35 } = options;

  context.save();
  context.globalAlpha = alpha;

  if (color) {
    const tintedOverlay = document.createElement('canvas');
    tintedOverlay.width = canvas.width;
    tintedOverlay.height = canvas.height;

    const overlayContext = getCanvasContext(tintedOverlay);
    overlayContext.drawImage(overlayCanvas, 0, 0, canvas.width, canvas.height);
    overlayContext.globalCompositeOperation = 'source-in';
    overlayContext.fillStyle = color;
    overlayContext.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(tintedOverlay, 0, 0);
  } else {
    context.drawImage(overlayCanvas, 0, 0, canvas.width, canvas.height);
  }

  context.restore();

  return canvas;
}

function getCanvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('2D Canvas 컨텍스트를 생성하지 못했습니다.');
  }

  return context;
}

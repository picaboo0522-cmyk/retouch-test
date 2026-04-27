import { canvasToBlobUrl } from './canvasUtils';
import type {
  FaceDetectionResult,
  LandmarkPoint,
  SkinMaskResult,
} from './types';

const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379,
  378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127,
  162, 21, 54, 103, 67, 109,
];
const LEFT_EYE = [
  33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7,
];
const RIGHT_EYE = [
  362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381,
  382,
];
const LEFT_EYEBROW = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
const RIGHT_EYEBROW = [336, 296, 334, 293, 300, 276, 283, 282, 295, 285];
const LIPS = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17,
  84, 181, 91, 146,
];
const NOSTRILS = [98, 2, 327];

export async function createSkinMask(
  sourceCanvas: HTMLCanvasElement,
  faceDetectionResult: FaceDetectionResult,
): Promise<SkinMaskResult> {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = sourceCanvas.width;
  maskCanvas.height = sourceCanvas.height;

  const maskContext = getCanvasContext(maskCanvas);
  maskContext.fillStyle = '#000000';
  maskContext.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

  for (const landmarks of faceDetectionResult.landmarks) {
    fillFaceSkinArea(maskContext, landmarks);
    clearFeatureExclusions(maskContext, landmarks);
  }

  const overlayCanvas = createMaskOverlayCanvas(sourceCanvas, maskCanvas);
  const [maskImageUrl, overlayImageUrl] = await Promise.all([
    canvasToBlobUrl(maskCanvas),
    canvasToBlobUrl(overlayCanvas),
  ]);

  return {
    maskCanvas,
    maskImageUrl,
    overlayImageUrl,
  };
}

function fillFaceSkinArea(
  context: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
) {
  context.save();
  context.fillStyle = '#ffffff';
  drawClosedLandmarkPath(context, landmarks, FACE_OVAL, 1.02);
  context.fill();

  // Reinforce common skin regions so small gaps in the oval do not thin the mask.
  fillEllipseAroundLandmarks(context, landmarks, [10, 151, 9], 1.6, 1.1);
  fillEllipseAroundLandmarks(context, landmarks, [205, 50, 187], 1.25, 1.0);
  fillEllipseAroundLandmarks(context, landmarks, [425, 280, 411], 1.25, 1.0);
  fillEllipseAroundLandmarks(context, landmarks, [152, 199, 175], 1.35, 0.9);
  fillEllipseAroundLandmarks(context, landmarks, [1, 4, 5, 195], 1.2, 1.35);
  context.restore();
}

function clearFeatureExclusions(
  context: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
) {
  context.save();
  context.fillStyle = '#000000';

  drawClosedLandmarkPath(context, landmarks, LEFT_EYE, 1.45);
  context.fill();
  drawClosedLandmarkPath(context, landmarks, RIGHT_EYE, 1.45);
  context.fill();
  drawClosedLandmarkPath(context, landmarks, LEFT_EYEBROW, 1.35);
  context.fill();
  drawClosedLandmarkPath(context, landmarks, RIGHT_EYEBROW, 1.35);
  context.fill();
  drawClosedLandmarkPath(context, landmarks, LIPS, 1.35);
  context.fill();

  for (const index of NOSTRILS) {
    const landmark = landmarks[index];

    if (!landmark) {
      continue;
    }

    const radius = getFaceScale(landmarks) * 0.025;
    context.beginPath();
    context.arc(landmark.x, landmark.y, radius, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawClosedLandmarkPath(
  context: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
  indexes: number[],
  scale = 1,
) {
  const points = indexes
    .map((index) => landmarks[index])
    .filter((point): point is LandmarkPoint => Boolean(point));

  if (points.length < 3) {
    return;
  }

  const center = getCenter(points);
  context.beginPath();

  points.forEach((point, index) => {
    const scaledPoint = {
      x: center.x + (point.x - center.x) * scale,
      y: center.y + (point.y - center.y) * scale,
    };

    if (index === 0) {
      context.moveTo(scaledPoint.x, scaledPoint.y);
    } else {
      context.lineTo(scaledPoint.x, scaledPoint.y);
    }
  });

  context.closePath();
}

function fillEllipseAroundLandmarks(
  context: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
  indexes: number[],
  widthScale: number,
  heightScale: number,
) {
  const points = indexes
    .map((index) => landmarks[index])
    .filter((point): point is LandmarkPoint => Boolean(point));

  if (points.length === 0) {
    return;
  }

  const center = getCenter(points);
  const faceScale = getFaceScale(landmarks);
  const radiusX = Math.max(faceScale * 0.075, getSpread(points, 'x') * widthScale);
  const radiusY = Math.max(faceScale * 0.06, getSpread(points, 'y') * heightScale);

  context.beginPath();
  context.ellipse(center.x, center.y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fill();
}

function createMaskOverlayCanvas(
  sourceCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
) {
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = sourceCanvas.width;
  overlayCanvas.height = sourceCanvas.height;

  const overlayContext = getCanvasContext(overlayCanvas);
  overlayContext.drawImage(sourceCanvas, 0, 0);

  const maskContext = getCanvasContext(maskCanvas);
  const maskImageData = maskContext.getImageData(
    0,
    0,
    maskCanvas.width,
    maskCanvas.height,
  );
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = sourceCanvas.width;
  colorCanvas.height = sourceCanvas.height;

  const colorContext = getCanvasContext(colorCanvas);
  const colorImageData = colorContext.createImageData(
    colorCanvas.width,
    colorCanvas.height,
  );

  for (let index = 0; index < maskImageData.data.length; index += 4) {
    colorImageData.data[index] = 31;
    colorImageData.data[index + 1] = 111;
    colorImageData.data[index + 2] = 91;
    colorImageData.data[index + 3] = Math.round(maskImageData.data[index] * 0.42);
  }

  colorContext.putImageData(colorImageData, 0, 0);
  overlayContext.drawImage(colorCanvas, 0, 0);

  return overlayCanvas;
}

function getCenter(points: LandmarkPoint[]) {
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

function getSpread(points: LandmarkPoint[], axis: 'x' | 'y') {
  const values = points.map((point) => point[axis]);

  return Math.max(...values) - Math.min(...values);
}

function getFaceScale(landmarks: LandmarkPoint[]) {
  const points = FACE_OVAL.map((index) => landmarks[index]).filter(
    (point): point is LandmarkPoint => Boolean(point),
  );

  if (points.length === 0) {
    return 100;
  }

  return Math.max(getSpread(points, 'x'), getSpread(points, 'y'));
}

function getCanvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('2D Canvas 컨텍스트를 생성하지 못했습니다.');
  }

  return context;
}

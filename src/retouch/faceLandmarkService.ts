import {
  FaceLandmarker,
  FilesetResolver,
  type ImageSource,
} from '@mediapipe/tasks-vision';
import type { BoundingBox, FaceDetectionResult, LandmarkPoint } from './types';

const WASM_FILES_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm';
const MODEL_ASSET_PATH = '/models/face_landmarker.task';
const LARGE_IMAGE_THRESHOLD = 1200;
const TILE_SIZE = 960;
const TILE_OVERLAP_RATIO = 0.35;
const DUPLICATE_IOU_THRESHOLD = 0.28;

let faceLandmarkerPromise: Promise<FaceLandmarker> | undefined;

export async function createFaceLandmarker(): Promise<FaceLandmarker> {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = initializeFaceLandmarker().catch((error) => {
      faceLandmarkerPromise = undefined;
      throw new Error(
        `Face Landmarker 초기화에 실패했습니다. public/models/face_landmarker.task 파일을 확인하세요. ${
          error instanceof Error ? error.message : ''
        }`.trim(),
      );
    });
  }

  return faceLandmarkerPromise;
}

export async function detectFaceLandmarks(
  image: ImageSource,
): Promise<FaceDetectionResult> {
  const faceLandmarker = await createFaceLandmarker();
  const sourceCanvas = imageSourceToCanvas(image);
  const candidates = detectOnCanvas(faceLandmarker, sourceCanvas, 0, 0);

  if (
    sourceCanvas.width > LARGE_IMAGE_THRESHOLD ||
    sourceCanvas.height > LARGE_IMAGE_THRESHOLD
  ) {
    candidates.push(...detectOnTiledCanvases(faceLandmarker, sourceCanvas));
  }

  const faces = dedupeFaces(candidates);

  return {
    faceCount: faces.length,
    landmarks: faces.map((face) => face.landmarks),
    boundingBoxes: faces.map((face) => face.boundingBox),
  };
}

function detectOnTiledCanvases(
  faceLandmarker: FaceLandmarker,
  sourceCanvas: HTMLCanvasElement,
) {
  const faces: DetectedFace[] = [];
  const step = Math.max(1, Math.round(TILE_SIZE * (1 - TILE_OVERLAP_RATIO)));

  for (let y = 0; y < sourceCanvas.height; y += step) {
    const tileY = Math.min(y, Math.max(0, sourceCanvas.height - TILE_SIZE));

    for (let x = 0; x < sourceCanvas.width; x += step) {
      const tileX = Math.min(x, Math.max(0, sourceCanvas.width - TILE_SIZE));
      const tileWidth = Math.min(TILE_SIZE, sourceCanvas.width - tileX);
      const tileHeight = Math.min(TILE_SIZE, sourceCanvas.height - tileY);
      const tileCanvas = document.createElement('canvas');

      tileCanvas.width = tileWidth;
      tileCanvas.height = tileHeight;
      tileCanvas
        .getContext('2d')
        ?.drawImage(
          sourceCanvas,
          tileX,
          tileY,
          tileWidth,
          tileHeight,
          0,
          0,
          tileWidth,
          tileHeight,
        );

      faces.push(
        ...detectOnCanvas(faceLandmarker, tileCanvas, tileX, tileY).filter(
          (face) => isFaceInsideTile(face.boundingBox, tileX, tileY, tileWidth, tileHeight),
        ),
      );

      if (tileX + tileWidth >= sourceCanvas.width) {
        break;
      }
    }

    if (tileY + Math.min(TILE_SIZE, sourceCanvas.height - tileY) >= sourceCanvas.height) {
      break;
    }
  }

  return faces;
}

type DetectedFace = {
  landmarks: LandmarkPoint[];
  boundingBox: BoundingBox;
};

function detectOnCanvas(
  faceLandmarker: FaceLandmarker,
  canvas: HTMLCanvasElement,
  offsetX: number,
  offsetY: number,
): DetectedFace[] {
  const detection = faceLandmarker.detect(canvas);

  return detection.faceLandmarks.map((faceLandmarks) => {
    const landmarks = faceLandmarks.map<LandmarkPoint>((landmark) => ({
      x: landmark.x * canvas.width + offsetX,
      y: landmark.y * canvas.height + offsetY,
      z: landmark.z,
    }));

    return {
      landmarks,
      boundingBox: calculateBoundingBox(landmarks),
    };
  });
}

function dedupeFaces(faces: DetectedFace[]): DetectedFace[] {
  const sortedFaces = [...faces].sort(
    (a, b) => getBoxArea(b.boundingBox) - getBoxArea(a.boundingBox),
  );
  const dedupedFaces: DetectedFace[] = [];

  for (const face of sortedFaces) {
    const isDuplicate = dedupedFaces.some(
      (existingFace) =>
        calculateIntersectionOverUnion(
          face.boundingBox,
          existingFace.boundingBox,
        ) > DUPLICATE_IOU_THRESHOLD,
    );

    if (!isDuplicate) {
      dedupedFaces.push(face);
    }
  }

  return dedupedFaces;
}

async function initializeFaceLandmarker() {
  const filesetResolver = await FilesetResolver.forVisionTasks(WASM_FILES_PATH);

  return FaceLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath: MODEL_ASSET_PATH,
      delegate: 'GPU',
    },
    runningMode: 'IMAGE',
    numFaces: 20,
    minFaceDetectionConfidence: 0.25,
    minFacePresenceConfidence: 0.25,
    minTrackingConfidence: 0.25,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: false,
  });
}

function imageSourceToCanvas(image: ImageSource): HTMLCanvasElement {
  if (image instanceof HTMLCanvasElement) {
    return image;
  }

  const { width, height } = getImageSize(image);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('얼굴 감지용 Canvas 컨텍스트를 생성하지 못했습니다.');
  }

  if (image instanceof ImageData) {
    context.putImageData(image, 0, 0);
  } else {
    context.drawImage(image, 0, 0, width, height);
  }

  return canvas;
}

function getImageSize(image: ImageSource): { width: number; height: number } {
  if (image instanceof HTMLImageElement) {
    return {
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
    };
  }

  if (image instanceof HTMLVideoElement) {
    return {
      width: image.videoWidth || image.width,
      height: image.videoHeight || image.height,
    };
  }

  if ('displayWidth' in image && 'displayHeight' in image) {
    return {
      width: image.displayWidth,
      height: image.displayHeight,
    };
  }

  return {
    width: image.width,
    height: image.height,
  };
}

function isFaceInsideTile(
  boundingBox: BoundingBox,
  tileX: number,
  tileY: number,
  tileWidth: number,
  tileHeight: number,
) {
  const centerX = boundingBox.x + boundingBox.width / 2;
  const centerY = boundingBox.y + boundingBox.height / 2;
  const marginX = tileWidth * 0.08;
  const marginY = tileHeight * 0.08;

  return (
    centerX >= tileX + marginX &&
    centerX <= tileX + tileWidth - marginX &&
    centerY >= tileY + marginY &&
    centerY <= tileY + tileHeight - marginY
  );
}

function calculateBoundingBox(landmarks: LandmarkPoint[]): BoundingBox {
  const xCoordinates = landmarks.map((landmark) => landmark.x);
  const yCoordinates = landmarks.map((landmark) => landmark.y);
  const minX = Math.min(...xCoordinates);
  const maxX = Math.max(...xCoordinates);
  const minY = Math.min(...yCoordinates);
  const maxY = Math.max(...yCoordinates);

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function getBoxArea(boundingBox: BoundingBox) {
  return boundingBox.width * boundingBox.height;
}

function calculateIntersectionOverUnion(
  firstBox: BoundingBox,
  secondBox: BoundingBox,
) {
  const intersectionLeft = Math.max(firstBox.x, secondBox.x);
  const intersectionTop = Math.max(firstBox.y, secondBox.y);
  const intersectionRight = Math.min(
    firstBox.x + firstBox.width,
    secondBox.x + secondBox.width,
  );
  const intersectionBottom = Math.min(
    firstBox.y + firstBox.height,
    secondBox.y + secondBox.height,
  );
  const intersectionWidth = Math.max(0, intersectionRight - intersectionLeft);
  const intersectionHeight = Math.max(0, intersectionBottom - intersectionTop);
  const intersectionArea = intersectionWidth * intersectionHeight;
  const unionArea =
    getBoxArea(firstBox) + getBoxArea(secondBox) - intersectionArea;

  return unionArea > 0 ? intersectionArea / unionArea : 0;
}

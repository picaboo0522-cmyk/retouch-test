import {
  FaceLandmarker,
  FilesetResolver,
  type ImageSource,
} from '@mediapipe/tasks-vision';
import type { BoundingBox, FaceDetectionResult, LandmarkPoint } from './types';

const WASM_FILES_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm';
const MODEL_ASSET_PATH = '/models/face_landmarker.task';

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
  const detection = faceLandmarker.detect(image);
  const { width, height } = getImageSize(image);

  const landmarks = detection.faceLandmarks.map((faceLandmarks) =>
    faceLandmarks.map<LandmarkPoint>((landmark) => ({
      x: landmark.x * width,
      y: landmark.y * height,
      z: landmark.z,
    })),
  );

  return {
    faceCount: landmarks.length,
    landmarks,
    boundingBoxes: landmarks.map(calculateBoundingBox),
  };
}

async function initializeFaceLandmarker() {
  const filesetResolver = await FilesetResolver.forVisionTasks(WASM_FILES_PATH);

  return FaceLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath: MODEL_ASSET_PATH,
      delegate: 'GPU',
    },
    runningMode: 'IMAGE',
    numFaces: 10,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: false,
  });
}

function getImageSize(image: ImageSource) {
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

import { FaceLandmarker } from '@mediapipe/tasks-vision';
import {
  canvasToBlobUrl,
  cloneCanvas,
  drawDebugBoundingBox,
  drawDebugLine,
  drawDebugPoint,
} from './canvasUtils';
import type { FaceDetectionResult, LandmarkPoint } from './types';

type LandmarkConnection = {
  start: number;
  end: number;
};

const featureConnectionGroups = [
  {
    connections: FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
    color: '#f6a623',
    lineWidth: 2,
  },
  {
    connections: FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
    color: '#2f80ed',
    lineWidth: 2,
  },
  {
    connections: FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
    color: '#2f80ed',
    lineWidth: 2,
  },
  {
    connections: FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW,
    color: '#8e44ad',
    lineWidth: 2,
  },
  {
    connections: FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW,
    color: '#8e44ad',
    lineWidth: 2,
  },
  {
    connections: FaceLandmarker.FACE_LANDMARKS_LIPS,
    color: '#e94b5d',
    lineWidth: 2,
  },
  {
    connections: FaceLandmarker.FACE_LANDMARKS_CONTOURS,
    color: '#26a69a',
    lineWidth: 1,
  },
];

export async function renderFaceDetectionDebugOverlay(
  sourceCanvas: HTMLCanvasElement,
  faceDetectionResult: FaceDetectionResult,
): Promise<string> {
  if (faceDetectionResult.faceCount === 0) {
    return canvasToBlobUrl(sourceCanvas);
  }

  const debugCanvas = cloneCanvas(sourceCanvas);

  faceDetectionResult.landmarks.forEach((landmarks, faceIndex) => {
    landmarks.forEach((landmark) => {
      drawDebugPoint(debugCanvas, landmark, {
        color: 'rgba(255, 255, 255, 0.82)',
        radius: 1.2,
      });
    });

    for (const group of featureConnectionGroups) {
      drawConnections(debugCanvas, landmarks, group.connections, {
        color: group.color,
        lineWidth: group.lineWidth,
      });
    }

    drawDebugBoundingBox(
      debugCanvas,
      faceDetectionResult.boundingBoxes[faceIndex],
      {
        color: '#f6a623',
        lineWidth: 3,
      },
    );
  });

  return canvasToBlobUrl(debugCanvas);
}

function drawConnections(
  canvas: HTMLCanvasElement,
  landmarks: LandmarkPoint[],
  connections: LandmarkConnection[],
  options: { color: string; lineWidth: number },
) {
  for (const connection of connections) {
    const start = landmarks[connection.start];
    const end = landmarks[connection.end];

    if (!start || !end) {
      continue;
    }

    drawDebugLine(canvas, [start, end], options);
  }
}

export type PipelineStatus =
  | 'idle'
  | 'loadingImage'
  | 'detectingFace'
  | 'creatingSkinMask'
  | 'applyingSkinRetouch'
  | 'applyingFeatureRetouch'
  | 'renderingFinal'
  | 'done'
  | 'failed';

export type PipelineResultKey =
  | 'original'
  | 'faceDetected'
  | 'skinMask'
  | 'skinMaskOverlay'
  | 'skinRetouched'
  | 'eyeOverlay'
  | 'eyeRetouched'
  | 'faceShapeOverlay'
  | 'faceShapeRetouched'
  | 'featureRetouched'
  | 'final'
  | 'error';

export type ImageResultKey = Exclude<PipelineResultKey, 'error'>;

export type Point = {
  x: number;
  y: number;
};

export type LandmarkPoint = Point & {
  z?: number;
};

export type BoundingBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PipelineImageResult = {
  imageUrl: string;
  title?: string;
  description?: string;
};

export type PipelineResults = Partial<
  Record<ImageResultKey, PipelineImageResult>
> & {
  error?: string;
};

export type FaceDetectionResult = {
  faceCount: number;
  landmarks: LandmarkPoint[][];
  boundingBoxes: BoundingBox[];
  debugImageUrl?: string;
};

export type SkinMaskResult = {
  maskCanvas: HTMLCanvasElement;
  maskImageUrl: string;
  overlayImageUrl: string;
};

export type PipelineTimings = {
  faceDetectionTimeMs?: number;
  skinMaskTimeMs?: number;
  skinRetouchTimeMs?: number;
  featureRetouchTimeMs?: number;
  finalRenderTimeMs?: number;
  totalTimeMs?: number;
};

export type RetouchPipelineState = {
  sourceImageUrl?: string;
  status: PipelineStatus;
  results: PipelineResults;
  faceDetection?: FaceDetectionResult;
  skinMask?: SkinMaskResult;
  timings: PipelineTimings;
  error?: string;
};

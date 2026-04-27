const OPENCV_SCRIPT_PATH = '/opencv/opencv.js';
const OPENCV_READY_TIMEOUT_MS = 12000;

type OpenCvRuntime = {
  onRuntimeInitialized?: () => void;
  Mat?: new () => OpenCvMat;
  BORDER_DEFAULT?: number;
  COLOR_RGBA2RGB?: number;
  COLOR_RGB2RGBA?: number;
  bilateralFilter?: (
    source: OpenCvMat,
    destination: OpenCvMat,
    diameter: number,
    sigmaColor: number,
    sigmaSpace: number,
    borderType: number,
  ) => void;
  cvtColor?: (source: OpenCvMat, destination: OpenCvMat, code: number) => void;
  imread?: (source: HTMLCanvasElement | HTMLImageElement) => OpenCvMat;
  imshow?: (canvas: HTMLCanvasElement, source: OpenCvMat) => void;
};

export type ReadyOpenCvRuntime = Required<
  Pick<
    OpenCvRuntime,
    | 'Mat'
    | 'BORDER_DEFAULT'
    | 'COLOR_RGBA2RGB'
    | 'COLOR_RGB2RGBA'
    | 'bilateralFilter'
    | 'cvtColor'
    | 'imread'
    | 'imshow'
  >
> &
  OpenCvRuntime;

declare global {
  interface Window {
    cv?: OpenCvRuntime;
  }
}

export type OpenCvMat = {
  delete: () => void;
};

let openCvPromise: Promise<ReadyOpenCvRuntime> | undefined;

export function loadOpenCv(): Promise<ReadyOpenCvRuntime> {
  if (isOpenCvReady(window.cv)) {
    return Promise.resolve(window.cv);
  }

  if (!openCvPromise) {
    openCvPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector<HTMLScriptElement>(
        `script[src="${OPENCV_SCRIPT_PATH}"]`,
      );
      const script = existingScript ?? document.createElement('script');

      const handleReady = () => {
        waitForOpenCvReady().then(resolve).catch(reject);
      };

      script.addEventListener('load', handleReady, { once: true });
      script.addEventListener(
        'error',
        () => {
          openCvPromise = undefined;
          reject(
            new Error(
              'OpenCV.js 로드에 실패했습니다. public/opencv/opencv.js 파일을 확인하세요.',
            ),
          );
        },
        { once: true },
      );

      if (!existingScript) {
        script.async = true;
        script.src = OPENCV_SCRIPT_PATH;
        document.body.appendChild(script);
      } else {
        handleReady();
      }
    });
  }

  return openCvPromise;
}

export async function ensureOpenCvForSkinRetouch() {
  const cv = await loadOpenCv();

  if (!cv.bilateralFilter) {
    throw new Error('OpenCV bilateralFilter를 사용할 수 없습니다.');
  }

  return cv;
}

function waitForOpenCvReady(): Promise<ReadyOpenCvRuntime> {
  const cv = window.cv;

  if (!cv) {
    return Promise.reject(new Error('OpenCV.js 런타임을 찾지 못했습니다.'));
  }

  if (isOpenCvReady(cv)) {
    return Promise.resolve(cv);
  }

  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const previousRuntimeInitialized = cv.onRuntimeInitialized;
    let intervalId: number | undefined;
    let settled = false;

    const resolveIfReady = () => {
      if (settled) {
        return true;
      }

      if (isOpenCvReady(window.cv)) {
        settled = true;
        if (intervalId) {
          window.clearInterval(intervalId);
        }
        resolve(window.cv);
        return true;
      }

      return false;
    };

    const thenableCv = cv as OpenCvRuntime & {
      then?: (callback: (cv: OpenCvRuntime) => void) => OpenCvRuntime;
    };

    if (thenableCv.then) {
      thenableCv.then((readyCv: OpenCvRuntime) => {
        if (!settled && isOpenCvReady(readyCv)) {
          settled = true;
          if (intervalId) {
            window.clearInterval(intervalId);
          }
          resolve(readyCv);
        }
      });
    }

    cv.onRuntimeInitialized = () => {
      previousRuntimeInitialized?.();
      resolveIfReady();
    };

    intervalId = window.setInterval(() => {
      if (resolveIfReady()) {
        return;
      }

      if (Date.now() - startedAt > OPENCV_READY_TIMEOUT_MS) {
        settled = true;
        window.clearInterval(intervalId);
        openCvPromise = undefined;
        reject(new Error('OpenCV.js 초기화 시간이 초과되었습니다.'));
      }
    }, 50);
  });
}

function isOpenCvReady(
  cv: OpenCvRuntime | undefined,
): cv is ReadyOpenCvRuntime {
  return Boolean(
    cv?.Mat &&
      cv.imread &&
      cv.imshow &&
      cv.cvtColor &&
      cv.bilateralFilter,
  );
}

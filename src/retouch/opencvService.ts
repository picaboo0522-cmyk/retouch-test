const OPENCV_SCRIPT_PATH = '/opencv/opencv.js';

type OpenCvRuntime = {
  onRuntimeInitialized?: () => void;
  bilateralFilter?: unknown;
};

declare global {
  interface Window {
    cv?: OpenCvRuntime;
  }
}

let openCvPromise: Promise<OpenCvRuntime> | undefined;

export function loadOpenCv(): Promise<OpenCvRuntime> {
  if (window.cv?.bilateralFilter) {
    return Promise.resolve(window.cv);
  }

  if (!openCvPromise) {
    openCvPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector<HTMLScriptElement>(
        `script[src="${OPENCV_SCRIPT_PATH}"]`,
      );
      const script = existingScript ?? document.createElement('script');

      const handleReady = () => {
        const cv = window.cv;

        if (!cv) {
          reject(new Error('OpenCV.js 런타임을 찾지 못했습니다.'));
          return;
        }

        if (cv.bilateralFilter) {
          resolve(cv);
          return;
        }

        cv.onRuntimeInitialized = () => resolve(cv);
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

import { useEffect, useRef, useState } from 'react';
import { ImageUploader } from '../components/ImageUploader';
import { PipelineResultGrid } from '../components/PipelineResultGrid';
import { PipelineStatus } from '../components/PipelineStatus';
import { canvasToBlobUrl, imageToCanvas, loadImage } from '../retouch/canvasUtils';
import { renderFaceDetectionDebugOverlay } from '../retouch/faceDetectionDebug';
import { detectFaceLandmarks } from '../retouch/faceLandmarkService';
import { createSkinMask } from '../retouch/skinMask';
import { applySkinRetouch } from '../retouch/skinRetouch';
import type {
  FaceDetectionResult,
  PipelineResults,
  PipelineStatus as PipelineStatusValue,
  SkinMaskResult,
} from '../retouch/types';

export function RetouchTestPage() {
  const [sourceFileName, setSourceFileName] = useState<string>();
  const [status, setStatus] = useState<PipelineStatusValue>('idle');
  const [results, setResults] = useState<PipelineResults>({});
  const [faceDetection, setFaceDetection] = useState<FaceDetectionResult>();
  const [skinMask, setSkinMask] = useState<SkinMaskResult>();
  const [errorMessage, setErrorMessage] = useState<string>();
  const objectUrlRef = useRef<string | undefined>(undefined);
  const generatedObjectUrlsRef = useRef<string[]>([]);
  const requestIdRef = useRef(0);

  const pipelineActions = [
    '전체 보정 실행',
    '얼굴 감지',
    '피부 마스크',
    '피부 보정',
    '눈 보정',
    '윤곽 보정',
    '최종 결과',
  ];

  const revokeGeneratedObjectUrls = () => {
    for (const url of generatedObjectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }

    generatedObjectUrlsRef.current = [];
  };

  const handleImageSelected = (imageUrl: string, file: File) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }

    revokeGeneratedObjectUrls();
    objectUrlRef.current = imageUrl;
    setSourceFileName(file.name);
    setStatus('loadingImage');
    setFaceDetection(undefined);
    setSkinMask(undefined);
    setErrorMessage(undefined);
    setResults({
      original: {
        imageUrl,
        title: '원본',
        description: file.name,
      },
    });

    void runFaceDetection(imageUrl, file.name, requestIdRef.current + 1);
    requestIdRef.current += 1;
  };

  const handleUploadError = (message: string) => {
    setStatus('failed');
    setErrorMessage(message);
  };

  const runFaceDetection = async (
    imageUrl: string,
    fileName: string,
    requestId: number,
  ) => {
    try {
      const image = await loadImage(imageUrl);

      if (requestId !== requestIdRef.current) {
        return;
      }

      const sourceCanvas = imageToCanvas(image);
      setStatus('detectingFace');

      const faceDetectionResult = await detectFaceLandmarks(sourceCanvas);

      if (requestId !== requestIdRef.current) {
        return;
      }

      const debugImageUrl = await renderFaceDetectionDebugOverlay(
        sourceCanvas,
        faceDetectionResult,
      );

      generatedObjectUrlsRef.current.push(debugImageUrl);
      const resultWithDebugImage = {
        ...faceDetectionResult,
        debugImageUrl,
      };

      setFaceDetection(resultWithDebugImage);
      setResults((currentResults) => ({
        ...currentResults,
        original: {
          imageUrl,
          title: '원본',
          description: fileName,
        },
        faceDetected: {
          imageUrl: debugImageUrl,
          title: '얼굴 감지',
          description:
            faceDetectionResult.faceCount > 0
              ? `감지된 얼굴 ${faceDetectionResult.faceCount}개`
              : '감지된 얼굴 없음',
        },
      }));

      setStatus('creatingSkinMask');

      const skinMaskResult = await createSkinMask(
        sourceCanvas,
        resultWithDebugImage,
      );

      if (requestId !== requestIdRef.current) {
        URL.revokeObjectURL(skinMaskResult.maskImageUrl);
        URL.revokeObjectURL(skinMaskResult.overlayImageUrl);
        return;
      }

      generatedObjectUrlsRef.current.push(
        skinMaskResult.maskImageUrl,
        skinMaskResult.overlayImageUrl,
      );
      setSkinMask(skinMaskResult);
      setResults((currentResults) => ({
        ...currentResults,
        skinMask: {
          imageUrl: skinMaskResult.maskImageUrl,
          title: '피부 마스크',
          description:
            faceDetectionResult.faceCount > 0
              ? '흰색: 보정 대상, 검은색: 제외 영역'
              : '감지된 얼굴 없음',
        },
        skinMaskOverlay: {
          imageUrl: skinMaskResult.overlayImageUrl,
          title: '피부 마스크 오버레이',
          description:
            faceDetectionResult.faceCount > 0
              ? '원본 위에 보정 대상 영역 표시'
              : '감지된 얼굴 없음',
        },
      }));

      setStatus('applyingSkinRetouch');

      const skinRetouchedCanvas = await applySkinRetouch(
        sourceCanvas,
        skinMaskResult.maskCanvas,
      );
      const skinRetouchedImageUrl = await canvasToBlobUrl(skinRetouchedCanvas);

      if (requestId !== requestIdRef.current) {
        URL.revokeObjectURL(skinRetouchedImageUrl);
        return;
      }

      generatedObjectUrlsRef.current.push(skinRetouchedImageUrl);
      setResults((currentResults) => ({
        ...currentResults,
        skinRetouched: {
          imageUrl: skinRetouchedImageUrl,
          title: '피부 보정',
          description:
            faceDetectionResult.faceCount > 0
              ? '피부 마스크 영역에 smoothing 적용'
              : '감지된 얼굴 없음',
        },
      }));
      setStatus('done');
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setStatus('failed');
      setErrorMessage(
        error instanceof Error
          ? `파이프라인 실패: ${error.message}`
          : '얼굴 감지 중 알 수 없는 오류가 발생했습니다.',
      );
    }
  };

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      revokeGeneratedObjectUrls();
    };
  }, []);

  return (
    <main className="app-shell">
      <section className="intro">
        <p className="eyebrow">Developer test app</p>
        <h1>Auto Retouch Test Pipeline</h1>
        <p>
          사진을 업로드하면 자동으로 보정 테스트가 실행됩니다. 얼굴 감지,
          피부 보정, 이목구비 보정, 최종 결과를 단계별로 검증할 수 있습니다.
        </p>
      </section>

      <section className="test-layout" aria-label="자동 보정 테스트 작업 영역">
        <div className="primary-column">
          <section className="panel upload-panel" aria-labelledby="upload-title">
            <div>
              <p className="section-kicker">Input</p>
              <h2 id="upload-title">이미지 업로드</h2>
            </div>
            <ImageUploader
              onImageSelected={handleImageSelected}
              onError={handleUploadError}
            />
            {sourceFileName ? (
              <p className="upload-summary">선택된 파일: {sourceFileName}</p>
            ) : null}
          </section>

          <section className="panel" aria-labelledby="results-title">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Outputs</p>
                <h2 id="results-title">단계별 결과</h2>
              </div>
              <span className="muted-label">11 steps</span>
            </div>
            <PipelineResultGrid results={results} />
          </section>
        </div>

        <aside className="side-column" aria-label="파이프라인 상태와 제어">
          <section className="panel status-panel" aria-labelledby="status-title">
            <p className="section-kicker">Status</p>
            <h2 id="status-title">현재 상태</h2>
            <PipelineStatus status={status} errorMessage={errorMessage} />
            <p className="face-count">
              감지된 얼굴: {faceDetection ? `${faceDetection.faceCount}개` : '-'}
            </p>
            <p className="face-count">
              피부 마스크: {skinMask ? '생성됨' : '-'}
            </p>
          </section>

          <section className="panel" aria-labelledby="controls-title">
            <p className="section-kicker">Controls</p>
            <h2 id="controls-title">개별 실행</h2>
            <div className="action-list">
              {pipelineActions.map((label) => (
                <button type="button" disabled key={label}>
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section className="panel" aria-labelledby="timings-title">
            <p className="section-kicker">Timing</p>
            <h2 id="timings-title">처리 시간</h2>
            <dl className="timing-list">
              <div>
                <dt>얼굴 감지</dt>
                <dd>-</dd>
              </div>
              <div>
                <dt>피부 보정</dt>
                <dd>-</dd>
              </div>
              <div>
                <dt>최종 렌더</dt>
                <dd>-</dd>
              </div>
            </dl>
          </section>

          <section className="panel error-panel" aria-labelledby="error-title">
            <p className="section-kicker">Error</p>
            <h2 id="error-title">오류 메시지</h2>
            <p>{errorMessage ?? '표시할 오류가 없습니다.'}</p>
          </section>
        </aside>
      </section>
    </main>
  );
}

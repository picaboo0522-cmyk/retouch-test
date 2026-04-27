import { useEffect, useRef, useState } from 'react';
import { ImageUploader } from '../components/ImageUploader';
import type { PipelineResults } from '../retouch/types';

const resultCards = [
  { key: 'original', title: '원본' },
  { key: 'faceDetected', title: '얼굴 감지' },
  { key: 'skinMask', title: '피부 마스크' },
  { key: 'skinMaskOverlay', title: '피부 마스크 오버레이' },
  { key: 'skinRetouched', title: '피부 보정' },
  { key: 'eyeOverlay', title: '눈 영역 오버레이' },
  { key: 'eyeRetouched', title: '눈 보정' },
  { key: 'faceShapeOverlay', title: '윤곽 오버레이' },
  { key: 'faceShapeRetouched', title: '윤곽 보정' },
  { key: 'featureRetouched', title: '이목구비 최종' },
  { key: 'final', title: '최종 결과' },
] as const;

export function RetouchTestPage() {
  const [sourceImageUrl, setSourceImageUrl] = useState<string>();
  const [sourceFileName, setSourceFileName] = useState<string>();
  const [results, setResults] = useState<PipelineResults>({});
  const [errorMessage, setErrorMessage] = useState<string>();
  const objectUrlRef = useRef<string | undefined>(undefined);

  const pipelineActions = [
    '전체 보정 실행',
    '얼굴 감지',
    '피부 마스크',
    '피부 보정',
    '눈 보정',
    '윤곽 보정',
    '최종 결과',
  ];

  const handleImageSelected = (imageUrl: string, file: File) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }

    objectUrlRef.current = imageUrl;
    setSourceImageUrl(imageUrl);
    setSourceFileName(file.name);
    setErrorMessage(undefined);
    setResults({
      original: {
        imageUrl,
        title: '원본',
        description: file.name,
      },
    });
  };

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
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
              onError={setErrorMessage}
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
            <div className="result-grid">
              {resultCards.map(({ key, title }) => (
                <article className="result-card" key={key}>
                  {results[key]?.imageUrl ? (
                    <img src={results[key].imageUrl} alt={`${title} 결과`} />
                  ) : (
                    <div className="image-placeholder">아직 결과 없음</div>
                  )}
                  <div>
                    <h3>{title}</h3>
                    {results[key]?.description ? (
                      <p>{results[key].description}</p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="side-column" aria-label="파이프라인 상태와 제어">
          <section className="panel status-panel" aria-labelledby="status-title">
            <p className="section-kicker">Status</p>
            <h2 id="status-title">현재 상태</h2>
            <div className="status-pill">
              {sourceImageUrl ? '이미지 업로드 완료' : '대기 중'}
            </div>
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

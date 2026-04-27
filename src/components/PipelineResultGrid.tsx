import type { ImageResultKey, PipelineResults } from '../retouch/types';
import { ResultCard } from './ResultCard';

type ResultDefinition = {
  key: ImageResultKey;
  title: string;
  description: string;
  downloadFileName: string;
};

const resultDefinitions: ResultDefinition[] = [
  {
    key: 'original',
    title: '원본',
    description: '업로드한 원본 이미지',
    downloadFileName: 'retouch-original.png',
  },
  {
    key: 'faceDetected',
    title: '얼굴 감지',
    description: '랜드마크와 얼굴 박스 디버그 결과',
    downloadFileName: 'retouch-face-detected.png',
  },
  {
    key: 'skinMask',
    title: '피부 마스크',
    description: '피부 보정 대상 영역',
    downloadFileName: 'retouch-skin-mask.png',
  },
  {
    key: 'skinMaskOverlay',
    title: '피부 마스크 오버레이',
    description: '원본 위에 합성한 피부 마스크',
    downloadFileName: 'retouch-skin-mask-overlay.png',
  },
  {
    key: 'skinRetouched',
    title: '피부 보정',
    description: '피부 smoothing 적용 결과',
    downloadFileName: 'retouch-skin.png',
  },
  {
    key: 'eyeOverlay',
    title: '눈 영역 오버레이',
    description: '눈 보정 대상 영역',
    downloadFileName: 'retouch-eye-overlay.png',
  },
  {
    key: 'eyeRetouched',
    title: '눈 보정',
    description: '눈 확대 테스트 결과',
    downloadFileName: 'retouch-eye.png',
  },
  {
    key: 'faceShapeOverlay',
    title: '윤곽 오버레이',
    description: '얼굴 윤곽 control point',
    downloadFileName: 'retouch-face-shape-overlay.png',
  },
  {
    key: 'faceShapeRetouched',
    title: '윤곽 보정',
    description: '얼굴 윤곽 warping 결과',
    downloadFileName: 'retouch-face-shape.png',
  },
  {
    key: 'featureRetouched',
    title: '이목구비 최종',
    description: '눈과 윤곽 보정 합성 결과',
    downloadFileName: 'retouch-feature.png',
  },
  {
    key: 'final',
    title: '최종 결과',
    description: '자동 보정 최종 이미지',
    downloadFileName: 'retouch-final.png',
  },
];

type PipelineResultGridProps = {
  results: PipelineResults;
};

export function PipelineResultGrid({ results }: PipelineResultGridProps) {
  return (
    <div className="result-grid">
      {resultDefinitions.map((result) => (
        <ResultCard
          key={result.key}
          title={result.title}
          description={results[result.key]?.description ?? result.description}
          imageUrl={results[result.key]?.imageUrl}
          downloadFileName={result.downloadFileName}
        />
      ))}
    </div>
  );
}

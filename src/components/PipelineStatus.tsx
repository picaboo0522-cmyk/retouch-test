import type { PipelineStatus as PipelineStatusValue } from '../retouch/types';

type PipelineStatusProps = {
  status: PipelineStatusValue;
  errorMessage?: string;
};

const statusLabels: Record<PipelineStatusValue, string> = {
  idle: '대기 중',
  loadingImage: '이미지 불러오는 중',
  detectingFace: '얼굴 감지 중',
  creatingSkinMask: '피부 마스크 생성 중',
  applyingSkinRetouch: '피부 보정 적용 중',
  applyingFeatureRetouch: '이목구비 보정 적용 중',
  renderingFinal: '최종 이미지 생성 중',
  done: '완료',
  failed: '실패',
};

const runningStatuses: PipelineStatusValue[] = [
  'loadingImage',
  'detectingFace',
  'creatingSkinMask',
  'applyingSkinRetouch',
  'applyingFeatureRetouch',
  'renderingFinal',
];

export function PipelineStatus({
  status,
  errorMessage,
}: PipelineStatusProps) {
  const isRunning = runningStatuses.includes(status);
  const isFailed = status === 'failed';

  return (
    <div className="pipeline-status">
      <div className={`status-pill status-pill-${status}`}>
        {isRunning ? <span className="status-spinner" aria-hidden="true" /> : null}
        {statusLabels[status]}
      </div>
      {isFailed && errorMessage ? (
        <p className="status-error">{errorMessage}</p>
      ) : null}
    </div>
  );
}

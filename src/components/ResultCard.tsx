type ResultCardProps = {
  title: string;
  description?: string;
  imageUrl?: string;
  downloadFileName: string;
};

export function ResultCard({
  title,
  description,
  imageUrl,
  downloadFileName,
}: ResultCardProps) {
  return (
    <article className="result-card">
      {imageUrl ? (
        <img src={imageUrl} alt={`${title} 결과`} />
      ) : (
        <div className="image-placeholder">아직 결과 없음</div>
      )}
      <div className="result-card-body">
        <div>
          <h3>{title}</h3>
          {description ? <p>{description}</p> : null}
        </div>
        <a
          className={imageUrl ? 'download-link' : 'download-link is-disabled'}
          href={imageUrl}
          download={downloadFileName}
          aria-disabled={!imageUrl}
          onClick={(event) => {
            if (!imageUrl) {
              event.preventDefault();
            }
          }}
        >
          다운로드
        </a>
      </div>
    </article>
  );
}

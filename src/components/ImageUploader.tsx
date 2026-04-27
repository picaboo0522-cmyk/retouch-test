import { ChangeEvent, useRef } from 'react';

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

type ImageUploaderProps = {
  onImageSelected: (imageUrl: string, file: File) => void;
  onError: (message: string) => void;
};

function isSupportedImage(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase();

  return (
    ACCEPTED_IMAGE_TYPES.includes(file.type) ||
    Boolean(extension && ACCEPTED_EXTENSIONS.includes(extension))
  );
}

export function ImageUploader({ onImageSelected, onError }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!isSupportedImage(file)) {
      onError('jpg, jpeg, png, webp 형식의 이미지만 업로드할 수 있습니다.');
      event.target.value = '';
      return;
    }

    const imageUrl = URL.createObjectURL(file);
    onImageSelected(imageUrl, file);
    event.target.value = '';
  };

  return (
    <div className="uploader">
      <input
        ref={inputRef}
        className="uploader-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />
      <button type="button" onClick={() => inputRef.current?.click()}>
        이미지 선택
      </button>
      <p>JPG, JPEG, PNG, WEBP 파일 1장을 선택하세요.</p>
    </div>
  );
}

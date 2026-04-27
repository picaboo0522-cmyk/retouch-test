# TODO

기준 문서:
- `docs/design/PRD.md`

작성 기준:
- 1개 항목 = 1개 커밋 권장 단위
- 현재 저장소에는 설계 문서만 있으므로, 초기 앱 스캐폴딩부터 포함
- 이번 문서는 자동 보정 기능을 제품에 바로 붙이기 전, **보정 품질 검증용 테스트 파이프라인**을 먼저 구현하기 위한 TODO이다.
- 사진이 업로드되면 자동으로 보정이 실행되어야 한다.
- 단, 얼굴 감지 / 피부 마스크 / 피부 보정 / 이목구비 보정 / 최종 결과는 파이프라인별로 따로 테스트할 수 있어야 한다.
- 우선순위는 `프로젝트 실행 환경 -> 테스트 화면 -> 업로드 -> 얼굴 감지 -> 피부 보정 -> 이목구비 보정 -> 최종 결과 -> 개별 파이프라인 테스트` 순서

주의 사항:
- 각 작업이 끝난 후에는 테스트가 가능해야 한다.
- 강도 조절, 세부 조절, 사용자용 UI, 슬롯별 ON/OFF는 이번 범위에서 제외한다.
- 이번 단계는 보정 기능의 상용 UI 구현이 아니라, 보정 품질을 검증하기 위한 개발자용 테스트 환경이다.
- docs/ui의 스크린샷이 있다면 화면 구성 참고용으로만 사용한다.
- 모델을 직접 학습하지 않고, 기존 사전 학습 모델과 브라우저 기반 이미지 처리 라이브러리를 사용한다.

사용 예정 라이브러리/레포:
- 얼굴 랜드마크: `@mediapipe/tasks-vision`
- 얼굴 모델: MediaPipe Face Landmarker for Web
- 피부 보정: OpenCV.js `cv.bilateralFilter`
- 이미지 처리: Canvas API
- 이목구비 워핑 참고: `imgwarp-js`
- WebGL 이미지 효과 참고: `glfx.js`

---

## 0. 시작 준비

- [x] C00. 프로젝트 스캐폴딩 및 개발 환경 구성
  커밋 메시지 예시: `chore: bootstrap retouch test app`
  범위: React/TypeScript 기반 자동 보정 테스트 앱 초기 구성, 실행 가능한 기본 화면 생성
  완료 기준: `pnpm install` 후 `pnpm dev`로 앱이 정상 실행되고 기본 테스트 페이지가 표시된다.

  세부 작업:
  - [x] Vite 기반 React + TypeScript 프로젝트를 생성한다.
  - [x] 패키지 매니저는 `pnpm` 기준으로 설정한다.
  - [x] 기본 실행 스크립트를 확인한다.
        예: `pnpm dev`
  - [x] 불필요한 기본 예제 파일과 스타일을 정리한다.
  - [x] 앱 진입점에서 자동 보정 테스트 페이지가 표시되도록 구성한다.
  - [x] 기본 폴더 구조를 생성한다.
        예:
        - `src/pages`
        - `src/components`
        - `src/retouch`
        - `src/styles`
        - `public/models`
        - `public/opencv`
  - [x] 첫 화면에 테스트 앱 제목을 표시한다.
        예: `Auto Retouch Test Pipeline`
  - [x] 브라우저에서 앱이 정상 표시되는지 확인한다.

- [x] C01. 자동 보정 테스트용 타입과 상태 모델 정의
  커밋 메시지 예시: `feat: define retouch test state model`
  범위: 업로드 이미지, 파이프라인 상태, 단계별 결과 이미지, 오류 상태를 관리할 타입 정의
  완료 기준: 보정 테스트 파이프라인의 입력/결과/상태를 일관되게 관리할 수 있다.

  세부 작업:
  - [x] `src/retouch/types.ts` 파일을 생성한다.
  - [x] 파이프라인 상태 타입을 정의한다.
        예:
        - `idle`
        - `loadingImage`
        - `detectingFace`
        - `creatingSkinMask`
        - `applyingSkinRetouch`
        - `applyingFeatureRetouch`
        - `renderingFinal`
        - `done`
        - `failed`
  - [x] 파이프라인 단계별 결과 타입을 정의한다.
        예:
        - `original`
        - `faceDetected`
        - `skinMask`
        - `skinMaskOverlay`
        - `skinRetouched`
        - `eyeOverlay`
        - `eyeRetouched`
        - `faceShapeOverlay`
        - `faceShapeRetouched`
        - `featureRetouched`
        - `final`
        - `error`
  - [x] 얼굴 감지 결과 타입을 정의한다.
        예:
        - `faceCount`
        - `landmarks`
        - `boundingBoxes`
        - `debugImageUrl`
  - [x] 피부 마스크 결과 타입을 정의한다.
        예:
        - `maskCanvas`
        - `maskImageUrl`
        - `overlayImageUrl`
  - [x] 파이프라인별 처리 시간 타입을 정의한다.
        예:
        - `faceDetectionTimeMs`
        - `skinMaskTimeMs`
        - `skinRetouchTimeMs`
        - `featureRetouchTimeMs`
        - `finalRenderTimeMs`
        - `totalTimeMs`

---

## 1. 테스트 화면과 업로드 흐름

- [x] C02. 자동 보정 테스트 페이지 레이아웃 구현
  커밋 메시지 예시: `feat: add retouch test page layout`
  범위: 업로드 영역, 상태 영역, 파이프라인 컨트롤 영역, 결과 이미지 영역을 포함한 테스트 화면 구성
  완료 기준: 자동 보정 테스트에 필요한 기본 화면 구조가 표시된다.

  세부 작업:
  - [x] `src/pages/RetouchTestPage.tsx` 파일을 생성한다.
  - [x] 페이지 상단에 제목과 설명 문구를 표시한다.
        예:
        - `Auto Retouch Test Pipeline`
        - `사진을 업로드하면 자동으로 보정 테스트가 실행됩니다.`
  - [x] 업로드 영역을 배치한다.
  - [x] 현재 파이프라인 상태 영역을 배치한다.
  - [x] 파이프라인별 개별 실행 버튼 영역을 배치한다.
  - [x] 결과 이미지 그리드 영역을 배치한다.
  - [x] 단계별 처리 시간 표시 영역을 배치한다.
  - [x] 오류 메시지 표시 영역을 배치한다.
  - [x] 테스트용 최소 스타일을 적용한다.

- [x] C03. 이미지 업로드 기능 구현
  커밋 메시지 예시: `feat: add retouch test image upload`
  범위: 단일 이미지 업로드, 이미지 형식 검사, 원본 미리보기 생성
  완료 기준: 사용자가 사진을 업로드하면 원본 이미지가 화면에 표시된다.

  세부 작업:
  - [x] `src/components/ImageUploader.tsx` 파일을 생성한다.
  - [x] 이미지 파일만 선택 가능한 file input을 구현한다.
        예: `accept="image/*"`
  - [x] 업로드 가능한 파일 형식을 제한한다.
        예:
        - `jpg`
        - `jpeg`
        - `png`
        - `webp`
  - [x] 파일 선택 시 Blob URL을 생성한다.
  - [x] 생성된 이미지 URL을 상위 페이지 상태에 저장한다.
  - [x] 원본 이미지 결과 카드에 업로드 이미지를 표시한다.
  - [x] 새 이미지를 업로드하면 기존 파이프라인 결과를 초기화한다.
  - [x] 새 이미지 업로드 시 이전 Blob URL을 해제한다.

- [x] C04. Canvas 이미지 유틸 함수 구현
  커밋 메시지 예시: `feat: add canvas image utilities`
  범위: 이미지 로드, Canvas 변환, Blob URL 생성, debug drawing 유틸 구현
  완료 기준: 업로드된 이미지를 Canvas 기반 파이프라인에서 사용할 수 있다.

  세부 작업:
  - [x] `src/retouch/canvasUtils.ts` 파일을 생성한다.
  - [x] 이미지 URL을 `HTMLImageElement`로 로드하는 함수를 구현한다.
        예: `loadImage(url)`
  - [x] `HTMLImageElement`를 Canvas로 변환하는 함수를 구현한다.
        예: `imageToCanvas(image)`
  - [x] Canvas를 Blob URL로 변환하는 함수를 구현한다.
        예: `canvasToBlobUrl(canvas)`
  - [x] Canvas를 복제하는 함수를 구현한다.
        예: `cloneCanvas(canvas)`
  - [x] Canvas 위에 점을 그리는 debug 함수를 구현한다.
  - [x] Canvas 위에 선을 그리는 debug 함수를 구현한다.
  - [x] Canvas 위에 bounding box를 그리는 debug 함수를 구현한다.
  - [x] Canvas 위에 반투명 overlay를 합성하는 함수를 구현한다.

- [x] C05. 파이프라인 상태 표시 UI 구현
  커밋 메시지 예시: `feat: add retouch pipeline status display`
  범위: 현재 실행 중인 파이프라인 단계와 오류 상태 표시
  완료 기준: 보정 파이프라인이 어느 단계에서 실행 중인지 화면에서 확인할 수 있다.

  세부 작업:
  - [x] `src/components/PipelineStatus.tsx` 파일을 생성한다.
  - [x] 파이프라인 상태값을 props로 받는다.
  - [x] 상태별 표시 문구를 매핑한다.
        예:
        - `이미지 불러오는 중`
        - `얼굴 감지 중`
        - `피부 마스크 생성 중`
        - `피부 보정 적용 중`
        - `이목구비 보정 적용 중`
        - `최종 이미지 생성 중`
        - `완료`
        - `실패`
  - [x] 현재 상태 문구를 화면에 표시한다.
  - [x] 실행 중 상태에서는 간단한 로딩 표시를 보여준다.
  - [x] 실패 상태에서는 오류 메시지를 표시한다.

- [x] C06. 파이프라인 결과 이미지 그리드 구현
  커밋 메시지 예시: `feat: add retouch result grid`
  범위: 단계별 결과 이미지를 카드 형태로 확인할 수 있는 UI 구현
  완료 기준: 원본/얼굴 감지/피부 마스크/피부 보정/이목구비 보정/최종 결과가 각각 표시된다.

  세부 작업:
  - [x] `src/components/ResultCard.tsx` 파일을 생성한다.
  - [x] 결과 카드에 제목, 설명, 이미지, 다운로드 버튼을 표시한다.
  - [x] 이미지가 없을 경우 `아직 결과 없음` 상태를 표시한다.
  - [x] `src/components/PipelineResultGrid.tsx` 파일을 생성한다.
  - [x] 파이프라인 결과 객체를 받아 단계별 카드를 렌더링한다.
  - [x] 결과 카드 표시 순서를 고정한다.
        예:
        1. 원본
        2. 얼굴 감지
        3. 피부 마스크
        4. 피부 마스크 오버레이
        5. 피부 보정
        6. 눈 영역 오버레이
        7. 눈 보정
        8. 윤곽 오버레이
        9. 윤곽 보정
        10. 이목구비 최종
        11. 최종 결과

---

## 2. 얼굴 감지 파이프라인

- [x] C07. MediaPipe Face Landmarker 연결
  커밋 메시지 예시: `feat: setup mediapipe face landmarker`
  범위: `@mediapipe/tasks-vision` 설치, Face Landmarker 초기화 모듈 구현
  완료 기준: 브라우저에서 Face Landmarker 인스턴스를 초기화할 수 있다.

  세부 작업:
  - [x] `@mediapipe/tasks-vision`을 설치한다.
  - [x] `src/retouch/faceLandmarkService.ts` 파일을 생성한다.
  - [x] `FilesetResolver`와 `FaceLandmarker`를 import한다.
  - [x] Face Landmarker 초기화 함수를 구현한다.
        예: `createFaceLandmarker()`
  - [x] wasm fileset 경로를 설정한다.
  - [x] 모델 파일 경로를 설정한다.
        예: `/models/face_landmarker.task`
  - [x] `public/models` 폴더에 모델 파일을 배치할 수 있도록 경로를 정리한다.
  - [x] Face Landmarker 옵션을 설정한다.
        예:
        - `runningMode: 'IMAGE'`
        - `numFaces: 10`
        - `delegate: 'GPU'`
  - [x] 초기화된 Face Landmarker 인스턴스를 재사용하도록 캐싱한다.
  - [x] 초기화 실패 시 오류를 반환한다.

- [x] C08. 얼굴 감지 및 랜드마크 추출 구현
  커밋 메시지 예시: `feat: implement face landmark detection`
  범위: 업로드 이미지에서 얼굴과 랜드마크 좌표 추출
  완료 기준: 업로드된 사진에서 얼굴 개수와 랜드마크 좌표를 얻을 수 있다.

  세부 작업:
  - [x] `detectFaceLandmarks(image)` 함수를 구현한다.
  - [x] Face Landmarker의 이미지 감지 기능을 실행한다.
  - [x] 감지된 얼굴 개수를 계산한다.
  - [x] normalized landmark 좌표를 Canvas pixel 좌표로 변환한다.
        예:
        - `x = landmark.x * imageWidth`
        - `y = landmark.y * imageHeight`
  - [x] 얼굴별 bounding box를 계산한다.
  - [x] 감지된 landmark 배열을 반환한다.
  - [x] 감지된 bounding box 배열을 반환한다.
  - [x] 얼굴이 감지되지 않으면 `faceCount: 0` 결과를 반환한다.

- [x] C09. 얼굴 감지 debug overlay 구현
  커밋 메시지 예시: `feat: render face detection debug overlay`
  범위: 원본 이미지 위에 랜드마크, 얼굴 영역, 주요 부위를 표시
  완료 기준: 얼굴 감지 결과를 시각적으로 확인할 수 있다.

  세부 작업:
  - [x] 원본 Canvas를 복제해 debug Canvas를 생성한다.
  - [x] 얼굴별 landmark 점을 debug Canvas에 그린다.
  - [x] 얼굴별 bounding box를 debug Canvas에 그린다.
  - [x] 눈, 코, 입, 턱선 등 주요 영역을 구분해서 표시한다.
  - [x] debug Canvas를 Blob URL로 변환한다.
  - [x] 변환된 이미지를 `faceDetected` 결과에 저장한다.
  - [x] 얼굴이 감지되지 않으면 원본 이미지를 face detection 결과로 표시한다.
  - [x] 감지된 얼굴 수를 테스트 화면에 표시한다.

---

## 3. 피부 보정 파이프라인

- [x] C10. OpenCV.js 로더 구현
  커밋 메시지 예시: `feat: setup opencv js loader`
  범위: 브라우저에서 OpenCV.js를 로드하고 사용할 수 있는 모듈 구현
  완료 기준: 피부 보정 단계에서 `cv.bilateralFilter`를 호출할 수 있다.

  세부 작업:
  - [x] `public/opencv/opencv.js` 경로를 준비한다.
  - [x] `src/retouch/opencvService.ts` 파일을 생성한다.
  - [x] OpenCV.js 스크립트를 동적으로 로드하는 함수를 구현한다.
        예: `loadOpenCv()`
  - [x] 이미 로드된 경우 중복 로드를 막는다.
  - [x] `cv.onRuntimeInitialized` 완료 후 Promise를 resolve한다.
  - [x] 로드 실패 시 Promise를 reject한다.
  - [x] 피부 보정 단계 실행 전에 OpenCV.js 로드 완료 여부를 확인한다.
  - [x] OpenCV 로드 실패 시 피부 보정 단계를 실패 처리한다.

- [x] C11. 피부 마스크 생성 구현
  커밋 메시지 예시: `feat: create skin mask from face landmarks`
  범위: 얼굴 랜드마크를 기준으로 피부 보정 대상 영역과 제외 영역을 마스크로 생성
  완료 기준: 피부 보정 적용 영역이 흰색, 제외 영역이 검은색인 마스크 이미지가 생성된다.

  세부 작업:
  - [x] `src/retouch/skinMask.ts` 파일을 생성한다.
  - [x] `createSkinMask(sourceCanvas, faceDetectionResult)` 함수를 구현한다.
  - [x] 얼굴 외곽 영역 path를 생성한다.
  - [x] 볼, 이마, 턱, 코 주변 피부 영역 path를 생성한다.
  - [x] 눈 영역 제외 path를 생성한다.
  - [x] 눈썹 영역 제외 path를 생성한다.
  - [x] 입술/입/치아 영역 제외 path를 생성한다.
  - [x] 콧구멍 주변 제외 path를 생성한다.
  - [x] 보정 대상 영역을 흰색으로 채운다.
  - [x] 제외 영역을 검은색으로 지운다.
  - [x] 얼굴이 여러 개일 경우 얼굴별 mask를 하나의 Canvas에 합성한다.
  - [x] mask Canvas를 Blob URL로 변환해 `skinMask` 결과에 저장한다.
  - [x] 원본 이미지 위에 피부 마스크를 반투명으로 얹은 overlay 이미지를 생성한다.
  - [x] overlay 이미지를 `skinMaskOverlay` 결과에 저장한다.

- [ ] C12. 피부 smoothing 보정 구현
  커밋 메시지 예시: `feat: implement skin smoothing with opencv`
  범위: 피부 마스크 영역에만 bilateral smoothing 적용
  완료 기준: 피부 영역만 부드럽게 처리된 보정 결과 이미지가 생성된다.

  세부 작업:
  - [ ] `src/retouch/skinRetouch.ts` 파일을 생성한다.
  - [ ] `applySkinRetouch(sourceCanvas, skinMaskCanvas)` 함수를 구현한다.
  - [ ] OpenCV.js를 로드한다.
  - [ ] source Canvas를 OpenCV Mat으로 변환한다.
  - [ ] `cv.bilateralFilter`를 적용해 smoothing 이미지를 생성한다.
  - [ ] smoothing 결과 Mat을 Canvas로 변환한다.
  - [ ] 원본 Canvas와 smoothing Canvas를 합성할 output Canvas를 생성한다.
  - [ ] 피부 마스크의 흰색 영역에는 smoothing 픽셀을 적용한다.
  - [ ] 피부 마스크의 검은색 영역에는 원본 픽셀을 유지한다.
  - [ ] output Canvas를 Blob URL로 변환해 `skinRetouched` 결과에 저장한다.
  - [ ] 처리 완료 후 OpenCV Mat 객체를 해제한다.
        예:
        - `src.delete()`
        - `dst.delete()`

---

## 4. 이목구비 보정 테스트 파이프라인

- [ ] C13. 눈 영역 오버레이 생성
  커밋 메시지 예시: `feat: add eye region overlay`
  범위: 랜드마크 기반 눈 보정 대상 영역을 시각화
  완료 기준: 왼쪽/오른쪽 눈 보정 영역이 이미지 위에 표시된다.

  세부 작업:
  - [ ] `src/retouch/featureRetouch.ts` 파일을 생성한다.
  - [ ] 얼굴 랜드마크에서 왼쪽 눈 좌표를 추출한다.
  - [ ] 얼굴 랜드마크에서 오른쪽 눈 좌표를 추출한다.
  - [ ] 각 눈의 중심점을 계산한다.
  - [ ] 각 눈의 보정 반경 또는 타원형 영역을 계산한다.
  - [ ] 원본 Canvas를 복제한다.
  - [ ] 복제한 Canvas 위에 왼쪽 눈 영역을 표시한다.
  - [ ] 복제한 Canvas 위에 오른쪽 눈 영역을 표시한다.
  - [ ] 눈 영역 overlay Canvas를 Blob URL로 변환한다.
  - [ ] 변환된 이미지를 `eyeOverlay` 결과에 저장한다.

- [ ] C14. 눈 확대 보정 테스트 구현
  커밋 메시지 예시: `feat: implement eye retouch test`
  범위: 눈 중심 기준 기본 확대 워핑 적용
  완료 기준: 눈 영역이 기본값으로 살짝 확대된 테스트 결과가 생성된다.

  세부 작업:
  - [ ] `applyEyeRetouch(sourceCanvas, faceDetectionResult)` 함수를 구현한다.
  - [ ] 기본 눈 확대 배율 상수를 정의한다.
        예: `DEFAULT_EYE_SCALE = 1.04`
  - [ ] 감지된 얼굴별 왼쪽 눈과 오른쪽 눈 중심점을 계산한다.
  - [ ] 눈 중심을 기준으로 타원형 보정 영역을 만든다.
  - [ ] 타원형 영역 내부 픽셀을 중심 기준으로 확대하는 warping 로직을 구현한다.
  - [ ] 눈 영역 가장자리에 feathering을 적용한다.
  - [ ] 왼쪽 눈과 오른쪽 눈에 동일한 로직을 적용한다.
  - [ ] 여러 얼굴이 감지된 경우 얼굴별로 반복 적용한다.
  - [ ] 눈 보정 결과 Canvas를 Blob URL로 변환한다.
  - [ ] 변환된 이미지를 `eyeRetouched` 결과에 저장한다.

- [ ] C15. 얼굴 윤곽 control point 오버레이 생성
  커밋 메시지 예시: `feat: add face shape control point overlay`
  범위: 윤곽 보정에 사용할 source/target control point 시각화
  완료 기준: 얼굴 윤곽을 어느 방향으로 이동시키는지 이미지 위에서 확인할 수 있다.

  세부 작업:
  - [ ] 얼굴 랜드마크에서 얼굴 외곽 좌표를 추출한다.
  - [ ] 볼 외곽 좌표를 추출한다.
  - [ ] 턱선 좌표를 추출한다.
  - [ ] 턱 끝 좌표를 추출한다.
  - [ ] 얼굴 중심선을 계산한다.
  - [ ] 윤곽 보정 대상 source point를 계산한다.
  - [ ] source point를 중심선 방향으로 이동시킨 target point를 계산한다.
  - [ ] 기본 윤곽 이동량 상수를 정의한다.
        예: `DEFAULT_FACE_SLIM_AMOUNT = 0.03`
  - [ ] 원본 Canvas를 복제한다.
  - [ ] source point와 target point를 overlay로 표시한다.
  - [ ] source point에서 target point로 향하는 선을 표시한다.
  - [ ] 윤곽 오버레이 Canvas를 Blob URL로 변환한다.
  - [ ] 변환된 이미지를 `faceShapeOverlay` 결과에 저장한다.

- [ ] C16. 얼굴 윤곽 보정 테스트 구현
  커밋 메시지 예시: `feat: implement face shape retouch test`
  범위: 얼굴 윤곽 control point 기반 기본 warping 적용
  완료 기준: 얼굴 윤곽이 기본값으로 살짝 정돈된 테스트 결과가 생성된다.

  세부 작업:
  - [ ] `applyFaceShapeRetouch(sourceCanvas, faceDetectionResult)` 함수를 구현한다.
  - [ ] 얼굴별 source point를 계산한다.
  - [ ] 얼굴별 target point를 계산한다.
  - [ ] control point 기반 warping 함수를 구현한다.
        예: `warpImageByControlPoints(sourceCanvas, sourcePoints, targetPoints)`
  - [ ] 얼굴 윤곽 주변에만 warping이 적용되도록 영향 반경을 계산한다.
  - [ ] 볼과 턱선 주변 픽셀을 중심선 방향으로 이동시킨다.
  - [ ] warping 결과와 원본 사이 경계가 자연스럽게 이어지도록 feathering을 적용한다.
  - [ ] 여러 얼굴이 감지된 경우 얼굴별로 반복 적용한다.
  - [ ] 윤곽 보정 결과 Canvas를 Blob URL로 변환한다.
  - [ ] 변환된 이미지를 `faceShapeRetouched` 결과에 저장한다.

- [ ] C17. 이목구비 최종 보정 결과 생성
  커밋 메시지 예시: `feat: compose facial feature retouch result`
  범위: 눈 보정과 얼굴 윤곽 보정을 순서대로 적용한 이목구비 보정 결과 생성
  완료 기준: 눈 보정과 윤곽 보정이 합쳐진 결과 이미지가 생성된다.

  세부 작업:
  - [ ] `applyFeatureRetouch(sourceCanvas, faceDetectionResult)` 함수를 구현한다.
  - [ ] source Canvas에 눈 보정을 먼저 적용한다.
  - [ ] 눈 보정 결과 Canvas에 얼굴 윤곽 보정을 적용한다.
  - [ ] 이목구비 최종 결과 Canvas를 생성한다.
  - [ ] 이목구비 최종 결과 Canvas를 Blob URL로 변환한다.
  - [ ] 변환된 이미지를 `featureRetouched` 결과에 저장한다.

---

## 5. 최종 결과와 자동 실행

- [ ] C18. 최종 자동 보정 결과 생성
  커밋 메시지 예시: `feat: render final retouch result`
  범위: 이목구비 보정과 피부 보정을 합친 최종 이미지 생성
  완료 기준: 업로드된 사진의 최종 자동 보정 결과가 생성된다.

  세부 작업:
  - [ ] `src/retouch/finalRender.ts` 파일을 생성한다.
  - [ ] 최종 처리 순서를 고정한다.
        예:
        1. 원본 이미지 Canvas 생성
        2. 얼굴 감지
        3. 이목구비 보정
        4. 피부 마스크 생성
        5. 피부 보정
        6. 최종 이미지 생성
  - [ ] `renderFinalRetouchResult(originalCanvas, faceDetectionResult)` 함수를 구현한다.
  - [ ] 얼굴이 감지되지 않으면 원본 Canvas를 최종 결과로 반환한다.
  - [ ] 이목구비 보정 결과 Canvas를 생성한다.
  - [ ] 이목구비 보정 결과 Canvas 기준으로 피부 마스크를 생성한다.
  - [ ] 피부 보정을 적용한다.
  - [ ] 최종 Canvas를 Blob URL로 변환한다.
  - [ ] 변환된 이미지를 `final` 결과에 저장한다.

- [ ] C19. 전체 자동 보정 파이프라인 구현
  커밋 메시지 예시: `feat: run full retouch pipeline`
  범위: 이미지 업로드 후 실행될 전체 파이프라인 함수 구현
  완료 기준: 하나의 함수로 원본 로드부터 최종 결과 생성까지 실행할 수 있다.

  세부 작업:
  - [ ] `src/retouch/retouchPipeline.ts` 파일을 생성한다.
  - [ ] `runRetouchTestPipeline(imageUrl)` 함수를 구현한다.
  - [ ] 파이프라인 시작 시 상태를 `loadingImage`로 변경한다.
  - [ ] 이미지 URL을 `HTMLImageElement`로 로드한다.
  - [ ] 원본 Canvas를 생성한다.
  - [ ] 원본 Canvas를 Blob URL로 변환해 `original` 결과에 저장한다.
  - [ ] 상태를 `detectingFace`로 변경하고 얼굴 감지를 실행한다.
  - [ ] 얼굴 감지 debug 이미지를 `faceDetected` 결과에 저장한다.
  - [ ] 상태를 `applyingFeatureRetouch`로 변경하고 이목구비 보정 단계를 실행한다.
  - [ ] 눈 영역 오버레이를 생성한다.
  - [ ] 눈 보정을 실행한다.
  - [ ] 윤곽 오버레이를 생성한다.
  - [ ] 윤곽 보정을 실행한다.
  - [ ] 이목구비 최종 결과를 생성한다.
  - [ ] 상태를 `creatingSkinMask`로 변경하고 피부 마스크를 생성한다.
  - [ ] 피부 마스크 이미지와 overlay 이미지를 결과에 저장한다.
  - [ ] 상태를 `applyingSkinRetouch`로 변경하고 피부 보정을 실행한다.
  - [ ] 피부 보정 결과를 저장한다.
  - [ ] 상태를 `renderingFinal`로 변경하고 최종 결과를 생성한다.
  - [ ] 상태를 `done`으로 변경한다.
  - [ ] 파이프라인 중 오류가 발생하면 상태를 `failed`로 변경한다.
  - [ ] 오류 메시지를 `error`에 저장한다.

- [ ] C20. 업로드 즉시 자동 실행 연결
  커밋 메시지 예시: `feat: auto run retouch after image upload`
  범위: 이미지 업로드 후 별도 버튼 없이 자동 보정 파이프라인 실행
  완료 기준: 사진을 업로드하면 자동으로 전체 보정 결과가 생성된다.

  세부 작업:
  - [ ] `RetouchTestPage`에서 업로드 이미지 URL 변경을 감지한다.
  - [ ] 이미지 URL이 변경되면 `runRetouchTestPipeline(imageUrl)`을 호출한다.
  - [ ] 실행 전 기존 결과를 초기화한다.
  - [ ] 실행 전 기존 오류 메시지를 초기화한다.
  - [ ] 실행 중 상태값을 업데이트한다.
  - [ ] 파이프라인 결과를 화면 상태에 저장한다.
  - [ ] 실행 중 새 이미지가 업로드되면 이전 결과를 폐기한다.
  - [ ] request id를 관리해 최신 업로드의 결과만 화면에 반영한다.

---

## 6. 파이프라인별 개별 테스트

- [ ] C21. 파이프라인별 개별 실행 컨트롤 구현
  커밋 메시지 예시: `feat: add retouch pipeline step controls`
  범위: 전체 파이프라인 또는 특정 파이프라인만 다시 실행할 수 있는 버튼 구현
  완료 기준: 각 보정 단계를 개별적으로 재실행하고 결과를 확인할 수 있다.

  세부 작업:
  - [ ] `src/components/PipelineControls.tsx` 파일을 생성한다.
  - [ ] 전체 보정 다시 실행 버튼을 추가한다.
  - [ ] 얼굴 감지만 실행 버튼을 추가한다.
  - [ ] 피부 마스크만 생성 버튼을 추가한다.
  - [ ] 피부 보정만 실행 버튼을 추가한다.
  - [ ] 눈 보정만 실행 버튼을 추가한다.
  - [ ] 윤곽 보정만 실행 버튼을 추가한다.
  - [ ] 이목구비 보정만 실행 버튼을 추가한다.
  - [ ] 최종 결과 다시 생성 버튼을 추가한다.
  - [ ] 각 버튼 클릭 시 해당 파이프라인 함수만 실행되도록 연결한다.
  - [ ] 개별 파이프라인 실행에 필요한 선행 결과가 없으면 자동으로 선행 단계를 실행한다.
  - [ ] 개별 실행 결과는 기존 결과 영역에 덮어쓴다.
  - [ ] 개별 실행 중에도 현재 상태를 화면에 표시한다.

- [ ] C22. 파이프라인 처리 시간 측정 기능 구현
  커밋 메시지 예시: `feat: add retouch pipeline timing`
  범위: 각 파이프라인별 처리 시간 측정 및 표시
  완료 기준: 각 단계의 처리 시간을 화면에서 확인할 수 있다.

  세부 작업:
  - [ ] 각 단계 시작 시 `performance.now()`를 기록한다.
  - [ ] 각 단계 종료 시 소요 시간을 계산한다.
  - [ ] 처리 시간을 상태에 저장한다.
  - [ ] 전체 처리 시간을 계산한다.
  - [ ] 처리 시간 표시 UI를 추가한다.
        예:
        - 얼굴 감지: `120ms`
        - 피부 마스크: `40ms`
        - 피부 보정: `380ms`
        - 이목구비 보정: `210ms`
        - 최종 결과: `80ms`
        - 전체: `830ms`
  - [ ] 콘솔에도 단계별 처리 시간을 출력한다.

- [ ] C23. 실패 처리 및 fallback 구현
  커밋 메시지 예시: `feat: add retouch pipeline fallback handling`
  범위: 특정 파이프라인 실패 시 가능한 이전 단계 결과를 사용하도록 처리
  완료 기준: 일부 보정 단계가 실패해도 테스트 화면이 깨지지 않고 가능한 결과를 표시한다.

  세부 작업:
  - [ ] 얼굴 감지 실패 시 원본 이미지를 최종 결과로 사용한다.
  - [ ] 피부 마스크 생성 실패 시 피부 보정 단계를 건너뛴다.
  - [ ] 피부 보정 실패 시 이목구비 보정 결과를 최종 결과로 사용한다.
  - [ ] 이목구비 보정 실패 시 피부 보정만 적용한다.
  - [ ] 최종 결과 생성 실패 시 원본 이미지를 표시한다.
  - [ ] 실패한 단계의 오류 메시지를 화면에 표시한다.
  - [ ] 실패 단계와 fallback 결과를 구분해 표시한다.

- [ ] C24. 결과 이미지 다운로드 기능 구현
  커밋 메시지 예시: `feat: add retouch result downloads`
  범위: 단계별 결과 이미지를 다운로드할 수 있는 기능 구현
  완료 기준: 각 파이프라인 결과 이미지를 개별 다운로드할 수 있다.

  세부 작업:
  - [ ] `ResultCard`에 다운로드 버튼을 추가한다.
  - [ ] 이미지 URL을 받아 다운로드 링크를 생성한다.
  - [ ] 단계별 파일명을 지정한다.
        예:
        - `original.jpg`
        - `face-detected.jpg`
        - `skin-mask.png`
        - `skin-mask-overlay.jpg`
        - `skin-retouched.jpg`
        - `eye-overlay.jpg`
        - `eye-retouched.jpg`
        - `face-shape-overlay.jpg`
        - `face-shape-retouched.jpg`
        - `feature-retouched.jpg`
        - `final-retouched.jpg`
  - [ ] 최종 결과는 JPG로 다운로드한다.
  - [ ] 마스크 이미지는 PNG로 다운로드한다.
  - [ ] 다운로드 버튼 클릭 시 브라우저에서 바로 저장되도록 처리한다.

---

## 7. 테스트 문서와 검수

- [ ] C25. 테스트 실행 문서 작성
  커밋 메시지 예시: `docs: add retouch test instructions`
  범위: 프로젝트 실행, 모델 파일 배치, OpenCV.js 배치, 테스트 방법 문서화
  완료 기준: 다른 개발자가 저장소를 받아 자동 보정 테스트를 실행할 수 있다.

  세부 작업:
  - [ ] 프로젝트 루트에 `README.md` 또는 `docs/retouch-test.md`를 작성한다.
  - [ ] 프로젝트 목적을 작성한다.
  - [ ] 설치 방법을 작성한다.
        예: `pnpm install`
  - [ ] 실행 방법을 작성한다.
        예: `pnpm dev`
  - [ ] Face Landmarker 모델 파일 배치 경로를 작성한다.
        예: `public/models/face_landmarker.task`
  - [ ] OpenCV.js 파일 배치 경로를 작성한다.
        예: `public/opencv/opencv.js`
  - [ ] 사진 업로드 후 자동 보정이 실행되는 흐름을 작성한다.
  - [ ] 파이프라인별 개별 실행 방법을 작성한다.
  - [ ] 각 단계 결과 다운로드 방법을 작성한다.
  - [ ] 이번 단계에서 제외된 기능을 작성한다.
        예:
        - 강도 조절 없음
        - 사용자용 UI 아님
        - 슬롯별 ON/OFF 없음
        - 프레임 합성 없음
        - 인쇄 연동 없음

- [ ] C26. 자동 보정 테스트 케이스 정리
  커밋 메시지 예시: `test: document retouch QA cases`
  범위: 보정 품질 검수를 위한 이미지 유형별 테스트 케이스 정리
  완료 기준: 주요 이미지 유형에서 보정 결과를 검수할 수 있는 체크리스트가 준비된다.

  세부 작업:
  - [ ] 정면 얼굴 사진 테스트 케이스를 추가한다.
  - [ ] 얼굴이 작게 나온 사진 테스트 케이스를 추가한다.
  - [ ] 여러 명이 나온 사진 테스트 케이스를 추가한다.
  - [ ] 안경 쓴 사진 테스트 케이스를 추가한다.
  - [ ] 옆얼굴 사진 테스트 케이스를 추가한다.
  - [ ] 어두운 사진 테스트 케이스를 추가한다.
  - [ ] 밝게 날아간 사진 테스트 케이스를 추가한다.
  - [ ] 고해상도 사진 테스트 케이스를 추가한다.
  - [ ] 얼굴 없는 사진 테스트 케이스를 추가한다.
  - [ ] 각 케이스별 확인 항목을 작성한다.
        예:
        - 얼굴 감지가 되는가
        - 피부 마스크가 얼굴 피부 위주로 잡히는가
        - 눈/입/눈썹이 과하게 뭉개지지 않는가
        - 눈 보정이 어색하지 않은가
        - 윤곽 보정으로 배경이 심하게 휘지 않는가
        - 최종 결과가 원본보다 자연스럽게 나아졌는가

---

## 메모

- `C00`부터 `C06`까지가 테스트 앱 기본 화면과 업로드 흐름
- `C07`부터 `C09`까지가 얼굴 감지 파이프라인
- `C10`부터 `C12`까지가 피부 보정 파이프라인
- `C13`부터 `C17`까지가 이목구비 보정 테스트 파이프라인
- `C18`부터 `C20`까지가 최종 결과 생성과 업로드 즉시 자동 실행
- `C21`부터 `C24`까지가 파이프라인별 개별 테스트와 결과 다운로드
- `C25`부터 `C26`까지가 실행 문서와 QA 체크리스트

현재 단계의 핵심은 “예쁜 사용자 기능”이 아니라 “보정 자체가 쓸 만한지 확인하는 것”이다.

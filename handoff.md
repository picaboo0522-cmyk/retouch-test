# Auto Retouch Test App Handoff

## Current State

- Project: Vite + React + TypeScript test app.
- Package manager: `pnpm`.
- Last verified command: `pnpm build`.
- Completed TODO items: C00 through C11.
- Do not assume `prd.md` is committed; it is currently a local untracked document.

## Recent Commits

- `f056a77 chore: 자동 보정 테스트 앱 초기 구성`
- `1c34b7a feat: 자동 보정 상태 모델 정의`
- `9d249ee feat: 자동 보정 테스트 페이지 레이아웃 추가`
- `9a0b855 feat: 자동 보정 테스트 이미지 업로드 추가`
- `13ce0bb feat: 보정 파이프라인 기본 UI 구성`
- `4bff983 feat: 얼굴 감지 파이프라인 구현`

## Implemented Features

- Image upload with `jpg`, `jpeg`, `png`, `webp` validation.
- Original image preview in result grid.
- MediaPipe Face Landmarker integration.
- Face model file committed at `public/models/face_landmarker.task`.
- Face detection runs automatically after upload.
- Face detection debug overlay renders landmarks, bounding boxes, eyes, brows, lips, and contours.
- Small/group face detection was improved by:
  - lowering detection/presence/tracking confidence to `0.25`,
  - increasing `numFaces` to `20`,
  - running additional overlapping tile detections for large images,
  - deduping detections by bounding-box IoU.
- OpenCV.js loader is prepared at `src/retouch/opencvService.ts`.
- OpenCV.js file is committed at `public/opencv/opencv.js`.
- Skin mask generation is implemented at `src/retouch/skinMask.ts`.
- After face detection, skin mask and skin mask overlay are generated and shown in the result grid.

## Important Files

- `src/pages/RetouchTestPage.tsx`
  - Main test page.
  - Owns upload state, object URL cleanup, face detection, skin mask generation, and result grid state.
- `src/retouch/faceLandmarkService.ts`
  - Creates/caches `FaceLandmarker`.
  - Detects faces on full image plus overlapping tiles for large images.
  - Converts normalized landmarks to pixel coordinates.
- `src/retouch/faceDetectionDebug.ts`
  - Renders face debug overlay image.
- `src/retouch/skinMask.ts`
  - Creates black/white skin mask and green translucent overlay.
- `src/retouch/opencvService.ts`
  - Dynamically loads `/opencv/opencv.js`.
  - Exposes `ensureOpenCvForSkinRetouch()` for C12.
- `src/retouch/canvasUtils.ts`
  - Image/canvas/blob/debug drawing utilities.
- `src/retouch/types.ts`
  - Shared pipeline state/result/face/mask/timing types.

## Test Instructions

Install dependencies if needed:

```bash
pnpm install
```

Build check:

```bash
pnpm build
```

Browser check:

```bash
pnpm dev --host 127.0.0.1
```

Then open the local URL from Vite and upload:

- a single front-facing face photo,
- a group photo,
- a photo where faces are small.

Expected current behavior:

- `원본` card shows uploaded image.
- `얼굴 감지` card shows debug overlay.
- `감지된 얼굴` count updates.
- `피부 마스크` card shows black/white mask.
- `피부 마스크 오버레이` card shows translucent green skin area over the original.

## Next TODO

Start at C12:

- Implement `src/retouch/skinRetouch.ts`.
- Use `ensureOpenCvForSkinRetouch()` before calling OpenCV APIs.
- Convert source canvas to OpenCV Mat.
- Apply `cv.bilateralFilter`.
- Composite filtered pixels only where `skinMaskCanvas` is white.
- Store result in `skinRetouched`.
- Release all OpenCV Mat objects.

Recommended integration point:

- Continue in `RetouchTestPage.tsx` after `createSkinMask(...)` resolves.
- Set status to `applyingSkinRetouch`.
- Generate `skinRetouched` result URL and push it to `generatedObjectUrlsRef` for cleanup.

## Known Notes

- Tile-based face detection improves small/group face detection but increases detection time on large images.
- Skin mask is heuristic and landmark-index based. It is good enough for C11 but will likely need tuning after visual tests.
- OpenCV.js is large, so app startup remains light because it is only loaded dynamically.

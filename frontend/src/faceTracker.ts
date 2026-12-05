import type { FaceLandmarker } from '@mediapipe/tasks-vision'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

export interface FaceTracker {
  /** true: facing the camera, false: looking away, null: no face found. */
  check(video: HTMLVideoElement, timeMs: number): boolean | null
  close(): void
}

/**
 * Loads MediaPipe's face landmarker in the browser. Video frames are analysed
 * on this computer only; nothing is uploaded.
 */
export async function createFaceTracker(): Promise<FaceTracker> {
  const { FaceLandmarker: FL, FilesetResolver } = await import('@mediapipe/tasks-vision')
  const files = await FilesetResolver.forVisionTasks(WASM_URL)
  const landmarker: FaceLandmarker = await FL.createFromOptions(files, {
    baseOptions: { modelAssetPath: MODEL_URL },
    runningMode: 'VIDEO',
    numFaces: 1,
  })
  return {
    check(video, timeMs) {
      const result = landmarker.detectForVideo(video, timeMs)
      const face = result.faceLandmarks[0]
      if (!face) return null
      // Head pose from where the nose sits between the cheeks and between forehead and chin.
      const nose = face[1], left = face[234], right = face[454], top = face[10], chin = face[152]
      const h = (nose.x - left.x) / (right.x - left.x)
      const v = (nose.y - top.y) / (chin.y - top.y)
      return h > 0.32 && h < 0.68 && v > 0.38 && v < 0.68
    },
    close() {
      landmarker.close()
    },
  }
}

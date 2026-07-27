import base64
import cv2
import json
import math
import asyncio
import mediapipe as mp

from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware

mp_drawing = mp.solutions.drawing_utils
mp_selfie_segmentation = mp.solutions.selfie_segmentation

selfie_segmentation = mp_selfie_segmentation.SelfieSegmentation(
    model_selection=1
)

def create_privacy_frame(frame, pose_results):
    height, width, _ = frame.shape

    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    segmentation_results = selfie_segmentation.process(rgb_frame)

    mask = segmentation_results.segmentation_mask
    person_mask = mask > 0.5

    # Create dark background
    privacy_frame = frame.copy()
    privacy_frame[:] = (35, 25, 45)

    # Create contour mask
    mask_uint8 = (person_mask.astype("uint8")) * 255

    contours, _ = cv2.findContours(
        mask_uint8,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )

    # Draw body outline only
    cv2.drawContours(
        privacy_frame,
        contours,
        -1,
        (80, 220, 140),
        3
    )

    # Draw pose skeleton only
    if pose_results.pose_landmarks:
        mp_drawing.draw_landmarks(
            privacy_frame,
            pose_results.pose_landmarks,
            mp_pose.POSE_CONNECTIONS,
            mp_drawing.DrawingSpec(
                color=(100, 255, 180),
                thickness=2,
                circle_radius=3
            ),
            mp_drawing.DrawingSpec(
                color=(100, 255, 180),
                thickness=2,
                circle_radius=2
            )
        )

    return privacy_frame

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialise MediaPipe Pose for detecting body and facial landmarks
mp_pose = mp.solutions.pose
mp_face_mesh = mp.solutions.face_mesh

# Configure MediaPipe Pose model for posture detection
pose = mp_pose.Pose(
    model_complexity=1,
    smooth_landmarks=True,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

face_mesh = mp_face_mesh.FaceMesh(
    max_num_faces=1,
    refine_landmarks=True,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

# Function to calculate the pixel distance between two landmark points
def pixel_distance(point_a, point_b):
    return math.sqrt(
        (point_a[0] - point_b[0]) ** 2 +
        (point_a[1] - point_b[1]) ** 2
    )


def is_visible(landmark, threshold=0.45):
    return landmark.visibility >= threshold


def analyze_frame(frame):
    # Get the height and width of the webcam frame captured by OpenCV
    height, width, _ = frame.shape

    # Convert the OpenCV frame from BGR colour format to RGB colour format
    # because MediaPipe requires RGB images for processing
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    pose_results = pose.process(rgb_frame)
    face_results = face_mesh.process(rgb_frame)

    posture_status = "Not Visible"
    distance_status = "N/A"
    face_detected = False

    # =========================
    # POSTURE DETECTION
    # =========================
    if pose_results.pose_landmarks:
        landmarks = pose_results.pose_landmarks.landmark

        nose = landmarks[mp_pose.PoseLandmark.NOSE.value]
        left_shoulder = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value]
        right_shoulder = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
        left_ear = landmarks[mp_pose.PoseLandmark.LEFT_EAR.value]
        right_ear = landmarks[mp_pose.PoseLandmark.RIGHT_EAR.value]

        required_points_visible = (
            is_visible(nose) and
            is_visible(left_shoulder) and
            is_visible(right_shoulder)
        )

        if required_points_visible:
            shoulder_difference = abs(left_shoulder.y - right_shoulder.y)

            shoulder_average_y = (left_shoulder.y + right_shoulder.y) / 2
            head_drop = nose.y - shoulder_average_y

            # Head tilt detection using ears
            ear_difference = 0
            if is_visible(left_ear, 0.35) and is_visible(right_ear, 0.35):
                ear_difference = abs(left_ear.y - right_ear.y)

            # More sensitive thresholds
            if ear_difference > 0.035:
                posture_status = "Tilted"

            elif shoulder_difference > 0.035:
                posture_status = "Tilted"

            elif head_drop > -0.16:
                posture_status = "Slouching"

            else:
                posture_status = "Good"

    # =========================
    # DISTANCE DETECTION
    # =========================
    if face_results.multi_face_landmarks:
        face_detected = True

        face_landmarks = face_results.multi_face_landmarks[0].landmark

        left_face = face_landmarks[234]
        right_face = face_landmarks[454]

        left_face_px = (int(left_face.x * width), int(left_face.y * height))
        right_face_px = (int(right_face.x * width), int(right_face.y * height))

        face_width = pixel_distance(left_face_px, right_face_px)

        left_iris = face_landmarks[468]
        right_iris = face_landmarks[473]

        left_iris_px = (int(left_iris.x * width), int(left_iris.y * height))
        right_iris_px = (int(right_iris.x * width), int(right_iris.y * height))

        iris_distance = pixel_distance(left_iris_px, right_iris_px)

        if face_width > 250 or iris_distance > 95:
            distance_status = "Too Close"

        elif face_width < 145 or iris_distance < 45:
            distance_status = "Too Far"

        else:
            distance_status = "Optimal"

    privacy_frame = create_privacy_frame(frame, pose_results)

    return {
    "posture": posture_status,
    "distance": distance_status,
    "faceDetected": face_detected,
    "privacyFrame": privacy_frame
    }


def open_camera():
    print("Trying to open camera 0...")
    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

    if cap.isOpened():
        print("Camera 0 opened successfully")
        return cap

    print("Camera 0 failed. Trying camera 1...")
    cap = cv2.VideoCapture(1, cv2.CAP_DSHOW)

    if cap.isOpened():
        print("Camera 1 opened successfully")
        return cap

    print("ERROR: Could not open any camera")
    return None


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()

    cap = open_camera()

    if cap is None:
        await websocket.send_text(
            json.dumps(
                {
                    "posture": "Camera Error",
                    "distance": "N/A",
                    "faceDetected": False,
                    "frame": ""
                }
            )
        )
        return

    try:
        while True:
            ret, frame = cap.read()

            if not ret:
                await asyncio.sleep(0.2)
                continue

            frame = cv2.flip(frame, 1)

            result = analyze_frame(frame)

            privacy_frame = result.pop("privacyFrame")

            _, buffer = cv2.imencode(".jpg", privacy_frame)
            frame_base64 = base64.b64encode(buffer).decode("utf-8")

            result["frame"] = frame_base64

            await websocket.send_text(json.dumps(result))

            await asyncio.sleep(0.3)

    except Exception as error:
        print("WebSocket error:", error)

    finally:
        cap.release()
        print("Camera released")
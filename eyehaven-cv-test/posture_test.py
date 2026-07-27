import cv2
import mediapipe as mp
import math

mp_pose = mp.solutions.pose
mp_face_mesh = mp.solutions.face_mesh
mp_drawing = mp.solutions.drawing_utils

pose = mp_pose.Pose(
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

face_mesh = mp_face_mesh.FaceMesh(
    max_num_faces=1,
    refine_landmarks=True,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Camera could not be opened")
    exit()


def pixel_distance(point_a, point_b):
    return math.sqrt(
        (point_a[0] - point_b[0]) ** 2 +
        (point_a[1] - point_b[1]) ** 2
    )


while True:
    ret, frame = cap.read()

    if not ret:
        break

    frame = cv2.flip(frame, 1)

    height, width, _ = frame.shape

    rgb_frame = cv2.cvtColor(
        frame,
        cv2.COLOR_BGR2RGB
    )

    pose_results = pose.process(rgb_frame)
    face_results = face_mesh.process(rgb_frame)

    posture_status = "Not Visible"
    distance_status = "N/A"

    # ----------------------------
    # POSTURE DETECTION
    # ----------------------------
    if pose_results.pose_landmarks:
        landmarks = pose_results.pose_landmarks.landmark

        nose = landmarks[
            mp_pose.PoseLandmark.NOSE.value
        ]

        left_shoulder = landmarks[
            mp_pose.PoseLandmark.LEFT_SHOULDER.value
        ]

        right_shoulder = landmarks[
            mp_pose.PoseLandmark.RIGHT_SHOULDER.value
        ]

        shoulder_difference = abs(
            left_shoulder.y - right_shoulder.y
        )

        shoulder_average_y = (
            left_shoulder.y + right_shoulder.y
        ) / 2

        head_drop = (
            nose.y - shoulder_average_y
        )

        if shoulder_difference > 0.05:
            posture_status = "Tilted"

        elif head_drop > -0.10:
            posture_status = "Slouching"

        else:
            posture_status = "Good"

        mp_drawing.draw_landmarks(
            frame,
            pose_results.pose_landmarks,
            mp_pose.POSE_CONNECTIONS
        )

    # ----------------------------
    # FACE WIDTH + IRIS SUPPORT
    # ----------------------------
    if face_results.multi_face_landmarks:
        face_landmarks = face_results.multi_face_landmarks[0].landmark

        # Face width using left and right face boundary landmarks
        left_face = face_landmarks[234]
        right_face = face_landmarks[454]

        left_face_px = (
            int(left_face.x * width),
            int(left_face.y * height)
        )

        right_face_px = (
            int(right_face.x * width),
            int(right_face.y * height)
        )

        face_width = pixel_distance(
            left_face_px,
            right_face_px
        )

        # Iris landmarks from Face Mesh refine_landmarks=True
        left_iris = face_landmarks[468]
        right_iris = face_landmarks[473]

        left_iris_px = (
            int(left_iris.x * width),
            int(left_iris.y * height)
        )

        right_iris_px = (
            int(right_iris.x * width),
            int(right_iris.y * height)
        )

        iris_distance = pixel_distance(
            left_iris_px,
            right_iris_px
        )

        # Combined simple rule:
        # Face width is the main estimate.
        # Iris distance supports the reading.
        if face_width > 250 or iris_distance > 95:
            distance_status = "Too Close"

        elif face_width < 145 or iris_distance < 45:
            distance_status = "Too Far"

        else:
            distance_status = "Optimal"

        # Draw reference points
        cv2.circle(frame, left_face_px, 5, (255, 0, 0), -1)
        cv2.circle(frame, right_face_px, 5, (255, 0, 0), -1)

        cv2.circle(frame, left_iris_px, 4, (0, 255, 255), -1)
        cv2.circle(frame, right_iris_px, 4, (0, 255, 255), -1)

        cv2.putText(
            frame,
            f"Face Width: {int(face_width)} px",
            (30, 130),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (255, 255, 255),
            2
        )

        cv2.putText(
            frame,
            f"Iris Distance: {int(iris_distance)} px",
            (30, 160),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (255, 255, 255),
            2
        )

    # ----------------------------
    # DISPLAY STATUS TEXT
    # ----------------------------
    posture_color = (
        (0, 255, 0)
        if posture_status == "Good"
        else (0, 0, 255)
    )

    distance_color = (
        (0, 255, 0)
        if distance_status == "Optimal"
        else (0, 0, 255)
    )

    cv2.putText(
        frame,
        f"Posture: {posture_status}",
        (30, 50),
        cv2.FONT_HERSHEY_SIMPLEX,
        1,
        posture_color,
        2
    )

    cv2.putText(
        frame,
        f"Distance: {distance_status}",
        (30, 90),
        cv2.FONT_HERSHEY_SIMPLEX,
        1,
        distance_color,
        2
    )

    cv2.imshow(
        "EyeHaven CV Test",
        frame
    )

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
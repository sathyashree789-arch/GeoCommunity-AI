

from pathlib import Path
from threading import Lock

from ultralytics import YOLO
from huggingface_hub import hf_hub_download


# ==========================================================
# 1. MODEL CONFIGURATION
# ==========================================================

MODEL_REPO = "rezzzq/yolo12s-road-damage-rdd2022"

MODEL_FILENAME = "yolo12s_RDD2022_best.pt"

# Existing local model path (not used by default).
LOCAL_MODEL_PATH = (
    Path(__file__).resolve().parent.parent
    / "models"
    / "road_damage.pt"
)

# Hugging Face model cache path.
_loaded_model_path = None

_model = None

_model_lock = Lock()


# ==========================================================
# 2. ROAD DAMAGE CLASS INFORMATION
# ==========================================================

DAMAGE_CLASSES = {
    "D00": {
        "issueType": "Longitudinal Crack",
        "category": "road_damage",
        "description": "A crack running along the direction of the road.",
        "recommendedAction": "Inspect and seal the crack to prevent further deterioration."
    },

    "D10": {
        "issueType": "Transverse Crack",
        "category": "road_damage",
        "description": "A crack crossing the road surface.",
        "recommendedAction": "Inspect and seal the damaged road surface."
    },

    "D20": {
        "issueType": "Alligator Crack",
        "category": "road_damage",
        "description": "Multiple interconnected cracks forming an alligator-like pattern.",
        "recommendedAction": "Arrange a pavement inspection and evaluate the need for resurfacing."
    },

    "D40": {
        "issueType": "Pothole",
        "category": "pothole",
        "description": "A depression or hole detected on the road surface.",
        "recommendedAction": "Arrange a physical inspection and suitable pothole repair."
    },

    "REPAIR": {
        "issueType": "Repaired Road Section",
        "category": "road_damage",
        "description": "A previously repaired or patched road section.",
        "recommendedAction": "Monitor the repaired section for further deterioration."
    },

    "POTHOLE": {
        "issueType": "Pothole",
        "category": "pothole",
        "description": "A pothole detected on the road surface.",
        "recommendedAction": "Arrange a physical inspection and suitable pothole repair."
    }
}


# ==========================================================
# 3. RESOLVE MODEL PATH
# ==========================================================

def resolve_model_path():

    print("\nChecking Hugging Face road damage model...")

    try:

        downloaded_path = hf_hub_download(
            repo_id=MODEL_REPO,
            filename=MODEL_FILENAME
        )

        downloaded_path = Path(downloaded_path)

        if not downloaded_path.exists():
            raise FileNotFoundError(
                "Downloaded model file does not exist."
            )

        if downloaded_path.stat().st_size == 0:
            raise RuntimeError(
                "Downloaded model file is empty."
            )

        print("\nHugging Face model found successfully.")
        print("Model location:", downloaded_path)

        return downloaded_path

    except Exception as error:

        raise RuntimeError(
            "Unable to load the Hugging Face road damage model. "
            f"Please check your internet connection and repository details. "
            f"Original error: {error}"
        ) from error


# ==========================================================
# 4. LOAD YOLO MODEL
# ==========================================================

def get_model():

    global _model
    global _loaded_model_path

    if _model is None:

        with _model_lock:

            if _model is None:

                resolved_path = resolve_model_path()

                print("\nLoading YOLO model...")

                _model = YOLO(str(resolved_path))

                _loaded_model_path = resolved_path

                print("\n===================================")
                print("ROAD DAMAGE MODEL LOADED")
                print("===================================")

                print("Model path:", _loaded_model_path)

                print("Model classes:", _model.names)

                print("===================================\n")

    return _model


# ==========================================================
# 5. NORMALIZE MODEL CLASS LABEL
# ==========================================================

def normalize_label(raw_label):

    label = str(raw_label).strip()

    normalized = label.upper().replace(" ", "").replace("_", "")

    # Handle common alternative pothole labels.
    if normalized in ["POTHOLE", "POTHOLES"]:
        return "POTHOLE"

    if normalized in ["REPAIR", "REPAIRED"]:
        return "REPAIR"

    return normalized


# ==========================================================
# 6. GET DAMAGE INFORMATION
# ==========================================================

def get_damage_details(raw_label):

    normalized_label = normalize_label(raw_label)

    return DAMAGE_CLASSES.get(
        normalized_label,
        {
            "issueType": str(raw_label),
            "category": "other",
            "description": "A road surface object identified by the AI model.",
            "recommendedAction": "Request a physical inspection to verify the finding."
        }
    )


# ==========================================================
# 7. CALCULATE IMAGE POSITION
# ==========================================================

def get_image_position(center_x, center_y, image_width, image_height):

    if center_x < image_width / 3:
        horizontal = "left"

    elif center_x >= image_width * 2 / 3:
        horizontal = "right"

    else:
        horizontal = "center"

    if center_y < image_height / 3:
        vertical = "upper"

    elif center_y >= image_height * 2 / 3:
        vertical = "lower"

    else:
        vertical = "middle"

    if vertical == "middle":
        return horizontal

    if horizontal == "center":
        return vertical

    return f"{vertical}-{horizontal}"


# ==========================================================
# 8. ROAD DAMAGE DETECTION
# ==========================================================

def detect(image_path: str, confidence: float = 0.25):

    # ------------------------------------------------------
    # VALIDATE INPUT
    # ------------------------------------------------------

    if not isinstance(confidence, (int, float)):
        raise ValueError("Confidence must be a number.")

    confidence = float(confidence)

    if not 0.0 <= confidence <= 1.0:
        raise ValueError("Confidence must be between 0 and 1.")

    image_path = Path(image_path)

    if not image_path.exists():
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    if image_path.stat().st_size == 0:
        raise ValueError("Uploaded image is empty.")

    # ------------------------------------------------------
    # LOAD MODEL
    # ------------------------------------------------------

    model = get_model()

    print("\nStarting road damage detection...")
    print("Input image:", image_path)
    print("Confidence threshold:", confidence)

    # ------------------------------------------------------
    # RUN YOLO INFERENCE
    # ------------------------------------------------------

    results = model.predict(
        source=str(image_path),
        conf=confidence,
        imgsz=640,
        max_det=100,
        verbose=False
    )

    detections = []

    image_width = 0
    image_height = 0

    # ------------------------------------------------------
    # PROCESS RESULTS
    # ------------------------------------------------------

    for result in results:

        image_height, image_width = result.orig_shape

        boxes = result.boxes

        if boxes is None or len(boxes) == 0:
            continue

        names = result.names

        print("\nRaw YOLO detections:", len(boxes))

        # Process every detected object.
        for box in boxes:

            class_id = int(box.cls[0].item())

            raw_label = names.get(
                class_id,
                str(class_id)
            )

            model_confidence = float(
                box.conf[0].item()
            )

            # Bounding box coordinates.
            x1, y1, x2, y2 = box.xyxy[0].tolist()

            # Damage information.
            damage_details = get_damage_details(raw_label)

            # --------------------------------------------------
            # IMAGE AREA CALCULATION
            # --------------------------------------------------

            box_width = max(0.0, x2 - x1)

            box_height = max(0.0, y2 - y1)

            area_pixels = box_width * box_height

            image_area = image_width * image_height

            coverage_percent = (
                (area_pixels / image_area) * 100
                if image_area > 0
                else 0
            )

            # Relative visual size.
            if coverage_percent >= 5:
                visual_size = "Large"

            elif coverage_percent >= 1:
                visual_size = "Moderate"

            else:
                visual_size = "Small"

            # --------------------------------------------------
            # IMAGE POSITION
            # --------------------------------------------------

            center_x = (x1 + x2) / 2

            center_y = (y1 + y2) / 2

            position = get_image_position(
                center_x,
                center_y,
                image_width,
                image_height
            )

            # --------------------------------------------------
            # STORE DETECTION
            # --------------------------------------------------

            detection = {

                "classId": class_id,

                "label": str(raw_label),

                "issueType": damage_details["issueType"],

                "category": damage_details["category"],

                "description": damage_details["description"],

                "recommendedAction": damage_details["recommendedAction"],

                "position": position,

                "visualSize": visual_size,

                "confidence": round(model_confidence, 4),

                "confidencePercent": round(
                    model_confidence * 100,
                    2
                ),

                "areaPixels": round(area_pixels, 2),

                "imageCoveragePercent": round(
                    coverage_percent,
                    2
                ),

                "box": {

                    "x1": round(x1, 2),

                    "y1": round(y1, 2),

                    "x2": round(x2, 2),

                    "y2": round(y2, 2)

                }

            }

            detections.append(detection)

            print(
                f"Detected: {raw_label} | "
                f"Confidence: {model_confidence:.4f} | "
                f"Position: {position}"
            )

    # ------------------------------------------------------
    # SORT DETECTIONS
    # ------------------------------------------------------

    detections.sort(
        key=lambda item: item["confidence"],
        reverse=True
    )

    # ------------------------------------------------------
    # MODEL CLASS INFORMATION
    # ------------------------------------------------------

    model_classes = {
        str(class_id): str(class_name)
        for class_id, class_name in model.names.items()
    }

    # ------------------------------------------------------
    # FINAL RESPONSE
    # ------------------------------------------------------

    total_detections = len(detections)

    if total_detections > 0:

        message = (
            f"Successfully detected {total_detections} "
            "road damage finding(s)."
        )

    else:

        message = (
            "No road damage detected at the selected "
            "confidence threshold. Try a clearer image or "
            "a lower threshold, and inspect the model classes."
        )

    response = {

        "success": True,

        "model": (
            _loaded_model_path.name
            if _loaded_model_path
            else "Unknown"
        ),

        "modelClasses": model_classes,

        "imageWidth": image_width,

        "imageHeight": image_height,

        "totalDetections": total_detections,

        "detections": detections,

        "message": message

    }

    print("\n===================================")
    print("ROAD DAMAGE ANALYSIS COMPLETED")
    print("Total detections:", total_detections)
    print("===================================\n")

    return response

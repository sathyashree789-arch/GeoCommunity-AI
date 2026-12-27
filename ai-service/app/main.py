
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# Import only functions that exist in the corrected detector.py
from .detector import detect, get_model


# ==================================================
# FASTAPI APPLICATION
# ==================================================

app = FastAPI(
    title="GeoCommunity Road Damage AI",
    description="AI-powered pothole and road damage detection",
    version="1.0.0"
)


# ==================================================
# CORS CONFIGURATION
# ==================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================================================
# HEALTH CHECK
# ==================================================

@app.get("/health")
def health():

    try:
        model = get_model()

        return {
            "status": "online",
            "message": "Road damage AI model loaded successfully",
            "model": "Hugging Face YOLO road damage model",
            "classes": model.names
        }

    except Exception as error:

        raise HTTPException(
            status_code=503,
            detail=f"AI model loading failed: {str(error)}"
        )


# ==================================================
# ROAD DAMAGE DETECTION
# ==================================================

@app.post("/detect")
async def detect_road_damage(
    image: UploadFile = File(...),
    confidence: float = 0.25
):

    # Validate image format.
    allowed_types = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, and WEBP images are supported."
        )

    # Validate confidence.
    if not 0.0 <= confidence <= 1.0:
        raise HTTPException(
            status_code=400,
            detail="Confidence must be between 0 and 1."
        )

    suffix = Path(image.filename or "image.jpg").suffix.lower()

    if suffix not in [".jpg", ".jpeg", ".png", ".webp"]:
        suffix = ".jpg"

    temp_path = None

    try:

        # Read uploaded image.
        image_data = await image.read()

        if not image_data:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty."
            )

        if len(image_data) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Image must be smaller than 10 MB."
            )

        # Save temporary image.
        with NamedTemporaryFile(
            delete=False,
            suffix=suffix
        ) as temp:

            temp.write(image_data)
            temp_path = Path(temp.name)

        # Run YOLO detection.
        result = detect(
            str(temp_path),
            confidence
        )

        return result

    except HTTPException:
        raise

    except Exception as error:

        print("ROAD DAMAGE DETECTION ERROR:", str(error))

        raise HTTPException(
            status_code=500,
            detail=f"Road damage detection failed: {str(error)}"
        )

    finally:

        # Remove temporary image.
        if temp_path and temp_path.exists():
            temp_path.unlink(missing_ok=True)

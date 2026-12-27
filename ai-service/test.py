# Install missing dependencies: python -m pip install huggingface-hub ultralytics
from huggingface_hub import hf_hub_download  # pyright: ignore[reportMissingImports]
from ultralytics import YOLO  # pyright: ignore[reportMissingImports]

# Download the weights file from Hugging Face to your local cache
model_path = hf_hub_download(
    repo_id="rezzzq/yolo12s-road-damage-rdd2022",
    filename="yolo12s_RDD2022_best.pt"
)

# Load the downloaded local .pt file
model = YOLO(model_path)

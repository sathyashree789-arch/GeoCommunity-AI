import { InferenceClient } from "@huggingface/inference";

const hf = new InferenceClient(import.meta.env.VITE_HF_TOKEN);

// Replace with your chosen model ID (must have an active Inference Provider)
const MODEL_ID = "google/vit-base-patch16-224";

export async function detectRoadCondition(imageFile: File) {
  try {
    const predictions = await hf.imageClassification({
      model: MODEL_ID,
      data: imageFile,
    });

    return predictions; // Returns [{ label: string, score: number }, ...]
  } catch (error) {
    console.error("Road classification failed:", error);
    throw error;
  }
}


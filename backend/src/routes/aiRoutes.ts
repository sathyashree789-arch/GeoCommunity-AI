import express from "express";


const router = express.Router();

router.post("/classify", async (req, res) => {

  try {

    const { description } = req.body;

    if (!description || typeof description !== "string") {
      return res.status(400).json({
        message: "Description is required"
      });
    }

    

   
  } catch (error) {

    console.error("AI classification failed:", error);

    return res.status(503).json({
      success: false,
      message: "AI service is temporarily unavailable"
    });

  }

});

export default router;
import { Router } from "express";
import { authMiddleware } from "../middlewares/auth-middleware.js";
import { getTags } from "../services/tag-service.js";

const router = Router();

router.get("/", authMiddleware, async (req, res) => {
  try {
    const tags = await getTags(res.locals.userId);

    return res.status(200).json(tags);
  } catch (error) {
    console.error("Tag retrieval failed:", error);

    return res.status(500).json({
      code: "TAG_LIST_FAILED",
      message: "Unable to retrieve tags",
    });
  }
});

export default router;

const express = require("express");
const router = express.Router();
const { summarizeNote, fixGrammar, chatWithNotes } = require("../controllers/aiController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // All AI routes are protected

router.post("/summarize", summarizeNote);
router.post("/grammar", fixGrammar);
router.post("/chat", chatWithNotes);

module.exports = router;

const express = require("express");
const router = express.Router();
const {
  getNotes,
  createNote,
  updateNote,
  deleteNote,
  togglePin,
} = require("../controllers/notesController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // All note routes are protected

router.route("/").get(getNotes).post(createNote);
router.route("/:id").put(updateNote).delete(deleteNote);
router.patch("/:id/pin", togglePin);

module.exports = router;

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { PDFDocument } = require("pdf-lib");

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

// Simple AI intent parser
function parseCommand(command) {
  if (!command) return { action: "merge" };

  const text = command.toLowerCase();

  if (text.includes("compress") || text.includes("reduce")) {
    return { action: "compress" };
  }

  return { action: "merge" };
}

app.get("/", (req, res) => {
  res.send("AI Smart PDF Assistant backend is running");
});

app.post("/upload", upload.array("pdfs", 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).send("No PDF uploaded");
    }

    const command = req.body.command || "";
    const aiDecision = parseCommand(command);

    // -------- COMPRESS (1 PDF) --------
    if (aiDecision.action === "compress") {
      if (req.files.length !== 1) {
        return res
          .status(400)
          .send("Compression requires exactly one PDF");
      }

      const originalPdf = await PDFDocument.load(req.files[0].buffer);
      const compressedPdf = await PDFDocument.create();

      const pages = await compressedPdf.copyPages(
        originalPdf,
        originalPdf.getPageIndices()
      );
      pages.forEach((p) => compressedPdf.addPage(p));

      const compressedBytes = await compressedPdf.save({
        useObjectStreams: false,
      });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="compressed.pdf"'
      );
      return res.send(Buffer.from(compressedBytes));
    }

    // -------- MERGE (MULTIPLE PDFs) --------
    if (req.files.length < 2) {
      return res
        .status(400)
        .send("At least two PDFs are required for merging");
    }

    const mergedPdf = await PDFDocument.create();

    for (const file of req.files) {
      const pdf = await PDFDocument.load(file.buffer);
      const pages = await mergedPdf.copyPages(
        pdf,
        pdf.getPageIndices()
      );
      pages.forEach((p) => mergedPdf.addPage(p));
    }

    const mergedBytes = await mergedPdf.save();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="merged.pdf"'
    );
    res.send(Buffer.from(mergedBytes));

  } catch (error) {
    console.error(error);
    res.status(500).send("PDF processing failed");
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});

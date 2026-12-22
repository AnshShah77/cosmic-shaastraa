import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "cosmic-shaastra-api", mode: "demo" });
});

app.get("/api/config", (_req, res) => {
  res.json({
    product: "Cosmic Shaastra",
    methodology: "Vedic Parashari",
    ayanamsha: "Lahiri / Chitrapaksha",
    supportedLanguages: ["en", "hi", "gu"],
    astrologyProvider: "not-configured",
    aiInterpretation: "not-configured",
    disclaimer: "This starter uses mock data only. It does not perform verified astrology calculations."
  });
});

app.listen(port, () => {
  console.log(`Cosmic Shaastra API listening on http://localhost:${port}`);
});

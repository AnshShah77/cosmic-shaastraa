export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    status: "ok", service: "cosmic-shaastra",
    navamshaConfigured: Boolean(process.env.NAVAMSHA_API_KEY),
    privateStorageConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    mode: "production"
  });
}

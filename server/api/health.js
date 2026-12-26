export default function handler(_req, res) {
  res.status(200).json({
    ok: true,
    service: 'xenithrasend-server',
    timestamp: new Date().toISOString()
  })
}

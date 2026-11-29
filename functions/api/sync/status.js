export async function onRequestGet() {
  return Response.json({
    running: false,
    stage: '云端只读',
    message: 'Cloudflare 部署为只读数据站，抓取同步请在本地运行。',
    progress: null,
    startedAt: null,
    finishedAt: null,
    ok: null,
    error: null,
    log: [],
  });
}

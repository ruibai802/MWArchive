export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/sync/status') {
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

    if (url.pathname === '/api/sync') {
      return Response.json(
        {
          error: 'Cloudflare 部署为只读数据站，抓取同步请在本地运行。',
          hint: '打开本地目录后双击“一键启动.vbs”，再点击顶部“同步”。',
        },
        { status: 501 }
      );
    }

    return env.ASSETS.fetch(request);
  },
};

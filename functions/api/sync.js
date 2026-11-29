export async function onRequestPost() {
  return Response.json(
    {
      error: 'Cloudflare 部署为只读数据站，抓取同步请在本地运行。',
      hint: '打开本地目录后双击“一键启动.vbs”，再点击顶部“同步”。',
    },
    { status: 501 }
  );
}

import { renderToReadableStream } from "react-dom/server";
import { ServerRouter } from "react-router";

// Entry SSR (đợt 3 migration): stream HTML từ server. Chờ shell sẵn sàng
// (onShellReady qua renderToReadableStream + allReady cho bot để bot nhận
// đủ nội dung), hủy render sau 5s để request không treo vô hạn khi một
// component kẹt. Lỗi render giữa chừng: log rõ, stream vẫn trả phần đã có
// + AppErrorBoundary phía client đỡ khi hydrate.
const ABORT_DELAY = 5000;

export default async function handleRequest(request, responseStatusCode, responseHeaders, routerContext) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ABORT_DELAY);

  const body = await renderToReadableStream(
    <ServerRouter context={routerContext} url={request.url} abortSignal={controller.signal} />,
    {
      signal: controller.signal,
      onError(error) {
        console.error("[SSR] render error:", error);
        responseStatusCode = 500;
      },
    },
  );

  // Bot/crawler: chờ toàn bộ nội dung rồi mới trả (SEO/chia sẻ link).
  const ua = request.headers.get("user-agent") || "";
  if (/bot|crawler|spider|facebookexternalhit|zalo/i.test(ua)) {
    await body.allReady;
  }

  clearTimeout(timeoutId);
  responseHeaders.set("Content-Type", "text/html; charset=utf-8");
  return new Response(body, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}

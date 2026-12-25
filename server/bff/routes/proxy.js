import { Router } from "express";
import { config } from "../config.js";
import { getSession } from "../sessionStore.js";

const router = Router();

/**
 * Proxy middleware - forwards requests to backend API with access token
 */
async function proxyMiddleware(req, res, next) {
  // Cookie first, then the x-bff-session header fallback (iOS browsers
  // drop the cross-site session cookie — see routes/auth.js).
  const sessionId = req.cookies?.[config.sessionCookieName] || req.headers["x-bff-session"];
  
  if (sessionId) {
    // Bọc try/catch: middleware async không có chốt này thì bất kỳ lỗi nào
    // từ session store cũng thành unhandled rejection → sập cả tiến trình
    // API. Store lỗi thì đi tiếp như chưa đăng nhập (đúng thiết kế
    // "BFF login sẽ lỗi, API vẫn chạy").
    try {
      const session = await getSession(sessionId);
      if (session && !session.revoked) {
        req.bffAccessToken = session.accessToken;
        req.bffSession = session;
      }
    } catch {
      /* session store đang lỗi — bỏ qua phiên, không chặn request */
    }
  }
  
  next();
}

/**
 * Proxy request to backend API
 */
router.all("/*", proxyMiddleware, async (req, res) => {
  try {
    // Extract the path after /bff/api/
    const apiPath = req.path.replace(/^\/api/, "") || "/";
    const url = `${config.backendUrl}${apiPath}${req.url.includes("?") ? req.url.substring(req.path.length) : ""}`;
    
    const method = req.method;
    const headers = {
      "x-bff-internal-token": config.backendInternalToken,
      // Backend audit/session phải thấy IP + thiết bị thật của trình duyệt,
      // không phải 127.0.0.1 của BFF cùng máy.
      "x-forwarded-for": req.ip || req.headers["x-forwarded-for"] || "",
      "user-agent": req.headers["user-agent"] || "",
    };
    if (req.bffAccessToken) {
      headers["Authorization"] = `Bearer ${req.bffAccessToken}`;
    }

    // Forward query string
    const queryString = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    const fullUrl = `${config.backendUrl}${apiPath}${queryString}`;

    let body;
    const contentType = req.headers["content-type"] || "";
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && contentType.includes("multipart/form-data")) {
      // Upload file (thư viện ảnh...): chuyển nguyên body multipart kèm
      // boundary gốc. Trước đây proxy ép Content-Type application/json và
      // chỉ gửi req.body JSON nên file bị rơi, backend báo "Thiếu file"
      // (Nguyên gặp 20/12/2026 khi upload thumbnail game).
      headers["Content-Type"] = contentType;
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      body = Buffer.concat(chunks);
    } else if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && req.body && Object.keys(req.body).length > 0) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(req.body);
    }
    
    const response = await fetch(fullUrl, {
      method,
      headers,
      body,
    });
    
    // Copy response headers (except hop-by-hop)
    const excludedHeaders = ["connection", "keep-alive", "transfer-encoding", "content-encoding", "content-length"];
    response.headers.forEach((value, key) => {
      if (!excludedHeaders.includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    });
    
    res.status(response.status);
    
    // Stream response
    if (response.body) {
      // For JSON responses, parse and re-stringify to ensure valid JSON
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const text = await response.text();
        try {
          const json = JSON.parse(text);
          res.json(json);
        } catch {
          res.send(text);
        }
      } else {
        // Stream non-JSON responses
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      }
    } else {
      res.end();
    }
  } catch (e) {
    console.error("[BFF] Proxy error:", e);
    if (!res.headersSent) {
      res.status(502).json({ status: false, code: 502, msg: "Bad gateway" });
    }
  }
});

export default router;
import assert from "node:assert";
import { gmailAppHref, gmailWebHref, isIosDevice, openGmailCompose } from "../src/lib/gmailLink.js";

const mail = { to: "hr@example.com", subject: "Ứng tuyển", body: "Em chào anh/chị" };

// Nhận diện thiết bị
assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" }), true);
assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)" }), true);
assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)", maxTouchPoints: 5 }), true, "iPadOS giả desktop");
assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)", maxTouchPoints: 0 }), false, "Mac thật là desktop");
assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }), false);
assert.equal(isIosDevice({ userAgent: "Mozilla/5.0 (Linux; Android 14)" }), false);

// URL
assert.ok(gmailWebHref(mail).startsWith("https://mail.google.com/mail/u/5/?view=cm&fs=1&to=hr%40example.com"));
assert.ok(gmailAppHref(mail).startsWith("googlegmail:///co?to=hr%40example.com"));
assert.ok(gmailAppHref(mail).includes("subject=" + encodeURIComponent("Ứng tuyển")));

// Desktop: mở Gmail web tab mới như cũ
{
  const opened = [];
  const mode = openGmailCompose(mail, {
    nav: { userAgent: "Mozilla/5.0 (Windows NT 10.0)" },
    win: { open: (...a) => opened.push(a), location: {} },
    doc: {},
  });
  assert.equal(mode, "web");
  assert.equal(opened.length, 1);
  assert.ok(opened[0][0].startsWith("https://mail.google.com/"));
  assert.equal(opened[0][1], "_blank");
}

// iPhone có app: trang bị ẩn -> không fallback web
{
  let timerFn = null;
  const listeners = {};
  const win = {
    location: {},
    addEventListener: (n, fn) => { listeners[n] = fn; },
    removeEventListener: () => {},
  };
  const doc = { hidden: false, addEventListener: (n, fn) => { listeners[n] = fn; }, removeEventListener: () => {} };
  const mode = openGmailCompose(mail, {
    nav: { userAgent: "iPhone" }, win, doc,
    setTimer: (fn) => { timerFn = fn; return 1; }, clearTimer: () => {},
  });
  assert.equal(mode, "app");
  assert.ok(win.location.href.startsWith("googlegmail:///co?"));
  listeners.visibilitychange(); // app mở, trang ẩn
  timerFn();
  assert.ok(win.location.href.startsWith("googlegmail:///co?"), "không nhảy web khi app đã mở");
}

// iPhone chưa cài app: vẫn ở trang -> fallback Gmail web
{
  let timerFn = null;
  const win = { location: {}, addEventListener: () => {}, removeEventListener: () => {} };
  const doc = { hidden: false, addEventListener: () => {}, removeEventListener: () => {} };
  openGmailCompose(mail, {
    nav: { userAgent: "iPhone" }, win, doc,
    setTimer: (fn) => { timerFn = fn; return 1; }, clearTimer: () => {},
  });
  timerFn();
  assert.ok(win.location.href.startsWith("https://mail.google.com/"), "fallback web khi chưa cài app");
}

console.log("check-gmail-ios-link OK");

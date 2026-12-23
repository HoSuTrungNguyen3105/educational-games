const KEYWORDS = /\b(import|from|export|default|function|return|const|let|var|if|else|for|while|new|class|extends|try|catch|finally|await|async|of|in|typeof|null|undefined|true|false|useState|useEffect|useMemo|useRef|useCallback)\b/g;

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:[^`\\]|\\.)*`|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g;

/** To mau cu phap rat nhe, khong phu thuoc thu vien ngoai. */
export default function highlight(code) {
  return code
    .split(TOKEN)
    .map((chunk) => {
      if (!chunk) return '';
      if (/^\/\//.test(chunk) || /^\/\*/.test(chunk)) {
        return `<span class="tok-comment">${escapeHtml(chunk)}</span>`;
      }
      if (/^[`'"]/.test(chunk)) {
        return `<span class="tok-string">${escapeHtml(chunk)}</span>`;
      }
      return escapeHtml(chunk)
        .replace(KEYWORDS, '<span class="tok-key">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    })
    .join('');
}

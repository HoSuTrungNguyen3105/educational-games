import { useEffect, useRef, useState } from 'react';

/**
 * Chi mount noi dung khi nam gan viewport, giu gallery 40 preview nhe nhu khong.
 * rootMargin du rong de preview kip chay truoc khi nguoi dung cuon toi.
 */
export default function useInView(options = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: '240px 0px', threshold: 0, ...options },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [options.rootMargin, options.threshold]);

  return [ref, inView];
}

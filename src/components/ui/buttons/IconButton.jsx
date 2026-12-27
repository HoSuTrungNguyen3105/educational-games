import { Button } from "./Button.jsx";

/** Wrapper mỏng giữ tương thích — code mới dùng <Button variant="icon">. */
export function IconButton({ title, ...props }) {
  return <Button variant="icon" title={title} aria-label={title} {...props} />;
}

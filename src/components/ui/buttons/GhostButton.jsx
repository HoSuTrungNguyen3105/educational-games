import { Button } from "./Button.jsx";

/** Wrapper mỏng giữ tương thích — code mới dùng <Button variant="ghost">. */
export function GhostButton(props) {
  return <Button variant="ghost" {...props} />;
}

import { Input } from "./Input.jsx";

/** Wrapper mỏng giữ tương thích — code mới dùng <Input variant="password">. */
export function PasswordInput(props) {
  return <Input variant="password" {...props} />;
}

import { Button } from "./Button.jsx";

/** Wrapper mỏng giữ tương thích — code mới dùng <Button variant="primary">. */
export function PrimaryButton(props) {
  return <Button variant="primary" {...props} />;
}

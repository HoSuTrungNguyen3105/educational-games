import { Input } from "./Input.jsx";

/** Wrapper mỏng giữ tương thích — code mới dùng <Input variant="search">. */
export function SearchInput(props) {
  return <Input variant="search" {...props} />;
}

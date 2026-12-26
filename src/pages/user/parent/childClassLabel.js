import { gradeForAgeCode, gradeFromClassName } from "../../../lib/ageCodes.js";

/** Nhãn lớp khớp hồ sơ học sinh: khối lớp (Lớp 2) + lớp học cụ thể nếu có. */
export function childClassLabel(child) {
  const grade = gradeFromClassName(child?.className) || gradeForAgeCode(child?.ageCode);
  const parts = [];
  if (grade) parts.push(`Lớp ${grade}`);
  if (child?.className) parts.push(`lớp ${child.className}`);
  else if (grade) parts.push("chưa xếp lớp học cụ thể");
  return parts.join(" · ");
}

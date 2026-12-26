// ===================== Courses =====================
// Built in admin.html -> Courses, sold and taken on courses.html. The server only sends the
// videos and tasks ("content") to people who own the course.
import { call } from "./api.js";

export const CURRENCIES = { GBP: "£", INR: "₹" };
export function priceLabel(course) {
  const n = Number(course.price) || 0;
  return (CURRENCIES[course.currency] || "") + n.toLocaleString(course.currency === "INR" ? "en-IN" : "en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}
export const doneCount = (course, progress) => course.lessons.filter(l => progress && progress.done && progress.done[l.id]).length;

// Everything on sale, plus bought courses that have since been taken off the site.
export async function loadShelf() {
  const { courses, owned } = await call("courses.shelf");
  return { courses, owned: new Set(owned) };
}
// -> { course, owned, content }. course is null when it doesn't exist or isn't on sale to this person.
export const openCourse = (id) => call("courses.open", { id });

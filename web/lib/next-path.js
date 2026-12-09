// Where to go after logging in. Only paths on this site are allowed, so a crafted link
// like /login?next=https://evil.example can't send people to a fake page after they log in.
export function safeNextPath(value) {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
  ) {
    return value;
  }
  return "/recipes";
}

export function Avatar({ name, size = "normal" }: { name: string; size?: "normal" | "small" | "large" }) {
  const palette = ["sage", "sand", "blue", "rose"];
  const index = Math.abs(name.split("").reduce((total, char) => total + char.charCodeAt(0), 0)) % palette.length;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <span className={`avatar avatar-${size} ${palette[index]}`}>{initials}</span>;
}

import clsx, { type ClassValue } from "clsx";

/** Small helper so every component joins class names the same way. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

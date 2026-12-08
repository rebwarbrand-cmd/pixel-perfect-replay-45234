import { describe, expect, it } from "vitest";
import { profileSchema, validateProfilePhoto } from "@/lib/profile";

const profile = { full_name: "أحمد محمد", username: "ahmed_123", compact_tables: true, show_help: false };
describe("Full user profiles", () => {
  it("saves names and both display preferences without granting roles", () => {
    expect(profileSchema.parse({ ...profile, role: "manager" })).toEqual(profile);
  });
  it("normalizes usernames and rejects invalid usernames", () => {
    expect(profileSchema.parse({ ...profile, username: " AHMED_123 " }).username).toBe("ahmed_123");
    expect(profileSchema.safeParse({ ...profile, username: "a b" }).success).toBe(false);
  });
  it("accepts supported photos and rejects oversized or unsupported files", () => {
    expect(() => validateProfilePhoto({ size: 2 * 1024 * 1024, type: "image/png" })).not.toThrow();
    expect(() => validateProfilePhoto({ size: 2 * 1024 * 1024 + 1, type: "image/png" })).toThrow();
    expect(() => validateProfilePhoto({ size: 100, type: "image/svg+xml" })).toThrow();
  });
});
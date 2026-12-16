import "server-only";
import { getBokunApiHost } from "@/lib/bokun";

export function resolveTourProductId(id: string): string {
  const testId = process.env.BOKUN_TEST_PRODUCT_ID?.trim();

  if (
    process.env.VERCEL_ENV !== "production" &&
    getBokunApiHost() === "bokuntest.com" &&
    testId &&
    /^\d+$/.test(testId)
  ) {
    return testId;
  }

  return id;
}

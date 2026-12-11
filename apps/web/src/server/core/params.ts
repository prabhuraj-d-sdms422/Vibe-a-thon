import { z } from "zod";
import { invalid } from "./errors";

const uuid = z.uuid();
const positiveInt = z.coerce.number().int().positive();

/** Path ids are validated like any other input: a malformed id is a 422, never a query. */
export function uuidParam(value: string, what: string): string {
  const parsed = uuid.safeParse(value);
  if (!parsed.success) throw invalid(`That ${what} id isn't valid.`);
  return parsed.data;
}

export function tableIdParam(value: string): number {
  const parsed = positiveInt.safeParse(value);
  if (!parsed.success) throw invalid("That table id isn't valid.");
  return parsed.data;
}

/** Query string as a plain object, ignoring keys that are not present. */
export function queryObject(request: Request, keys: string[]): Record<string, string> {
  const params = new URL(request.url).searchParams;
  const out: Record<string, string> = {};
  for (const key of keys) {
    const value = params.get(key);
    if (value !== null && value !== "") out[key] = value;
  }
  return out;
}

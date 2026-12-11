import { connection } from "next/server";
import { handle, json } from "@/server/core/errors";
import { appContext } from "@/server/services/app-context";
import { getFloor } from "@/server/services/floor";

export const GET = handle(async () => {
  await connection();
  return json(getFloor(appContext()));
});

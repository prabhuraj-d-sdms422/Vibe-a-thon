import type { Metadata } from "next";
import { Assistant } from "@/components/assistant/assistant";
import { HostStand } from "@/components/floor/host-stand";

export const metadata: Metadata = { title: { absolute: "Host stand | Floorbook" } };

export default function HostStandPage() {
  return (
    <>
      <HostStand />
      <Assistant mode="manager" />
    </>
  );
}

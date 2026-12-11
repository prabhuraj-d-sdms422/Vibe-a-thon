import type { Metadata } from "next";
import { HostStand } from "@/components/floor/host-stand";

export const metadata: Metadata = { title: { absolute: "Host stand | Floorbook" } };

export default function HostStandPage() {
  return <HostStand />;
}

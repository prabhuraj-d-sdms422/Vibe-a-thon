import type { Metadata } from "next";
import { HostStand } from "@/components/floor/host-stand";

export const metadata: Metadata = { title: "Host stand" };

export default function HostStandPage() {
  return <HostStand />;
}

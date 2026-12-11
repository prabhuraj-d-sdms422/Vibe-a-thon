import type { Metadata } from "next";
import { Assistant } from "@/components/assistant/assistant";
import { ManagerDashboard } from "@/components/manager/manager-dashboard";

export const metadata: Metadata = { title: { absolute: "Manager | Floorbook" } };

export default function ManagerPage() {
  return (
    <>
      <ManagerDashboard />
      <Assistant mode="manager" />
    </>
  );
}

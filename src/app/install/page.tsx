import type { Metadata } from "next";
import { InstallExperience } from "@/components/install-experience";
import "./install.css";

export const metadata: Metadata = {
  title: "Install dayflow on your phone",
  description: "Add dayflow to your phone home screen and use your productivity workspace like an app.",
};

export default function InstallPage() {
  return <InstallExperience />;
}

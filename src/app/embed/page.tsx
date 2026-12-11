import type { Metadata } from "next";
import EmbedCalc from "@/components/EmbedCalc";

export const metadata: Metadata = { title: "TokenTrim widget", robots: { index: false } };

export default function Embed() {
  return <EmbedCalc />;
}

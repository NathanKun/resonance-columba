import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "更新说明",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PreviewNote } from "@/components/preview-note";
export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return <><PreviewNote /><Header /><main id="main">{children}</main><Footer /></>;
}

import Image from "next/image";
import { images } from "@/content/images";

/** Two painted doors that part. The parent needs `perspective` and a position of its own. */
export function Doors({ open, sizes }: { open: boolean; sizes: string }) {
  return (
    <div aria-hidden="true">
      {(["left", "right"] as const).map((side) => (
        <div key={side} className="absolute inset-y-0 w-1/2 overflow-hidden transition-transform ease-soft" style={{ [side]: 0, transformOrigin: side, transform: open ? `rotateY(${side === "left" ? -102 : 102}deg)` : "none", transitionDuration: "1100ms", backfaceVisibility: "hidden" }}>
          <Image src={images.doors.file} alt="" width={images.doors.width} height={images.doors.height} sizes={sizes} className="absolute top-0 h-full w-[200%] max-w-none" style={{ [side]: 0 }} />
        </div>
      ))}
    </div>
  );
}

/** The only thing on the site with round corners. */
export function PhoneFrame({ children, className = "", small = false }: { children: React.ReactNode; className?: string; /** For phones drawn at a third of the width of a real one. */ small?: boolean }) {
  return (
    <div className={`bg-ink shadow-float ${small ? "rounded-[1.1rem] p-1 sm:rounded-phone sm:p-2.5" : "rounded-phone p-2.5"} ${className}`}>
      <div className={`relative aspect-[1080/2340] overflow-hidden bg-ivory ${small ? "rounded-[0.9rem] sm:rounded-[2.05rem]" : "rounded-[2.05rem]"}`} style={{ containerType: "size" }}>{children}</div>
    </div>
  );
}

/** The only thing on the site with round corners. */
export function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-phone bg-ink p-2.5 shadow-float ${className}`}>
      <div className="relative aspect-[1080/2340] overflow-hidden rounded-[2.05rem] bg-ivory" style={{ containerType: "size" }}>{children}</div>
    </div>
  );
}

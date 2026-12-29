"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ApiError, problemText } from "@/lib/api/http";
import { openWithLink, renewLink } from "@/lib/api/orders";

const watch = (l: () => void) => { addEventListener("hashchange", l); return () => removeEventListener("hashchange", l); };
/** Email scanners open links on their own. The link is used up only when a person presses the button. The code sits behind #, so it never reaches a server log. */
export function OpenLink() {
  const router = useRouter(), token = useSyncExternalStore(watch, () => window.location.hash.slice(1), () => null);
  const [state, setState] = useState<"" | "opening" | "ended" | "sent">(""), [problem, setProblem] = useState("");
  const open = async () => {
    setState("opening"); setProblem("");
    try { await openWithLink(token!); router.replace("/order/status"); } catch (e) { if (e instanceof ApiError && e.code === "LINK_ENDED") setState("ended"); else { setState(""); setProblem(problemText(e)); } }
  };
  const again = async () => { setProblem(""); try { await renewLink(token!); setState("sent"); } catch (e) { setProblem(problemText(e)); } };
  if (token === "") return <><h1 className="h1">This link is <em>not complete</em></h1><p className="lead mt-5">Open it from the email itself, or ask for a new one.</p><Link href="/order" className="btn btn-primary mt-8">Send me a new link</Link></>;
  if (state === "sent") return <div role="status"><h1 className="h1">Look in <em>your email</em></h1><p className="lead mt-5">If this link was ours, a new one is on its way to the address on the order. It works for 15 minutes.</p></div>;
  if (state === "ended") return <><h1 className="h1">This link <em>has ended</em></h1><p className="lead mt-5">Each link works once, for 15 minutes. We can send a new one to the same address.</p><button type="button" className="btn btn-primary mt-8" onClick={() => void again()}>Send me a new link</button><p role="alert" className="problem">{problem}</p></>;
  return <><h1 className="h1">Your order is <em>one tap away</em></h1><p className="lead mt-5">Press the button to open it on this phone or computer.</p><button type="button" className="btn btn-primary mt-8" disabled={state === "opening" || token === null} onClick={() => void open()}>View my order</button><p role="alert" className="problem">{problem}</p></>;
}

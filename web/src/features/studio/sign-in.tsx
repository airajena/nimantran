"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/field";
import { problemText } from "@/lib/api/http";
import { signIn } from "@/lib/api/studio";

export function SignIn() {
  const router = useRouter();
  const [who, setWho] = useState({ email: "", password: "" }), [step, setStep] = useState<"password" | "code">("password"), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const password = (e: FormEvent) => { e.preventDefault(); if (!who.email.trim() || !who.password) { setProblem("Fill in both boxes."); return; } setProblem(""); setStep("code"); };
  const code = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const six = String(new FormData(e.currentTarget).get("code")); if (!/^\d{6}$/.test(six)) { setProblem("The code has six numbers."); return; }
    setBusy(true); setProblem(""); try { await signIn(who.email.trim(), who.password, six); router.push("/studio/orders"); } catch (e) { setProblem(problemText(e)); setBusy(false); }
  };
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <p className="font-serif text-h2">Nimantran Studio</p><h1 className="h1 mt-2">{step === "password" ? "Sign in" : "Your code"}</h1>
      {step === "password" ? (
        <form key="password" noValidate onSubmit={password} className="mt-7 grid gap-5"><TextField label="Email" type="email" autoComplete="username" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} /><TextField label="Password" type="password" autoComplete="current-password" value={who.password} onChange={(e) => setWho({ ...who, password: e.target.value })} /><p role="alert" className="problem">{problem}</p><button className="btn btn-primary">Continue</button></form>
      ) : (
        <form key="code" noValidate onSubmit={code} className="mt-7 grid gap-5"><TextField label="Six numbers from your authenticator app" name="code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus /><p role="alert" className="problem">{problem}</p><button className="btn btn-primary" disabled={busy}>Sign in</button><button type="button" className="link min-h-11" onClick={() => { setProblem(""); setStep("password"); }}>Go back</button></form>
      )}
    </main>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/field";
import { setStudio } from "@/lib/api";

export function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "code">("password"), [problem, setProblem] = useState("");
  const password = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (!f.get("email") || !f.get("password")) { setProblem("Fill in both boxes."); return; } setProblem(""); setStep("code"); };
  const code = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!/^\d{6}$/.test(String(new FormData(e.currentTarget).get("code")))) { setProblem("The code has six numbers."); return; } setStudio(true); router.push("/studio/orders"); };
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <p className="font-serif text-h2 font-medium">InvitesIn3D Studio</p><h1 className="h1 mt-2">{step === "password" ? "Sign in" : "Your code"}</h1>
      <p className="mt-5 border-l-4 border-gold bg-white px-5 py-4 text-small">Preview: this door has no lock yet. Type anything, and do not use a real password. Real accounts come with the backend.</p>
      {step === "password" ? (
        <form key="password" noValidate onSubmit={password} className="mt-7 grid gap-5"><TextField label="Email" name="email" type="email" autoComplete="off" /><TextField label="Password" name="password" type="password" autoComplete="off" /><p role="alert" className="problem">{problem}</p><button className="btn btn-primary">Continue</button></form>
      ) : (
        <form key="code" noValidate onSubmit={code} className="mt-7 grid gap-5"><TextField label="Six numbers from your authenticator app" name="code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus /><p role="alert" className="problem">{problem}</p><button className="btn btn-primary">Sign in</button><button type="button" className="link min-h-11" onClick={() => { setProblem(""); setStep("password"); }}>Go back</button></form>
      )}
    </main>
  );
}

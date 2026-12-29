"use client";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { site } from "@/content/site";
import { ApiError, problemText } from "@/lib/api/http";
import { confirmPayment, isPaid, payWithoutMoney, startPayment } from "@/lib/api/orders";
import { price } from "@/lib/money";
import { openRazorpay } from "./razorpay";

const notPaid = "The payment did not go through, and no money was taken. Your order is saved. Try again, or use another way to pay.";
const waiting = "Your bank has not confirmed the payment yet. Please do not pay again. We email you as soon as it arrives, and your order goes on by itself.";
type Who = { name: string; email: string; whatsapp: string };

/** Opens Razorpay for the order in this browser. Only our server decides whether an order is paid. */
export function usePayment(onPaid: () => void) {
  const [step, setStep] = useState<"" | "opening" | "test" | "confirming">(""), [problem, setProblem] = useState(""), [amount, setAmount] = useState(0);
  const settle = async (ask: () => Promise<{ paid: boolean }>) => {
    setStep("confirming");
    let paid = await ask().then((a) => a.paid, () => false);
    for (let tries = 0; !paid && tries < 8; tries++) { await new Promise((r) => setTimeout(r, 2500)); paid = await isPaid().catch(() => false); }
    setStep(""); if (paid) onPaid(); else setProblem(waiting);
  };
  const stop = () => { setStep(""); setProblem(notPaid); };
  const start = async (who: Who) => {
    setProblem(""); setStep("opening");
    try {
      const payment = await startPayment(); setAmount(payment.amountPaise);
      if (payment.simulated) { setStep("test"); return; }
      await openRazorpay(payment, who, site.name, { paid: (id, signature) => void settle(() => confirmPayment(id, signature)), closed: stop });
    } catch (e) {
      setStep(""); if (e instanceof ApiError && e.code === "NOT_WAITING_FOR_PAYMENT") onPaid(); else setProblem(e instanceof ApiError ? problemText(e) : (e as Error).message);
    }
  };
  const view = (
    <>
      <p role="status" className="sr-only">{step === "confirming" ? "Checking your payment" : ""}</p>
      <Modal open={step === "test"} onClose={stop} title="Test payment" back="Close without paying" actions={<button type="button" className="btn btn-primary" onClick={() => void settle(payWithoutMoney)}>Pay {price(amount)} (test)</button>}>
        <p>No money moves here. This window takes Razorpay’s place until its test keys are set.</p>
      </Modal>
    </>
  );
  return { start, busy: step !== "", confirming: step === "confirming", problem, setProblem, view };
}

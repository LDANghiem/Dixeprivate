// page.tsx — src/app/book/success/page.tsx
// Where Stripe sends the customer after a card payment.
import SuccessView from "./SuccessView";

export default async function Success({ searchParams }: { searchParams: Promise<{ code?: string; lang?: string }> }) {
  const sp = await searchParams;
  return <SuccessView code={(sp.code ?? "").slice(0, 20)} />;
}

import WorkloadForm from "@/components/WorkloadForm";
import { FAQ } from "@/lib/faq";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>How much of your LLM bill is waste?</h1>
        <p>
          Describe your workload. In seconds, see the cheaper model, caching, batching and routing savings that fit it.
          Free, no login.
        </p>
      </section>
      <WorkloadForm />
      <section className="card" aria-labelledby="faq-h">
        <h2 id="faq-h">Questions</h2>
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p className="muted">{f.a}</p>
          </details>
        ))}
      </section>
    </>
  );
}

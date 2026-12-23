import { PageShell, PageHero, Pill } from "@/components/editorial/kit";

export default function NotFound() {
  return (
    <PageShell>
      <PageHero eyebrow="404" title={"Page Not\nFound."} intro="This page has moved or never existed. The links below will get you back on track.">
        <div className="flex flex-wrap gap-3">
          <Pill href="/" variant="light">Home</Pill>
          <Pill href="/projects" variant="light">Projects</Pill>
          <Pill href="/services" variant="light">Services</Pill>
        </div>
      </PageHero>
    </PageShell>
  );
}

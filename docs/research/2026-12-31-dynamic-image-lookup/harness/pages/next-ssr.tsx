import Image from "@micro-image/next/server";

export const dynamic = "force-dynamic";

type Query = { src: string; n?: string; same?: string; sized?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const { src, n = "1", same, sized } = await searchParams;
  return (
    <div style={{ maxWidth: 600 }}>
      <h1>before</h1>
      {Array.from({ length: Number(n) }, (_, i) => (
        <Image
          key={i}
          src={same || n === "1" ? src : `${src}?${i}`}
          alt={`n${i}`}
          loading="eager"
          {...(sized ? { width: 3, height: 4 } : {})}
        />
      ))}
      <p id="after">after</p>
    </div>
  );
}

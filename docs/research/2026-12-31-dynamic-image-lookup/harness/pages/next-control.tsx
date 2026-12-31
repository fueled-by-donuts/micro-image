export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ src: string }> }) {
  const { src } = await searchParams;
  return (
    <div style={{ maxWidth: 600 }}>
      <h1>before</h1>
      <img src={src} alt="" style={{ width: "100%" }} />
      <p id="after">after</p>
    </div>
  );
}

import Image from "@micro-image/next/server";

/** As if it came out of a database: nobody typed its size. */
const user = {
  photoUrl: process.env.PHOTO_URL ?? "https://micro-image.sirois.xyz/neom-bA32w6lebJg-unsplash.jpg",
};

export default function Page() {
  return (
    <>
      <h1>A photo known only by its URL</h1>
      <div style={{ maxWidth: 480 }}>
        <Image src={user.photoUrl} alt="A photo without a written size" />
      </div>
      <p>This text does not move when the photo arrives.</p>

      <h2>A local file, from the same import</h2>
      <Image src="../hero.jpg" alt="Sandstone towers in a desert at sunset" />
    </>
  );
}

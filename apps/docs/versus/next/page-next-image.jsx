import Image from "next/image";
import { heroSizes, text, thumbSizes, title } from "../scene.mjs";
import hero from "../photos/photo-0.jpg";
import one from "../photos/photo-1.jpg";
import two from "../photos/photo-2.jpg";
import three from "../photos/photo-3.jpg";

export default function Page() {
  return (
    <main>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="hero">
        <Image
          src={hero}
          alt="Sandstone towers"
          sizes={heroSizes}
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="row">
        {[one, two, three].map((src) => (
          <div className="thumb" key={src.src}>
            <Image src={src} alt="Sandstone towers" sizes={thumbSizes} />
          </div>
        ))}
      </div>
    </main>
  );
}

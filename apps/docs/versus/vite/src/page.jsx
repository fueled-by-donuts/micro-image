import { Hero, Thumb, Wrap } from "virtual-variant";
import { css, text, title } from "../../scene.mjs";

export const Page = () => (
  <Wrap>
    <style>{css}</style>
    <main>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="hero">
        <Hero />
      </div>
      <div className="row">
        {[1, 2, 3].map((index) => (
          <div className="thumb" key={index}>
            <Thumb index={index} />
          </div>
        ))}
      </div>
    </main>
  </Wrap>
);

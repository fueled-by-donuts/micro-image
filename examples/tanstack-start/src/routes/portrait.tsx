import Image from "@micro-image/react";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/portrait")({ component: Portrait });

function Portrait() {
  return (
    <>
      <h1>Another page</h1>
      <p>
        <Link to="/">Back to the first page</Link>
      </p>
      <div style={{ maxWidth: 320 }}>
        <Image
          src="../images/portrait.jpg"
          alt="A tall crop of a desert at sunset"
          loading="eager"
          objectFit="cover"
        />
      </div>
    </>
  );
}

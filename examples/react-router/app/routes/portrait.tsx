import Image from "@micro-image/react";
import { Link } from "react-router";
import type { Route } from "./+types/portrait";

export const loader = () => ({ title: "Another page" });

// A route with a client loader is split: its component is compiled from a second copy of the file.
export const clientLoader = ({ serverLoader }: Route.ClientLoaderArgs) => serverLoader();

export default function Portrait({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <h1>{loaderData.title}</h1>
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

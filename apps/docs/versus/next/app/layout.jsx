import { css } from "../scene.mjs";

export const metadata = { title: "A page with four photos" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <style>{css}</style>
        {children}
      </body>
    </html>
  );
}

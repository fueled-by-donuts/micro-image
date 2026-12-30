import type { NextApiRequest, NextApiResponse } from "next";
import { isComponent } from "../../live/model";
import { renderLivePage } from "../../live/page";

/** The page that the comparison loads in a frame, written with one component. */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const { component, run } = req.query;
  if (!isComponent(component) || typeof run !== "string" || !/^\d{1,16}$/.test(run)) {
    res.status(400).json({ error: "component and a numeric run are required" });
    return;
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.status(200).send(renderLivePage(component, run));
}

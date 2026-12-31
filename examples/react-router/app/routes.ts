import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("portrait", "routes/portrait.tsx"),
] satisfies RouteConfig;

import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [index("./home.ts"), route("countries/:country", "./country.tsx")] satisfies RouteConfig;

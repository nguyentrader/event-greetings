import { routeRequest } from "./router.js";

export default {
  async fetch(request, env, ctx) {
    return await routeRequest(request, env);
  }
};

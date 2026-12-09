import { onRequest as __api_contact_js_onRequest } from "/Users/aato/projects/chulo-homepage-claude/functions/api/contact.js"

export const routes = [
    {
      routePath: "/api/contact",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_contact_js_onRequest],
    },
  ]
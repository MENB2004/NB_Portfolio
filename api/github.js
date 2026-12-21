import { githubMiddleware } from '../server/github.mjs';

export default function handler(request, response) {
  return githubMiddleware(request, response, () => response.status(404).end());
}
